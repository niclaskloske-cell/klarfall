import { CircleUserRound, FileSignature, FileText, FolderKanban, Rocket, Sparkles, WalletCards, type LucideIcon } from "lucide-react";
import { formatBytes } from "@/lib/format";
import { PLANS, PRICING_FAQ } from "./plans";

export interface HelpTopic {
  id: string;
  title: string;
  icon: LucideIcon;
  items: { q: string; a: string }[];
}

const limits = (["free", "starter", "pro"] as const)
  .map((id) => `${PLANS[id].name}: ${PLANS[id].limits.analysesPerMonth} Analysen und ${PLANS[id].limits.lettersPerMonth} KI-Schreiben`)
  .join(" · ");

/** Hilfe-Center: Antworten beschreiben, was die App tatsächlich tut. Keine Rechtsauskünfte. */
export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "start",
    title: "Erste Schritte",
    icon: Rocket,
    items: [
      {
        q: "Wie lege ich einen neuen Fall an?",
        a: "Beschreibe dein Anliegen dem KI-Assistenten in eigenen Worten oder öffne „Fälle“ und tippe auf das Plus. KLARFALL ordnet den Fall ein und schlägt die nächsten Schritte vor.",
      },
      {
        q: "Was bedeuten die Status eines Falls?",
        a: "Neu, In Bearbeitung, Schreiben vorbereitet, Versendet, Antwort ausstehend, Gelöst und Geschlossen. Der Fortschrittsbalken auf jeder Fallkarte zeigt, wo du gerade stehst. Du kannst den Status jederzeit selbst ändern.",
      },
      {
        q: "Muss ich alle Felder ausfüllen?",
        a: "Nein. Pflicht ist nur, was für den Fall wirklich nötig ist – meist ein kurzer Titel und das Unternehmen. Alles andere kannst du später ergänzen oder weglassen.",
      },
    ],
  },
  {
    id: "faelle",
    title: "Fälle & Schreiben",
    icon: FolderKanban,
    items: [
      {
        q: "Verschickt KLARFALL meine Schreiben?",
        a: "Nein. KLARFALL bereitet das Schreiben vor – du prüfst es, kopierst oder teilst es und versendest es selbst, zum Beispiel per E-Mail. Danach markierst du den Fall als „Versendet“, damit die Antwortfrist im Blick bleibt.",
      },
      {
        q: "Kann ich ein Schreiben vor dem Versand ändern?",
        a: "Ja. Jeder Entwurf ist vollständig bearbeitbar. Prüfe vor allem Namen, Daten, Beträge und Fristen.",
      },
    ],
  },
  {
    id: "assistent",
    title: "KI-Assistent",
    icon: Sparkles,
    items: [
      {
        q: "Wie zuverlässig ist der KI-Assistent?",
        a: "Er hilft beim Einordnen und Formulieren, kann sich aber irren. Prüfe Vorschläge und Entwürfe, bevor du sie verwendest. KLARFALL ersetzt keine Rechtsberatung – bei hohen Beträgen oder Unsicherheit hilft eine Verbraucherzentrale oder eine Anwältin bzw. ein Anwalt.",
      },
      {
        q: "Welche Daten sieht der Assistent?",
        a: "Nur, was du ihm in der Unterhaltung schreibst oder anhängst. Gib keine Angaben ein, die für dein Anliegen nicht nötig sind – etwa Passwörter, vollständige Kartennummern oder Gesundheitsdaten.",
      },
      { q: "Wie viele Analysen und Schreiben habe ich?", a: `Pro Monat: ${limits}. Die Zähler setzen sich zum Monatsbeginn zurück. Deinen Stand siehst du unter Einstellungen → Abonnement.` },
    ],
  },
  {
    id: "vertraege",
    title: "Verträge & Fristen",
    icon: FileSignature,
    items: [
      {
        q: "Wie berechnet KLARFALL Kündigungsfristen?",
        a: "Aus Vertragsbeginn, Mindestlaufzeit, Verlängerung und Kündigungsfrist, die du beim Vertrag einträgst. Maßgeblich ist immer dein Vertragstext – prüfe die Angaben im Zweifel dort.",
      },
      {
        q: "Wann werde ich an Fristen erinnert?",
        a: "Standardmäßig drei Tage vorher. Den Vorlauf stellst du unter Einstellungen → Benachrichtigungen auf 1, 3, 7 oder 14 Tage ein.",
      },
      {
        q: "Kündigt KLARFALL meinen Vertrag?",
        a: "KLARFALL bereitet das Kündigungsschreiben vor und merkt sich die Frist. Absenden musst du es selbst – etwa über den Kündigungsbutton des Anbieters, per E-Mail oder per Post. Bewahre die Eingangsbestätigung auf.",
      },
    ],
  },
  {
    id: "dokumente",
    title: "Dokumente",
    icon: FileText,
    items: [
      { q: "Welche Dateien kann ich ablegen?", a: "PDFs, Fotos und Bilder, Word-Dokumente, Textdateien und gespeicherte E-Mails (.eml)." },
      {
        q: "Wie viel Speicher habe ich?",
        a: `Free: ${formatBytes(PLANS.free.limits.storageBytes)} · Starter: ${formatBytes(PLANS.starter.limits.storageBytes)} · Pro: ${formatBytes(PLANS.pro.limits.storageBytes)}. Den belegten Speicher siehst du oben in „Dokumente“.`,
      },
    ],
  },
  {
    id: "tarife",
    title: "Tarife & Abo",
    icon: WalletCards,
    items: PRICING_FAQ,
  },
  {
    id: "konto",
    title: "Konto & Datenschutz",
    icon: CircleUserRound,
    items: [
      { q: "Wie exportiere ich meine Daten?", a: "Unter Einstellungen → Datenschutz & Daten → „Exportieren“. Du erhältst eine Datei mit allen Fällen, Verträgen, Fristen und Einstellungen." },
      {
        q: "Wie lösche ich mein Konto?",
        a: "Unter Einstellungen → Datenschutz & Daten → „Konto löschen“. Ein Abo über den App Store kündigst du zusätzlich in den Einstellungen deines iPhones unter Apple-ID → Abonnements.",
      },
      {
        q: "Sehen Familienmitglieder meine Fälle?",
        a: "Nein. Bei der Familienfreigabe im Pro-Tarif hat jede Person einen eigenen, privaten Bereich. Geteilt wird nur der Tarif.",
      },
    ],
  },
];
