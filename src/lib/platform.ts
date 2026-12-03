/**
 * Plattformerkennung ohne Abhängigkeit: Capacitor injiziert `window.Capacitor`
 * in der nativen App. Im Browser ist es nicht vorhanden.
 */
import { useSyncExternalStore } from "react";

export type Platform = "web" | "ios" | "android";

interface CapacitorGlobal {
  getPlatform?: () => string;
  isNativePlatform?: () => boolean;
}

export function getPlatform(): Platform {
  if (typeof window === "undefined") return "web";
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  const p = cap?.getPlatform?.();
  return p === "ios" || p === "android" ? p : "web";
}

export const isNativeApp = () => getPlatform() !== "web";

const noSubscribe = () => () => undefined;

/** Hydration-sicher: auf dem Server und beim ersten Rendern immer „web“. */
export function useIsNativeApp(): boolean {
  return useSyncExternalStore(noSubscribe, isNativeApp, () => false);
}
