"use client";

import { useSyncExternalStore } from "react";
import type { AppState } from "@/types/domain";
import { createSeedState, STATE_VERSION } from "./seed";

/**
 * Persistenz-Schnittstelle. Im Demo-Modus liegt alles ausschließlich im
 * localStorage des Browsers – es verlassen keine Daten das Gerät.
 * Für den Produktivbetrieb wird ein Supabase-Adapter mit derselben
 * Schnittstelle eingesetzt (siehe README → „Backend anbinden“).
 */
export interface StorageAdapter {
  load(): AppState | null;
  save(state: AppState): void;
  clear(): void;
}

const STORAGE_KEY = "klarfall:state";

const localAdapter: StorageAdapter = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version !== STATE_VERSION) return null;
      return parsed;
    } catch {
      return null;
    }
  },
  save(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Speicher voll oder privat – App funktioniert weiter im Arbeitsspeicher.
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* noop */
    }
  },
};

let adapter: StorageAdapter = localAdapter;
let state: AppState | null = null;
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function ensure(): AppState {
  if (!state) {
    state = adapter.load() ?? createSeedState();
  }
  return state;
}

function emit() {
  for (const listener of listeners) listener();
}

function scheduleSave() {
  if (frozen) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => state && adapter.save(state), 120);
}

export function getState(): AppState {
  return ensure();
}

export function setState(updater: (current: AppState) => AppState) {
  state = updater(ensure());
  emit();
  scheduleSave();
}

export function replaceState(next: AppState) {
  state = next;
  adapter.save(next);
  emit();
}

/** Gibt es auf diesem Gerät bereits gespeicherte Daten? */
export function hasPersistedState(): boolean {
  return typeof window !== "undefined" && adapter.load() !== null;
}

export function resetState() {
  adapter.clear();
  state = createSeedState();
  adapter.save(state);
  emit();
}

let frozen = false;

/**
 * Konto löschen: gespeicherten Zustand entfernen und weitere Speicherungen
 * unterbinden, bis die Seite neu geladen ist.
 */
export function wipePersistedState() {
  frozen = true;
  clearTimeout(saveTimer);
  adapter.clear();
}

export function setStorageAdapter(next: StorageAdapter) {
  adapter = next;
  state = null;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      state = adapter.load() ?? state;
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Liefert `null` beim Server-Rendering und während der Hydration, danach den
 * Zustand. Komponenten zeigen bei `null` ihren Skeleton-Ladezustand.
 */
export function useAppState(): AppState | null {
  return useSyncExternalStore(subscribe, ensure, () => null);
}
