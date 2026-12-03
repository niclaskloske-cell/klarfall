"use client";

import {
  BellRing,
  CalendarClock,
  Check,
  ChevronLeft,
  Download,
  EyeOff,
  FileSignature,
  FolderOpen,
  HardDrive,
  Layers,
  PackageX,
  ReceiptText,
  ShieldAlert,
  Sparkle,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Spinner } from "@/components/auth/auth-ui";
import { LogoMark } from "@/components/brand/logo";
import { fireConfetti } from "@/components/easter-eggs/confetti";
import { PageSkeleton } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SITE } from "@/config/site";
import { completeOnboarding, loadExampleData, updatePreferences } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import type { AppState } from "@/types/domain";

const GOALS = [
  { id: "reklamation", label: "Reklamationen", text: "Defekte Ware, Gewährleistung", icon: PackageX },
  { id: "vertraege", label: "Verträge & Kündigungen", text: "Laufzeiten, Kündigung", icon: FileSignature },
  { id: "rechnungen", label: "Rechnungen prüfen", text: "Fehler, doppelte Abbuchung", icon: ReceiptText },
  { id: "betrug", label: "Betrug erkennen", text: "SMS, Mails, Fake-Shops", icon: ShieldAlert },
  { id: "fristen", label: "Fristen im Blick", text: "Erinnerungen rechtzeitig", icon: CalendarClock },
  { id: "dokumente", label: "Dokumente ordnen", text: "Belege an einem Ort", icon: FolderOpen },
];

const TOPICS = [
  "Handy & Internet",
  "Strom & Gas",
  "Versicherungen",
  "Online-Shopping",
  "Reisen & Flüge",
  "Fitness & Abos",
  "Streaming",
  "Bank & Konto",
  "Wohnen & Miete",
  "Auto & Mobilität",
];

const LEADS = [1, 3, 7, 14];
const STEPS = 6;

interface Draft {
  firstName: string;
  goals: string[];
  topics: string[];
  reminderDays: number;
  emailNotifications: boolean;
  analytics: boolean;
  start: "leer" | "beispiele";
}

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
const isEmptyAccount = (s: AppState) => s.cases.length + s.contracts.length + s.documents.length === 0;

export function OnboardingFlow() {
  const state = useAppState();
  if (!state) return <PageSkeleton rows={2} />;
  return <Flow initial={state} />;
}

function Flow({ initial }: { initial: AppState }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [busy, setBusy] = useState(false);
  // Einmalig beim Start festgehalten: Beispieldaten nur für leere Konten anbieten.
  const [empty] = useState(() => isEmptyAccount(initial));
  const [d, setD] = useState<Draft>({
    firstName: initial.profile.firstName,
    goals: initial.profile.onboarding.goals,
    topics: initial.profile.onboarding.topics,
    reminderDays: initial.profile.preferences.deadlineReminderDays,
    emailNotifications: initial.profile.preferences.emailNotifications,
    analytics: initial.profile.preferences.analyticsOptIn,
    start: "leer",
  });
  // Nach dem ersten Schrittwechsel bekommt jede neue Überschrift beim Erscheinen den Fokus.
  const [moved, setMoved] = useState(false);

  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
    setMoved(true);
    window.scrollTo({ top: 0 });
  };

  const finish = async (e?: React.MouseEvent) => {
    setBusy(true);
    if (empty && d.start === "beispiele") loadExampleData();
    completeOnboarding({ firstName: d.firstName, goals: d.goals, topics: d.topics, reminderDays: d.reminderDays, emailNotifications: d.emailNotifications });
    updatePreferences({ analyticsOptIn: d.analytics });
    if (e) fireConfetti({ x: e.clientX, y: e.clientY });
    toast.success(d.firstName.trim() ? `Alles bereit, ${d.firstName.trim()}!` : "Alles bereit!", { description: "Du kannst jede Angabe in den Einstellungen ändern." });
    await new Promise((r) => setTimeout(r, 350));
    router.replace("/uebersicht/");
  };

  const next = (e: React.MouseEvent) => (step < STEPS - 1 ? go(step + 1) : finish(e));
  const skippable = step === 1 || step === 2;

  return (
    <div className="flex min-h-dvh flex-col bg-background pt-safe">
      <header className="sticky top-0 z-20 -mt-[env(safe-area-inset-top)] bg-background/90 pt-safe pb-3 backdrop-blur-xl">
        <div className="mx-auto w-full max-w-xl px-2 sm:px-4">
        <div className="grid h-14 grid-cols-[44px_1fr_auto] items-center gap-2">
          {step > 0 ? (
            <Button variant="ghost" size="icon" aria-label="Zurück" onClick={() => go(step - 1)}>
              <ChevronLeft className="size-6" />
            </Button>
          ) : (
            <span />
          )}
          <p className="text-center text-[13px] font-medium text-muted-foreground tabular-nums">
            Schritt {step + 1} von {STEPS}
          </p>
          <Button variant="ghost" size="sm" className="h-10 px-3 text-muted-foreground" onClick={() => router.replace("/uebersicht/")}>
            Später
          </Button>
        </div>
        <div aria-hidden className="grid grid-cols-6 gap-1.5 px-3">
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className="h-1 overflow-hidden rounded-full bg-surface-3">
              <motion.span
                className="block h-full rounded-full bg-brand-solid"
                initial={false}
                animate={{ width: i <= step ? "100%" : "0%" }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
          ))}
        </div>
        </div>
      </header>

      <main id="inhalt" className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pt-8 sm:px-8 sm:pt-12">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div
            key={step}
            custom={dir}
            initial={{ opacity: 0, x: dir * 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -28 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="flex-1"
          >
            {step === 0 && <StepWelcome d={d} setD={setD} focus={moved} onEnter={() => go(1)} />}
            {step === 1 && <StepGoals d={d} setD={setD} focus={moved} />}
            {step === 2 && <StepTopics d={d} setD={setD} focus={moved} />}
            {step === 3 && <StepReminders d={d} setD={setD} focus={moved} />}
            {step === 4 && <StepPrivacy d={d} setD={setD} focus={moved} />}
            {step === 5 && <StepStart d={d} setD={setD} focus={moved} empty={empty} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="sticky bottom-0 z-10 bg-gradient-to-t from-background from-70% to-transparent pt-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto grid w-full max-w-xl gap-1 px-5 sm:px-8">
          <Button size="xl" variant="brand" className="w-full" onClick={next} disabled={busy}>
            {busy && <Spinner />}
            {step === STEPS - 1 ? "Los geht’s" : step === 0 ? "Einrichten" : "Weiter"}
          </Button>
          {skippable && (
            <Button variant="ghost" className="h-11 text-muted-foreground" onClick={() => go(step + 1)}>
              Überspringen
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}

type StepProps = { d: Draft; setD: React.Dispatch<React.SetStateAction<Draft>>; focus: boolean };

function StepHead({ focus, title, text }: { focus: boolean; title: string; text: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) ref.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur beim Erscheinen des Schritts
  }, []);
  return (
    <>
      <h1 ref={ref} tabIndex={-1} className="text-[28px] leading-tight font-semibold tracking-tight text-balance outline-none sm:text-3xl">
        {title}
      </h1>
      <p className="mt-2 text-[15px] text-muted-foreground">{text}</p>
    </>
  );
}

function StepWelcome({ d, setD, focus, onEnter }: StepProps & { onEnter: () => void }) {
  const id = useId();
  return (
    <div>
      <div className="relative mb-8 grid size-20 place-items-center rounded-[28px] bg-gradient-ink shadow-lg">
        <div aria-hidden className="absolute inset-0 -z-10 rounded-[28px] bg-brand/40 blur-2xl" />
        <LogoMark className="size-12" />
      </div>
      <StepHead focus={focus} title="Willkommen bei KLARFALL" text="In sechs kurzen Schritten richten wir alles für dich ein. Jede Angabe ist freiwillig und später änderbar." />
      <form
        className="mt-8 grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          onEnter();
        }}
      >
        <label htmlFor={id} className="flex justify-between text-sm font-medium">
          Wie dürfen wir dich nennen? <span className="text-xs font-normal text-muted-foreground">optional</span>
        </label>
        <Input
          id={id}
          value={d.firstName}
          onChange={(e) => setD((v) => ({ ...v, firstName: e.target.value }))}
          autoComplete="given-name"
          enterKeyHint="next"
          maxLength={60}
          className="h-12"
          placeholder="Vorname oder Spitzname"
        />
      </form>
    </div>
  );
}

function StepGoals({ d, setD, focus }: StepProps) {
  return (
    <div>
      <StepHead focus={focus} title="Wobei soll KLARFALL dir helfen?" text="Wähle alles, was passt. So zeigen wir dir zuerst das Richtige." />
      <ul className="mt-7 grid grid-cols-2 gap-2.5" aria-label="Ziele">
        {GOALS.map((g) => {
          const on = d.goals.includes(g.id);
          return (
            <li key={g.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setD((v) => ({ ...v, goals: toggle(v.goals, g.id) }))}
                className={cn(
                  "relative flex h-full w-full flex-col items-start gap-3 rounded-2xl border p-3.5 text-left outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/40 active:scale-[0.98]",
                  on ? "border-brand bg-brand-soft shadow-glow" : "border-border bg-card hover:border-border-strong",
                )}
              >
                <span className={cn("grid size-9 place-items-center rounded-xl", on ? "bg-brand-solid text-white" : "bg-surface-2 text-foreground/75")}>
                  <g.icon className="size-[18px]" />
                </span>
                <span>
                  <span className="block text-sm leading-snug font-semibold">{g.label}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{g.text}</span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-3 right-3 grid size-5 place-items-center rounded-full border",
                    on ? "border-brand-solid bg-brand-solid text-white" : "border-border-strong",
                  )}
                >
                  {on && <Check className="size-3" strokeWidth={3} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function StepTopics({ d, setD, focus }: StepProps) {
  return (
    <div>
      <StepHead focus={focus} title="Welche Bereiche betreffen dich?" text="Damit Vorschläge, Beispiele und Vorlagen besser zu deinem Alltag passen." />
      <ul className="mt-7 flex flex-wrap gap-2" aria-label="Bereiche">
        {TOPICS.map((t) => {
          const on = d.topics.includes(t);
          return (
            <li key={t}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setD((v) => ({ ...v, topics: toggle(v.topics, t) }))}
                className={cn(
                  "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  on ? "border-brand bg-brand-soft font-medium text-brand-strong" : "border-border bg-card hover:border-border-strong",
                )}
              >
                {on && <Check className="size-3.5" strokeWidth={3} />}
                {t}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function StepReminders({ d, setD, focus }: StepProps) {
  const emailId = useId();
  return (
    <div>
      <StepHead focus={focus} title="Keine Frist mehr verpassen" text="Wir erinnern dich rechtzeitig, bevor eine Frist abläuft." />
      <fieldset className="mt-7">
        <legend className="text-sm font-medium">Wie früh?</legend>
        <div role="radiogroup" aria-label="Vorlauf für Erinnerungen" className="mt-2.5 grid grid-cols-4 gap-2">
          {LEADS.map((n) => {
            const on = d.reminderDays === n;
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setD((v) => ({ ...v, reminderDays: n }))}
                className={cn(
                  "grid h-[72px] place-items-center content-center rounded-2xl border outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  on ? "border-brand bg-brand-soft text-brand-strong shadow-glow" : "border-border bg-card hover:border-border-strong",
                )}
              >
                <span className="text-xl font-semibold tabular-nums">{n}</span>
                <span className="text-xs">{n === 1 ? "Tag" : "Tage"} vorher</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="surface mt-6 flex items-center gap-3.5 rounded-2xl p-4">
        <BellRing className="size-5 shrink-0 text-muted-foreground" />
        <label htmlFor={emailId} className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Auch per E-Mail erinnern</span>
          <span className="block text-[13px] text-muted-foreground">Zusätzlich zur Benachrichtigung in der App.</span>
        </label>
        <Switch id={emailId} checked={d.emailNotifications} onCheckedChange={(v) => setD((x) => ({ ...x, emailNotifications: v }))} />
      </div>
    </div>
  );
}

function StepPrivacy({ d, setD, focus }: StepProps) {
  const id = useId();
  const points = [
    SITE.demoMode
      ? { icon: HardDrive, title: "Bleibt auf deinem Gerät", text: "In der Testversion speichern wir nichts auf Servern." }
      : { icon: HardDrive, title: "Sicher in der EU gespeichert", text: "Verschlüsselt übertragen, nur für dich sichtbar." },
    { icon: EyeOff, title: "Kein Verkauf, keine Werbung", text: "Deine Fälle sind nicht unser Geschäftsmodell." },
    { icon: Download, title: "Export und Löschen jederzeit", text: "Mit einem Tipp in den Einstellungen." },
  ];
  return (
    <div>
      <StepHead focus={focus} title="Deine Daten, deine Kontrolle" text="Wir fragen nur, was für deine Fälle nötig ist." />
      <ul className="mt-7 grid gap-4">
        {points.map((p) => (
          <li key={p.title} className="flex gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-success-soft text-success-strong">
              <p.icon className="size-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{p.title}</span>
              <span className="block text-[13px] text-muted-foreground">{p.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="surface mt-7 flex items-center gap-3.5 rounded-2xl p-4">
        <label htmlFor={id} className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Anonyme Nutzungsstatistik teilen</span>
          <span className="block text-[13px] text-muted-foreground">Freiwillig. Hilft uns, KLARFALL zu verbessern – ohne Inhalte deiner Fälle.</span>
        </label>
        <Switch id={id} checked={d.analytics} onCheckedChange={(v) => setD((x) => ({ ...x, analytics: v }))} />
      </div>
      <p className="mt-5 text-xs text-muted-foreground">KLARFALL unterstützt dich bei Verbraucherfragen und ersetzt keine Rechtsberatung.</p>
    </div>
  );
}

function StepStart({ d, setD, focus, empty }: StepProps & { empty: boolean }) {
  if (!empty) {
    return (
      <div>
        <StepHead focus={focus} title="Alles bereit" text="Deine Einstellungen sind gespeichert. Deine bisherigen Fälle, Verträge und Dokumente bleiben unverändert." />
        <Summary d={d} />
      </div>
    );
  }
  const options = [
    { id: "leer" as const, icon: Sparkle, title: "Leer starten", text: "Dein KLARFALL ist bereit für dein erstes Anliegen." },
    { id: "beispiele" as const, icon: Layers, title: "Mit Beispielen erkunden", text: "Beispielfälle, Verträge und Dokumente zum Ausprobieren. Jederzeit löschbar." },
  ];
  return (
    <div>
      <StepHead focus={focus} title="Womit möchtest du starten?" text="Du kannst Beispiele später in den Einstellungen wieder entfernen." />
      <div role="radiogroup" aria-label="Start" className="mt-7 grid gap-2.5">
        {options.map((o) => {
          const on = d.start === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setD((v) => ({ ...v, start: o.id }))}
              className={cn(
                "flex items-center gap-3.5 rounded-2xl border p-4 text-left outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/40",
                on ? "border-brand bg-brand-soft shadow-glow" : "border-border bg-card hover:border-border-strong",
              )}
            >
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", on ? "bg-brand-solid text-white" : "bg-surface-2 text-foreground/75")}>
                <o.icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{o.title}</span>
                <span className="block text-[13px] text-muted-foreground">{o.text}</span>
              </span>
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border", on ? "border-brand-solid bg-brand-solid text-white" : "border-border-strong")}>
                {on && <Check className="size-3" strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>
      <Summary d={d} />
    </div>
  );
}

function Summary({ d }: { d: Draft }) {
  const rows = [
    ["Name", d.firstName.trim() || "—"],
    ["Ziele", d.goals.length ? GOALS.filter((g) => d.goals.includes(g.id)).map((g) => g.label).join(", ") : "—"],
    ["Bereiche", d.topics.length ? d.topics.join(", ") : "—"],
    ["Erinnerung", `${d.reminderDays} ${d.reminderDays === 1 ? "Tag" : "Tage"} vorher${d.emailNotifications ? ", auch per E-Mail" : ""}`],
  ];
  return (
    <dl className="mt-7 overflow-hidden rounded-2xl border border-border text-sm">
      {rows.map(([k, v], i) => (
        <div key={k} className={cn("grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 px-4 py-2.5", i > 0 && "border-t border-border")}>
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="[overflow-wrap:anywhere]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
