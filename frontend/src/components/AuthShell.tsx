import type { ReactNode } from "react";
import Link from "next/link";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

export default function AuthShell({ children }: { children: ReactNode }) {
  return <main className="auth-shell">
    <div className="auth-theme"><ThemeToggle /></div>
    <Link href="/login" className="auth-brand"><Logo size={44} animate />ZenChat</Link>
    <div className="auth-panel">{children}</div>
    <footer className="auth-foot">
      <p>Only people you accept can message you.</p>
      <Link href="/privacy" className="text-button">Privacy policy</Link>
    </footer>
  </main>;
}
