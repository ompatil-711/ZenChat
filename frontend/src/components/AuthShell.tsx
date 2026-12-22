import type { ReactNode } from "react";
import Link from "next/link";
import Logo, { LOGO_BOTTOM, LOGO_TOP } from "./Logo";
import ThemeToggle from "./ThemeToggle";

export default function AuthShell({ children }: { children: ReactNode }) {
  return <main className="auth-shell">
    <section className="auth-side" aria-label="ZenChat">
      {/* The logo at full size: each half is one person's side of a chat. */}
      <svg viewBox="0 0 64 64" aria-hidden="true" className="auth-mark">
        <g className="auth-half"><path d={LOGO_TOP} /><text x="11.500" y="12.700">Free this evening?</text></g>
        <g className="auth-half"><path d={LOGO_BOTTOM} /><text x="52.500" y="51.600" textAnchor="end">Yes! Same café?</text></g>
      </svg>
      <p className="auth-slogan"><span>Your people.</span> <span>Your peace.</span></p>
    </section>
    <section className="auth-main">
      <header className="auth-top">
        <Link href="/login" className="auth-brand"><Logo size={34} />ZenChat</Link>
        <ThemeToggle />
      </header>
      <div className="auth-panel">{children}</div>
      <footer className="auth-foot"><Link href="/privacy" className="text-button">Privacy policy</Link></footer>
    </section>
  </main>;
}
