import type { ReactNode } from "react";
import Link from "next/link";
import Stones from "./Stones";

export default function AuthShell({ children }: { children: ReactNode }) {
  return <main className="auth-shell">
    <section className="auth-side" aria-label="About ZenChat">
      <Stones size={190} tone="light" settle />
      <p>Only people you accept can message you.</p>
    </section>
    <section className="auth-main">
      <Link href="/login" className="auth-brand"><Stones size={32} />ZenChat</Link>
      <div className="auth-panel">{children}</div>
      <footer className="auth-foot"><Link href="/privacy" className="text-button">Privacy policy</Link></footer>
    </section>
  </main>;
}
