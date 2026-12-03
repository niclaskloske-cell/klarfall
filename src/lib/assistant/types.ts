/**
 * Protokoll zwischen Chat-Oberfläche und Assistent.
 * Im Demo-Modus antwortet die lokale Engine (lib/assistant/engine.ts), im
 * Produktivbetrieb die Supabase Edge Function „assistant“. Beide liefern
 * dieselben Ereignisse; die Edge Function streamt sie als NDJSON
 * (eine JSON-Zeile pro Ereignis).
 */

export type ScenarioId =
  | "mangel"
  | "kuendigung"
  | "rechnung"
  | "betrug"
  | "widerruf"
  | "reise"
  | "allgemein";

export interface QuestionField {
  key: string;
  label: string;
  placeholder?: string;
  type: "text" | "date" | "currency" | "choice";
  options?: string[];
  optional?: boolean;
}

export interface Source {
  label: string;
  href: string;
}

export type AssistantAction =
  | "draft_letter"
  | "save_case"
  | "upload"
  | "explain_more"
  | "open_contracts";

export type AssistantBlock =
  | { type: "text"; text: string }
  | { type: "questions"; title: string; fields: QuestionField[] }
  | { type: "explain"; title: string; items: { title: string; body: string; cite?: string }[] }
  | { type: "steps"; title: string; steps: string[] }
  | { type: "checklist"; title: string; items: { text: string; tone: "ok" | "warn" | "danger" }[] }
  | { type: "caveat"; text: string }
  | { type: "sources"; items: Source[] }
  | { type: "letter"; title?: string; recipient: string; subject: string; body: string }
  | { type: "actions"; items: { id: AssistantAction; label: string }[] };

export type StreamEvent =
  | { t: "meta"; scenario: ScenarioId; facts: Record<string, string>; title: string }
  | { t: "delta"; text: string }
  | { t: "block"; block: AssistantBlock }
  | { t: "done" }
  | { t: "error"; message: string };

export interface AssistantRequest {
  messages: { role: "user" | "assistant"; content: string }[];
  scenario?: ScenarioId;
  facts?: Record<string, string>;
  action?: AssistantAction;
  /** Antworten aus einem Rückfrage-Formular (Schlüssel aus QuestionField.key) */
  answers?: Record<string, string>;
  attachments?: { name: string; size: number }[];
}
