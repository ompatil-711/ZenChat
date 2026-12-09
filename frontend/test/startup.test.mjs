import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";

test("production startup renders login immediately and routes without backend requests", { timeout: 45000 }, async () => {
  const reservation = createServer();
  await new Promise(resolve => reservation.listen(0, "127.0.0.1", resolve));
  const { port } = reservation.address();
  await new Promise(resolve => reservation.close(resolve));

  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: new URL("../", import.meta.url), windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NEXT_PUBLIC_USER_BACKEND_URL: "https://users.example.com", NEXT_PUBLIC_CHAT_BACKEND_URL: "https://chat.example.com" },
  });

  try {
    await new Promise((resolve, reject) => {
      let output = "";
      const timer = setTimeout(() => reject(new Error("Production server did not become ready.")), 20000);
      server.once("error", error => { clearTimeout(timer); reject(error); });
      server.once("exit", code => { clearTimeout(timer); reject(new Error(`Production server exited with code ${code}.`)); });
      const collect = chunk => {
        output += chunk.toString();
        if (output.includes("Ready in")) { clearTimeout(timer); resolve(); }
      };
      server.stdout.on("data", collect);
      server.stderr.on("data", collect);
    });

    const base = `http://127.0.0.1:${port}`;
    const guest = await fetch(base, { redirect: "manual", signal: AbortSignal.timeout(5000) });
    assert.equal(guest.status, 307);
    assert.equal(new URL(guest.headers.get("location"), base).pathname, "/login");

    const returning = await fetch(base, { redirect: "manual", headers: { Cookie: "token=route-selection-only" }, signal: AbortSignal.timeout(5000) });
    assert.equal(new URL(returning.headers.get("location"), base).pathname, "/chat");

    const login = await fetch(`${base}/login`, { signal: AbortSignal.timeout(5000) });
    assert.equal(login.status, 200);
    const html = await login.text();
    assert.match(html, /Welcome To ZenChat/);
    assert.match(html, /type="email"/);
    assert.match(html, /Send Verification Code/);
    const stylesheet = html.match(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/)?.[1];
    assert.ok(stylesheet, "Login must include its production stylesheet.");
    const css = await (await fetch(new URL(stylesheet, base), { signal: AbortSignal.timeout(5000) })).text();
    assert.match(css, /\.auth-shell\s*\{/);
    assert.match(css, /\.flex\s*\{/);
  } finally {
    if (server.pid && server.exitCode === null) {
      if (process.platform === "win32") {
        spawnSync("taskkill", ["/PID", String(server.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
      } else server.kill("SIGTERM");
    }
  }
});
