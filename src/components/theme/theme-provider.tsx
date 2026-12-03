"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { ThemePreference } from "@/types/domain";

const STORAGE_KEY = "klarfall:theme";

/** Inline-Skript: setzt das Theme vor dem ersten Paint (kein Aufblitzen). */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}')||'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);var e=document.documentElement;if(d){e.classList.add('dark')}e.style.colorScheme=d?'dark':'light';if(localStorage.getItem('klarfall:motion')==='reduce'){e.dataset.motion='reduce'}}catch(_){}})();`;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    mq.removeEventListener("change", listener);
  };
}

function readTheme(): ThemePreference {
  try {
    return (localStorage.getItem(STORAGE_KEY) as ThemePreference) || "system";
  } catch {
    return "system";
  }
}

function systemPrefersDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolve(theme: ThemePreference): "light" | "dark" {
  if (theme === "system") return systemPrefersDark() ? "dark" : "light";
  return theme;
}

function applyToDocument(resolved: "light" | "dark") {
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
}

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: "light" | "dark";
  /** origin: Klickposition für die kreisförmige Enthüllung */
  setTheme: (theme: ThemePreference, origin?: { x: number; y: number }) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system" as ThemePreference);
  const resolvedTheme = useSyncExternalStore(
    subscribe,
    () => resolve(readTheme()),
    () => "light" as const,
  );

  // Systemwechsel live übernehmen
  useEffect(() => {
    applyToDocument(resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = useCallback((next: ThemePreference, origin?: { x: number; y: number }) => {
    const nextResolved = resolve(next);
    const commit = () => {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* noop */
      }
      applyToDocument(nextResolved);
      emit();
    };

    const root = document.documentElement;
    const reduce =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches || root.dataset.motion === "reduce";
    const changesLook = nextResolved !== (root.classList.contains("dark") ? "dark" : "light");

    if (!origin || reduce || !changesLook || typeof document.startViewTransition !== "function") {
      commit();
      return;
    }

    const radius = Math.hypot(
      Math.max(origin.x, window.innerWidth - origin.x),
      Math.max(origin.y, window.innerHeight - origin.y),
    );
    root.style.setProperty("--reveal-x", `${origin.x}px`);
    root.style.setProperty("--reveal-y", `${origin.y}px`);
    root.style.setProperty("--reveal-r", `${radius}px`);
    root.classList.add("theme-transition");
    const transition = document.startViewTransition(() => flushSync(commit));
    transition.finished.finally(() => root.classList.remove("theme-transition"));
  }, []);

  const value = useMemo(() => ({ theme, resolvedTheme, setTheme }), [theme, resolvedTheme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme muss innerhalb von <ThemeProvider> verwendet werden.");
  return ctx;
}
