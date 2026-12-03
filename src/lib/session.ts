"use client";

import { useSyncExternalStore } from "react";

/**
 * Demo-Sitzung im localStorage (funktioniert identisch im Browser und im
 * nativen App-WebView). Im Produktivbetrieb übernimmt Supabase Auth –
 * supabase-js speichert die Sitzung ebenfalls clientseitig und erneuert
 * Tokens automatisch. Geschützt werden die Daten dann serverseitig per
 * Row Level Security (siehe supabase/migrations).
 */
const KEY = "klarfall:session";
const listeners = new Set<() => void>();

export function startDemoSession(email = "alex@beispiel.de") {
  localStorage.setItem(KEY, JSON.stringify({ email, since: new Date().toISOString() }));
  listeners.forEach((l) => l());
}

export function endDemoSession() {
  localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

function hasSession() {
  try {
    return Boolean(localStorage.getItem(KEY));
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** null = noch unbekannt (Server/Hydration), danach true/false */
export function useSession(): boolean | null {
  return useSyncExternalStore(subscribe, hasSession, () => null);
}
