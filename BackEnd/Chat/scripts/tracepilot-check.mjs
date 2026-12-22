import "dotenv/config";
import TracePilot from "tracepilot-node";

const apiKey = process.env.TRACEPILOT_KEY;
const endpoint = process.env.TRACEPILOT_URL;
if (!apiKey || !endpoint) {
  console.error("Set TRACEPILOT_URL and TRACEPILOT_KEY in BackEnd/Chat/.env first.");
  process.exit(1);
}

const client = TracePilot.init({ apiKey, endpoint, service: "zenchat-chat", environment: "development" });
TracePilot.captureException(new Error("ZenChat connection check: deliberately triggered test error"), {
  tags: { stage: "connection-check" },
});
const delivered = await TracePilot.close(15000);
const stats = client.getStats();
console.log(delivered && stats.sent > 0
  ? `Sent ${stats.sent} test event to TracePilot. Open the ZenChat project's Issues tab.`
  : `Not delivered (sent ${stats.sent}, dropped ${stats.dropped}). Check the URL, the key, and that the TracePilot API is running.`);
process.exitCode = delivered && stats.sent > 0 ? 0 : 1;
