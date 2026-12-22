import Logo from "./Logo";

export default function Loading() {
  return <div className="flex flex-col items-center justify-center gap-4 min-h-screen" role="status">
    <Logo size={64} animate />
    <p className="text-sm" style={{ color: "var(--muted)" }}>Opening ZenChat…</p>
  </div>;
}
