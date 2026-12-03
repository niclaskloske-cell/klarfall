"use client";

import { Banknote, FileX2, FlaskConical, History, MessageSquarePlus, PackageX, Plane, ShieldAlert, Trash2, Undo2, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { useAppUi } from "@/components/layout/app-ui-context";
import { Stagger, StaggerItem } from "@/components/motion/primitives";
import { PageSkeleton } from "@/components/states/states";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CATEGORY_META } from "@/config/case-meta";
import { assistantMode } from "@/lib/assistant/client";
import { SCENARIO_CATEGORY } from "@/lib/assistant/engine";
import type { AssistantAction, ScenarioId } from "@/lib/assistant/types";
import { formatRelative } from "@/lib/format";
import { PENDING_PROMPT_KEY, takePendingFiles, type PendingPrompt } from "@/lib/speech";
import { deleteConversation } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import type { Conversation } from "@/types/domain";
import { AssistantMessage, ThinkingIndicator, UserBubble } from "./chat-message";
import { Composer, type ComposerHandle } from "./composer";
import { prefillFromConversation, seedFromCase, useAssistant } from "./use-assistant";

const EXAMPLES: { icon: LucideIcon; text: string }[] = [
  { icon: PackageX, text: "Mein Fernseher funktioniert nach vier Monaten nicht mehr" },
  { icon: FileX2, text: "Ich möchte meine Mitgliedschaft im Fitnessstudio kündigen" },
  { icon: Banknote, text: "Mein Stromanbieter hat 89,90 € doppelt abgebucht" },
  { icon: ShieldAlert, text: "Ich habe eine SMS mit einem Paket-Link bekommen und soll eine Zollgebühr zahlen" },
  { icon: Plane, text: "Mein Flug kam 4 Stunden zu spät an" },
  { icon: Undo2, text: "Ich will eine Online-Bestellung zurückschicken" },
];

export function AssistantView() {
  const state = useAppState();
  const router = useRouter();
  const params = useSearchParams();
  const { openNewCase } = useAppUi();
  const { activeId, setActiveId, live, send, stop, startNew, seed } = useAssistant();
  const composer = useRef<ComposerHandle>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const handledParams = useRef(false);

  const conversation = state?.conversations.find((c) => c.id === activeId);
  const messages = conversation?.messages ?? [];
  const busy = !!live;

  // Übergaben: vom Dashboard (?neu=1), aus einem Fall (?fall=…) oder Verlauf (?c=…)
  useEffect(() => {
    if (!state || handledParams.current) return;
    handledParams.current = true;
    const caseId = params.get("fall");
    const convId = params.get("c");
    if (params.get("neu")) {
      const raw = sessionStorage.getItem(PENDING_PROMPT_KEY);
      sessionStorage.removeItem(PENDING_PROMPT_KEY);
      if (raw) {
        try {
          const pending = JSON.parse(raw) as PendingPrompt;
          const stashed = takePendingFiles();
          void send({ text: pending.text, files: stashed.length ? stashed : pending.attachments });
        } catch {
          /* ungültige Übergabe ignorieren */
        }
      }
    } else if (caseId) {
      const c = state.cases.find((x) => x.id === caseId);
      if (c) {
        startNew(seedFromCase(c));
        composer.current?.setText(`Zu meinem Fall „${c.title}“: `);
      }
    } else if (convId && state.conversations.some((c) => c.id === convId)) {
      setActiveId(convId);
    }
    if (params.toString()) router.replace("/assistent/", { scroll: false });
  }, [state, params, send, startNew, setActiveId, router]);

  // Mitscrollen, solange man unten ist
  const stick = useRef(true);
  useEffect(() => {
    const onScroll = () => {
      stick.current = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useLayoutEffect(() => {
    if (!stick.current || (messages.length === 0 && !live)) return;
    window.scrollTo({ top: document.documentElement.scrollHeight });
  }, [live, messages.length]);

  /** Eigene Eingaben holen die Ansicht immer nach unten. */
  const sendAndFollow = useCallback(
    (input: Parameters<typeof send>[0]) => {
      stick.current = true;
      void send(input);
    },
    [send],
  );

  const handleAction = useCallback(
    (id: AssistantAction) => {
      if (id === "draft_letter") sendAndFollow({ text: "Bitte bereite ein Schreiben vor.", action: "draft_letter" });
      else if (id === "explain_more") sendAndFollow({ text: "Kannst du das genauer erklären?", action: "explain_more" });
      else if (id === "upload") composer.current?.openFilePicker();
      else if (id === "open_contracts") router.push("/vertraege/");
      else if (id === "save_case" && conversation) openNewCase(prefillFromConversation(conversation));
    },
    [sendAndFollow, router, conversation, openNewCase],
  );

  if (!state) return <PageSkeleton rows={2} />;

  const lastAssistantIndex = messages.findLastIndex((m) => m.role === "assistant");
  const empty = messages.length === 0 && !live;

  return (
    <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden lg:block" aria-label="Unterhaltungen">
        <div className="sticky top-24">
          <Button variant="outline" className="w-full justify-start" onClick={() => startNew()}>
            <MessageSquarePlus /> Neue Unterhaltung
          </Button>
          <ConversationList conversations={state.conversations} activeId={activeId} onSelect={setActiveId} onNew={() => startNew()} />
        </div>
      </aside>

      <div className="flex min-h-[calc(100dvh-180px)] min-w-0 flex-col lg:min-h-[calc(100dvh-140px)]">
        <header className="mb-4 flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">{conversation?.title ?? seed?.title ?? "KI-Assistent"}</h1>
            {conversation?.scenario && conversation.scenario !== "allgemein" && (
              <p className="text-xs text-muted-foreground">{CATEGORY_META[SCENARIO_CATEGORY[conversation.scenario as ScenarioId]].label}</p>
            )}
          </div>
          {assistantMode === "local" && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-border-strong px-2.5 text-xs font-medium text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40">
                  <FlaskConical className="size-3.5" /> Demo
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64">
                Im Demo-Modus antwortet KLARFALL mit geprüften Textbausteinen statt mit einem Sprachmodell. Deine Eingaben bleiben auf diesem Gerät.
              </TooltipContent>
            </Tooltip>
          )}
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Verlauf anzeigen" onClick={() => setHistoryOpen(true)}>
            <History />
          </Button>
          {!empty && (
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Neue Unterhaltung" onClick={() => startNew()}>
              <MessageSquarePlus />
            </Button>
          )}
        </header>

        <div className="flex-1" aria-live="polite" aria-busy={busy}>
          {empty ? (
            <Welcome onPick={(text) => sendAndFollow({ text })} seeded={!!seed} />
          ) : (
            <div className="space-y-7 pb-6">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <UserBubble key={m.id} message={m} />
                ) : (
                  <AssistantMessage
                    key={m.id}
                    message={m}
                    handlers={{
                      onAction: handleAction,
                      onAnswer: (answers, summary) => sendAndFollow({ text: summary, answers }),
                      interactive: i === lastAssistantIndex && !busy,
                      disabled: busy,
                    }}
                  />
                ),
              )}
              {live && live.conversationId === conversation?.id && (
                live.phase === "thinking" ? (
                  <ThinkingIndicator />
                ) : (
                  <AssistantMessage message={live.message} streaming handlers={{ onAction: handleAction, onAnswer: () => {}, interactive: false, disabled: true }} />
                )
              )}
            </div>
          )}
        </div>

        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 mt-2 lg:bottom-4">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 -bottom-[calc(4.5rem+env(safe-area-inset-bottom))] -z-10 bg-gradient-to-t from-background from-60% to-transparent lg:-bottom-4" />
          <Composer
            ref={composer}
            busy={busy}
            onStop={stop}
            onSubmit={({ text, files }) => sendAndFollow({ text, files })}
            placeholder={messages.length ? "Antworte oder frag nach …" : "Beschreibe dein Anliegen …"}
          />
          <p className="mt-2 hidden text-center text-[11px] text-muted-foreground lg:block">KLARFALL kann sich irren und ersetzt keine Rechtsberatung.</p>
        </div>
      </div>

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent side="bottom" className="max-h-[80dvh]">
          <SheetHeader>
            <SheetTitle>Unterhaltungen</SheetTitle>
            <SheetDescription>Gespeichert auf diesem Gerät.</SheetDescription>
          </SheetHeader>
          <div className="overflow-y-auto px-4 pb-6">
            <ConversationList
              conversations={state.conversations}
              activeId={activeId}
              onSelect={(id) => {
                setActiveId(id);
                setHistoryOpen(false);
              }}
              onNew={() => {
                startNew();
                setHistoryOpen(false);
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Welcome({ onPick, seeded }: { onPick: (text: string) => void; seeded: boolean }) {
  return (
    <div className="flex flex-col items-center pt-4 pb-8 text-center sm:pt-10">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }} className="relative mb-5">
        <div aria-hidden className="absolute inset-0 -z-10 scale-[2.2] rounded-full bg-gradient-brand opacity-20 blur-2xl" />
        <div className="grid size-16 place-items-center rounded-[20px] border border-border bg-card shadow-md">
          <LogoMark className="size-10" />
        </div>
      </motion.div>
      <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{seeded ? "Was möchtest du zu deinem Fall wissen?" : "Wobei kann ich helfen?"}</h2>
      <p className="mt-2 max-w-md text-[15px] text-muted-foreground">
        Beschreibe dein Anliegen in eigenen Worten. Ich ordne es ein, frage nach, was fehlt, und bereite auf Wunsch ein Schreiben vor.
      </p>
      <p className="mt-2 text-xs text-muted-foreground lg:hidden">KLARFALL kann sich irren und ersetzt keine Rechtsberatung.</p>
      {!seeded && (
        <Stagger as="ul" className="mt-8 grid w-full gap-2 text-left sm:grid-cols-2">
          {EXAMPLES.map((e) => (
            <StaggerItem as="li" key={e.text}>
              <button
                type="button"
                onClick={() => onPick(e.text)}
                className="group flex h-full w-full items-start gap-3 rounded-2xl border border-border bg-card p-3.5 text-left text-sm shadow-xs transition-all outline-none hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-strong">
                  <e.icon className="size-4" />
                </span>
                <span className="pt-1 leading-snug">{e.text}</span>
              </button>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </div>
  );
}

function ConversationList({
  conversations,
  activeId,
  onSelect,
  onNew,
}: {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
}) {
  if (!conversations.length) {
    return <p className="mt-4 px-1 text-sm text-muted-foreground">Noch keine Unterhaltungen. Deine Gespräche erscheinen hier.</p>;
  }
  return (
    <ul className="mt-4 space-y-0.5">
      {[...conversations]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((c) => {
          const scenario = (c.scenario ?? "allgemein") as ScenarioId;
          const Icon = CATEGORY_META[SCENARIO_CATEGORY[scenario]].icon;
          const active = c.id === activeId;
          return (
            <li key={c.id} className="group relative">
              <button
                type="button"
                onClick={() => onSelect(c.id)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex w-full items-start gap-2.5 rounded-xl py-2.5 pr-10 pl-2.5 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  active ? "bg-card shadow-xs ring-1 ring-border" : "hover:bg-accent",
                )}
              >
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{c.title}</span>
                  <span className="block text-xs text-muted-foreground">{formatRelative(c.updatedAt)}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteConversation(c.id);
                  if (active) onNew();
                }}
                aria-label={`Unterhaltung „${c.title}“ löschen`}
                className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-opacity hover:bg-destructive-soft hover:text-destructive-strong focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          );
        })}
    </ul>
  );
}
