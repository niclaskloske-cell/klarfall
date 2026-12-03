"use client";

import { CircleSlash, FileText, TriangleAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { formatBytes } from "@/lib/format";
import { PLAYFUL_THINKING, THINKING_MESSAGES } from "@/lib/loading-messages";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types/domain";
import { AssistantBlockView, RichText, type BlockHandlers } from "./assistant-blocks";

export function AssistantAvatar({ pulsing }: { pulsing?: boolean }) {
  return (
    <span className="relative mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl border border-border bg-card shadow-xs">
      {pulsing && <span aria-hidden className="absolute inset-0 animate-ping rounded-xl bg-brand/20 [animation-duration:1.6s]" />}
      <LogoMark className="relative size-5" />
    </span>
  );
}

export function UserBubble({ message }: { message: ChatMessage }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="flex justify-end">
      <div className="flex max-w-[88%] flex-col items-end gap-1.5 sm:max-w-[75%]">
        {message.attachments?.length ? (
          <ul className="flex flex-wrap justify-end gap-1.5">
            {message.attachments.map((a) => (
              <li key={a.name} className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-1.5 text-xs">
                <FileText className="size-3.5 text-brand-strong" />
                <span className="max-w-40 truncate font-medium">{a.name}</span>
                <span className="text-muted-foreground">{formatBytes(a.size)}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="rounded-3xl rounded-br-lg bg-brand-solid px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap text-white shadow-[0_6px_20px_-10px_rgb(53_84_240/0.6)]">
          {message.content}
        </div>
      </div>
    </motion.div>
  );
}

export function AssistantMessage({
  message,
  handlers,
  streaming,
}: {
  message: ChatMessage;
  handlers: BlockHandlers;
  streaming?: boolean;
}) {
  const blocks = message.blocks ?? [];
  return (
    <div className="flex gap-3">
      <AssistantAvatar />
      <div className="min-w-0 flex-1 space-y-3.5 pt-1">
        {message.content && <RichText text={message.content} streaming={streaming && blocks.length === 0} />}
        <AnimatePresence initial={!!streaming}>
          {blocks.map((b, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
              <AssistantBlockView block={b} handlers={handlers} />
            </motion.div>
          ))}
        </AnimatePresence>
        {message.status === "stopped" && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CircleSlash className="size-3.5" /> Antwort angehalten
          </p>
        )}
        {message.status === "error" && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-destructive-strong">
            <TriangleAlert className="size-3.5" /> Antwort fehlgeschlagen
          </p>
        )}
      </div>
    </div>
  );
}

/** Denk-Zustand mit wechselnden Statusmeldungen (gelegentlich verspielt – Easter Egg #7). */
export function ThinkingIndicator() {
  const [messages] = useState(() => (Math.random() < 0.25 ? PLAYFUL_THINKING : THINKING_MESSAGES));
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % messages.length), 1100);
    return () => clearInterval(id);
  }, [messages.length]);
  return (
    <div className="flex gap-3" role="status" aria-live="polite">
      <AssistantAvatar pulsing />
      <div className="flex h-8 items-center gap-2.5 pt-1">
        <span className="flex gap-1" aria-hidden>
          {[0, 1, 2].map((d) => (
            <motion.span
              key={d}
              className="size-1.5 rounded-full bg-brand"
              animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }}
            />
          ))}
        </span>
        <AnimatePresence mode="wait">
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className={cn("animate-shimmer bg-gradient-to-r from-muted-foreground via-foreground to-muted-foreground bg-[length:200%_100%] bg-clip-text text-sm text-transparent")}
          >
            {messages[i]} …
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
