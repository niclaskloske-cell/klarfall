"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { PublicPage } from "@/components/layout/public-page";
import { cn } from "@/lib/utils";
import { LEGAL_DOCS, type LegalDocId } from "./legal-content";

const PROSE =
  "text-[15px] leading-relaxed text-foreground/90 [&_li]:mt-1.5 [&_p+p]:mt-3 [&_p+ul]:mt-2 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul+p]:mt-3";

/** Entwurfs-Hinweis: Platzhalter sind gelb markiert und müssen vor dem Start ersetzt werden. */
export function DraftBanner({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-start gap-2.5 rounded-2xl bg-warning-soft p-3.5 text-[13px] text-foreground", className)}>
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-strong" />
      <span>
        <strong className="font-semibold">Entwurf.</strong> Markierte Angaben sind Platzhalter. Vor der Veröffentlichung ergänzen und rechtlich prüfen lassen.
      </span>
    </p>
  );
}

/** Reiner Inhalt – wird in der Seite und im Sheet (Registrierung) genutzt. */
export function LegalBody({ doc, headingLevel = 2 }: { doc: LegalDocId; headingLevel?: 2 | 3 }) {
  const d = LEGAL_DOCS[doc];
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="grid gap-8">
      {d.intro && <div className={PROSE}>{d.intro}</div>}
      {d.sections.map((s) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-24">
          <H id={`${s.id}-title`} className="text-lg font-semibold tracking-tight">
            {s.title}
          </H>
          <div className={cn("mt-2", PROSE)}>{s.body}</div>
        </section>
      ))}
      <p className="text-xs text-muted-foreground">Stand: {d.updated}</p>
    </div>
  );
}

const OTHERS: Record<LegalDocId, LegalDocId[]> = {
  datenschutz: ["nutzungsbedingungen", "impressum"],
  nutzungsbedingungen: ["datenschutz", "impressum"],
  impressum: ["datenschutz", "nutzungsbedingungen"],
};

export function LegalArticle({ doc }: { doc: LegalDocId }) {
  const d = LEGAL_DOCS[doc];
  return (
    <PublicPage title={d.title} eyebrow="Rechtliches">
      <DraftBanner className="mb-8" />
      {doc !== "impressum" && (
        <nav aria-label="Inhalt" className="mb-10 rounded-2xl bg-surface-2 p-4">
          <p className="text-xs font-medium text-muted-foreground">Inhalt</p>
          <ol className="mt-2 grid gap-1 text-sm">
            {d.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="inline-block rounded py-1 text-brand-strong underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/40">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <LegalBody doc={doc} />
      <nav aria-label="Weitere Rechtstexte" className="mt-12 flex flex-wrap gap-2 border-t border-border pt-6">
        {OTHERS[doc].map((o) => (
          <Link
            key={o}
            href={`/${o}/`}
            className="rounded-full border border-border px-3.5 py-2 text-sm outline-none hover:border-border-strong focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {LEGAL_DOCS[o].title}
          </Link>
        ))}
      </nav>
    </PublicPage>
  );
}
