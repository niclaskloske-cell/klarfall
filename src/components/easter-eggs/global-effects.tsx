"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LogoMark } from "@/components/brand/logo";
import { BADGES } from "@/config/badges";
import { unlockBadge } from "@/lib/store/actions";
import { onUiEvent } from "@/lib/store/ui-events";
import { fireConfetti } from "./confetti";

const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
const SECRET_WORD = "blueprint";

function prefersReducedMotion() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "reduce"
  );
}

/**
 * Bündelt die globalen Easter Eggs. Keines davon greift in die Bedienung
 * ein: Eingaben in Formularfeldern werden ignoriert, alles ist rein visuell.
 */
export function GlobalEffects() {
  const [konami, setKonami] = useState(false);

  // #3 Entwickler-Gruß in der Konsole (einmal pro Sitzung)
  useEffect(() => {
    if (sessionStorage.getItem("klarfall:greeted")) return;
    sessionStorage.setItem("klarfall:greeted", "1");
    const k = [
      "  ██╗  ██╗",
      "  ██║ ██╔╝",
      "  █████╔╝ ",
      "  ██╔═██╗ ",
      "  ██║  ██╗",
      "  ╚═╝  ╚═╝",
    ].join("\n");
    console.log(`%c${k}`, "color:#496BFF;font-weight:700;line-height:1.1");
    console.log(
      "%cHallo, neugierige:r Entwickler:in!%c\nSchön, dass du unter die Haube schaust. KLARFALL ist mit Sorgfalt gebaut – barrierearm, datenschutzfreundlich und ohne Dark Patterns.\nKleiner Tipp: Es gibt mehr zu entdecken, als man auf den ersten Blick sieht. ↑↑↓↓←→←→BA",
      "font:600 14px/1.6 system-ui;color:#14213D;background:#EEF1FF;padding:4px 8px;border-radius:6px",
      "font:13px/1.6 system-ui;color:#5E6678",
    );
  }, []);

  // Tageszeit-Badges (#9)
  useEffect(() => {
    const h = new Date().getHours();
    const t = setTimeout(() => {
      if (h >= 0 && h < 4) unlockBadge("nachteule");
      else if (h >= 4 && h < 7) unlockBadge("fruehaufsteher");
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  // #2 Konami-Code und #4 Blueprint-Modus
  useEffect(() => {
    let seq: string[] = [];
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=true]")) return;
      const key = e.key.toLowerCase();

      seq = [...seq, key].slice(-KONAMI.length);
      if (seq.join() === KONAMI.join()) {
        seq = [];
        setKonami(true);
        unlockBadge("konami");
        setTimeout(() => setKonami(false), 2600);
      }

      if (key.length === 1) {
        typed = (typed + key).slice(-SECRET_WORD.length);
        if (typed === SECRET_WORD) {
          typed = "";
          const root = document.documentElement;
          const on = root.dataset.secret === "blueprint";
          if (on) {
            delete root.dataset.secret;
            toast("Blueprint-Modus beendet", { description: "Zurück zur Reinzeichnung." });
          } else {
            root.dataset.secret = "blueprint";
            unlockBadge("blaupause");
            toast("Blueprint-Modus aktiviert", { description: "So sieht KLARFALL auf dem Reißbrett aus. Tippe erneut „blueprint“ zum Beenden." });
          }
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // #5 Konfetti und #9 Badge-Toasts
  const router = useRouter();
  useEffect(
    () =>
      onUiEvent((event) => {
        if (event.type === "confetti") {
          if (prefersReducedMotion()) return;
          fireConfetti(event.origin);
        }
        if (event.type === "badge") {
          const badge = BADGES[event.id];
          toast(`Abzeichen freigeschaltet: ${badge.title}`, {
            description: badge.description,
            icon: <badge.icon className="size-4 text-brand-strong" />,
            action: { label: "Ansehen", onClick: () => router.push("/einstellungen/profil/#abzeichen") },
          });
        }
      }),
    [router],
  );

  return (
    <AnimatePresence>
      {konami && (
        <motion.div
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-0 z-[90] grid place-items-center"
        >
          <motion.div
            initial={{ scale: 0, opacity: 0.9 }}
            animate={{ scale: 3, opacity: 0 }}
            transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute size-[40vmax] rounded-full bg-[radial-gradient(circle,rgb(73_107_255/0.45),rgb(56_214_255/0.15)_45%,transparent_70%)]"
          />
          <motion.div
            initial={{ scale: 0.6, opacity: 0, rotate: -12 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 1.2, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="flex flex-col items-center gap-4 rounded-3xl border border-border bg-popover/90 px-10 py-8 shadow-lg backdrop-blur-xl"
          >
            <LogoMark className="size-16" />
            <p className="font-mono text-xs tracking-[0.3em] text-muted-foreground">↑↑↓↓←→←→BA</p>
            <p className="text-lg font-semibold tracking-tight">Alle Rechte gesichert.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
