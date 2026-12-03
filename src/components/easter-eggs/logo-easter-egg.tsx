"use client";

import { motion, useAnimationControls } from "motion/react";
import Link from "next/link";
import { useRef } from "react";
import { toast } from "sonner";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { registerLogoClick, unlockBadge } from "@/lib/store/actions";

/**
 * Easter Egg #1: Fünf schnelle Klicks auf das Logo lassen die Bildmarke
 * einmal elegant rotieren und das Schild aufleuchten.
 */
export function LogoEasterEgg({ href = "/uebersicht" }: { href?: string }) {
  const clicks = useRef<number[]>([]);
  const controls = useAnimationControls();
  const glow = useAnimationControls();

  const onClick = (event: React.MouseEvent) => {
    const now = Date.now();
    clicks.current = [...clicks.current.filter((t) => now - t < 2000), now];
    registerLogoClick();
    if (clicks.current.length >= 5) {
      event.preventDefault();
      clicks.current = [];
      controls.start({
        rotateY: [0, 360],
        scale: [1, 1.15, 1],
        transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
      });
      glow.start({ opacity: [0, 1, 0], scale: [0.6, 1.8, 2.2], transition: { duration: 1.1 } });
      toast("Alles klar.", { description: "Du hast den Klarheits-Knopf gefunden. Er tut nichts – außer gut aussehen." });
      unlockBadge("logo-liebhaber");
    }
  };

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label="KLARFALL – zur Übersicht"
      className="group inline-flex items-center gap-2.5 rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      style={{ perspective: 400 }}
    >
      <span className="relative grid place-items-center">
        <motion.span
          aria-hidden
          animate={glow}
          initial={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 rounded-full bg-brand/40 blur-md"
        />
        <motion.span animate={controls} className="relative block" style={{ transformStyle: "preserve-3d" }}>
          <LogoMark className="size-8 transition-transform duration-300 group-hover:scale-105" />
        </motion.span>
      </span>
      <Wordmark />
    </Link>
  );
}
