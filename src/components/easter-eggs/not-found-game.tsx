"use client";

import { FileText, Inbox, Play, RotateCcw, Trophy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/session";
import { unlockBadge } from "@/lib/store/actions";
import { cn } from "@/lib/utils";

const DURATION = 20_000;
const GOAL = 10;
const BEST_KEY = "klarfall:404-best";
/** Uhr als Modulfunktion – wird nur in Event-Handlern und Intervallen gelesen. */
const clock = () => Date.now();
const lifetime = (score: number) => Math.max(600, 1150 - score * 40);

function pickCell(prev: number) {
  let n = prev;
  while (n === prev) n = Math.floor(Math.random() * 9);
  return n;
}

/**
 * Easter Egg #10 „Zettelchaos“: Auf der 404-Seite fliegen Zettel herum –
 * tippe sie an, um sie abzulegen. Ab 10 Punkten gibt es das Abzeichen
 * „Spielkind“. Bedienbar per Tippen, Maus, Tab/Enter oder Zifferntasten 1–9.
 * Startet nur auf Wunsch; ohne Fehlversuch-Strafe.
 */
export function NotFoundGame() {
  const session = useSession();
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [score, setScore] = useState(0);
  const [cell, setCell] = useState(-1);
  const [left, setLeft] = useState(DURATION);
  const [best, setBest] = useState(0);
  const game = useRef({ end: 0, until: 0, score: 0, cell: -1 });

  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => {
      const now = clock();
      const g = game.current;
      if (now >= g.end) {
        clearInterval(id);
        let previous = 0;
        try {
          previous = Number(localStorage.getItem(BEST_KEY) ?? 0);
          if (g.score > previous) localStorage.setItem(BEST_KEY, String(g.score));
        } catch {
          /* noop */
        }
        g.cell = -1;
        setCell(-1);
        setLeft(0);
        setBest(Math.max(previous, g.score));
        setPhase("done");
        return;
      }
      setLeft(g.end - now);
      if (now >= g.until) {
        g.cell = pickCell(g.cell);
        g.until = now + lifetime(g.score);
        setCell(g.cell);
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase]);

  const start = () => {
    const now = clock();
    const first = pickCell(-1);
    game.current = { end: now + DURATION, until: now + lifetime(0), score: 0, cell: first };
    setScore(0);
    setCell(first);
    setLeft(DURATION);
    setPhase("running");
  };

  const hit = (i: number) => {
    const g = game.current;
    if (phase !== "running" || i !== g.cell) return;
    g.score += 1;
    setScore(g.score);
    if (g.score === GOAL && session) unlockBadge("spielkind");
    g.cell = pickCell(i);
    g.until = clock() + lifetime(g.score);
    setCell(g.cell);
  };

  const seconds = Math.ceil(left / 1000);

  return (
    <section aria-labelledby="game-title" className="surface rounded-3xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="game-title" className="font-semibold">
            Zettelchaos
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Wenn du schon mal hier bist: Leg in 20 Sekunden so viele Zettel ab, wie du kannst.</p>
        </div>
        <div className="shrink-0 text-right tabular-nums" aria-live="polite" aria-atomic>
          <p className="text-2xl leading-none font-semibold">{score}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">Zettel</p>
        </div>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden>
        <div className="h-full rounded-full bg-brand-solid transition-[width] duration-100 ease-linear" style={{ width: `${(left / DURATION) * 100}%` }} />
      </div>
      <p className="sr-only" aria-live="off">
        Noch {seconds} Sekunden
      </p>

      <div
        role="group"
        aria-label="Spielfeld, Zifferntasten 1 bis 9"
        onKeyDown={(e) => {
          const n = Number(e.key);
          if (n >= 1 && n <= 9) {
            e.preventDefault();
            hit(n - 1);
          }
        }}
        className="relative mt-4 grid touch-manipulation grid-cols-3 gap-2.5"
      >
        {Array.from({ length: 9 }, (_, i) => {
          const active = i === cell;
          return (
            <button
              key={i}
              type="button"
              disabled={phase !== "running"}
              onPointerDown={(e) => {
                // Pointer statt Click: reagiert ohne Verzögerung auf Touch.
                e.preventDefault();
                hit(i);
              }}
              // Tastatur und Screenreader (VoiceOver-Doppeltipp) lösen „click“ aus;
              // nach einem Pointer-Treffer ist das Feld schon leer – kein Doppelzählen.
              onClick={() => hit(i)}
              aria-label={`Feld ${i + 1}${active ? ": Zettel – jetzt ablegen" : ""}`}
              className={cn(
                "relative grid aspect-[4/3] place-items-center rounded-2xl border outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-default",
                active ? "border-brand bg-brand-soft" : "border-border bg-surface-2/60",
              )}
            >
              <Inbox className="size-5 text-muted-foreground/50" aria-hidden />
              <AnimatePresence>
                {active && (
                  <motion.span
                    key={`${i}-${score}`}
                    initial={{ scale: 0.4, opacity: 0, rotate: -12 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.6, opacity: 0, y: 8 }}
                    transition={{ type: "spring", stiffness: 520, damping: 26 }}
                    className="absolute inset-0 grid place-items-center"
                    aria-hidden
                  >
                    <span className="grid size-11 place-items-center rounded-xl bg-card shadow-md ring-1 ring-border">
                      <FileText className="size-6 text-brand-strong" />
                    </span>
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}

        {phase !== "running" && (
          <div className="absolute inset-0 grid place-items-center rounded-2xl bg-background/70 backdrop-blur-[2px]">
            <div className="grid justify-items-center gap-3 px-4 text-center" role={phase === "done" ? "status" : undefined}>
              {phase === "done" && (
                <>
                  <p className="flex items-center gap-2 text-lg font-semibold">
                    {score >= GOAL && <Trophy className="size-5 text-warning-strong" aria-hidden />}
                    {score} Zettel abgelegt
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {score >= GOAL
                      ? session
                        ? "Ordnung muss sein – das Abzeichen „Spielkind“ gehört dir."
                        : "Ordnung muss sein! Mit Konto gäbe es dafür ein Abzeichen."
                      : `Bestwert: ${best}. Ab ${GOAL} wartet eine kleine Überraschung.`}
                  </p>
                </>
              )}
              <Button onClick={start} size="lg">
                {phase === "done" ? <RotateCcw /> : <Play />}
                {phase === "done" ? "Nochmal" : "Spiel starten"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
