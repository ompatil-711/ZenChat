"use client";
import { useSyncExternalStore } from "react";
import { SYSTEM_DARK, THEME_KEY } from "./theme-script";

export type Theme = "light" | "dark";

const listeners = new Set<() => void>();
function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch { return null; } // Storage can be blocked; the switch still works until reload.
}
function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) {
  const system = window.matchMedia(SYSTEM_DARK);
  const onSystem = () => { if (!savedTheme()) apply(system.matches ? "dark" : "light"); };
  const onStorage = (event: StorageEvent) => { if (event.key === THEME_KEY) apply(savedTheme() ?? (system.matches ? "dark" : "light")); };
  listeners.add(listener);
  system.addEventListener("change", onSystem);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    system.removeEventListener("change", onSystem);
    window.removeEventListener("storage", onStorage);
  };
}
const currentTheme = (): Theme => document.documentElement.dataset.theme === "dark" ? "dark" : "light";

export function useTheme() {
  const theme = useSyncExternalStore<Theme>(subscribe, currentTheme, () => "light");
  function toggleTheme() {
    const next = currentTheme() === "dark" ? "light" : "dark";
    try { localStorage.setItem(THEME_KEY, next); } catch { /* see savedTheme */ }
    apply(next);
  }
  return { theme, toggleTheme };
}
