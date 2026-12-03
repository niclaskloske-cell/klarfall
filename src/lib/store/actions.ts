"use client";

import { caseHref, contractHref } from "@/lib/routes";
import { PLANS, planRank } from "@/config/plans";
import { STATUS_META } from "@/config/case-meta";
import { computeContractDates } from "@/lib/contracts";
import { clearFiles, deleteFile, putFile } from "@/lib/file-store";
import { addDays, formatBytes, formatDate } from "@/lib/format";
import { checkLimit, getUsage, isNearLimit, type LimitCheck } from "@/lib/permissions";
import { getUpcomingDeadlines } from "@/lib/selectors";
import { uid } from "@/lib/utils";
import type {
  Activity,
  AppNotification,
  AppState,
  BadgeId,
  CaseItem,
  CaseStatus,
  Contract,
  Conversation,
  Deadline,
  DocumentItem,
  DocumentKind,
  LetterDraft,
  PlanId,
  UserProfile,
} from "@/types/domain";
import { createEmptyState, createSeedState } from "./seed";
import { getState, hasPersistedState, replaceState, resetState, setState, wipePersistedState } from "./store";
import { emitUiEvent } from "./ui-events";

const now = () => new Date().toISOString();

/* ------------------------------------------------------------------ */
/* Interne Helfer                                                      */
/* ------------------------------------------------------------------ */

function withActivity(s: AppState, activity: Omit<Activity, "id" | "at">): AppState {
  return { ...s, activities: [{ id: uid("ac"), at: now(), ...activity }, ...s.activities].slice(0, 60) };
}

function withNotification(s: AppState, n: Omit<AppNotification, "id" | "at" | "read">): AppState {
  return { ...s, notifications: [{ id: uid("nt"), at: now(), read: false, ...n }, ...s.notifications] };
}

function patchCase(s: AppState, id: string, patch: (c: CaseItem) => CaseItem): AppState {
  return { ...s, cases: s.cases.map((c) => (c.id === id ? { ...patch(c), updatedAt: now() } : c)) };
}

/** Dezente Tarif-Hinweise ab 80 % Auslastung – einmal pro Monat und Limit. */
function withUsageWarnings(s: AppState): AppState {
  let next = s;
  const period = s.usage.periodStart.slice(0, 7);
  for (const line of getUsage(s)) {
    const key = `${period}:${line.key}`;
    if (isNearLimit(line) && !next.flags.usageWarnings.includes(key)) {
      next = withNotification(
        { ...next, flags: { ...next.flags, usageWarnings: [...next.flags.usageWarnings, key] } },
        {
          kind: "tarif",
          title: `${line.label}: ${Math.round(line.ratio * 100)} % genutzt`,
          body: "Nur zur Info – du kannst wie gewohnt weiterarbeiten. Bei Bedarf findest du hier die Tarifübersicht.",
          href: "/tarife/",
        },
      );
    }
  }
  return next;
}

function guard(check: LimitCheck): check is { ok: false; key: never; reason: string } {
  if (!check.ok) {
    emitUiEvent({ type: "limit", key: check.key, reason: check.reason });
    return true;
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* Badges                                                              */
/* ------------------------------------------------------------------ */

export function unlockBadge(id: BadgeId) {
  if (getState().badges[id]) return;
  setState((s) => ({ ...s, badges: { ...s.badges, [id]: now() } }));
  emitUiEvent({ type: "badge", id });
}

/* ------------------------------------------------------------------ */
/* Fälle                                                               */
/* ------------------------------------------------------------------ */

export interface NewCaseInput {
  title: string;
  category: CaseItem["category"];
  company: string;
  description: string;
  purchaseDate?: string;
  amount?: number;
  priority: CaseItem["priority"];
  documentIds?: string[];
  letters?: LetterDraft[];
  deadlines?: Omit<Deadline, "id" | "done" | "caseId">[];
  /** Herkunft der Schreiben für den Verlauf */
  letterSource?: string;
}

export function createCase(input: NewCaseInput): { ok: true; id: string } | { ok: false } {
  const check = checkLimit(getState(), "activeCases");
  if (guard(check)) return { ok: false };
  const id = uid("case");
  const ts = now();
  const { deadlines: initialDeadlines, letterSource, ...fields } = input;
  const item: CaseItem = {
    id,
    ...fields,
    status: input.letters?.length ? "schreiben_vorbereitet" : "neu",
    createdAt: ts,
    updatedAt: ts,
    documentIds: input.documentIds ?? [],
    deadlines: (initialDeadlines ?? []).map((d) => ({ ...d, id: uid("dl"), done: false, caseId: id })),
    comments: [],
    letters: input.letters ?? [],
    events: [
      { id: uid("ev"), type: "created", title: "Fall angelegt", at: ts },
      ...(input.letters?.length
        ? [{ id: uid("ev"), type: "letter" as const, title: letterSource ?? "Schreiben aus dem Assistenten übernommen", at: ts }]
        : []),
    ],
  };
  setState((s) =>
    withUsageWarnings(
      withActivity(
        {
          ...s,
          cases: [item, ...s.cases],
          documents: s.documents.map((d) => (input.documentIds?.includes(d.id) ? { ...d, caseId: id } : d)),
        },
        { icon: "case", title: "Neuer Fall angelegt", detail: item.title, href: caseHref(id) },
      ),
    ),
  );
  return { ok: true, id };
}

export function updateCase(id: string, patch: Partial<Omit<CaseItem, "id">>) {
  setState((s) => patchCase(s, id, (c) => ({ ...c, ...patch })));
}

export function setCaseStatus(id: string, status: CaseStatus, origin?: { x: number; y: number }) {
  const current = getState().cases.find((c) => c.id === id);
  if (!current || current.status === status) return;
  const reopening = current.status === "geloest" || current.status === "geschlossen";
  if (reopening && status !== "geloest" && status !== "geschlossen") {
    if (guard(checkLimit(getState(), "activeCases"))) return;
  }
  const label = STATUS_META[status].label;
  const resolved = status === "geloest";
  const firstWin = resolved && !getState().flags.celebratedFirstResolve;

  setState((s) => {
    let next = patchCase(s, id, (c) => ({
      ...c,
      status,
      resolvedAt: resolved ? now() : c.resolvedAt,
      events: [...c.events, { id: uid("ev"), type: "status", title: `Status: ${label}`, at: now() }],
    }));
    next = withActivity(next, {
      icon: "status",
      title: "Status geändert",
      detail: `${current.title} → ${label}`,
      href: caseHref(id),
    });
    if (firstWin) next = { ...next, flags: { ...next.flags, celebratedFirstResolve: true } };
    return next;
  });

  if (firstWin) {
    emitUiEvent({ type: "confetti", origin });
    unlockBadge("erster-sieg");
  }
}

export function deleteCase(id: string) {
  setState((s) => ({
    ...s,
    cases: s.cases.filter((c) => c.id !== id),
    documents: s.documents.map((d) => (d.caseId === id ? { ...d, caseId: undefined } : d)),
  }));
}

export function addComment(caseId: string, body: string) {
  setState((s) =>
    patchCase(s, caseId, (c) => ({
      ...c,
      comments: [...c.comments, { id: uid("cm"), body, at: now(), author: "Du" }],
      events: [...c.events, { id: uid("ev"), type: "comment", title: "Notiz hinzugefügt", description: body.slice(0, 80), at: now() }],
    })),
  );
}

export function deleteComment(caseId: string, commentId: string) {
  setState((s) => patchCase(s, caseId, (c) => ({ ...c, comments: c.comments.filter((m) => m.id !== commentId) })));
}

export function addDeadline(caseId: string, deadline: Omit<Deadline, "id" | "done" | "caseId">) {
  setState((s) =>
    withActivity(
      patchCase(s, caseId, (c) => ({
        ...c,
        deadlines: [...c.deadlines, { ...deadline, id: uid("dl"), done: false, caseId }],
        events: [
          ...c.events,
          { id: uid("ev"), type: "deadline", title: "Frist hinzugefügt", description: `${deadline.title} · ${formatDate(deadline.dueDate)}`, at: now() },
        ],
      })),
      { icon: "deadline", title: "Frist hinzugefügt", detail: deadline.title, href: caseHref(caseId) },
    ),
  );
}

export function toggleDeadline(caseId: string, deadlineId: string) {
  setState((s) =>
    patchCase(s, caseId, (c) => ({
      ...c,
      deadlines: c.deadlines.map((d) => (d.id === deadlineId ? { ...d, done: !d.done } : d)),
    })),
  );
}

export function removeDeadline(caseId: string, deadlineId: string) {
  setState((s) => patchCase(s, caseId, (c) => ({ ...c, deadlines: c.deadlines.filter((d) => d.id !== deadlineId) })));
}

/** Verbraucht eine KI-Analyse (z. B. eine neue Unterhaltung mit dem Assistenten). */
export function consumeAnalysis(): boolean {
  if (guard(checkLimit(getState(), "analyses"))) return false;
  setState((s) => withUsageWarnings({ ...s, usage: { ...s.usage, analysesUsed: s.usage.analysesUsed + 1 } }));
  return true;
}

/** Verbraucht ein KI-Schreiben aus dem Kontingent. */
export function consumeLetter(): boolean {
  if (guard(checkLimit(getState(), "letters"))) return false;
  setState((s) => withUsageWarnings({ ...s, usage: { ...s.usage, lettersUsed: s.usage.lettersUsed + 1 } }));
  return true;
}

export function addLetter(caseId: string, letter: Omit<LetterDraft, "id" | "createdAt">) {
  setState((s) =>
    withActivity(
      patchCase(s, caseId, (c) => ({
        ...c,
        status: c.status === "neu" || c.status === "in_bearbeitung" ? "schreiben_vorbereitet" : c.status,
        letters: [...c.letters, { ...letter, id: uid("lt"), createdAt: now() }],
        events: [...c.events, { id: uid("ev"), type: "letter", title: "Schreiben erstellt", description: letter.title, at: now() }],
      })),
      { icon: "letter", title: "Schreiben erstellt", detail: letter.title, href: caseHref(caseId) },
    ),
  );
}

export function updateLetter(caseId: string, letterId: string, patch: Partial<LetterDraft>) {
  setState((s) =>
    patchCase(s, caseId, (c) => ({ ...c, letters: c.letters.map((l) => (l.id === letterId ? { ...l, ...patch } : l)) })),
  );
}

export function markLetterSent(caseId: string, letterId: string) {
  setState((s) =>
    withActivity(
      patchCase(s, caseId, (c) => ({
        ...c,
        status: "versendet",
        letters: c.letters.map((l) => (l.id === letterId ? { ...l, sentAt: now() } : l)),
        events: [
          ...c.events,
          { id: uid("ev"), type: "message_out", title: "Als versendet markiert", at: now() },
          { id: uid("ev"), type: "status", title: "Status: Versendet", at: now() },
        ],
      })),
      { icon: "letter", title: "Schreiben versendet", detail: getState().cases.find((c) => c.id === caseId)?.title, href: caseHref(caseId) },
    ),
  );
}

/* ------------------------------------------------------------------ */
/* Dokumente                                                           */
/* ------------------------------------------------------------------ */

export function guessDocumentKind(name: string, mime: string): DocumentKind {
  const n = name.toLowerCase();
  if (mime.startsWith("image/")) return "foto";
  if (/rechnung|invoice|abbuchung/.test(n)) return "rechnung";
  if (/vertrag|contract|agb/.test(n)) return "vertrag";
  if (/beleg|bon|quittung|receipt/.test(n)) return "kaufbeleg";
  if (/schreiben|brief|letter/.test(n)) return "schreiben";
  return "sonstiges";
}

/** Datei-Metadaten; echte `File`-Objekte werden zusätzlich lokal abgelegt (IndexedDB). */
export type UploadInput = { name: string; size: number; type: string } | File;

export function addDocuments(files: UploadInput[], opts: { caseId?: string; contractId?: string; kinds?: DocumentKind[] } = {}): DocumentItem[] {
  const total = files.reduce((sum, f) => sum + f.size, 0);
  if (guard(checkLimit(getState(), "storage", total))) return [];
  const docs: DocumentItem[] = files.map((f, i) => ({
    id: uid("doc"),
    name: f.name,
    size: f.size,
    mimeType: f.type || "application/octet-stream",
    kind: opts.kinds?.[i] ?? guessDocumentKind(f.name, f.type),
    uploadedAt: now(),
    caseId: opts.caseId,
    contractId: opts.contractId,
    analysis: { status: "none" },
  }));
  setState((s) => {
    let next: AppState = {
      ...s,
      documents: [...docs, ...s.documents],
      usage: { ...s.usage, storageBytes: s.usage.storageBytes + total },
      contracts: opts.contractId
        ? s.contracts.map((c) => (c.id === opts.contractId ? { ...c, documentIds: [...c.documentIds, ...docs.map((d) => d.id)] } : c))
        : s.contracts,
    };
    if (opts.caseId) {
      next = patchCase(next, opts.caseId, (c) => ({
        ...c,
        documentIds: [...c.documentIds, ...docs.map((d) => d.id)],
        events: [
          ...c.events,
          ...docs.map((d) => ({ id: uid("ev"), type: "document" as const, title: "Dokument hinzugefügt", description: d.name, at: now() })),
        ],
      }));
    }
    next = withActivity(next, {
      icon: "document",
      title: docs.length === 1 ? "Dokument hochgeladen" : `${docs.length} Dokumente hochgeladen`,
      detail: docs.map((d) => d.name).join(", "),
      href: "/dokumente/",
    });
    return withUsageWarnings(next);
  });
  docs.forEach((d, i) => {
    const f = files[i];
    if (typeof Blob !== "undefined" && f instanceof Blob) {
      putFile(d.id, f).catch(() => updateDocument(d.id, { storeFailed: true }));
    }
  });
  if (getState().documents.length >= 10) unlockBadge("ordnung");
  return docs;
}

export function updateDocument(id: string, patch: Partial<DocumentItem>) {
  setState((s) => ({ ...s, documents: s.documents.map((d) => (d.id === id ? { ...d, ...patch } : d)) }));
}

export function assignDocumentToCase(docId: string, caseId: string | undefined) {
  setState((s) => {
    const doc = s.documents.find((d) => d.id === docId);
    if (!doc) return s;
    let next: AppState = {
      ...s,
      documents: s.documents.map((d) => (d.id === docId ? { ...d, caseId } : d)),
      cases: s.cases.map((c) => ({ ...c, documentIds: c.documentIds.filter((id) => id !== docId) })),
    };
    if (caseId) {
      next = patchCase(next, caseId, (c) => ({
        ...c,
        documentIds: [...c.documentIds, docId],
        events: [...c.events, { id: uid("ev"), type: "document", title: "Dokument zugeordnet", description: doc.name, at: now() }],
      }));
    }
    return next;
  });
}

const pendingPurge = new Map<string, ReturnType<typeof setTimeout>>();

/** Löscht ein Dokument. Die Datei bleibt 15 Sekunden erhalten, damit „Rückgängig“ möglich ist. */
export function removeDocument(id: string): DocumentItem | undefined {
  const doc = getState().documents.find((d) => d.id === id);
  if (!doc) return undefined;
  setState((s) => ({
    ...s,
    documents: s.documents.filter((d) => d.id !== id),
    cases: s.cases.map((c) => ({ ...c, documentIds: c.documentIds.filter((d) => d !== id) })),
    contracts: s.contracts.map((c) => ({ ...c, documentIds: c.documentIds.filter((d) => d !== id) })),
    usage: { ...s.usage, storageBytes: Math.max(0, s.usage.storageBytes - doc.size) },
  }));
  pendingPurge.set(
    id,
    setTimeout(() => {
      pendingPurge.delete(id);
      deleteFile(id).catch(() => undefined);
    }, 15_000),
  );
  return doc;
}

export function restoreDocument(doc: DocumentItem) {
  clearTimeout(pendingPurge.get(doc.id));
  pendingPurge.delete(doc.id);
  setState((s) => {
    if (s.documents.some((d) => d.id === doc.id)) return s;
    const caseExists = doc.caseId && s.cases.some((c) => c.id === doc.caseId);
    const restored = { ...doc, caseId: caseExists ? doc.caseId : undefined };
    return {
      ...s,
      documents: [restored, ...s.documents].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)),
      cases: caseExists ? s.cases.map((c) => (c.id === doc.caseId ? { ...c, documentIds: [...c.documentIds, doc.id] } : c)) : s.cases,
      contracts: s.contracts.map((c) => (c.id === doc.contractId ? { ...c, documentIds: [...c.documentIds, doc.id] } : c)),
      usage: { ...s.usage, storageBytes: s.usage.storageBytes + doc.size },
    };
  });
}

/**
 * Dokumentenanalyse. Im Demo-Modus ohne KI-Anbindung werden ausschließlich
 * Dateiinformationen ausgewertet – und das wird auch klar so benannt.
 */
export async function analyzeDocument(id: string): Promise<boolean> {
  if (guard(checkLimit(getState(), "analyses"))) return false;
  setState((s) =>
    withUsageWarnings({
      ...s,
      usage: { ...s.usage, analysesUsed: s.usage.analysesUsed + 1 },
      documents: s.documents.map((d) => (d.id === id ? { ...d, analysis: { status: "pending" } } : d)),
    }),
  );
  await new Promise((r) => setTimeout(r, 1600));
  const doc = getState().documents.find((d) => d.id === id);
  if (!doc) return false;
  const linkedCase = getState().cases.find((c) => c.id === doc.caseId);
  updateDocument(id, {
    analysis: {
      status: "done",
      simulated: true,
      summary:
        "Demo-Analyse: Ohne angebundene KI werden nur Dateiinformationen ausgewertet. Mit aktivierter Analyse erkennt KLARFALL hier Beträge, Fristen und Vertragspartner.",
      facts: [
        { label: "Dateityp", value: doc.mimeType },
        { label: "Größe", value: formatBytes(doc.size) },
        { label: "Hochgeladen", value: formatDate(doc.uploadedAt) },
        { label: "Zugeordnet", value: linkedCase?.title ?? "Keinem Fall" },
      ],
    },
  });
  setState((s) => withActivity(s, { icon: "document", title: "Dokument analysiert", detail: doc.name, href: "/dokumente/" }));
  return true;
}

/* ------------------------------------------------------------------ */
/* Verträge                                                            */
/* ------------------------------------------------------------------ */

export function addContract(input: Omit<Contract, "id" | "status" | "documentIds">) {
  const id = uid("ctr");
  setState((s) =>
    withActivity(
      { ...s, contracts: [{ ...input, id, status: "aktiv", documentIds: [] }, ...s.contracts] },
      { icon: "contract", title: "Vertrag hinzugefügt", detail: `${input.provider} · ${input.name}`, href: "/vertraege/" },
    ),
  );
  return id;
}

export function updateContract(id: string, patch: Partial<Contract>) {
  setState((s) => ({ ...s, contracts: s.contracts.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
}

export function removeContract(id: string) {
  setState((s) => ({
    ...s,
    contracts: s.contracts.filter((c) => c.id !== id),
    documents: s.documents.map((d) => (d.contractId === id ? { ...d, contractId: undefined } : d)),
  }));
}

export interface CancelContractInput {
  letter: { subject: string; body: string };
  /** Gewünschter Termin (ISO); sonst nächstmöglicher Zeitpunkt */
  date?: string;
  createCase: boolean;
}

/** Bereitet eine Kündigung vor – optional als Fall mit Schreiben und Frist zur Bestätigung. */
export function cancelContract(id: string, input: CancelContractInput): { caseId?: string } {
  const contract = getState().contracts.find((c) => c.id === id);
  if (!contract) return {};
  const { earliestEnd } = computeContractDates(contract);
  const effective = input.date && new Date(input.date) > earliestEnd ? new Date(input.date) : earliestEnd;
  const effectiveIso = effective.toISOString();
  let caseId: string | undefined;
  if (input.createCase) {
    const res = createCase({
      title: `Kündigung ${contract.provider} – ${contract.name}`,
      category: "kuendigung",
      company: contract.provider,
      description: `Kündigung zum ${input.date ? formatDate(effectiveIso) : `nächstmöglichen Zeitpunkt (voraussichtlich ${formatDate(effectiveIso)})`}.`,
      priority: "mittel",
      letterSource: "Kündigungsschreiben aus der Vertragsübersicht",
      letters: [{ id: uid("lt"), title: "Kündigungsschreiben", recipient: contract.provider, subject: input.letter.subject, body: input.letter.body, createdAt: now() }],
      deadlines: [
        {
          title: "Kündigungsbestätigung prüfen",
          dueDate: addDays(new Date(), 14).toISOString(),
          kind: "eigene",
          note: "Hat der Anbieter die Kündigung schriftlich bestätigt? Falls nicht: nachhaken.",
        },
      ],
    });
    if (res.ok) caseId = res.id;
  }
  setState((s) =>
    withNotification(
      withActivity(
        {
          ...s,
          contracts: s.contracts.map((c) =>
            c.id === id ? { ...c, status: "gekuendigt", cancellation: { requestedAt: now(), effectiveDate: effectiveIso, confirmed: false, caseId } } : c,
          ),
        },
        { icon: "contract", title: "Kündigung vorbereitet", detail: `${contract.provider} zum ${formatDate(effectiveIso)}`, href: contractHref(id) },
      ),
      {
        kind: "frist",
        title: "Kündigungsbestätigung im Blick behalten",
        body: `Sobald ${contract.provider} die Kündigung bestätigt, kannst du sie hier als bestätigt markieren.`,
        href: contractHref(id),
      },
    ),
  );
  return { caseId };
}

export function setCancellationConfirmed(id: string, confirmed: boolean) {
  setState((s) => ({
    ...s,
    contracts: s.contracts.map((c) => (c.id === id && c.cancellation ? { ...c, cancellation: { ...c.cancellation, confirmed } } : c)),
  }));
}

/** Kündigung zurücknehmen (z. B. versehentlich markiert oder mit dem Anbieter geeinigt). */
export function reactivateContract(id: string) {
  setState((s) => ({ ...s, contracts: s.contracts.map((c) => (c.id === id ? { ...c, status: "aktiv", cancellation: undefined } : c)) }));
}

/* ------------------------------------------------------------------ */
/* Benachrichtigungen                                                  */
/* ------------------------------------------------------------------ */

export function markNotificationRead(id: string, read = true) {
  setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read } : n)) }));
}

export function markAllNotificationsRead() {
  setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
}

export function deleteNotification(id: string): AppNotification | undefined {
  const removed = getState().notifications.find((n) => n.id === id);
  setState((s) => ({ ...s, notifications: s.notifications.filter((n) => n.id !== id) }));
  return removed;
}

export function restoreNotification(n: AppNotification) {
  setState((s) =>
    s.notifications.some((x) => x.id === n.id)
      ? s
      : { ...s, notifications: [...s.notifications, n].sort((a, b) => b.at.localeCompare(a.at)) },
  );
}

const reminderTitle = (days: number) => (days === 0 ? "Frist heute" : days === 1 ? "Frist morgen" : `Frist in ${days} Tagen`);

/**
 * Erinnert einmalig an Fristen, die in den eingestellten Vorlauf fallen
 * (Einstellungen → Benachrichtigungen). Läuft beim App-Start und wenn
 * sich der Vorlauf ändert. Mit Push-Erlaubnis zusätzlich als System-
 * Benachrichtigung (nativ später über das Capacitor-Plugin).
 */
export function syncDeadlineReminders(at = new Date()) {
  const s = getState();
  const lead = s.profile.preferences.deadlineReminderDays;
  const done = new Set(s.flags.remindedDeadlines ?? []);
  const due = getUpcomingDeadlines(s, lead, at).filter((d) => d.days >= 0 && !done.has(`${d.id}@${d.dueDate.slice(0, 10)}`));
  if (due.length === 0) return 0;

  setState((cur) => {
    let next = cur;
    for (const d of due) {
      next = withNotification(next, {
        kind: "frist",
        title: reminderTitle(d.days),
        body: `${d.title} · ${d.source.label}`,
        href: d.source.type === "case" ? caseHref(d.source.caseId) : contractHref(d.source.contractId),
      });
    }
    const keys = due.map((d) => `${d.id}@${d.dueDate.slice(0, 10)}`);
    return { ...next, flags: { ...next.flags, remindedDeadlines: [...(next.flags.remindedDeadlines ?? []), ...keys].slice(-200) } };
  });

  const push = s.profile.preferences.pushNotifications && typeof Notification !== "undefined" && Notification.permission === "granted";
  if (push) {
    for (const d of due) {
      try {
        new Notification(`KLARFALL · ${reminderTitle(d.days)}`, { body: d.title, tag: d.id });
      } catch {
        /* z. B. mobile Browser ohne Notification-Konstruktor */
      }
    }
  }
  return due.length;
}

/* ------------------------------------------------------------------ */
/* Tarif                                                               */
/* ------------------------------------------------------------------ */

export function nextBillingDate(state = getState()) {
  const since = new Date(state.profile.planSince);
  const next = new Date();
  next.setDate(Math.min(since.getDate(), 28));
  if (next <= new Date()) next.setMonth(next.getMonth() + 1);
  return next;
}

/**
 * Upgrades gelten sofort, Downgrades zum Ende des Abrechnungszeitraums –
 * so verliert niemand bereits bezahlte Leistungen.
 */
export function changePlan(plan: PlanId): "upgraded" | "scheduled" | "unchanged" {
  const current = getState().profile.plan;
  if (plan === current) {
    setState((s) => ({ ...s, profile: { ...s.profile, pendingPlan: undefined } }));
    return "unchanged";
  }
  if (planRank(plan) > planRank(current)) {
    setState((s) =>
      withActivity(
        { ...s, profile: { ...s.profile, plan, pendingPlan: undefined, planSince: now() } },
        { icon: "plan", title: `Tarif gewechselt zu ${PLANS[plan].name}`, href: "/einstellungen/abonnement/" },
      ),
    );
    return "upgraded";
  }
  setState((s) =>
    withActivity(
      { ...s, profile: { ...s.profile, pendingPlan: plan } },
      {
        icon: "plan",
        title: `Wechsel zu ${PLANS[plan].name} geplant`,
        detail: `ab ${formatDate(nextBillingDate(s).toISOString())}`,
        href: "/einstellungen/abonnement/",
      },
    ),
  );
  return "scheduled";
}

/**
 * Kündigung des KLARFALL-Abos (§ 312k BGB „Kündigungsbutton“): wirkt zum
 * Ende des bezahlten Zeitraums, bis dahin bleiben alle Leistungen erhalten.
 */
export function cancelSubscription(reason?: string): { effectiveDate: string; reference: string } {
  // Optionales Feedback – produktiv anonym gespeichert, nie Voraussetzung für die Kündigung.
  void reason;
  const s = getState();
  const effectiveDate = nextBillingDate(s).toISOString();
  const reference = `KF-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const planName = PLANS[s.profile.plan].name;
  setState((cur) =>
    withNotification(
      withActivity(
        { ...cur, profile: { ...cur.profile, pendingPlan: "free" } },
        { icon: "plan", title: `Abo ${planName} gekündigt`, detail: `endet am ${formatDate(effectiveDate)}`, href: "/einstellungen/abonnement/" },
      ),
      {
        kind: "tarif",
        title: "Kündigung bestätigt",
        body: `Dein ${planName}-Abo endet am ${formatDate(effectiveDate)}. Bis dahin nutzt du alle Leistungen wie gewohnt.`,
        href: "/einstellungen/abonnement/",
      },
    ),
  );
  return { effectiveDate, reference };
}

export function cancelPendingPlanChange() {
  setState((s) => ({ ...s, profile: { ...s.profile, pendingPlan: undefined } }));
}

/** Nur Demo: geplanten Wechsel sofort anwenden, um den Ablauf testen zu können. */
export function applyPendingPlanNow() {
  setState((s) =>
    s.profile.pendingPlan
      ? { ...s, profile: { ...s.profile, plan: s.profile.pendingPlan, pendingPlan: undefined, planSince: now() } }
      : s,
  );
}

/* ------------------------------------------------------------------ */
/* Profil & Einstellungen                                              */
/* ------------------------------------------------------------------ */

export function updateProfile(patch: Partial<Omit<UserProfile, "preferences">>) {
  setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
}

export function updatePreferences(patch: Partial<UserProfile["preferences"]>) {
  setState((s) => ({ ...s, profile: { ...s.profile, preferences: { ...s.profile.preferences, ...patch } } }));
}

export function completeOnboarding(data: { firstName?: string; goals: string[]; topics: string[]; reminderDays: number; emailNotifications: boolean }) {
  setState((s) => ({
    ...s,
    profile: {
      ...s.profile,
      firstName: data.firstName?.trim() || s.profile.firstName,
      onboarding: { completed: true, goals: data.goals, topics: data.topics },
      preferences: { ...s.profile.preferences, deadlineReminderDays: data.reminderDays, emailNotifications: data.emailNotifications },
    },
  }));
}

export function inviteFamilyMember(name: string, email: string) {
  setState((s) => ({
    ...s,
    profile: { ...s.profile, family: [...s.profile.family, { id: uid("fm"), name, email, status: "eingeladen" }] },
  }));
}

export function removeFamilyMember(id: string) {
  setState((s) => ({ ...s, profile: { ...s.profile, family: s.profile.family.filter((m) => m.id !== id) } }));
}

export function registerLogoClick() {
  setState((s) => ({ ...s, flags: { ...s.flags, logoClicks: s.flags.logoClicks + 1 } }));
}

/* ------------------------------------------------------------------ */
/* Assistent                                                           */
/* ------------------------------------------------------------------ */

export function upsertConversation(conversation: Conversation) {
  setState((s) => {
    const exists = s.conversations.some((c) => c.id === conversation.id);
    return {
      ...s,
      conversations: exists
        ? s.conversations.map((c) => (c.id === conversation.id ? conversation : c))
        : [conversation, ...s.conversations].slice(0, 30),
    };
  });
}

export function deleteConversation(id: string) {
  setState((s) => ({ ...s, conversations: s.conversations.filter((c) => c.id !== id) }));
}

export function clearConversations() {
  setState((s) => ({ ...s, conversations: [] }));
}

/* ------------------------------------------------------------------ */
/* Daten (DSGVO)                                                       */
/* ------------------------------------------------------------------ */

/** Art. 20 DSGVO – Datenübertragbarkeit: vollständiger Export als JSON. */
export function exportData(): string {
  return JSON.stringify({ exportedAt: now(), app: "KLARFALL", data: getState() }, null, 2);
}

/**
 * Neues Konto auf diesem Gerät: leerer Zustand mit den eigenen Angaben.
 * Vorherige lokale Daten (z. B. aus der Demo) werden ersetzt.
 */
export async function startFreshAccount(input: { email: string; firstName?: string }) {
  replaceState(createEmptyState(input));
  await clearFiles().catch(() => undefined);
}

/** Beispieldaten laden, Profil und Einstellungen aber behalten (Onboarding: „Mit Beispielen starten“). */
export function loadExampleData() {
  const current = getState();
  const seed = createSeedState();
  replaceState({
    ...seed,
    profile: { ...seed.profile, ...current.profile, plan: current.profile.plan, preferences: current.profile.preferences },
    badges: current.badges,
  });
}

/** Demo-Anmeldung: Ohne vorhandene Daten startet das Konto mit Beispieldaten unter der angegebenen Adresse. */
export function prepareDemoSignIn(email: string) {
  if (hasPersistedState()) return;
  setState((s) => ({ ...s, profile: { ...s.profile, email } }));
}

export function resetDemoData() {
  resetState();
  clearFiles().catch(() => undefined);
}

/**
 * Art. 17 DSGVO – Konto löschen. Demo: entfernt Zustand, Dateien und
 * Sitzung von diesem Gerät. Produktiv: Edge Function „delete-account“
 * löscht den Auth-Nutzer; alle Tabellen hängen per ON DELETE CASCADE daran.
 * Die Designwahl (Hell/Dunkel) ist eine Geräteeinstellung und bleibt.
 *
 * Entfernt auch die Sitzung, ohne die laufende Seite zu benachrichtigen –
 * Aufrufer laden danach vollständig neu (andere Tabs melden sich über das
 * storage-Ereignis ab).
 */
export async function deleteAccount() {
  wipePersistedState();
  await clearFiles().catch(() => undefined);
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("klarfall:") && k !== "klarfall:theme")
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* noop */
  }
}

export function importState(next: AppState) {
  replaceState(next);
}
