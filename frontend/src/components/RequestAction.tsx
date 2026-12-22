import type { ChatRequest } from "@/types/chat";
import { useState } from "react";

interface RequestActionProps {
  name: string;
  request?: ChatRequest;
  onSend: () => Promise<void>;
  onAnswer: (request: ChatRequest, answer: "accept" | "decline") => Promise<void>;
}

export default function RequestAction({ name, request, onSend, onAnswer }: RequestActionProps) {
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try { await action(); } finally { setBusy(false); }
  }

  if (request?.direction === "incoming") return <span className="row-answer">
    <button type="button" className="button primary small" disabled={busy} aria-label={"Accept request from " + name} onClick={() => void run(() => onAnswer(request, "accept"))}>Accept</button>
    <button type="button" className="button small" disabled={busy} aria-label={"Decline request from " + name} onClick={() => void run(() => onAnswer(request, "decline"))}>Decline</button>
  </span>;
  if (request) return <span className="row-state">{request.status === "pending" ? "Request sent" : "Declined"}</span>;
  return <button type="button" className="button small" disabled={busy} aria-label={"Send request to " + name} onClick={() => void run(onSend)}>{busy ? "Sending…" : "Send request"}</button>;
}
