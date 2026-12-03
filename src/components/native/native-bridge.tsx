"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useTheme } from "@/components/theme/theme-provider";
import { getPlatform, isNativeApp } from "@/lib/platform";

/**
 * Verbindet die Web-Oberfläche mit der nativen Hülle (Capacitor):
 * Startbild ausblenden, Statusleiste passend zum Hintergrund färben.
 * Plugins werden nur in der App geladen – im Browser passiert nichts.
 */
export function NativeBridge() {
  const { resolvedTheme } = useTheme();
  const pathname = usePathname();

  useEffect(() => {
    if (!isNativeApp()) return;
    document.documentElement.classList.add("native", `native-${getPlatform()}`);
    import("@capacitor/splash-screen").then(({ SplashScreen }) => SplashScreen.hide({ fadeOutDuration: 250 })).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!isNativeApp()) return;
    // Der Willkommensscreen hat oben eine dunkle Markenfläche – dort immer helle Schrift.
    const darkChrome = resolvedTheme === "dark" || pathname === "/";
    import("@capacitor/status-bar")
      .then(({ StatusBar, Style }) => StatusBar.setStyle({ style: darkChrome ? Style.Dark : Style.Light }))
      .catch(() => undefined);
  }, [resolvedTheme, pathname]);

  return null;
}
