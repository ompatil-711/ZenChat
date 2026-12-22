import TracePilot from "tracepilot-node";
import type { ErrorRequestHandler } from "express";

const apiKey = process.env.TRACEPILOT_KEY;
const endpoint = process.env.TRACEPILOT_URL;

export const tracepilotEnabled = Boolean(apiKey && endpoint);

TracePilot.init({
  endpoint: endpoint ?? "http://localhost:4000",
  service: "zenchat-user",
  environment: process.env.NODE_ENV ?? "development",
  enabled: tracepilotEnabled,
  ...(apiKey ? { apiKey } : {}),
});

function isClientError(error: unknown): boolean {
  const item = error as { status?: unknown; statusCode?: unknown; name?: unknown };
  const status = typeof item?.status === "number" ? item.status : item?.statusCode;
  if (typeof status === "number") return status < 500;
  return item?.name === "MulterError";
}

const capture = TracePilot.errorHandler();

export const reportServerErrors: ErrorRequestHandler = (error, req, res, next) => {
  if (isClientError(error)) {
    next(error);
    return;
  }
  capture(error, req, res, next);
};

export function reportError(error: unknown, stage: string): void {
  TracePilot.captureException(error, { tags: { stage } });
}

export function flushTracePilot(timeoutMs = 2000): Promise<boolean> {
  return TracePilot.flush(timeoutMs);
}
