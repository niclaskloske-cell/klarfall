"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { streamAssistant } from "@/lib/assistant/client";
import { COMPANY_KEY, DATE_KEY, SCENARIO_CATEGORY } from "@/lib/assistant/engine";
import type { AssistantAction, AssistantBlock, ScenarioId } from "@/lib/assistant/types";
import { addDocuments, consumeAnalysis, consumeLetter, upsertConversation, type UploadInput } from "@/lib/store/actions";
import { getState } from "@/lib/store/store";
import type { NewCaseInput } from "@/lib/store/actions";
import { uid } from "@/lib/utils";
import { parseEuroToCents } from "@/lib/validation";
import type { CaseItem, ChatMessage, Conversation, LetterDraft } from "@/types/domain";

export interface SendInput {
  text: string;
  files?: UploadInput[];
  action?: AssistantAction;
  answers?: Record<string, string>;
}

export interface LiveMessage {
  conversationId: string;
  phase: "thinking" | "streaming";
  message: ChatMessage;
}

/** Startwerte, wenn der Assistent aus einem Fall heraus geöffnet wird. */
export interface ConversationSeed {
  title: string;
  scenario: ScenarioId;
  facts: Record<string, string>;
}

const CATEGORY_SCENARIO = Object.fromEntries(Object.entries(SCENARIO_CATEGORY).map(([s, c]) => [c, s])) as Record<CaseItem["category"], ScenarioId>;

export function seedFromCase(c: CaseItem): ConversationSeed {
  const scenario = CATEGORY_SCENARIO[c.category];
  const facts: Record<string, string> = { [COMPANY_KEY[scenario]]: c.company };
  const dateKey = DATE_KEY[scenario];
  if (dateKey && c.purchaseDate) facts[dateKey] = c.purchaseDate.slice(0, 10);
  if (c.amount) facts.betrag = (c.amount / 100).toFixed(2).replace(".", ",");
  if (c.description) facts.fehler = c.description;
  return { title: c.title, scenario, facts };
}

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return document.documentElement.dataset.motion === "reduce" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useAssistant() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [live, setLive] = useState<LiveMessage | null>(null);
  const [seed, setSeed] = useState<ConversationSeed | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const busy = useRef(false);

  useEffect(() => () => abortRef.current?.abort(), []);

  const send = useCallback(
    async (input: SendInput) => {
      if (busy.current) return;
      const text = input.text.trim();
      if (!text && !input.files?.length) return;

      let conv = activeId ? getState().conversations.find((c) => c.id === activeId) : undefined;
      // Kontingente ehrlich prüfen, bevor etwas passiert
      if (!conv && !consumeAnalysis()) return;
      if (input.action === "draft_letter" && !consumeLetter()) return;

      busy.current = true;
      const now = new Date().toISOString();
      if (!conv) {
        conv = {
          id: uid("cv"),
          title: seed?.title ?? (text.slice(0, 60) || "Neue Unterhaltung"),
          scenario: seed?.scenario,
          facts: seed?.facts ?? {},
          messages: [],
          createdAt: now,
          updatedAt: now,
        };
        setSeed(null);
      }

      let attachments: ChatMessage["attachments"];
      if (input.files?.length) {
        const docs = addDocuments(input.files);
        attachments = docs.map((d) => ({ name: d.name, size: d.size, documentId: d.id }));
      }

      const userMsg: ChatMessage = { id: uid("msg"), role: "user", content: text || "Dokumente hochgeladen", at: now, attachments };
      conv = { ...conv, messages: [...conv.messages, userMsg], updatedAt: now };
      upsertConversation(conv);
      setActiveId(conv.id);

      const assistantMsg: ChatMessage = { id: uid("msg"), role: "assistant", content: "", blocks: [], at: now };
      setLive({ conversationId: conv.id, phase: "thinking", message: assistantMsg });

      const controller = new AbortController();
      abortRef.current = controller;
      const profile = getState().profile;
      let content = "";
      const blocks: AssistantBlock[] = [];
      let status: ChatMessage["status"];

      try {
        const stream = streamAssistant(
          {
            messages: conv.messages.map((m) => ({ role: m.role, content: m.content })),
            scenario: conv.scenario as ScenarioId | undefined,
            facts: conv.facts,
            action: input.action,
            answers: input.answers,
            attachments: attachments?.map(({ name, size }) => ({ name, size })),
          },
          { signal: controller.signal, sender: profile, instant: prefersReducedMotion() },
        );
        for await (const event of stream) {
          if (event.t === "meta") {
            conv = { ...conv, scenario: event.scenario, facts: event.facts, title: event.title || conv.title };
          } else if (event.t === "delta") {
            content += event.text;
          } else if (event.t === "block") {
            blocks.push(event.block);
          } else if (event.t === "error") {
            content = event.message;
            status = "error";
          }
          setLive({ conversationId: conv.id, phase: content || blocks.length ? "streaming" : "thinking", message: { ...assistantMsg, content, blocks: [...blocks] } });
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") status = "stopped";
        else {
          status = "error";
          content = "Da ist etwas schiefgelaufen. Bitte versuche es noch einmal.";
        }
      } finally {
        const finalMsg: ChatMessage = { ...assistantMsg, content, blocks, status, at: new Date().toISOString() };
        upsertConversation({ ...conv, messages: [...conv.messages, finalMsg], updatedAt: finalMsg.at });
        setLive(null);
        abortRef.current = null;
        busy.current = false;
      }
    },
    [activeId, seed],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const startNew = useCallback(
    (nextSeed: ConversationSeed | null = null) => {
      abortRef.current?.abort();
      setActiveId(null);
      setSeed(nextSeed);
    },
    [],
  );

  return { activeId, setActiveId, live, send, stop, startNew, seed };
}

/** Vorbelegung für „Als Fall speichern“ – nur aus tatsächlich genannten Angaben. */
export function prefillFromConversation(conv: Conversation): Partial<NewCaseInput> {
  const scenario = (conv.scenario ?? "allgemein") as ScenarioId;
  const f = conv.facts;
  const dateKey = DATE_KEY[scenario];
  const date = (dateKey && f[dateKey]) || f.kaufdatum_geschaetzt;
  const letters: LetterDraft[] = conv.messages
    .flatMap((m) => m.blocks ?? [])
    .filter((b): b is Extract<AssistantBlock, { type: "letter" }> => b.type === "letter")
    .map((b) => ({ id: uid("lt"), title: b.title ?? "Schreiben aus dem Assistenten", recipient: b.recipient, subject: b.subject, body: b.body, createdAt: new Date().toISOString() }));
  const documentIds = conv.messages.flatMap((m) => m.attachments?.map((a) => a.documentId).filter((id): id is string => !!id) ?? []);
  const firstUser = conv.messages.find((m) => m.role === "user")?.content ?? "";
  return {
    category: SCENARIO_CATEGORY[scenario],
    title: conv.title,
    company: f[COMPANY_KEY[scenario]] ?? "",
    description: [firstUser, f.fehler].filter(Boolean).join("\n"),
    purchaseDate: date ? new Date(date).toISOString() : undefined,
    amount: f.betrag ? parseEuroToCents(f.betrag) : undefined,
    priority: scenario === "betrug" ? "hoch" : "mittel",
    documentIds,
    letters,
  };
}
