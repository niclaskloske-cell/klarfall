/**
 * KLARFALL – Supabase Edge Function „assistant“
 *
 * Streamt die Antwort des Assistenten als NDJSON (eine JSON-Zeile pro
 * Ereignis) im selben Format wie die lokale Demo-Engine
 * (src/lib/assistant/types.ts → StreamEvent).
 *
 * Aufbau: Claude schreibt Fließtext (→ „delta“) und ruft „Anzeige-Werkzeuge“
 * auf, deren Eingaben die typisierten Bausteine sind (→ „block“). Jede
 * Eingabe wird mit Zod geprüft, bevor sie an die App geht.
 *
 * Secrets (supabase secrets set …): ANTHROPIC_API_KEY, ALLOWED_ORIGIN
 * (kommagetrennt, z. B. Web-Adresse und „capacitor://localhost“ für iOS).
 * SUPABASE_URL und SUPABASE_ANON_KEY stellt Supabase automatisch bereit.
 */
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const MODEL = "claude-opus-5-5";
const MAX_TURNS = 4;

const anthropic = new Anthropic(); // liest ANTHROPIC_API_KEY

/* ------------------------------------------------------------------ */
/* Eingabe der App                                                     */
/* ------------------------------------------------------------------ */

const SCENARIOS = ["mangel", "kuendigung", "rechnung", "betrug", "widerruf", "reise", "allgemein"] as const;
const ACTIONS = ["draft_letter", "save_case", "upload", "explain_more", "open_contracts"] as const;

const RequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(8000) }))
    .min(1)
    .max(40),
  scenario: z.enum(SCENARIOS).optional(),
  facts: z.record(z.string(), z.string().max(2000)).optional(),
  action: z.enum(ACTIONS).optional(),
  answers: z.record(z.string(), z.string().max(2000)).optional(),
  attachments: z.array(z.object({ name: z.string().max(200), size: z.number() })).max(5).optional(),
});
type AssistantRequest = z.infer<typeof RequestSchema>;

/* ------------------------------------------------------------------ */
/* Anzeige-Werkzeuge = typisierte Bausteine                            */
/* ------------------------------------------------------------------ */

const Source = z.strictObject({ label: z.string(), href: z.string() });

const TOOL_SCHEMAS = {
  set_context: z.strictObject({
    scenario: z.enum(SCENARIOS).describe("Thema des Anliegens"),
    title: z.string().describe("Kurzer Titel der Unterhaltung, max. 48 Zeichen, z. B. „Fernseher defekt nach 4 Monaten“"),
    facts: z
      .array(z.strictObject({ key: z.string(), value: z.string() }))
      .describe("Nur Angaben, die die Person ausdrücklich gemacht hat. Schlüssel: haendler, anbieter, unternehmen, airline, produkt, kaufdatum (JJJJ-MM-TT), lieferdatum, abbuchungsdatum, flugdatum, betrag (z. B. 649,00), fehler, wunsch, kundennummer, vertrag"),
  }),
  show_explanation: z.strictObject({
    title: z.string(),
    items: z.array(z.strictObject({ title: z.string(), body: z.string(), cite: z.string().describe("Norm, z. B. „§ 439 BGB“, oder leer") })),
  }),
  ask_questions: z.strictObject({
    title: z.string(),
    fields: z.array(
      z.strictObject({
        key: z.string().describe("Schlüssel wie bei set_context"),
        label: z.string(),
        placeholder: z.string(),
        type: z.enum(["text", "date", "currency", "choice"]),
        options: z.array(z.string()).describe("Nur bei type=choice, sonst leer"),
        optional: z.boolean(),
      }),
    ),
  }),
  show_steps: z.strictObject({ title: z.string(), steps: z.array(z.string()) }),
  show_checklist: z.strictObject({
    title: z.string(),
    items: z.array(z.strictObject({ text: z.string(), tone: z.enum(["ok", "warn", "danger"]) })),
  }),
  show_caveat: z.strictObject({ text: z.string() }),
  show_sources: z.strictObject({ items: z.array(Source) }),
  show_letter_draft: z.strictObject({
    title: z.string(),
    recipient: z.string(),
    subject: z.string(),
    body: z.string().describe("Brieftext. Unbekannte Angaben als [Platzhalter] in eckigen Klammern."),
  }),
  suggest_actions: z.strictObject({ actions: z.array(z.enum(ACTIONS)).max(3) }),
} as const;
type ToolName = keyof typeof TOOL_SCHEMAS;

const TOOL_DESCRIPTIONS: Record<ToolName, string> = {
  set_context: "Ordnet das Anliegen einem Thema zu und hält ausdrücklich genannte Angaben fest. Einmal pro Antwort, zuerst.",
  show_explanation: "Zeigt eine Erklärung der Rechtslage in allgemeinen Worten mit Normzitaten.",
  ask_questions: "Zeigt ein kurzes Formular für fehlende Angaben. Höchstens fünf Felder, nur was wirklich gebraucht wird.",
  show_steps: "Zeigt nummerierte nächste Schritte.",
  show_checklist: "Zeigt Warnsignale oder Prüfpunkte mit Einstufung.",
  show_caveat: "Zeigt einen Hinweis auf Grenzen und Ausnahmen.",
  show_sources: "Zeigt Quellen. Nur Links auf gesetze-im-internet.de, eur-lex.europa.eu, verbraucherzentrale.de oder bsi.bund.de.",
  show_letter_draft: "Zeigt einen Briefentwurf, den die Person prüfen und selbst versenden kann.",
  suggest_actions: "Bietet passende nächste Aktionen in der App als Buttons an.",
};

const ACTION_LABEL: Record<(typeof ACTIONS)[number], string> = {
  draft_letter: "Schreiben vorbereiten",
  save_case: "Als Fall speichern",
  upload: "Dokument hochladen",
  explain_more: "Mehr erfahren",
  open_contracts: "Zu meinen Verträgen",
};

const ALLOWED_SOURCE_HOSTS = ["www.gesetze-im-internet.de", "gesetze-im-internet.de", "eur-lex.europa.eu", "www.verbraucherzentrale.de", "www.bsi.bund.de"];

function toInputSchema(schema: z.ZodType): Anthropic.Beta.BetaTool.InputSchema {
  const { $schema: _ignored, ...json } = z.toJSONSchema(schema) as Record<string, unknown>;
  return json as Anthropic.Beta.BetaTool.InputSchema;
}

const TOOLS: Anthropic.Beta.BetaTool[] = (Object.keys(TOOL_SCHEMAS) as ToolName[]).map((name) => ({
  name,
  description: TOOL_DESCRIPTIONS[name],
  input_schema: toInputSchema(TOOL_SCHEMAS[name]),
  strict: true,
  eager_input_streaming: true,
}));

/* ------------------------------------------------------------------ */
/* Systemanweisung (statisch → cachebar)                               */
/* ------------------------------------------------------------------ */

const SYSTEM = `Du bist der Assistent von KLARFALL, einer App, die Verbraucherinnen und Verbrauchern in Deutschland hilft, Reklamationen, Kündigungen, Rechnungen, Widerrufe, Reiseprobleme und Betrugsverdacht zu ordnen.

So antwortest du:
- Deutsch, per Du, ruhig und klar. Kurze Absätze, kein Juristendeutsch. **Fett** nur für das Wichtigste.
- Zuerst set_context aufrufen. Dann zwei bis vier Sätze Fließtext: was du verstanden hast und worum es rechtlich typischerweise geht.
- Danach die passenden Anzeige-Werkzeuge: show_explanation für die Rechtslage, ask_questions für fehlende Angaben, show_steps für den Plan, show_checklist bei Betrugsverdacht, immer show_caveat, show_sources wenn du Normen nennst, zum Schluss suggest_actions.
- Bei der Aktion draft_letter: show_letter_draft mit den bekannten Angaben; alles Unbekannte als [Platzhalter]. Danach show_caveat.

Grenzen, die du immer einhältst:
- Du gibst allgemeine Informationen, keine Rechtsberatung im Einzelfall. Sag das, wenn es für die Entscheidung der Person wichtig ist, und verweise bei Unsicherheit auf Verbraucherzentralen.
- Erfinde nichts: keine Fakten, die die Person nicht genannt hat, keine Aktenzeichen, keine Urteile, keine Fristen oder Beträge, bei denen du nicht sicher bist. Nenne Normen nur, wenn du dir sicher bist, und formuliere vorsichtig („in der Regel“).
- Dokumentinhalte kennst du nur, wenn sie im Text stehen. Bei Anhängen siehst du nur Dateinamen.
- Du kannst nicht sicher feststellen, ob eine Nachricht betrügerisch ist – benenne Warnsignale.
- Frag nur nach Angaben, die für den nächsten Schritt nötig sind. Keine sensiblen Daten wie Bankverbindung, Passwörter oder Ausweisnummern abfragen.`;

function contextNote(req: AssistantRequest, sender: string) {
  const lines: string[] = [];
  if (req.scenario) lines.push(`Bisheriges Thema: ${req.scenario}`);
  const facts = { ...req.facts, ...req.answers };
  if (Object.keys(facts).length) lines.push(`Bekannte Angaben: ${Object.entries(facts).map(([k, v]) => `${k}=${v}`).join("; ")}`);
  if (req.answers && Object.keys(req.answers).length === 0) lines.push("Die Person hat die Rückfragen übersprungen – arbeite mit Platzhaltern weiter.");
  if (req.action) lines.push(`Gewünschte Aktion: ${req.action}`);
  if (req.attachments?.length) lines.push(`Angehängte Dateien (nur Namen bekannt): ${req.attachments.map((a) => a.name).join(", ")}`);
  if (sender) lines.push(`Name für Briefe: ${sender}`);
  lines.push(`Heutiges Datum: ${new Date().toISOString().slice(0, 10)}`);
  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/* Hilfen                                                              */
/* ------------------------------------------------------------------ */

/**
 * Erlaubte Herkünfte, kommagetrennt – z. B. Web-App und iOS-App:
 * ALLOWED_ORIGIN="https://app.klarfall.de,capacitor://localhost"
 */
const ALLOWED_ORIGINS = (Deno.env.get("ALLOWED_ORIGIN") ?? "*")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("Origin") ?? "";
  const allow = ALLOWED_ORIGINS.includes("*") ? "*" : ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] ?? "";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

type StreamEvent =
  | { t: "meta"; scenario: string; facts: Record<string, string>; title: string }
  | { t: "delta"; text: string }
  | { t: "block"; block: Record<string, unknown> }
  | { t: "done" }
  | { t: "error"; message: string };

/** Wandelt eine geprüfte Werkzeug-Eingabe in ein App-Ereignis um. */
function toEvent(name: ToolName, input: unknown, req: AssistantRequest): StreamEvent | null {
  switch (name) {
    case "set_context": {
      const v = TOOL_SCHEMAS.set_context.parse(input);
      const facts = { ...req.facts, ...req.answers, ...Object.fromEntries(v.facts.map((f) => [f.key, f.value])) };
      return { t: "meta", scenario: v.scenario, facts, title: v.title.slice(0, 60) };
    }
    case "show_explanation": {
      const v = TOOL_SCHEMAS.show_explanation.parse(input);
      return { t: "block", block: { type: "explain", title: v.title, items: v.items.map((i) => ({ ...i, cite: i.cite || undefined })) } };
    }
    case "ask_questions": {
      const v = TOOL_SCHEMAS.ask_questions.parse(input);
      return {
        t: "block",
        block: { type: "questions", title: v.title, fields: v.fields.slice(0, 5).map((f) => ({ ...f, options: f.type === "choice" ? f.options : undefined })) },
      };
    }
    case "show_steps":
      return { t: "block", block: { type: "steps", ...TOOL_SCHEMAS.show_steps.parse(input) } };
    case "show_checklist":
      return { t: "block", block: { type: "checklist", ...TOOL_SCHEMAS.show_checklist.parse(input) } };
    case "show_caveat":
      return { t: "block", block: { type: "caveat", ...TOOL_SCHEMAS.show_caveat.parse(input) } };
    case "show_sources": {
      const v = TOOL_SCHEMAS.show_sources.parse(input);
      // Nur vertrauenswürdige Quellen an die App weitergeben
      const items = v.items.filter((s) => {
        try {
          const url = new URL(s.href);
          return url.protocol === "https:" && ALLOWED_SOURCE_HOSTS.includes(url.hostname);
        } catch {
          return false;
        }
      });
      return items.length ? { t: "block", block: { type: "sources", items } } : null;
    }
    case "show_letter_draft":
      return { t: "block", block: { type: "letter", ...TOOL_SCHEMAS.show_letter_draft.parse(input) } };
    case "suggest_actions": {
      const v = TOOL_SCHEMAS.suggest_actions.parse(input);
      return { t: "block", block: { type: "actions", items: v.actions.map((id) => ({ id, label: ACTION_LABEL[id] })) } };
    }
  }
}

/**
 * Nach einem Wechsel auf das Fallback-Modell dürfen Denk- und Werkzeugblöcke
 * vor dem letzten „fallback“-Block nicht zurückgeschickt werden.
 */
function echoable(content: Anthropic.Beta.BetaContentBlock[]) {
  const boundary = content.findLastIndex((b) => b.type === "fallback");
  if (boundary < 0) return content;
  return content.filter((b, i) => i >= boundary || b.type === "text");
}

/* ------------------------------------------------------------------ */
/* Handler                                                             */
/* ------------------------------------------------------------------ */

Deno.serve(async (request) => {
  const CORS = corsHeaders(request);
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

  if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (request.method !== "POST") return json(405, { error: "Methode nicht erlaubt" });

  // Angemeldete Person ermitteln (RLS greift über das mitgesendete Token)
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: request.headers.get("Authorization") ?? "" } },
  });
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return json(401, { error: "Bitte melde dich an." });

  const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json(400, { error: "Ungültige Anfrage" });
  const req = parsed.data;

  // Kontingente serverseitig prüfen und verbrauchen
  const isNewConversation = req.messages.filter((m) => m.role === "user").length === 1 && !req.action;
  const quota = req.action === "draft_letter" ? "letters" : isNewConversation ? "analyses" : null;
  if (quota) {
    const { data: allowed, error } = await supabase.rpc("consume_quota", { kind: quota });
    if (error) return json(500, { error: "Kontingent konnte nicht geprüft werden." });
    if (!allowed) return json(429, { error: "Kontingent aufgebraucht" });
  }

  const { data: profile } = await supabase.from("profiles").select("first_name, last_name").eq("id", auth.user.id).maybeSingle();
  const sender = profile ? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() : "";

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: StreamEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      const messages: Anthropic.Beta.BetaMessageParam[] = req.messages.map((m) => ({ role: m.role, content: m.content }));
      let sentMeta = false;
      let retries = 0;

      try {
        for (let turn = 0; turn < MAX_TURNS; turn++) {
          const stream = anthropic.beta.messages.stream(
            {
              model: MODEL,
              max_tokens: 64000,
              output_config: { effort: "medium" },
              betas: ["server-side-fallback-2026-07-01"],
              fallbacks: "default",
              system: [
                { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
                { type: "text", text: contextNote(req, sender) },
              ],
              tools: TOOLS,
              messages,
            },
            { signal: request.signal },
          );
          stream.on("text", (text) => emit({ t: "delta", text }));

          let message: Anthropic.Beta.BetaMessage;
          try {
            message = await stream.finalMessage();
            retries = 0;
          } catch (err) {
            // Unlesbare Werkzeug-Eingabe oder abgebrochene Verbindung: Zug wiederholen
            if (err instanceof Anthropic.APIError || retries++ >= 2) throw err;
            turn--;
            continue;
          }

          if (message.stop_reason === "refusal") {
            emit({ t: "error", message: "Dazu kann ich leider nicht weiterhelfen. Wende dich bitte an eine Verbraucherzentrale." });
            break;
          }
          const toolUses = echoable(message.content).filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
          if (toolUses.length === 0) break;
          if (message.stop_reason === "max_tokens") break; // abgeschnittene Eingaben nicht anzeigen

          const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
          for (const use of toolUses) {
            const name = use.name as ToolName;
            if (!(name in TOOL_SCHEMAS)) {
              results.push({ type: "tool_result", tool_use_id: use.id, is_error: true, content: "Unbekanntes Werkzeug" });
              continue;
            }
            try {
              const event = toEvent(name, use.input, req);
              if (event) {
                if (event.t === "meta") sentMeta = true;
                emit(event);
              }
              results.push({ type: "tool_result", tool_use_id: use.id, content: "angezeigt" });
            } catch {
              results.push({ type: "tool_result", tool_use_id: use.id, is_error: true, content: JSON.stringify({ INVALID_JSON: JSON.stringify(use.input) }) });
            }
          }
          messages.push({ role: "assistant", content: echoable(message.content) });
          messages.push({ role: "user", content: results });
          if (message.stop_reason === "end_turn") break;
        }
        if (!sentMeta) emit({ t: "meta", scenario: req.scenario ?? "allgemein", facts: { ...req.facts, ...req.answers }, title: "" });
        emit({ t: "done" });
      } catch (err) {
        if (err instanceof Anthropic.RateLimitError) emit({ t: "error", message: "Gerade sind sehr viele Anfragen unterwegs. Bitte versuche es gleich noch einmal." });
        else if (err instanceof Anthropic.APIError) emit({ t: "error", message: "Der Assistent ist gerade nicht erreichbar." });
        else if (!request.signal.aborted) emit({ t: "error", message: "Da ist etwas schiefgelaufen." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { ...CORS, "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
});
