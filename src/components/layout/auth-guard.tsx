"use client";

import { motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { LogoMark } from "@/components/brand/logo";
import { useSession } from "@/lib/session";

/**
 * Clientseitiger Zugangsschutz (funktioniert im Web und im App-WebView).
 * Bis die Sitzung bekannt ist, erscheint ein Splash wie beim App-Start.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (session === false) router.replace(`/login/?weiter=${encodeURIComponent(pathname)}`);
  }, [session, router, pathname]);

  if (session !== true) return <Splash />;
  return <>{children}</>;
}

export function Splash() {
  return (
    <div className="fixed inset-0 grid place-items-center bg-background" role="status" aria-label="KLARFALL wird geladen">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center gap-4"
      >
        <LogoMark className="size-14 animate-pulse" />
        <span className="text-sm font-bold tracking-[0.12em]">KLARFALL</span>
      </motion.div>
    </div>
  );
}
