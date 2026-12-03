/**
 * Regelbasierte Assistenz-Engine für den Demo-Modus.
 *
 * Sie erzeugt dieselben Stream-Ereignisse wie das spätere Sprachmodell
 * (siehe supabase/functions/assistant), arbeitet aber ausschließlich mit
 * geprüften Textbausteinen und Normzitaten. Sie erfindet keine Fakten:
 * Was nicht aus der Eingabe hervorgeht, wird nachgefragt oder als
 * [Platzhalter] markiert. Keine Abhängigkeit vom Browser – läuft überall.
 */
import { GUIDANCE, letterTemplate, type LetterExtras } from "@/lib/guidance";
import { addDays, addMonths, formatCurrency, formatDate } from "@/lib/format";
import type { CaseCategory } from "@/types/domain";
import type { AssistantAction, AssistantBlock, AssistantRequest, QuestionField, ScenarioId, StreamEvent } from "./types";

export type Facts = Record<string, string>;

export const SCENARIO_CATEGORY: Record<ScenarioId, CaseCategory> = {
  mangel: "reklamation",
  kuendigung: "kuendigung",
  rechnung: "rechnung",
  betrug: "betrug",
  widerruf: "widerruf",
  reise: "reise",
  allgemein: "sonstiges",
};

/** Schlüssel, unter denen das Unternehmen bzw. Datum je Szenario liegt. */
export const COMPANY_KEY: Record<ScenarioId, string> = {
  mangel: "haendler",
  kuendigung: "anbieter",
  rechnung: "unternehmen",
  betrug: "absender",
  widerruf: "haendler",
  reise: "airline",
  allgemein: "unternehmen",
};
export const DATE_KEY: Partial<Record<ScenarioId, string>> = {
  mangel: "kaufdatum",
  rechnung: "abbuchungsdatum",
  widerruf: "lieferdatum",
  reise: "flugdatum",
};

/* ------------------------------------------------------------------ */
/* Erkennung                                                           */
/* ------------------------------------------------------------------ */

const KEYWORDS: Record<Exclude<ScenarioId, "allgemein">, RegExp[]> = {
  betrug: [/phishing/, /betrug/, /verdächtig/, /\bsms\b/, /link/, /paket.*(zoll|gebühr|zustell)/, /gewinnspiel/, /abzocke/, /fake/, /passwort|\btan\b|\bpin\b/, /konto.*gesperrt/],
  reise: [/flug/, /airline/, /verspät/, /annull/, /\bgepäck/, /lufthansa|ryanair|eurowings|condor/, /\bzug\b|\bbahn\b|\bice\b|s-bahn|regionalbahn/, /zu spät (an|angekommen)/],
  widerruf: [/widerruf/, /zurückschick/, /zurücksend/, /retour/, /online bestellt/, /gefällt (mir )?nicht/, /passt nicht/],
  kuendigung: [/kündig/, /vertrag beenden/, /\babo\b/, /laufzeit/, /fitnessstudio/, /handyvertrag/, /mitgliedschaft/],
  rechnung: [/rechnung/, /abbuchung/, /abgebucht/, /doppelt/, /lastschrift/, /zu viel/, /berechnet/, /mahnung/, /nachzahlung/],
  mangel: [/defekt/, /kaputt/, /funktioniert (nicht|nach)/, /geht nicht/, /nicht mehr/, /mangel/, /reklam/, /gewährleistung/, /garantie/, /kein bild/, /flackert/, /springt nicht an/, /lädt nicht/],
};

export function detectScenario(text: string): ScenarioId {
  const t = text.toLowerCase();
  let best: ScenarioId = "allgemein";
  let bestScore = 0;
  for (const [id, patterns] of Object.entries(KEYWORDS) as [Exclude<ScenarioId, "allgemein">, RegExp[]][]) {
    const score = patterns.reduce((n, p) => n + (p.test(t) ? 1 : 0), 0);
    if (score > bestScore) {
      best = id;
      bestScore = score;
    }
  }
  return best;
}

const NUMBER_WORDS: Record<string, number> = {
  einem: 1, einen: 1, einer: 1, eins: 1, ein: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8,
  neun: 9, zehn: 10, elf: 11, zwölf: 12, dreizehn: 13, vierzehn: 14, fünfzehn: 15, sechzehn: 16, achtzehn: 18, zwanzig: 20,
  anderthalb: 1.5, eineinhalb: 1.5,
};

function toNumber(word: string) {
  const n = Number(word.replace(",", "."));
  return Number.isFinite(n) ? n : NUMBER_WORDS[word.toLowerCase()];
}

function isoDay(d: Date) {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12)).toISOString().slice(0, 10);
}

/** Zieht Fakten aus Freitext. Konservativ: lieber nachfragen als raten. */
export function extractFacts(text: string, scenario: ScenarioId, now = new Date()): Facts {
  const facts: Facts = {};

  // Zeitraum: „nach vier Monaten“, „seit 3 Wochen“, „vor einem Jahr“
  const span = text.match(/\b(?:nach|seit|vor|knapp|etwa|ungefähr)\s+(?:etwa\s+|knapp\s+|ungefähr\s+)?([\wäöü,]+)\s+(Monat|Monaten|Woche|Wochen|Jahr|Jahren)\b/i);
  if (span) {
    const n = toNumber(span[1]);
    if (n !== undefined) {
      const unit = span[2].toLowerCase();
      const months = unit.startsWith("monat") ? n : unit.startsWith("woche") ? n / 4.345 : n * 12;
      facts.monate = String(Math.round(months * 10) / 10);
    }
  }

  // Produkt: „Mein Fernseher“, „Meine neue Waschmaschine“
  const product = text.match(/\b(?:[Mm]ein|[Mm]eine|[Mm]einen|[Uu]nser|[Uu]nsere)\s+(?:(?:neue[rns]?|alte[rns]?|erst)\s+)?([A-ZÄÖÜ][\wäöüß-]{2,})/);
  if (product && !/^(Vertrag|Flug|Konto|Rechnung|Bestellung|Paket|Abo)$/i.test(product[1])) facts.produkt = product[1];

  // Betrag: „649 €“, „1.299,00 Euro“
  const amount = text.match(/(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)\s?(?:€|euro\b|eur\b)/i);
  if (amount) facts.betrag = amount[1];

  // Datum: 03.08.2026 oder 2026-08-03
  const date = text.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/) ?? text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (date) {
    const [d, m, y] = date[0].includes("-") ? [date[3], date[2], date[1]] : [date[1], date[2], date[3]];
    const parsed = new Date(Number(y), Number(m) - 1, Number(d));
    if (!Number.isNaN(parsed.getTime())) {
      const key = DATE_KEY[scenario];
      if (key) facts[key] = isoDay(parsed);
    }
  }
  // Kaufdatum aus Zeitraum ableiten, wenn kein Datum genannt wurde
  if (scenario === "mangel" && !facts.kaufdatum && facts.monate) {
    facts.kaufdatum_geschaetzt = isoDay(addMonths(now, -Math.round(Number(facts.monate))));
  }

  // Unternehmen nur bei eindeutigen Mustern: „bei X gekauft“ oder Rechtsformzusatz
  const company =
    text.match(/\bbei\s+([A-ZÄÖÜ][\w&.-]+(?:\s[A-ZÄÖÜ][\w&.-]+){0,2})\s+(?:gekauft|bestellt|abgeschlossen|gebucht)/) ??
    text.match(/\b([A-ZÄÖÜ][\w&.-]+(?:\s[A-ZÄÖÜ][\w&.-]+){0,2}\s(?:GmbH|AG|SE|KG|Ltd\.?))/);
  if (company) facts[COMPANY_KEY[scenario]] = company[1].trim();

  if (scenario === "reise") {
    const flight = text.match(/\b([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(\d{2,4})\b/);
    if (flight) facts.flugnummer = `${flight[1]}${flight[2]}`;
    const hours = text.match(/(\d+(?:,\d)?|\w+)\s+Stunden?\b/i);
    const h = hours ? toNumber(hours[1]) : undefined;
    if (/annull|gestrichen|ausgefallen/i.test(text)) facts.verspaetung = "annulliert";
    else if (h !== undefined) facts.verspaetung = h < 3 ? "unter 3 Stunden" : h < 4 ? "3 bis 4 Stunden" : "mehr als 4 Stunden";
    if (/\b(zug|bahn|ice|ic|regionalbahn)\b/i.test(text)) {
      facts.verkehrsmittel = "bahn";
      delete facts.verspaetung;
      delete facts.flugnummer;
      const minutes = h !== undefined ? h * 60 : Number(text.match(/(\d+)\s*min/i)?.[1] ?? NaN);
      if (Number.isFinite(minutes)) facts.bahn_stunden = minutes >= 120 ? "ab 120 Minuten" : minutes >= 60 ? "60 bis 119 Minuten" : "unter 60 Minuten";
    }
  }
  if (scenario === "betrug") facts.nachricht = text.slice(0, 600);
  return facts;
}

/* ------------------------------------------------------------------ */
/* Inhalte je Szenario                                                 */
/* ------------------------------------------------------------------ */

interface Scenario {
  title: (f: Facts, firstMessage: string) => string;
  questions: QuestionField[];
  /** Optional: Fragen abhängig von bereits bekannten Fakten */
  questionsFor?: (f: Facts) => QuestionField[];
  /** Felder, ohne die kein sinnvolles Schreiben möglich ist */
  required: string[];
  requiredFor?: (f: Facts) => string[];
  intro: (f: Facts) => string;
  explain: (f: Facts, now: Date) => AssistantBlock[];
  plan: (f: Facts, now: Date) => AssistantBlock[];
  actions: AssistantAction[];
  actionsFor?: (f: Facts) => AssistantAction[];
}

const BAHN_SOURCE = { label: "Verordnung (EU) 2021/782 – Fahrgastrechte im Eisenbahnverkehr", href: "https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:32021R0782" };

const sourcesFor = (s: ScenarioId, f: Facts = {}): AssistantBlock => ({
  type: "sources",
  items: s === "reise" && f.verkehrsmittel === "bahn" ? [BAHN_SOURCE] : GUIDANCE[SCENARIO_CATEGORY[s]].sources,
});
const caveatFor = (s: ScenarioId, f: Facts = {}): AssistantBlock => ({
  type: "caveat",
  text:
    s === "reise" && f.verkehrsmittel === "bahn"
      ? "Bei außergewöhnlichen Umständen (z. B. extreme Wetterlagen) kann die Entschädigung entfallen. Für Fernbusse und Schiffe gelten eigene Regeln."
      : GUIDANCE[SCENARIO_CATEGORY[s]].caveat,
});

function monthsSince(f: Facts, now: Date): number | undefined {
  const date = f.kaufdatum ?? f.kaufdatum_geschaetzt;
  if (date) return (now.getTime() - new Date(date).getTime()) / (30.44 * 86_400_000);
  return f.monate ? Number(f.monate) : undefined;
}

function short(text: string, max = 48) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()} …` : clean;
}

const SCENARIOS: Record<ScenarioId, Scenario> = {
  mangel: {
    title: (f, m) => (f.produkt ? `${f.produkt} defekt${f.monate ? ` nach ${f.monate.replace(".", ",")} Monaten` : ""}` : short(m)),
    questions: [
      { key: "haendler", label: "Wo hast du gekauft?", placeholder: "z. B. Elektronik Nord GmbH", type: "text" },
      { key: "kaufdatum", label: "Kaufdatum", type: "date" },
      { key: "betrag", label: "Kaufpreis", placeholder: "0,00", type: "currency", optional: true },
      { key: "fehler", label: "Was genau funktioniert nicht?", placeholder: "z. B. Bild bleibt schwarz, Ton geht", type: "text", optional: true },
      { key: "wunsch", label: "Was wünschst du dir?", type: "choice", options: ["Reparatur", "Ersatzgerät", "Noch unsicher"] },
    ],
    required: ["haendler", "kaufdatum"],
    intro: (f) =>
      `Das ist ärgerlich – gut, dass du es angehst. Ich habe verstanden: ${f.produkt ? `Dein **${f.produkt}**` : "Ein gekauftes Produkt"} funktioniert ${f.monate ? `etwa **${f.monate.replace(".", ",")} ${Number(f.monate) === 1 ? "Monat" : "Monate"}** nach dem Kauf` : "seit Kurzem"} nicht mehr richtig.\n\nDas ist typischerweise ein Fall für die **gesetzliche Gewährleistung** (Mängelhaftung). Sie gilt gegenüber dem Verkäufer – unabhängig von einer freiwilligen Herstellergarantie.`,
    explain: (f, now) => {
      const months = monthsSince(f, now);
      const items: { title: string; body: string; cite?: string }[] = [
        { title: "Dein Ansprechpartner ist der Verkäufer", body: "Die Rechte aus der Gewährleistung richtest du an das Geschäft oder den Online-Shop, bei dem du gekauft hast – nicht an den Hersteller.", cite: "§ 437 BGB" },
      ];
      if (months !== undefined && months < 12) {
        items.push({
          title: "Die Beweislast spricht für dich",
          body: `Zeigt sich ein Mangel innerhalb eines Jahres nach Übergabe, wird vermutet, dass er schon beim Kauf vorlag. Mit rund ${Math.max(1, Math.round(months))} ${Math.round(months) === 1 ? "Monat" : "Monaten"} liegst du nach deinen Angaben in diesem Zeitraum.`,
          cite: "§ 477 BGB",
        });
      } else if (months !== undefined && months < 24) {
        items.push({
          title: "Gewährleistung läuft noch",
          body: "Nach deinen Angaben liegt der Kauf mehr als ein Jahr zurück. Die Gewährleistung besteht noch, du musst aber in der Regel nachweisen, dass der Mangel schon beim Kauf angelegt war. Prüfe zusätzlich eine Herstellergarantie.",
          cite: "§ 438 BGB",
        });
      } else if (months !== undefined) {
        items.push({
          title: "Gewährleistung vermutlich abgelaufen",
          body: "Nach deinen Angaben liegt der Kauf mehr als zwei Jahre zurück. Die gesetzliche Gewährleistung ist dann in der Regel verjährt. Eine freiwillige Herstellergarantie kann aber noch greifen.",
          cite: "§ 438 BGB",
        });
      }
      items.push({ title: "Zuerst kommt die Nacherfüllung", body: "Du kannst Reparatur oder Ersatz verlangen. Erst wenn das scheitert, kommen Rücktritt oder Minderung in Betracht.", cite: "§ 439 BGB" });
      return [{ type: "explain", title: "Was das für dich bedeutet", items }];
    },
    plan: (f, now) => {
      const due = formatDate(addDays(now, 14).toISOString());
      return [
        {
          type: "steps",
          title: "So gehst du jetzt vor",
          steps: [
            `Mängelanzeige an ${f.haendler ?? "den Verkäufer"} senden – ich kann sie dir gleich vorbereiten.`,
            `Eine Frist für die Rückmeldung setzen, z. B. bis zum ${due}.`,
            "Kaufbeleg und Fotos oder ein kurzes Video des Fehlers sichern.",
            "Das Gerät nicht selbst reparieren oder öffnen.",
            "Reagiert der Verkäufer nicht oder lehnt ab: Rücktritt oder Minderung prüfen, ggf. Verbraucherzentrale einbeziehen.",
          ],
        },
      ];
    },
    actions: ["draft_letter", "save_case", "upload"],
  },

  kuendigung: {
    title: (f, m) => (f.anbieter ? `Kündigung ${f.anbieter}` : f.produkt ? `Kündigung ${f.produkt}` : short(m)),
    questions: [
      { key: "anbieter", label: "Bei welchem Anbieter?", placeholder: "z. B. FitPlus Studios", type: "text" },
      { key: "vertrag", label: "Welcher Vertrag?", placeholder: "z. B. Mitgliedschaft Premium", type: "text", optional: true },
      { key: "kundennummer", label: "Kunden- oder Vertragsnummer", type: "text", optional: true },
      { key: "vertragsbeginn", label: "Vertragsbeginn", type: "date", optional: true },
    ],
    required: ["anbieter"],
    intro: (f) =>
      `Klar, lass uns ${f.anbieter ? `deinen Vertrag bei **${f.anbieter}**` : "deinen Vertrag"} sauber beenden. Eine Kündigung muss keine Begründung enthalten – wichtig sind eindeutige Angaben und ein Nachweis über den Zugang.`,
    explain: () => [
      {
        type: "explain",
        title: "Gut zu wissen",
        items: [
          { title: "Nach der Mindestlaufzeit monatlich kündbar", body: "Für viele Verträge, die ab dem 1. März 2022 geschlossen wurden, gilt nach Ablauf der Mindestlaufzeit eine Kündigungsfrist von höchstens einem Monat.", cite: "§ 309 Nr. 9 BGB" },
          { title: "Kündigungsbutton bei Online-Verträgen", body: "Konntest du den Vertrag online abschließen, muss der Anbieter auch eine Kündigung über einen gut sichtbaren Button ermöglichen.", cite: "§ 312k BGB" },
          { title: "Bestätigung anfordern", body: "Bitte um eine schriftliche Bestätigung mit dem genauen Vertragsende." },
        ],
      },
    ],
    plan: () => [
      {
        type: "steps",
        title: "So gehst du jetzt vor",
        steps: [
          "Kündigungsschreiben prüfen und Platzhalter ergänzen.",
          "Per Kündigungsbutton, E-Mail mit Lesebestätigung oder Einschreiben versenden.",
          "Bestätigung abwarten und Vertragsende in KLARFALL eintragen.",
          "Lastschriftmandat erst nach dem Vertragsende widerrufen.",
        ],
      },
    ],
    actions: ["draft_letter", "open_contracts", "save_case"],
  },

  rechnung: {
    title: (f, m) => (f.unternehmen ? `Rechnung ${f.unternehmen} prüfen` : f.produkt ? `${f.produkt}: Abbuchung prüfen` : short(m)),
    questions: [
      { key: "unternehmen", label: "Von welchem Unternehmen?", type: "text" },
      { key: "abbuchungsdatum", label: "Datum der Abbuchung", type: "date", optional: true },
      { key: "betrag", label: "Strittiger Betrag", placeholder: "0,00", type: "currency" },
      { key: "fehler", label: "Was ist falsch?", placeholder: "z. B. doppelt abgebucht", type: "text", optional: true },
    ],
    required: ["unternehmen", "betrag"],
    intro: (f) =>
      `Verstanden – du hast eine Belastung${f.betrag ? ` über **${f.betrag} €**` : ""}, die aus deiner Sicht nicht stimmt. Am besten gehst du zweigleisig vor: Einwand beim Unternehmen und – falls per Lastschrift abgebucht – die Erstattung über deine Bank im Blick behalten.`,
    explain: (f, now) => {
      const items: { title: string; body: string; cite?: string }[] = [
        { title: "Einwand konkret begründen", body: "Nenne Rechnungsnummer, Position und warum sie aus deiner Sicht falsch ist." },
        { title: "SEPA-Lastschrift: 8 Wochen", body: "Eine autorisierte SEPA-Basislastschrift kannst du in der Regel innerhalb von acht Wochen ab Belastung von deiner Bank erstatten lassen.", cite: "§ 675x BGB" },
      ];
      if (f.abbuchungsdatum) {
        const end = addDays(new Date(f.abbuchungsdatum), 56);
        items.push({
          title: end >= now ? `Erstattung bis etwa ${formatDate(end.toISOString())} möglich` : "Die 8-Wochen-Frist ist vermutlich abgelaufen",
          body: end >= now ? "Gerechnet ab dem angegebenen Abbuchungsdatum. Maßgeblich ist das Belastungsdatum auf deinem Kontoauszug." : "Bei nicht autorisierten Lastschriften gelten längere Fristen. Sprich in diesem Fall direkt mit deiner Bank.",
        });
      }
      return [{ type: "explain", title: "Was du wissen solltest", items }];
    },
    plan: (f, now) => [
      {
        type: "steps",
        title: "So gehst du jetzt vor",
        steps: [
          `Beanstandung an ${f.unternehmen ?? "das Unternehmen"} senden – mit Frist bis ${formatDate(addDays(now, 14).toISOString())}.`,
          "Kontoauszug und Rechnung als Beleg hochladen.",
          "Bei Lastschrift: Rückbuchung über die Bank erwägen.",
          "Mahnungen nicht ignorieren – sachlich widersprechen.",
        ],
      },
    ],
    actions: ["draft_letter", "save_case", "upload"],
  },

  betrug: {
    title: () => "Verdächtige Nachricht prüfen",
    questions: [
      { key: "absender", label: "Wer ist der angebliche Absender?", placeholder: "z. B. Paketdienst, Bank", type: "text", optional: true },
      { key: "reagiert", label: "Hast du schon reagiert?", type: "choice", options: ["Nein", "Link geöffnet", "Daten eingegeben", "Geld gezahlt"] },
    ],
    required: ["reagiert"],
    intro: () =>
      "Gut, dass du nachfragst, bevor du reagierst. Ich prüfe deine Beschreibung auf typische Warnsignale. **Wichtig:** Ich kann nicht mit Sicherheit sagen, ob eine Nachricht echt ist – im Zweifel gilt: nicht klicken, nichts zahlen.",
    explain: (f) => [{ type: "checklist", title: "Warnsignale in deiner Beschreibung", items: redFlags(f.nachricht ?? "") }],
    plan: (f) => {
      const urgent = f.reagiert && f.reagiert !== "Nein";
      return [
        {
          type: "steps",
          title: urgent ? "Das solltest du jetzt sofort tun" : "So gehst du jetzt vor",
          steps: urgent
            ? [
                f.reagiert === "Geld gezahlt" || f.reagiert === "Daten eingegeben" ? "Sofort deine Bank bzw. den Kartenanbieter kontaktieren und ggf. Karte sperren lassen (Sperr-Notruf 116 116)." : "Gerät auf ungewöhnliches Verhalten prüfen, keine weiteren Eingaben machen.",
                "Passwörter der betroffenen Konten ändern – zuerst E-Mail und Online-Banking.",
                "Screenshots der Nachricht und ggf. der Website sichern.",
                "Anzeige bei der Polizei erwägen (in vielen Bundesländern online möglich).",
              ]
            : ["Nicht antworten und keinen Link öffnen.", "Absender über die offizielle App oder Website prüfen – nicht über die Nachricht.", "Screenshot sichern, dann löschen.", "Bei SMS: Nummer im Handy blockieren."],
        },
      ];
    },
    actions: ["save_case", "explain_more"],
  },

  widerruf: {
    title: (f, m) => (f.haendler ? `Widerruf bei ${f.haendler}` : short(m)),
    questions: [
      { key: "haendler", label: "Bei welchem Shop?", type: "text" },
      { key: "lieferdatum", label: "Wann kam die Ware an?", type: "date" },
      { key: "betrag", label: "Kaufpreis", placeholder: "0,00", type: "currency", optional: true },
    ],
    required: ["haendler", "lieferdatum"],
    intro: () =>
      "Bei Online-Käufen hast du in der Regel ein **Widerrufsrecht von 14 Tagen** – ohne Begründung. Wichtig ist, dass du den Widerruf ausdrücklich erklärst; eine bloße Rücksendung reicht meist nicht.",
    explain: (f, now) => {
      const items: { title: string; body: string; cite?: string }[] = [
        { title: "Frist beginnt mit Erhalt der Ware", body: "Bei Waren beginnt die 14-Tage-Frist in der Regel, wenn du sie erhalten hast. Ohne ordnungsgemäße Belehrung verlängert sie sich.", cite: "§ 356 BGB" },
        { title: "Erstattung innerhalb von 14 Tagen", body: "Der Händler muss den Kaufpreis spätestens 14 Tage nach Zugang des Widerrufs zurückzahlen – er darf aber warten, bis die Ware zurück ist oder du die Rücksendung nachweist.", cite: "§ 357 BGB" },
      ];
      if (f.lieferdatum) {
        const end = addDays(new Date(f.lieferdatum), 14);
        const open = end >= new Date(now.toDateString());
        items.unshift({
          title: open ? `Deine Frist läuft bis ${formatDate(end.toISOString())}` : "Die Regel-Frist ist abgelaufen",
          body: open
            ? "Gerechnet ab dem angegebenen Lieferdatum. Es genügt, den Widerruf rechtzeitig abzusenden."
            : "Prüfe, ob du ordnungsgemäß belehrt wurdest – sonst kann die Frist länger laufen. Viele Händler gewähren außerdem freiwillig längere Rückgaberechte.",
        });
      }
      return [{ type: "explain", title: "Das gilt für dich", items }];
    },
    plan: () => [
      {
        type: "steps",
        title: "So gehst du jetzt vor",
        steps: ["Widerrufserklärung absenden – per E-Mail oder Formular des Shops.", "Ware gut verpackt zurückschicken und den Einlieferungsbeleg aufbewahren.", "Erstattung nach spätestens 14 Tagen prüfen."],
      },
    ],
    actions: ["draft_letter", "save_case"],
  },

  reise: {
    title: (f, m) => (f.verkehrsmittel === "bahn" ? "Zugverspätung – Entschädigung" : f.flugnummer ? `Flug ${f.flugnummer} – Entschädigung` : short(m)),
    questionsFor: (f) =>
      f.verkehrsmittel === "bahn"
        ? [
            { key: "bahn_stunden", label: "Verspätung am Ziel", type: "choice", options: ["unter 60 Minuten", "60 bis 119 Minuten", "ab 120 Minuten"] },
            { key: "betrag", label: "Fahrpreis", placeholder: "0,00", type: "currency", optional: true },
          ]
        : SCENARIOS.reise.questions,
    requiredFor: (f) => (f.verkehrsmittel === "bahn" ? ["bahn_stunden"] : SCENARIOS.reise.required),
    // Bahn: Antrag über das Formular des Unternehmens statt eigenem Schreiben
    actionsFor: (f) => (f.verkehrsmittel === "bahn" ? ["save_case", "upload"] : SCENARIOS.reise.actions),
    questions: [
      { key: "airline", label: "Fluggesellschaft", type: "text" },
      { key: "flugnummer", label: "Flugnummer", placeholder: "z. B. LH 1234", type: "text", optional: true },
      { key: "flugdatum", label: "Flugdatum", type: "date" },
      { key: "verspaetung", label: "Ankunftsverspätung", type: "choice", options: ["unter 3 Stunden", "3 bis 4 Stunden", "mehr als 4 Stunden", "annulliert"] },
      { key: "strecke", label: "Flugstrecke", type: "choice", options: ["bis 1.500 km", "1.500 bis 3.500 km", "über 3.500 km"] },
    ],
    required: ["airline", "verspaetung", "strecke"],
    intro: (f) =>
      f.verkehrsmittel === "bahn"
        ? "Bei Zugverspätungen gelten die **EU-Fahrgastrechte für Bahnreisende**: In der Regel gibt es 25 % des Fahrpreises ab 60 Minuten Verspätung am Ziel und 50 % ab 120 Minuten. Die Entschädigung beantragst du beim Bahnunternehmen."
        : "Bei Flugverspätungen ab **drei Stunden** am Ziel, Annullierungen oder Nichtbeförderung kann dir eine **pauschale Ausgleichszahlung** nach der EU-Fluggastrechte-Verordnung zustehen – unabhängig vom Ticketpreis.",
    explain: (f) => {
      if (f.verkehrsmittel === "bahn") return [bahnExplain(f)];
      const amount = flightCompensation(f);
      return [
        {
          type: "explain",
          title: "So setzt sich der Anspruch zusammen",
          items: [
            { title: "250 €", body: "Flüge bis 1.500 km", cite: "Art. 7 VO (EG) 261/2004" },
            { title: "400 €", body: "Innerhalb der EU über 1.500 km sowie andere Flüge von 1.500 bis 3.500 km" },
            { title: "600 €", body: "Alle übrigen Flüge über 3.500 km" },
            ...(amount ? [{ title: `Nach deinen Angaben: ${formatCurrency(amount * 100)}`, body: "Vorbehaltlich außergewöhnlicher Umstände. Bei einem angebotenen Ersatzflug kann sich der Betrag halbieren." }] : []),
          ],
        },
      ];
    },
    plan: (f) => {
      if (f.verkehrsmittel === "bahn") {
        return [
          {
            type: "steps",
            title: "So gehst du jetzt vor",
            steps: [
              "Entschädigung beim Bahnunternehmen beantragen – online, in der App oder mit dem Fahrgastrechte-Formular.",
              "Ticket und ggf. eine Verspätungsbestätigung aufbewahren.",
              "Bei Ablehnung: kostenlose Schlichtung (söp) anrufen.",
            ],
          },
        ];
      }
      const noClaim = f.verspaetung === "unter 3 Stunden";
      return [
        {
          type: "steps",
          title: noClaim ? "Was du trotzdem tun kannst" : "So gehst du jetzt vor",
          steps: noClaim
            ? ["Unter drei Stunden Ankunftsverspätung besteht in der Regel kein Anspruch auf Ausgleichszahlung.", "Bei längeren Wartezeiten am Flughafen können Betreuungsleistungen (Verpflegung, Telefonate) zustehen – Belege aufheben.", "Bordkarte und Buchungsbestätigung trotzdem aufbewahren."]
            : [`Forderung an ${f.airline ?? "die Airline"} schicken – mit Flugnummer, Datum und Bankverbindung.`, "Bordkarte und Buchungsbestätigung hochladen.", "Antwortfrist von 14 Tagen setzen.", "Bei Ablehnung: kostenlose Schlichtung (söp) anrufen."],
        },
      ];
    },
    actions: ["draft_letter", "save_case", "upload"],
  },

  allgemein: {
    title: (_f, m) => short(m),
    questions: [
      { key: "unternehmen", label: "Mit welchem Unternehmen geht es?", type: "text", optional: true },
      { key: "ziel", label: "Was möchtest du erreichen?", type: "choice", options: ["Geld zurück", "Vertrag beenden", "Reparatur oder Ersatz", "Nur informieren"] },
    ],
    required: ["ziel"],
    intro: () =>
      "Danke für deine Nachricht. Ich bin mir noch nicht sicher, welches Thema am besten passt. Mit zwei kurzen Angaben kann ich dir gezielter helfen – oder du wählst unten direkt eine Kategorie.",
    explain: () => [],
    plan: () => [
      {
        type: "steps",
        title: "So kommst du weiter",
        steps: ["Sachverhalt mit Datum, Beteiligten und Beträgen notieren.", "Belege an einem Ort sammeln – zum Beispiel in einem Fall in KLARFALL.", "Unternehmen schriftlich kontaktieren und eine Frist setzen.", "Bei Unsicherheit eine Verbraucherzentrale fragen."],
      },
    ],
    actions: ["save_case", "upload"],
  },
};

function bahnExplain(f: Facts): AssistantBlock {
  const share = f.bahn_stunden === "ab 120 Minuten" ? 50 : f.bahn_stunden === "60 bis 119 Minuten" ? 25 : f.bahn_stunden ? 0 : undefined;
  const fare = f.betrag ? Number(f.betrag.replace(/\./g, "").replace(",", ".")) : undefined;
  return {
    type: "explain",
    title: "Fahrgastrechte im Bahnverkehr",
    items: [
      { title: "25 % ab 60 Minuten", body: "Entschädigung in Höhe von 25 % des Fahrpreises bei 60 bis 119 Minuten Verspätung am Ziel.", cite: "Art. 19 VO (EU) 2021/782" },
      { title: "50 % ab 120 Minuten", body: "Ab 120 Minuten Verspätung am Ziel steigt die Entschädigung auf 50 % des Fahrpreises." },
      ...(share !== undefined
        ? [
            share === 0
              ? { title: "Nach deinen Angaben: kein Anspruch auf Entschädigung", body: "Unter 60 Minuten Verspätung sieht die Verordnung keine Entschädigung vor." }
              : { title: `Nach deinen Angaben: ${share} % des Fahrpreises${fare ? ` (rund ${formatCurrency(Math.round(fare * share))})` : ""}`, body: "Bei außergewöhnlichen Umständen wie extremen Wetterlagen kann die Entschädigung entfallen." },
          ]
        : []),
    ],
  };
}

function flightCompensation(f: Facts) {
  if (!f.verspaetung || f.verspaetung === "unter 3 Stunden" || !f.strecke) return undefined;
  return f.strecke === "bis 1.500 km" ? 250 : f.strecke === "1.500 bis 3.500 km" ? 400 : 600;
}

function redFlags(text: string): { text: string; tone: "ok" | "warn" | "danger" }[] {
  const t = text.toLowerCase();
  const out: { text: string; tone: "ok" | "warn" | "danger" }[] = [];
  if (/https?:\/\/|www\.|bit\.ly|link/.test(t)) out.push({ text: "Enthält einen Link – Links in unerwarteten Nachrichten sind das häufigste Einfallstor.", tone: "danger" });
  if (/sofort|dringend|24 stunden|letzte (mahnung|chance)|gesperrt|läuft ab|heute noch/.test(t)) out.push({ text: "Erzeugt Zeitdruck – seriöse Unternehmen setzen selten so kurze Fristen.", tone: "danger" });
  if (/zahl|gebühr|überweis|zoll|nachporto|gutschein/.test(t)) out.push({ text: "Fordert eine Zahlung oder Gebühr.", tone: "warn" });
  if (/passwort|\bpin\b|\btan\b|daten (bestätigen|aktualisieren)|verifizier|login/.test(t)) out.push({ text: "Fragt nach Zugangsdaten – das tun Banken und Shops nie per Nachricht.", tone: "danger" });
  if (/\bsms\b|whatsapp|unbekannte nummer/.test(t)) out.push({ text: "Kommt per SMS oder Messenger von einer unbekannten Nummer.", tone: "warn" });
  if (/gewonnen|gewinn|prämie/.test(t)) out.push({ text: "Verspricht einen Gewinn, ohne dass du teilgenommen hast.", tone: "warn" });
  if (out.length === 0) out.push({ text: "In deiner Beschreibung finde ich keine typischen Warnsignale. Das ist aber keine Entwarnung – füge den Wortlaut ein, dann prüfe ich genauer.", tone: "ok" });
  return out;
}

/* ------------------------------------------------------------------ */
/* Folgefragen                                                         */
/* ------------------------------------------------------------------ */

const FAQ: { match: RegExp; block: (s: ScenarioId) => AssistantBlock[] }[] = [
  {
    match: /garantie/i,
    block: () => [
      {
        type: "explain",
        title: "Gewährleistung oder Garantie?",
        items: [
          { title: "Gewährleistung", body: "Gesetzlich, gilt 2 Jahre gegenüber dem Verkäufer und lässt sich bei Verbrauchern nicht ausschließen.", cite: "§ 437, § 438 BGB" },
          { title: "Garantie", body: "Freiwilliges Versprechen, meist des Herstellers. Was abgedeckt ist, steht in den Garantiebedingungen. Sie gilt zusätzlich zur Gewährleistung." },
        ],
      },
    ],
  },
  {
    match: /ablehn|weigert|reagiert nicht|keine antwort|antwortet nicht/i,
    block: (s) => [
      {
        type: "steps",
        title: "Wenn das Unternehmen nicht reagiert oder ablehnt",
        steps:
          s === "reise"
            ? ["Ablehnungsgrund schriftlich geben lassen.", "Kostenlose Schlichtung bei der söp beantragen.", "Alternativ: Verbraucherzentrale oder anwaltliche Beratung."]
            : ["Freundlich, aber bestimmt nachfassen und eine letzte Frist setzen.", "Bei Mängeln: nach gescheiterter Nacherfüllung Rücktritt oder Minderung erklären.", "Verbraucherzentrale oder Schlichtungsstelle einschalten.", "Alle Schreiben und Antworten in KLARFALL dokumentieren."],
      },
    ],
  },
  {
    match: /kosten|anwalt|gericht|klagen/i,
    block: () => [
      { type: "text", text: "Ob sich rechtliche Schritte lohnen, hängt stark vom Einzelfall und vom Betrag ab. Eine günstige erste Einschätzung bekommst du bei den Verbraucherzentralen. Hast du eine Rechtsschutzversicherung, frag dort nach, bevor Kosten entstehen." },
    ],
  },
  {
    match: /frist|wie lange|bis wann/i,
    block: (s) => [{ type: "text", text: fristText(s) }],
  },
];

function fristText(s: ScenarioId) {
  switch (s) {
    case "mangel":
      return "Die Gewährleistung beträgt in der Regel **2 Jahre ab Übergabe** (§ 438 BGB). Für deine Rückfrage an den Händler ist eine Frist von etwa 14 Tagen üblich – maßgeblich ist, was im Einzelfall angemessen ist.";
    case "widerruf":
      return "Das Widerrufsrecht beträgt in der Regel **14 Tage ab Erhalt der Ware** (§ 356 BGB). Es genügt, den Widerruf innerhalb der Frist abzusenden.";
    case "rechnung":
      return "Eine autorisierte SEPA-Basislastschrift kannst du in der Regel **8 Wochen** lang über deine Bank zurückholen (§ 675x BGB).";
    case "kuendigung":
      return "Bei vielen Verträgen ab März 2022 gilt nach der Mindestlaufzeit eine Kündigungsfrist von **höchstens einem Monat** (§ 309 Nr. 9 BGB). Schau für dein genaues Datum in deine Vertragsunterlagen – oder trag den Vertrag unter Verträge ein, dann berechnet KLARFALL die Frist.";
    default:
      return "Welche Frist gilt, hängt vom Thema ab. Sag mir kurz, worum es geht, dann nenne ich dir die üblichen Fristen mit Quelle.";
  }
}

/* ------------------------------------------------------------------ */
/* Hauptfunktion                                                       */
/* ------------------------------------------------------------------ */

const ACTION_LABEL: Record<AssistantAction, string> = {
  draft_letter: "Schreiben vorbereiten",
  save_case: "Als Fall speichern",
  upload: "Dokument hochladen",
  explain_more: "Mehr erfahren",
  open_contracts: "Zu meinen Verträgen",
};

const actionsBlock = (ids: AssistantAction[]): AssistantBlock => ({ type: "actions", items: ids.map((id) => ({ id, label: ACTION_LABEL[id] })) });

function actionsOf(sc: Scenario, facts: Facts) {
  return sc.actionsFor ? sc.actionsFor(facts) : sc.actions;
}
function questionsOf(sc: Scenario, facts: Facts) {
  return sc.questionsFor ? sc.questionsFor(facts) : sc.questions;
}
function missingQuestions(sc: Scenario, facts: Facts) {
  return questionsOf(sc, facts).filter((q) => !facts[q.key]);
}

function letterFor(scenario: ScenarioId, f: Facts, sender: { firstName: string; lastName: string }, title: string) {
  const category = SCENARIO_CATEGORY[scenario];
  const company = f[COMPANY_KEY[scenario]] ?? "";
  const amountEuro = scenario === "reise" ? flightCompensation(f) : undefined;
  const amount = amountEuro ? amountEuro * 100 : f.betrag ? Math.round(Number(f.betrag.replace(/\./g, "").replace(",", ".")) * 100) || undefined : undefined;
  const extras: LetterExtras = {
    produkt: f.produkt,
    wunsch: f.wunsch,
    kundennummer: f.kundennummer,
    vertrag: f.vertrag,
    lieferdatum: f.lieferdatum,
    flugnummer: f.flugnummer,
    flugdatum: f.flugdatum,
    verspaetung: f.verspaetung,
  };
  const description = f.fehler ?? (scenario === "betrug" ? f.nachricht : undefined) ?? "";
  const t = letterTemplate({ category, title, company: company || "[Unternehmen]", description, purchaseDate: f.kaufdatum ?? f.kaufdatum_geschaetzt, amount }, sender, extras);
  return { ...t, recipient: company || "[Empfänger]" };
}

export interface EngineOptions {
  now?: Date;
  sender?: { firstName: string; lastName: string };
}

/**
 * Erzeugt die Antwort als Folge von Stream-Ereignissen. Das Tempo
 * (Tippgeschwindigkeit) bestimmt der Transport, nicht die Engine.
 */
export function* runEngine(req: AssistantRequest, opts: EngineOptions = {}): Generator<StreamEvent> {
  const now = opts.now ?? new Date();
  const sender = opts.sender ?? { firstName: "", lastName: "" };
  const userMessages = req.messages.filter((m) => m.role === "user");
  const first = userMessages[0]?.content ?? "";
  const last = userMessages.at(-1)?.content ?? "";
  const scenario: ScenarioId = req.scenario && req.scenario !== "allgemein" ? req.scenario : detectScenario(userMessages.map((m) => m.content).join("\n"));
  const sc = SCENARIOS[scenario];

  const extracted = req.answers || req.action ? {} : extractFacts(last, scenario, now);
  const facts: Facts = { ...req.facts, ...extracted, ...(req.answers ?? {}) };
  // Leere Antworten nicht als Fakten speichern
  for (const k of Object.keys(facts)) if (!facts[k]?.trim()) delete facts[k];
  if (facts[DATE_KEY[scenario] ?? ""]) delete facts.kaufdatum_geschaetzt;

  const title = userMessages.length <= 1 && !req.action ? sc.title(facts, first) : "";
  yield { t: "meta", scenario, facts, title };

  // Anhänge ehrlich quittieren
  if (req.attachments?.length) {
    yield {
      t: "delta",
      text: `Ich habe ${req.attachments.length === 1 ? `die Datei „${req.attachments[0].name}“` : `${req.attachments.length} Dateien`} deinen Dokumenten hinzugefügt. Im Demo-Modus kann ich Dateiinhalte nicht auslesen – erzähl mir kurz, was darin steht.\n\n`,
    };
  }

  // 1) Aktionen
  if (req.action === "draft_letter") {
    const letter = letterFor(scenario, facts, sender, sc.title(facts, first));
    const placeholders = (letter.body.match(/\[[^\]]+\]/g) ?? []).length;
    yield {
      t: "delta",
      text: `Hier ist dein Entwurf. ${placeholders > 0 ? `Ergänze bitte noch **${placeholders} ${placeholders === 1 ? "Platzhalter" : "Platzhalter"}** in eckigen Klammern – ich habe nichts erfunden, was du mir nicht gesagt hast.` : "Lies ihn vor dem Versand in Ruhe durch."}`,
    };
    yield { t: "block", block: { type: "letter", title: letter.title, recipient: letter.recipient, subject: letter.subject, body: letter.body } };
    yield { t: "block", block: { type: "caveat", text: "Der Entwurf basiert auf einer allgemeinen Vorlage. Prüfe, ob alle Angaben stimmen, und bewahre einen Nachweis über den Versand auf." } };
    yield { t: "block", block: actionsBlock(["save_case"]) };
    yield { t: "done" };
    return;
  }
  if (req.action === "explain_more") {
    yield { t: "delta", text: "Gern etwas ausführlicher:" };
    for (const b of sc.explain(facts, now)) yield { t: "block", block: b };
    yield { t: "block", block: caveatFor(scenario, facts) };
    yield { t: "block", block: sourcesFor(scenario, facts) };
    yield { t: "done" };
    return;
  }

  // 2) Erste Nachricht: verstehen, erklären, nachfragen
  if (userMessages.length <= 1) {
    yield { t: "delta", text: sc.intro(facts) };
    for (const b of sc.explain(facts, now)) yield { t: "block", block: b };
    const missing = missingQuestions(sc, facts);
    if (missing.length) {
      yield { t: "block", block: { type: "questions", title: scenario === "allgemein" ? "Zwei kurze Fragen" : "Damit ich dir genauer helfen kann", fields: missing } };
    } else {
      for (const b of sc.plan(facts, now)) yield { t: "block", block: b };
    }
    yield { t: "block", block: caveatFor(scenario, facts) };
    if (scenario !== "allgemein") yield { t: "block", block: sourcesFor(scenario, facts) };
    yield { t: "block", block: actionsBlock(actionsOf(sc, facts)) };
    yield { t: "done" };
    return;
  }

  // 3) Antworten aus dem Formular oder neue Angaben
  const faq = !req.answers ? FAQ.find((f) => f.match.test(last)) : undefined;
  if (faq) {
    for (const b of faq.block(scenario)) yield b.type === "text" ? { t: "delta", text: b.text } : { t: "block", block: b };
    yield { t: "block", block: actionsBlock(actionsOf(sc, facts).slice(0, 2)) };
    yield { t: "done" };
    return;
  }

  const missingRequired = (sc.requiredFor ? sc.requiredFor(facts) : sc.required).filter((k) => !facts[k]);
  const skipped = !!req.answers && Object.keys(req.answers).length === 0;
  if (req.answers || Object.keys(extracted).length > 0) {
    if (missingRequired.length === 0 || skipped) {
      yield {
        t: "delta",
        text: skipped
          ? "Alles klar. Hier ist der Plan – fehlende Angaben kannst du jederzeit ergänzen."
          : scenario === "allgemein"
            ? "Danke! Hier ist ein Vorschlag, wie du weitermachen kannst."
            : "Danke, damit habe ich alles Wichtige. Hier ist dein Plan:",
      };
      if (scenario === "reise" || scenario === "betrug" || scenario === "widerruf" || scenario === "rechnung") {
        for (const b of sc.explain(facts, now)) yield { t: "block", block: b };
      }
      for (const b of sc.plan(facts, now)) yield { t: "block", block: b };
      yield { t: "block", block: actionsBlock(actionsOf(sc, facts)) };
      yield { t: "done" };
      return;
    }
    yield { t: "delta", text: "Danke! Mir fehlen noch ein paar Angaben:" };
    yield { t: "block", block: { type: "questions", title: "Noch offen", fields: questionsOf(sc, facts).filter((q) => missingRequired.includes(q.key)) } };
    yield { t: "done" };
    return;
  }

  // 4) Nichts Verwertbares erkannt – ehrlich sagen
  yield {
    t: "delta",
    text: "Dazu kann ich dir im Demo-Modus keine verlässliche Antwort geben. Ich antworte hier nur auf typische Verbraucherfragen mit geprüften Bausteinen – ohne Sprachmodell. Frag mich zum Beispiel nach Fristen, nach dem Unterschied zwischen Garantie und Gewährleistung oder was du tun kannst, wenn das Unternehmen nicht reagiert.",
  };
  yield { t: "block", block: actionsBlock(actionsOf(sc, facts).slice(0, 2)) };
  yield { t: "done" };
}
