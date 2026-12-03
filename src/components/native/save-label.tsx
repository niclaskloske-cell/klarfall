"use client";

import { Download, Share } from "lucide-react";
import { useIsNativeApp } from "@/lib/platform";

/** Beschriftung für Speichern-Buttons: im Browser „Download“, in der App das Teilen-Menü. */
export function SaveLabel({ children, native = "Teilen" }: { children: React.ReactNode; native?: string }) {
  const isNative = useIsNativeApp();
  return isNative ? (
    <>
      <Share /> {native}
    </>
  ) : (
    <>
      <Download /> {children}
    </>
  );
}
