import TracePilot from "tracepilot-node";

const apiKey = process.env.TRACEPILOT_KEY;
const endpoint = process.env.TRACEPILOT_URL;

export const tracepilotEnabled = Boolean(apiKey && endpoint);

TracePilot.init({
  endpoint: endpoint ?? "http://localhost:4000",
  service: "zenchat-mail",
  environment: process.env.NODE_ENV ?? "development",
  enabled: tracepilotEnabled,
  ...(apiKey ? { apiKey } : {}),
});

export function reportError(error: unknown, stage: string): void {
  TracePilot.captureException(error, { tags: { stage } });
}

export function flushTracePilot(timeoutMs = 2000): Promise<boolean> {
  return TracePilot.flush(timeoutMs);
}
