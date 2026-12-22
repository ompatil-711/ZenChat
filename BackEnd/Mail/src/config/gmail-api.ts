import type { SentMessageInfo, Transport } from "nodemailer";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";
const TIMEOUT_MS = 15000;

export interface GmailApiCredentials { clientId: string; clientSecret: string; refreshToken: string }

export function gmailApiCredentials(env: NodeJS.ProcessEnv = process.env): GmailApiCredentials | undefined {
  const { GMAIL_CLIENT_ID: clientId, GMAIL_CLIENT_SECRET: clientSecret, GMAIL_REFRESH_TOKEN: refreshToken } = env;
  // Only the refresh token switches this on, so a half-finished setup keeps using SMTP.
  if (!refreshToken) return undefined;
  if (!clientId || !clientSecret) throw new Error("GMAIL_REFRESH_TOKEN also needs GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET.");
  return { clientId, clientSecret, refreshToken };
}

function failure(message: string, code: string, responseCode?: number) {
  return Object.assign(new Error(message), { code, ...(responseCode ? { responseCode } : {}) });
}

// Sends over HTTPS (port 443), so it works on hosts that block outbound SMTP.
export function createGmailApiTransport(credentials: GmailApiCredentials): Transport<SentMessageInfo> {
  let token: { value: string; expiresAt: number } | undefined;

  async function accessToken() {
    if (token && token.expiresAt > Date.now()) return token.value;
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      body: new URLSearchParams({
        client_id: credentials.clientId, client_secret: credentials.clientSecret,
        refresh_token: credentials.refreshToken, grant_type: "refresh_token",
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      const temporary = response.status === 429 || response.status >= 500;
      throw failure(`Google sign-in failed (HTTP ${response.status})`, temporary ? "EGMAILAPI" : "EAUTH");
    }
    const data = await response.json() as { access_token: string; expires_in: number };
    token = { value: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 };
    return token.value;
  }

  async function deliver(raw: Buffer) {
    const response = await fetch(SEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw: raw.toString("base64url") }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) return (await response.json() as { id: string }).id;
    if (response.status === 401) { token = undefined; throw failure("Gmail API rejected the session", "EAUTH"); }
    // A 400 means this message can never be sent; the consumer treats SMTP 5xx as permanent.
    throw failure(`Gmail API send failed (HTTP ${response.status})`, "EGMAILAPI", response.status === 400 ? 550 : undefined);
  }

  return {
    name: "GmailApi",
    version: "1.0.0",
    verify: () => accessToken().then(() => true as const),
    send(mail, callback) {
      const envelope = mail.message.getEnvelope();
      mail.message.build((error, raw) => {
        if (error) { callback(error, undefined); return; }
        deliver(raw).then(
          id => callback(null, { messageId: id, envelope, accepted: envelope.to, rejected: [] }),
          (reason: Error) => callback(reason, undefined),
        );
      });
    },
    close() { token = undefined; },
  };
}
