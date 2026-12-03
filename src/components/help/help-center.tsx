"use client";

import { ArrowRight, Mail, Search, ShieldAlert, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { PublicPage } from "@/components/layout/public-page";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HELP_TOPICS } from "@/config/help";
import { APP_VERSION, SITE } from "@/config/site";

const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Kurze, sichere Erste-Hilfe-Schritte – nur allgemein anerkannte Anlaufstellen. */
function ScamCard() {
  return (
    <section aria-labelledby="betrug-title" className="rounded-3xl bg-destructive-soft p-5">
      <div className="flex items-center gap-2.5">
        <ShieldAlert className="size-5 text-destructive-strong" />
        <h2 id="betrug-title" className="font-semibold">
          Verdacht auf Betrug?
        </h2>
      </div>
      <ol className="mt-3 grid list-decimal gap-1.5 pl-5 text-sm text-foreground/90 marker:font-semibold marker:text-destructive-strong">
        <li>Nicht antworten, keine Links öffnen, nichts überweisen.</li>
        <li>
          Schon gezahlt oder Daten eingegeben? Sofort deine Bank anrufen. Karten und Konten sperrst du über den Sperr-Notruf{" "}
          <a href="tel:116116" className="font-semibold whitespace-nowrap text-destructive-strong underline underline-offset-2">
            116 116
          </a>
          .
        </li>
        <li>Screenshots sichern und Anzeige erstatten – online über die Onlinewache der Polizei deines Bundeslandes.</li>
        <li>Fall in KLARFALL anlegen, damit Belege und Fristen beisammen bleiben.</li>
      </ol>
    </section>
  );
}

export function HelpCenter() {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const q = normalize(deferred.trim());

  const topics = useMemo(() => {
    if (!q) return HELP_TOPICS;
    return HELP_TOPICS.map((t) => ({ ...t, items: t.items.filter((i) => normalize(`${i.q} ${i.a} ${t.title}`).includes(q)) })).filter((t) => t.items.length);
  }, [q]);
  const hits = topics.reduce((n, t) => n + t.items.length, 0);

  return (
    <PublicPage
      title="Wie können wir helfen?"
      eyebrow="Hilfe-Center"
      description="Antworten zu Fällen, Verträgen, dem KI-Assistenten und deinem Konto."
      fallback="/einstellungen/"
    >
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Frage oder Stichwort, z. B. Frist"
          aria-label="Hilfe durchsuchen"
          enterKeyHint="search"
          className="h-12 rounded-2xl pr-11 pl-11 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Suche leeren"
            className="absolute inset-y-0 right-1 grid w-11 place-items-center rounded-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {q ? `${hits} Treffer` : ""}
      </p>

      {!q && (
        <nav aria-label="Themen" className="-mx-5 mt-5 sm:mx-0">
          <ul className="no-scrollbar flex gap-2 overflow-x-auto px-5 sm:flex-wrap sm:px-0">
            {HELP_TOPICS.map((t) => (
              <li key={t.id} className="shrink-0">
                <a
                  href={`#${t.id}`}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-sm outline-none hover:border-border-strong focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  <t.icon className="size-4 text-muted-foreground" /> {t.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mt-8 grid gap-8">
        {!q && <ScamCard />}

        {topics.map((t) => (
          <section key={t.id} id={t.id} aria-labelledby={`${t.id}-h`} className="scroll-mt-24">
            <h2 id={`${t.id}-h`} className="mb-2 flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <t.icon className="size-4" /> {t.title}
            </h2>
            <Accordion type="multiple" defaultValue={q ? t.items.map((i) => i.q) : []} key={q} className="surface rounded-3xl px-5">
              {t.items.map((i) => (
                <AccordionItem key={i.q} value={i.q}>
                  <AccordionTrigger className="text-[15px]">{i.q}</AccordionTrigger>
                  <AccordionContent className="text-[15px]">{i.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        ))}

        {q && hits === 0 && (
          <div className="rounded-3xl border border-dashed border-border-strong p-8 text-center">
            <p className="font-medium">Dazu haben wir noch keine Antwort.</p>
            <p className="mt-1 text-sm text-muted-foreground">Versuch ein anderes Stichwort – oder frag den KI-Assistenten direkt.</p>
            <Button variant="outline" className="mt-4" asChild>
              <Link href="/assistent/">
                Assistenten fragen <ArrowRight />
              </Link>
            </Button>
          </div>
        )}

        <section aria-labelledby="kontakt-h" className="surface rounded-3xl p-5">
          <h2 id="kontakt-h" className="font-semibold">
            Noch Fragen?
          </h2>
          {SITE.supportEmail ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">Schreib uns – am besten mit einer kurzen Beschreibung und, falls möglich, einem Screenshot.</p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button asChild>
                  <a href={`mailto:${SITE.supportEmail}?subject=${encodeURIComponent(`Hilfe zu KLARFALL ${APP_VERSION}`)}`}>
                    <Mail /> E-Mail an den Support
                  </a>
                </Button>
                <span className="self-center text-sm text-muted-foreground">{SITE.supportEmail}</span>
              </div>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              Der persönliche Support startet mit dem regulären Betrieb. Bis dahin hilft dir der{" "}
              <Link href="/assistent/" className="font-medium text-brand-strong underline-offset-4 hover:underline">
                KI-Assistent
              </Link>
              .
            </p>
          )}
        </section>

        <nav aria-label="Rechtliches" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <Link href="/datenschutz/" className="underline-offset-4 hover:text-foreground hover:underline">
            Datenschutz
          </Link>
          <Link href="/nutzungsbedingungen/" className="underline-offset-4 hover:text-foreground hover:underline">
            Nutzungsbedingungen
          </Link>
          <Link href="/impressum/" className="underline-offset-4 hover:text-foreground hover:underline">
            Impressum
          </Link>
          <span className="ml-auto">Version {APP_VERSION}</span>
        </nav>
      </div>
    </PublicPage>
  );
}
