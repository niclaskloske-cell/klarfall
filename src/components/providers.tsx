"use client";

import { MotionConfig } from "motion/react";
import { useEffect } from "react";
import { GlobalEffects } from "@/components/easter-eggs/global-effects";
import { NativeBridge } from "@/components/native/native-bridge";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAppState } from "@/lib/store/store";

function MotionPreferenceSync({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  const pref = state?.profile.preferences.motion ?? "system";
  useEffect(() => {
    const root = document.documentElement;
    if (pref === "reduce") root.dataset.motion = "reduce";
    else delete root.dataset.motion;
    try {
      localStorage.setItem("klarfall:motion", pref);
    } catch {
      /* noop */
    }
  }, [pref]);
  return <MotionConfig reducedMotion={pref === "reduce" ? "always" : "user"}>{children}</MotionConfig>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <MotionPreferenceSync>
        <TooltipProvider>
          {children}
          <GlobalEffects />
          <NativeBridge />
          <Toaster />
        </TooltipProvider>
      </MotionPreferenceSync>
    </ThemeProvider>
  );
}
