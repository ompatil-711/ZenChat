// One-time local setup: approve sending in the browser, then store the refresh token in this package's ignored .env.
import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

const SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const ENV_FILE = ".env";

function openBrowser(url: string) {
  const [command, args] = process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]] as const
    : process.platform === "darwin" ? ["open", [url]] as const : ["xdg-open", [url]] as const;
  spawn(command, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
}

function withEnvValue(content: string, key: string, value: string) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  if (pattern.test(content)) return content.replace(pattern, () => line);
  return content + (content && !content.endsWith("\n") ? "\n" : "") + line + "\n";
}

async function waitForCode(clientId: string, account: string, state: string, challenge: string) {
  const server = createServer();
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const redirectUri = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const url = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: `openid email ${SEND_SCOPE}`,
    state, code_challenge: challenge, code_challenge_method: "S256",
    access_type: "offline", prompt: "consent", login_hint: account,
  });
  console.log(`Opening Google in your browser. Sign in with ${account} and allow sending email.\nIf it does not open, paste this address:\n${url}`);
  openBrowser(url);
  const timer = setTimeout(() => server.emit("error", new Error("Timed out after 5 minutes. Run the command again.")), 300000);
  try {
    const code = await new Promise<string>((resolve, reject) => {
      server.on("error", reject);
      server.on("request", (req, res) => {
        const query = new URL(req.url ?? "/", redirectUri).searchParams;
        if (query.get("state") !== state) { res.writeHead(404).end(); return; }
        const received = query.get("code");
        res.setHeader("Connection", "close");
        res.end(received ? "ZenChat is connected to Google. Close this tab and return to the terminal." : "Google access was not granted. Return to the terminal.");
        if (received) resolve(received); else reject(new Error("Google access was not granted."));
      });
    });
    return { code, redirectUri };
  } finally { clearTimeout(timer); server.close(); }
}

async function main() {
  const { GMAIL_CLIENT_ID: clientId, GMAIL_CLIENT_SECRET: clientSecret, GMAIL_USER: account } = process.env;
  if (!clientId || !clientSecret || !account) throw new Error("First set GMAIL_USER, GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in BackEnd/Mail/.env.");
  const verifier = randomBytes(48).toString("base64url");
  const { code, redirectUri } = await waitForCode(clientId, account, randomBytes(24).toString("base64url"),
    createHash("sha256").update(verifier).digest("base64url"));
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, code, code_verifier: verifier, redirect_uri: redirectUri, grant_type: "authorization_code" }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Google refused the connection (HTTP ${response.status}). Check the client ID and secret.`);
  const data = await response.json() as { refresh_token?: string; scope?: string; id_token?: string };
  if (!data.refresh_token || !data.scope?.split(" ").includes(SEND_SCOPE)) throw new Error("Permission to send email was not granted. Run again and tick the send-email box.");
  const claims = JSON.parse(Buffer.from(data.id_token?.split(".")[1] ?? "", "base64url").toString() || "{}") as { email?: string };
  if (claims.email?.toLowerCase() !== account.toLowerCase()) throw new Error("You signed in with a different account than GMAIL_USER. Run again and choose the right one.");
  writeFileSync(ENV_FILE, withEnvValue(readFileSync(ENV_FILE, "utf8"), "GMAIL_REFRESH_TOKEN", data.refresh_token));
  console.log("Done. GMAIL_REFRESH_TOKEN was saved in BackEnd/Mail/.env. Copy it to your host's environment settings; never commit or share it.");
}

main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : "Setup failed."); process.exitCode = 1; });
