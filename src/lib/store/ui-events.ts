"use client";

import type { BadgeId } from "@/types/domain";
import type { LimitKey } from "@/lib/permissions";

/** Kleiner Event-Bus für globale UI-Effekte (Konfetti, Badges, Upgrade-Dialog). */
export type UiEvent =
  | { type: "confetti"; origin?: { x: number; y: number } }
  | { type: "badge"; id: BadgeId }
  | { type: "limit"; key: LimitKey; reason: string }
  | { type: "command-menu" };

type Listener = (event: UiEvent) => void;
const listeners = new Set<Listener>();

export function emitUiEvent(event: UiEvent) {
  for (const listener of listeners) listener(event);
}

export function onUiEvent(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
