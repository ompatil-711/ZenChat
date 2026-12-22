import type { ChatRequest } from "@/types/chat";
import { Check, Loader2, UserPlus, X } from "lucide-react";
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

  if (request?.direction === "incoming") return <span className="flex gap-2">
    <button type="button" className="icon-button accent !w-9 !h-9 !rounded-xl" disabled={busy} aria-label={"Accept request from " + name} title="Accept" onClick={() => void run(() => onAnswer(request, "accept"))}><Check size={16} /></button>
    <button type="button" className="icon-button !w-9 !h-9 !rounded-xl" disabled={busy} aria-label={"Decline request from " + name} title="Decline" onClick={() => void run(() => onAnswer(request, "decline"))}><X size={16} /></button>
  </span>;
  if (request) return <span className="request-state">{request.status === "pending" ? "Requested" : "Declined"}</span>;
  return <button type="button" className="request-button" disabled={busy} aria-label={"Send request to " + name} onClick={() => void run(onSend)}>
    {busy ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />} Request
  </button>;
}
