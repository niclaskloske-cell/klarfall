"use client";

import {
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronDown,
  CircleDot,
  Copy,
  FilePlus2,
  FileText,
  Flag,
  Inbox,
  MessageSquare,
  MessageSquareText,
  Pencil,
  Send,
  Sparkles,
  StickyNote,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useId, useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { daysUntil, formatDate, formatDateShort, formatDaysUntil, formatRelative, formatTime } from "@/lib/format";
import { downloadText, fullLetterText } from "@/lib/download";
import { letterTemplate } from "@/lib/guidance";
import { urgencyTone } from "@/lib/selectors";
import {
  addComment,
  addDeadline,
  addLetter,
  consumeLetter,
  deleteComment,
  markLetterSent,
  removeDeadline,
  toggleDeadline,
  updateLetter,
} from "@/lib/store/actions";
import { cn } from "@/lib/utils";
import type { CaseItem, DeadlineKind, LetterDraft, TimelineEventType, UserProfile } from "@/types/domain";
import { SaveLabel } from "@/components/native/save-label";

/* ------------------------------------------------------------------ */
/* Timeline                                                            */
/* ------------------------------------------------------------------ */

const EVENT_META: Record<TimelineEventType, { icon: LucideIcon; tone: string; group: "status" | "kommunikation" | "dokumente" | "notizen" }> = {
  created: { icon: Flag, tone: "bg-brand-soft text-brand-strong", group: "status" },
  status: { icon: CircleDot, tone: "bg-brand-soft text-brand-strong", group: "status" },
  document: { icon: FileText, tone: "bg-surface-3 text-muted-foreground", group: "dokumente" },
  letter: { icon: Pencil, tone: "bg-violet-500/10 text-violet-600 dark:text-violet-300", group: "kommunikation" },
  comment: { icon: StickyNote, tone: "bg-warning-soft text-warning-strong", group: "notizen" },
  deadline: { icon: CalendarClock, tone: "bg-warning-soft text-warning-strong", group: "status" },
  message_in: { icon: Inbox, tone: "bg-success-soft text-success-strong", group: "kommunikation" },
  message_out: { icon: Send, tone: "bg-sky-500/10 text-sky-600 dark:text-sky-300", group: "kommunikation" },
  note: { icon: StickyNote, tone: "bg-surface-3 text-muted-foreground", group: "notizen" },
};

const FILTERS = [
  { id: "alle", label: "Alle" },
  { id: "kommunikation", label: "Kommunikation" },
  { id: "dokumente", label: "Dokumente" },
  { id: "status", label: "Status" },
] as const;

export function CaseTimeline({ item }: { item: CaseItem }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("alle");
  const [expanded, setExpanded] = useState<string | null>(null);
  const events = [...item.events]
    .filter((e) => filter === "alle" || EVENT_META[e.type].group === filter)
    .sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div>
      <div className="no-scrollbar -mx-1 mb-4 flex gap-1 overflow-x-auto px-1" role="group" aria-label="Verlauf filtern">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={cn(
              "h-9 shrink-0 rounded-full px-3 text-[13px] font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:h-8",
              filter === f.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      {events.length === 0 ? (
        <EmptyState compact icon={Inbox} title="Keine Einträge" description="Für diesen Filter gibt es noch keine Ereignisse." />
      ) : (
        <ol className="relative">
          <AnimatePresence initial={false}>
            {events.map((e, i) => {
              const meta = EVENT_META[e.type];
              const open = expanded === e.id;
              return (
                <motion.li
                  key={e.id}
                  layout
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0, transition: { delay: Math.min(i, 10) * 0.035 } }}
                  exit={{ opacity: 0 }}
                  className="relative flex gap-3.5 pb-5 last:pb-0"
                >
                  {i < events.length - 1 && <span aria-hidden className="absolute top-9 bottom-0 left-[17px] w-px bg-border" />}
                  <span className={cn("relative z-10 grid size-9 shrink-0 place-items-center rounded-full ring-4 ring-card", meta.tone)}>
                    <meta.icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 pt-1.5">
                    <button
                      type="button"
                      onClick={() => setExpanded(open ? null : e.id)}
                      disabled={!e.description}
                      aria-expanded={e.description ? open : undefined}
                      className="flex w-full items-start justify-between gap-3 rounded-lg text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 enabled:cursor-pointer"
                    >
                      <span className="text-sm font-medium">{e.title}</span>
                      <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                        <time dateTime={e.at} title={`${formatDate(e.at)}, ${formatTime(e.at)}`}>
                          {formatRelative(e.at)}
                        </time>
                        {e.description && <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {e.description && open && (
                        <motion.p
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden text-sm text-muted-foreground"
                        >
                          <span className="block pt-1">{e.description}</span>
                        </motion.p>
                      )}
                    </AnimatePresence>
                    {e.description && !open && <p className="truncate text-xs text-muted-foreground">{e.description}</p>}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Fristen                                                             */
/* ------------------------------------------------------------------ */

const KIND_LABEL: Record<DeadlineKind, string> = {
  gesetzlich: "Gesetzlich",
  gesetzt: "Gesetzte Frist",
  vertrag: "Vertrag",
  eigene: "Eigene Erinnerung",
};

export function DeadlinesPanel({ item }: { item: CaseItem }) {
  const sorted = [...item.deadlines].sort((a, b) => Number(a.done) - Number(b.done) || a.dueDate.localeCompare(b.dueDate));
  return (
    <div>
      {sorted.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">Noch keine Fristen. Lege eine Erinnerung an, damit nichts verloren geht.</p>
      ) : (
        <ul className="space-y-1">
          <AnimatePresence initial={false}>
            {sorted.map((d) => {
              const days = daysUntil(d.dueDate);
              const tone = urgencyTone(days);
              return (
                <motion.li
                  key={d.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="group flex items-start gap-3 rounded-xl p-2 hover:bg-surface-2/60"
                >
                  <Checkbox
                    checked={d.done}
                    onCheckedChange={() => toggleDeadline(item.id, d.id)}
                    aria-label={`${d.title} als erledigt markieren`}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm font-medium transition-colors", d.done && "text-muted-foreground line-through")}>{d.title}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
                      {!d.done && (
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-px text-[11px] font-medium",
                            tone === "urgent" || tone === "overdue" ? "bg-destructive-soft text-destructive-strong" : tone === "soon" ? "bg-warning-soft text-warning-strong" : "bg-surface-3 text-muted-foreground",
                          )}
                        >
                          {formatDaysUntil(d.dueDate)}
                        </span>
                      )}
                      <span>
                        {formatDateShort(d.dueDate)} · {KIND_LABEL[d.kind]}
                      </span>
                    </p>
                    {d.note && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground/90" title={d.note}>
                        {d.note}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => removeDeadline(item.id, d.id)}
                    className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground opacity-100 transition-opacity hover:bg-destructive-soft hover:text-destructive-strong focus-visible:opacity-100 sm:size-7 sm:opacity-0 sm:group-hover:opacity-100"
                    aria-label={`Frist „${d.title}“ entfernen`}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
      <AddDeadline caseId={item.id} />
    </div>
  );
}

function AddDeadline({ caseId }: { caseId: string }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [kind, setKind] = useState<DeadlineKind>("eigene");
  const [error, setError] = useState<string>();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) return setError("Bitte gib einen Titel an.");
    if (!date) return setError("Bitte wähle ein Datum.");
    addDeadline(caseId, { title: title.trim(), dueDate: new Date(`${date}T12:00:00`).toISOString(), kind });
    toast.success("Frist gespeichert", { description: `Wir erinnern dich rechtzeitig vor dem ${formatDate(new Date(date).toISOString())}.` });
    setTitle("");
    setDate("");
    setError(undefined);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="mt-2 h-10 text-brand-strong sm:h-8">
          <CalendarPlus /> Frist hinzufügen
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(340px,calc(100vw-2rem))]">
        <form onSubmit={submit} className="grid gap-3" noValidate>
          <p className="text-sm font-semibold">Neue Frist</p>
          <Field label="Titel" error={error && !title ? error : undefined}>
            {(p) => <Input {...p} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Antwort des Händlers" />}
          </Field>
          <Field label="Fällig am" error={error && title && !date ? error : undefined}>
            {(p) => <Input {...p} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}
          </Field>
          <Select value={kind} onValueChange={(v) => setKind(v as DeadlineKind)}>
            <SelectTrigger aria-label="Art der Frist">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(KIND_LABEL) as DeadlineKind[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {KIND_LABEL[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit" className="mt-1">
            <Check /> Speichern
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

/* ------------------------------------------------------------------ */
/* Notizen / Kommentare                                                */
/* ------------------------------------------------------------------ */

export function CommentsPanel({ item }: { item: CaseItem }) {
  const [body, setBody] = useState("");
  const id = useId();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    addComment(item.id, body.trim());
    setBody("");
  };
  return (
    <div>
      <form onSubmit={submit} className="rounded-2xl border border-input bg-card shadow-xs transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand/20">
        <label htmlFor={id} className="sr-only">
          Notiz hinzufügen
        </label>
        <Textarea
          id={id}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e);
          }}
          placeholder="Notiz hinzufügen – z. B. Telefonat mit dem Kundenservice …"
          className="min-h-20 border-0 shadow-none focus-visible:ring-0"
        />
        <div className="flex items-center justify-between px-3 pb-2.5">
          <span className="hidden text-xs text-muted-foreground sm:inline">⌘/Strg + Enter zum Speichern</span>
          <Button type="submit" size="sm" disabled={!body.trim()} className="ml-auto">
            <MessageSquare /> Speichern
          </Button>
        </div>
      </form>
      <ul className="mt-4 space-y-2.5">
        <AnimatePresence initial={false}>
          {[...item.comments].reverse().map((c) => (
            <motion.li
              key={c.id}
              layout
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              className="group rounded-2xl bg-warning-soft/60 p-3.5 ring-1 ring-warning/15"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <MessageSquareText className="size-3.5 text-warning-strong" /> {c.author}
                </span>
                <span className="flex items-center gap-1">
                  {formatRelative(c.at)}
                  <button
                    onClick={() => deleteComment(item.id, c.id)}
                    aria-label="Notiz löschen"
                    className="grid size-7 place-items-center rounded-md hover:bg-destructive-soft hover:text-destructive-strong sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </span>
              </div>
              <p className="mt-1.5 text-sm whitespace-pre-wrap">{c.body}</p>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Schreiben                                                           */
/* ------------------------------------------------------------------ */

export function LettersPanel({ item, profile }: { item: CaseItem; profile: UserProfile }) {
  const [editing, setEditing] = useState<LetterDraft | null>(null);

  const createFromTemplate = () => {
    if (!consumeLetter()) return;
    const t = letterTemplate(item, profile);
    addLetter(item.id, { ...t, recipient: item.company });
    toast.success("Schreiben erstellt", { description: "Prüfe die Platzhalter in [eckigen Klammern] vor dem Versand." });
  };

  return (
    <div>
      {item.letters.length === 0 ? (
        <EmptyState
          compact
          icon={FilePlus2}
          title="Noch kein Schreiben"
          description="Erstelle ein passendes Schreiben aus einer geprüften Vorlage oder lass dich vom Assistenten begleiten."
          action={
            <>
              <Button onClick={createFromTemplate}>
                <FilePlus2 /> Aus Vorlage erstellen
              </Button>
              <Button variant="outline" asChild>
                <Link href="/assistent/">
                  <Sparkles /> Mit Assistent
                </Link>
              </Button>
            </>
          }
        />
      ) : (
        <ul className="space-y-3">
          {item.letters.map((l) => (
            <li key={l.id} className="overflow-hidden rounded-2xl border border-border">
              <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface-2/50 px-4 py-3">
                <FileText className="size-4 text-violet-500" />
                <p className="min-w-0 flex-1 truncate text-sm font-medium">{l.title}</p>
                {l.sentAt ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success-strong">
                    <Check className="size-3" /> Versendet {formatDateShort(l.sentAt)}
                  </span>
                ) : (
                  <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:text-violet-300">Entwurf</span>
                )}
              </div>
              <div className="space-y-1 px-4 pt-3 text-xs text-muted-foreground">
                <p>
                  An: <span className="text-foreground">{l.recipient}</span>
                </p>
                <p>
                  Betreff: <span className="text-foreground">{l.subject}</span>
                </p>
              </div>
              <p className="line-clamp-4 px-4 pt-3 font-serif text-[13px] leading-relaxed whitespace-pre-wrap text-foreground/85">{l.body}</p>
              <div className="flex flex-wrap gap-1 p-3">
                <Button variant="ghost" size="sm" onClick={() => setEditing(l)}>
                  <Pencil /> Bearbeiten
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await navigator.clipboard.writeText(fullLetterText(l, profile));
                    toast.success("In die Zwischenablage kopiert");
                  }}
                >
                  <Copy /> Kopieren
                </Button>
                <Button variant="ghost" size="sm" onClick={() => downloadText(`${l.title}.txt`, fullLetterText(l, profile))}>
                  <SaveLabel>Download</SaveLabel>
                </Button>
                {!l.sentAt && (
                  <Button
                    size="sm"
                    variant="soft"
                    className="ml-auto"
                    onClick={() => {
                      markLetterSent(item.id, l.id);
                      toast.success("Als versendet markiert", { description: "Wir haben den Status des Falls aktualisiert." });
                    }}
                  >
                    <Send /> Als versendet markieren
                  </Button>
                )}
              </div>
            </li>
          ))}
          <li>
            <Button variant="ghost" size="sm" className="text-brand-strong" onClick={createFromTemplate}>
              <FilePlus2 /> Weiteres Schreiben aus Vorlage
            </Button>
          </li>
        </ul>
      )}
      <LetterEditor letter={editing} caseId={item.id} onClose={() => setEditing(null)} />
    </div>
  );
}

function LetterEditor({ letter, caseId, onClose }: { letter: LetterDraft | null; caseId: string; onClose: () => void }) {
  return (
    <Dialog open={!!letter} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        {letter && <LetterEditorForm key={letter.id} letter={letter} caseId={caseId} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function LetterEditorForm({ letter, caseId, onClose }: { letter: LetterDraft; caseId: string; onClose: () => void }) {
  const [draft, setDraft] = useState({ recipient: letter.recipient, subject: letter.subject, body: letter.body });
  const placeholders = (draft.body.match(/\[[^\]]+\]/g) ?? []).length;
  return (
    <>
      <DialogHeader>
        <DialogTitle>{letter.title}</DialogTitle>
        <DialogDescription>
          {placeholders > 0 ? `Noch ${placeholders} Platzhalter in [eckigen Klammern] ausfüllen.` : "Alle Platzhalter sind ausgefüllt."}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4">
        <Field label="Empfänger">{(p) => <Input {...p} value={draft.recipient} onChange={(e) => setDraft({ ...draft, recipient: e.target.value })} />}</Field>
        <Field label="Betreff">{(p) => <Input {...p} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />}</Field>
        <Field label="Text">
          {(p) => <Textarea {...p} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} className="max-h-[45dvh] min-h-64 font-serif leading-relaxed" />}
        </Field>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>
          Abbrechen
        </Button>
        <Button
          onClick={() => {
            updateLetter(caseId, letter.id, draft);
            toast.success("Schreiben gespeichert");
            onClose();
          }}
        >
          <Check /> Speichern
        </Button>
      </DialogFooter>
    </>
  );
}
