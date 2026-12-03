"use client";

import "./globals.css";

/** Letzte Rückfallebene, falls selbst das Root-Layout fehlschlägt – ohne weitere Abhängigkeiten. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="de">
      <body className="grid min-h-dvh place-items-center bg-background px-6 font-sans text-foreground">
        <div role="alert" className="grid max-w-sm justify-items-center gap-4 text-center">
          <h1 className="text-xl font-semibold">KLARFALL konnte nicht geladen werden</h1>
          <p className="text-sm text-muted-foreground">Deine Daten sind sicher. Bitte starte die App neu oder versuche es gleich noch einmal.</p>
          <button type="button" onClick={reset} className="h-11 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground">
            Erneut versuchen
          </button>
        </div>
      </body>
    </html>
  );
}
