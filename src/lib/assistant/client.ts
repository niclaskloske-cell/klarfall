import { SITE } from "@/config/site";
import { runEngine, type EngineOptions } from "./engine";
import type { AssistantRequest, StreamEvent } from "./types";

/**
 * Einheitlicher Zugang zum Assistenten.
 * - Demo-Modus: lokale, regelbasierte Engine (keine Daten verlassen das Gerät).
 * - Produktiv: Supabase Edge Function „assistant“, die NDJSON streamt.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const assistantMode: "local" | "remote" = !SITE.demoMode && SUPABASE_URL && SUPABASE_ANON_KEY ? "remote" : "local";

export interface StreamOptions extends EngineOptions {
  signal?: AbortSignal;
  /** Liefert das Zugriffstoken der angemeldeten Person (nur „remote“). */
  getAccessToken?: () => Promise<string | undefined>;
  /** true = ohne künstliche Tippverzögerung (z. B. bei reduzierter Bewegung) */
  instant?: boolean;
}

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Abgebrochen", "AbortError"));
    const id = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        reject(new DOMException("Abgebrochen", "AbortError"));
      },
      { once: true },
    );
  });
}

async function* streamLocal(req: AssistantRequest, opts: StreamOptions): AsyncGenerator<StreamEvent> {
  const instant = opts.instant ?? false;
  await wait(instant ? 150 : 900 + Math.random() * 500, opts.signal);
  for (const event of runEngine(req, opts)) {
    if (event.t === "delta" && !instant) {
      // In kleinen Wortgruppen ausgeben – wirkt wie echtes Streaming.
      const parts = event.text.match(/\S+\s*|\s+/g) ?? [event.text];
      for (let i = 0; i < parts.length; i += 2) {
        yield { t: "delta", text: parts.slice(i, i + 2).join("") };
        await wait(18 + Math.random() * 22, opts.signal);
      }
      continue;
    }
    if (event.t === "block" && !instant) await wait(200, opts.signal);
    yield event;
  }
}

async function* streamRemote(req: AssistantRequest, opts: StreamOptions): AsyncGenerator<StreamEvent> {
  const token = (await opts.getAccessToken?.()) ?? SUPABASE_ANON_KEY;
  const res = await fetch(`${SUPABASE_URL}/functions/v1/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY!, Authorization: `Bearer ${token}` },
    body: JSON.stringify(req),
    signal: opts.signal,
  });
  if (res.status === 429) {
    yield { t: "error", message: "Dein Kontingent für diesen Monat ist aufgebraucht." };
    return;
  }
  if (!res.ok || !res.body) {
    yield { t: "error", message: "Der Assistent ist gerade nicht erreichbar. Bitte versuche es gleich noch einmal." };
    return;
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let nl: number;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      try {
        yield JSON.parse(line) as StreamEvent;
      } catch {
        // Unvollständige oder fehlerhafte Zeile überspringen
      }
    }
  }
}

export function streamAssistant(req: AssistantRequest, opts: StreamOptions = {}): AsyncGenerator<StreamEvent> {
  return assistantMode === "remote" ? streamRemote(req, opts) : streamLocal(req, opts);
}
