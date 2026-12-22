import test from "node:test";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import { createGmailApiTransport, gmailApiCredentials } from "../dist/config/gmail-api.js";

const credentials = { clientId: "id", clientSecret: "secret", refreshToken: "refresh" };
const mail = { from: { name: "ZenChat Support", address: "sender@example.invalid" }, to: "recipient@example.invalid", subject: "OTP", text: "test fixture" };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });

function setup(context, { token = () => json({ access_token: "access", expires_in: 3600 }), send = () => json({ id: "gmail-id" }) } = {}) {
  const calls = { token: 0, send: [] };
  context.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === "https://oauth2.googleapis.com/token") { calls.token++; return token(); }
    assert.equal(url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    calls.send.push(options);
    return send();
  });
  return { calls, transporter: nodemailer.createTransport(createGmailApiTransport(credentials)) };
}

test("Gmail API is used only when a refresh token is configured", () => {
  assert.equal(gmailApiCredentials({}), undefined);
  assert.equal(gmailApiCredentials({ GMAIL_CLIENT_ID: "id", GMAIL_CLIENT_SECRET: "secret" }), undefined);
  assert.throws(() => gmailApiCredentials({ GMAIL_REFRESH_TOKEN: "refresh" }));
  assert.deepEqual(gmailApiCredentials({ GMAIL_CLIENT_ID: "id", GMAIL_CLIENT_SECRET: "secret", GMAIL_REFRESH_TOKEN: "refresh" }), credentials);
});

test("Gmail API sends the message with the ZenChat name and reuses its session", async context => {
  const { calls, transporter } = setup(context);
  assert.equal(await transporter.verify(), true);
  assert.equal(calls.send.length, 0);
  const info = await transporter.sendMail(mail);
  await transporter.sendMail(mail);
  assert.deepEqual(info.accepted, ["recipient@example.invalid"]);
  assert.equal(calls.token, 1);
  assert.equal(calls.send[0].headers.Authorization, "Bearer access");
  const raw = Buffer.from(JSON.parse(calls.send[0].body).raw, "base64url").toString();
  assert.match(raw, /^From: ZenChat Support <sender@example\.invalid>$/m);
  assert.match(raw, /^To: recipient@example\.invalid$/m);
  assert.match(raw, /test fixture/);
});

test("Gmail API failures separate sign-in, temporary, and permanent problems", async context => {
  await context.test("revoked access", async inner => {
    const { transporter } = setup(inner, { token: () => json({ error: "invalid_grant" }, 400) });
    await assert.rejects(transporter.verify(), { code: "EAUTH" });
  });
  await context.test("temporary outage is retried", async inner => {
    const { transporter } = setup(inner, { send: () => json({}, 503) });
    await assert.rejects(transporter.sendMail(mail), error => error.code === "EGMAILAPI" && error.responseCode === undefined);
  });
  await context.test("rejected message is permanent", async inner => {
    const { transporter } = setup(inner, { send: () => json({}, 400) });
    await assert.rejects(transporter.sendMail(mail), { responseCode: 550 });
  });
  await context.test("expired session is refreshed on the next attempt", async inner => {
    const { calls, transporter } = setup(inner, { send: () => json({}, 401) });
    await assert.rejects(transporter.sendMail(mail), { code: "EAUTH" });
    await assert.rejects(transporter.sendMail(mail), { code: "EAUTH" });
    assert.equal(calls.token, 2);
  });
});
