import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, MessageCircleMore } from "lucide-react";

export default function AuthShell({ children }: { children: ReactNode }) {
  return <main className="auth-shell">
    <section className="auth-story" aria-label="About ZenChat">
      <header className="auth-header">
        <Link href="/login" className="auth-brand" aria-label="ZenChat home">
          <span className="auth-brand-mark"><MessageCircleMore size={18} strokeWidth={2} aria-hidden="true" /></span>
          <span>zenchat<span className="auth-brand-dot">.</span></span>
        </Link>
      </header>
      <div className="auth-story-body">
        <span className="auth-kicker">Your space to connect</span>
        <h2>Good conversations, <span>all in one place.</span></h2>
        <p>Keep up with the people who matter, without anything getting in the way.</p>
      </div>
      <div className="auth-preview" aria-hidden="true">
        <div className="auth-preview-top"><span>Messages</span><ArrowUpRight size={17} /></div>
        <div className="auth-preview-person"><span className="auth-preview-avatar">OP</span><span><strong>Om Patil</strong><small>Online now</small></span></div>
        <div className="auth-preview-chat">
          <span>I&apos;m at the café. Did you find it?</span>
          <span className="auth-preview-reply">Almost there, Om. Save me a seat.</span>
        </div>
      </div>
    </section>
    <section className="auth-right">
      <div className="auth-panel" aria-label="Sign in">{children}</div>
      <footer className="auth-footer">Private conversations, in real time. <Link href="/privacy" className="underline">Privacy policy</Link></footer>
    </section>
  </main>;
}
