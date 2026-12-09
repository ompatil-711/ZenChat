import { spawn, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const services = [
  ["User", "BackEnd/User"],
  ["Chat", "BackEnd/Chat"],
  ["Mail", "BackEnd/Mail"],
  ["frontend", "frontend"],
];
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const dryRun = process.argv.includes("--dry-run");

function command(args, cwd, options = {}) {
  // Windows needs a shell to launch npm.cmd. The arguments here are fixed strings.
  return spawn(npm, args, {
    cwd: join(root, cwd),
    shell: process.platform === "win32",
    stdio: options.stdio ?? "inherit",
  });
}

if (dryRun) {
  console.log("BackEnd/database: npm run build");
  for (const [name] of services) {
    console.log(`${name}: npm run dev --ignore-scripts`);
  }
  process.exit(0);
}

console.log("Building shared database package...");
const build = spawnSync(npm, ["run", "build"], {
  cwd: join(root, "BackEnd/database"),
  shell: process.platform === "win32",
  stdio: "inherit",
});
if (build.error) {
  console.error(build.error.message);
  process.exit(1);
}
if (build.status !== 0) process.exit(build.status ?? 1);

const children = services.map(([name, cwd]) => {
  const child = command(["run", "dev", "--ignore-scripts"], cwd, {
    stdio: ["inherit", "pipe", "pipe"],
  });
  for (const [stream, output] of [
    [child.stdout, process.stdout],
    [child.stderr, process.stderr],
  ]) {
    let pending = "";
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => {
      pending += chunk;
      const lines = pending.split(/\r?\n/);
      pending = lines.pop();
      for (const line of lines) output.write(`[${name}] ${line}\n`);
    });
    stream.on("end", () => {
      if (pending) output.write(`[${name}] ${pending}\n`);
    });
  }
  child.on("error", (error) => console.error(`[${name}] ${error.message}`));
  child.on("exit", (code, signal) => {
    if (!stopping) console.log(`[${name}] exited (${signal ?? code})`);
  });
  return child;
});

let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.pid || child.exitCode !== null) continue;
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
      });
    } else {
      child.kill("SIGTERM");
    }
  }
  process.exit(0);
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
console.log("All services started. Press Ctrl+C to stop them.");
