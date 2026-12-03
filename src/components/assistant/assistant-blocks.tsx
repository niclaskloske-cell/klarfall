"use client";

import {
  ArrowUpRight,
  BookOpen,
  CircleCheck,
  Copy,
  FilePlus2,
  FileSignature,
  FolderPlus,
  Info,
  ListOrdered,
  OctagonAlert,
  Paperclip,
  Scale,
  Send,
  Sparkles,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { Fragment, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AssistantAction, AssistantBlock, QuestionField } from "@/lib/assistant/types";
import { downloadText, fullLetterText } from "@/lib/download";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SaveLabel } from "@/components/native/save-label";

/** Minimaler, sicherer Formatierer: **fett** und Absätze – kein HTML. */
export function RichText({ text, streaming }: { text: string; streaming?: boolean }) {
  const paragraphs = text.split(/\n{2,}/);
  return (
    <div className="space-y-3 text-[15px] leading-relaxed">
      {paragraphs.map((p, i) => (
        <p key={i}>
          {p.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
            part.startsWith("**") && part.endsWith("**") ? (
              <strong key={j} className="font-semibold">
                {part.slice(2, -2)}
              </strong>
            ) : (
              <Fragment key={j}>{part.replace(/\*\*/g, "")}</Fragment>
            ),
          )}
          {streaming && i === paragraphs.length - 1 && <span aria-hidden className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] animate-pulse rounded-full bg-brand" />}
        </p>
      ))}
    </div>
  );
}

const ACTION_ICON: Record<AssistantAction, LucideIcon> = {
  draft_letter: FileSignature,
  save_case: FolderPlus,
  upload: Paperclip,
  explain_more: BookOpen,
  open_contracts: FilePlus2,
};

export interface BlockHandlers {
  onAction: (id: AssistantAction) => void;
  onAnswer: (answers: Record<string, string>, summary: string) => void;
  /** Nur die jüngste Rückfrage ist ausfüllbar */
  interactive: boolean;
  disabled: boolean;
}

function Card({ icon: Icon, title, children, className }: { icon?: LucideIcon; title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5", className)}>
      {title && (
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-tight">
          {Icon && <Icon className="size-4 text-brand-strong" />}
          {title}
        </h3>
      )}
      {children}
    </section>
  );
}

export function AssistantBlockView({ block, handlers }: { block: AssistantBlock; handlers: BlockHandlers }) {
  switch (block.type) {
    case "text":
      return <RichText text={block.text} />;
    case "explain":
      return (
        <Card icon={Scale} title={block.title}>
          <ul className="space-y-3">
            {block.items.map((item) => (
              <li key={item.title} className="flex gap-3">
                <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand" />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
                    {item.title}
                    {item.cite && <span className="rounded-md bg-surface-2 px-1.5 py-px text-[11px] font-medium text-muted-foreground ring-1 ring-border ring-inset">{item.cite}</span>}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      );
    case "steps":
      return (
        <Card icon={ListOrdered} title={block.title}>
          <ol className="space-y-2.5">
            {block.steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand-strong tabular-nums">{i + 1}</span>
                <span className="pt-0.5 leading-relaxed">{s}</span>
              </li>
            ))}
          </ol>
        </Card>
      );
    case "checklist":
      return (
        <Card icon={TriangleAlert} title={block.title}>
          <ul className="space-y-2">
            {block.items.map((item, i) => {
              const meta =
                item.tone === "danger"
                  ? { icon: OctagonAlert, cls: "text-destructive-strong bg-destructive-soft", label: "Starkes Warnsignal" }
                  : item.tone === "warn"
                    ? { icon: TriangleAlert, cls: "text-warning-strong bg-warning-soft", label: "Warnsignal" }
                    : { icon: CircleCheck, cls: "text-success-strong bg-success-soft", label: "Hinweis" };
              return (
                <li key={i} className="flex items-start gap-3 rounded-xl p-2 text-sm">
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", meta.cls)}>
                    <meta.icon className="size-4" />
                  </span>
                  <span className="pt-1">
                    <span className="sr-only">{meta.label}: </span>
                    {item.text}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      );
    case "caveat":
      return (
        <div className="flex gap-3 rounded-2xl bg-surface-2/80 p-3.5 text-[13px] leading-relaxed text-muted-foreground ring-1 ring-border ring-inset">
          <Info className="mt-0.5 size-4 shrink-0" />
          <p>{block.text}</p>
        </div>
      );
    case "sources":
      return (
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Quellen</p>
          <ul className="flex flex-wrap gap-1.5">
            {block.items.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium transition-colors outline-none hover:border-border-strong hover:bg-surface-2 focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  {s.label}
                  <ArrowUpRight className="size-3.5 text-muted-foreground" />
                  <span className="sr-only">(öffnet in neuem Tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      );
    case "actions":
      return (
        <div className="flex flex-wrap gap-2">
          {block.items.map((a, i) => {
            const Icon = ACTION_ICON[a.id];
            return (
              <Button key={a.id} size="sm" variant={i === 0 ? "default" : "outline"} disabled={handlers.disabled} onClick={() => handlers.onAction(a.id)}>
                <Icon /> {a.label}
              </Button>
            );
          })}
        </div>
      );
    case "letter":
      return <LetterBlock block={block} handlers={handlers} />;
    case "questions":
      return <QuestionsBlock block={block} handlers={handlers} />;
  }
}

function LetterBlock({ block, handlers }: { block: Extract<AssistantBlock, { type: "letter" }>; handlers: BlockHandlers }) {
  const text = fullLetterText(block);
  return (
    <motion.section initial={{ opacity: 0, y: 8, rotate: -0.4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b border-border bg-surface-2/60 px-4 py-2.5">
        <FileSignature className="size-4 text-violet-500" />
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{block.title ?? "Entwurf"}</p>
        <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:text-violet-300">Entwurf</span>
      </div>
      <div className="bg-white px-5 py-5 text-[#1a1f2e] sm:px-7 dark:bg-[#f3f5fa]">
        <p className="text-xs text-slate-500">An: {block.recipient}</p>
        <p className="mt-1 text-sm font-semibold">{block.subject}</p>
        <p className="mt-4 font-serif text-[13.5px] leading-relaxed whitespace-pre-wrap">
          {block.body.split(/(\[[^\]]+\])/g).map((part, i) =>
            part.startsWith("[") ? (
              <mark key={i} className="rounded bg-amber-200/70 px-0.5 text-inherit">
                {part}
              </mark>
            ) : (
              <Fragment key={i}>{part}</Fragment>
            ),
          )}
        </p>
      </div>
      <div className="flex flex-wrap gap-1 border-t border-border p-2.5">
        <Button
          size="sm"
          variant="ghost"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            toast.success("In die Zwischenablage kopiert");
          }}
        >
          <Copy /> Kopieren
        </Button>
        <Button size="sm" variant="ghost" onClick={() => downloadText(`${block.title ?? "Schreiben"}.txt`, text)}>
          <SaveLabel>Download</SaveLabel>
        </Button>
        <Button size="sm" variant="soft" className="ml-auto" disabled={handlers.disabled} onClick={() => handlers.onAction("save_case")}>
          <FolderPlus /> Im Fall speichern
        </Button>
      </div>
    </motion.section>
  );
}

function displayValue(field: QuestionField, value: string) {
  if (field.type === "date" && value) return formatDate(new Date(value).toISOString());
  if (field.type === "currency" && value) return `${value} €`;
  return value;
}

function QuestionsBlock({ block, handlers }: { block: Extract<AssistantBlock, { type: "questions" }>; handlers: BlockHandlers }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const set = (key: string, v: string) => setValues((s) => ({ ...s, [key]: v }));

  if (!handlers.interactive) {
    return (
      <Card icon={Sparkles} title={block.title} className="opacity-80">
        <p className="text-[13px] text-muted-foreground">Beantwortet oder übersprungen.</p>
      </Card>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const answered = block.fields.filter((f) => values[f.key]?.trim());
    if (!answered.length) {
      setError("Fülle mindestens ein Feld aus – oder überspringe die Fragen.");
      return;
    }
    setError(undefined);
    const summary = answered.map((f) => `${f.label.replace(/\?$/, "")}: ${displayValue(f, values[f.key].trim())}`).join("\n");
    handlers.onAnswer(
      Object.fromEntries(answered.map((f) => [f.key, values[f.key].trim()])),
      summary,
    );
  };

  return (
    <Card icon={Sparkles} title={block.title} className="border-brand/25 ring-4 ring-brand/[0.06]">
      <form onSubmit={submit} noValidate className="grid gap-4">
        {block.fields.map((f) =>
          f.type === "choice" ? (
            <fieldset key={f.key} className="grid gap-2">
              <legend className="mb-2 flex w-full justify-between text-sm font-medium">
                {f.label}
                {f.optional && <span className="text-xs font-normal text-muted-foreground">optional</span>}
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {f.options?.map((o) => {
                  const active = values[f.key] === o;
                  return (
                    <label
                      key={o}
                      className={cn(
                        "inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-sm transition-all has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/40 sm:min-h-9",
                        active ? "border-brand-solid bg-brand-solid text-white" : "border-border bg-card hover:border-border-strong",
                      )}
                    >
                      <input type="radio" name={f.key} value={o} checked={active} onChange={() => set(f.key, o)} className="sr-only" />
                      {o}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ) : (
            <Field key={f.key} label={f.label} optional={f.optional}>
              {(p) =>
                f.type === "currency" ? (
                  <div className="relative">
                    <Input {...p} inputMode="decimal" placeholder={f.placeholder ?? "0,00"} value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} className="pr-9" />
                    <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-muted-foreground">€</span>
                  </div>
                ) : (
                  <Input
                    {...p}
                    type={f.type === "date" ? "date" : "text"}
                    max={f.type === "date" ? new Date().toISOString().slice(0, 10) : undefined}
                    placeholder={f.placeholder}
                    value={values[f.key] ?? ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                )
              }
            </Field>
          ),
        )}
        {error && (
          <p role="alert" className="text-xs font-medium text-destructive-strong">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={handlers.disabled}>
            <Send /> Antworten senden
          </Button>
          <Button type="button" variant="ghost" disabled={handlers.disabled} onClick={() => handlers.onAnswer({}, "Weiter ohne diese Angaben")}>
            Überspringen
          </Button>
          <p className="basis-full text-xs text-muted-foreground">Gib nur an, was du weißt. Fehlendes bleibt im Schreiben als [Platzhalter] stehen.</p>
        </div>
      </form>
    </Card>
  );
}
