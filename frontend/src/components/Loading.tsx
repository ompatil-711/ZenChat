import Stones from "./Stones";

export default function Loading() {
  return <div className="flex flex-col items-center justify-center gap-4 min-h-screen" role="status">
    <Stones size={64} settle />
    <p className="text-sm" style={{ color: "var(--muted)" }}>Opening ZenChat…</p>
  </div>;
}
