"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";

export default function ThemeToggle({ variant = "icon" }: { variant?: "icon" | "nav" | "button" }) {
  const { theme, toggleTheme } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const Icon = next === "dark" ? Moon : Sun;
  const label = next === "dark" ? "Dark theme" : "Light theme";
  if (variant === "nav") return <button type="button" className="nav-item nav-theme" aria-label={"Switch to " + next + " theme"} onClick={toggleTheme}>
    <Icon size={22} strokeWidth={1.8} aria-hidden="true" /><span className="nav-label" aria-hidden="true">{label}</span>
  </button>;
  if (variant === "button") return <button type="button" className="button small" onClick={toggleTheme}><Icon size={16} aria-hidden="true" />Switch to {next}</button>;
  return <button type="button" className="icon-button" aria-label={"Switch to " + next + " theme"} title={label} onClick={toggleTheme}><Icon size={20} aria-hidden="true" /></button>;
}
