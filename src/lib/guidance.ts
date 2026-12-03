import { addDays, addMonths, formatCurrency, formatDate, formatDateShort } from "@/lib/format";
import type { CaseCategory, CaseItem, UserProfile } from "@/types/domain";

/**
 * Allgemeine Orientierung je Kategorie. Bewusst vorsichtig formuliert und mit
 * Normzitaten belegt – KLARFALL ersetzt keine Rechtsberatung im Einzelfall.
 * Quellen: Gesetzestexte auf gesetze-im-internet.de bzw. EUR-Lex.
 */

export interface Guidance {
  steps: { title: string; detail: string }[];
  sources: { label: string; href: string }[];
  caveat: string;
}

const BGB = (para: string) => `https://www.gesetze-im-internet.de/bgb/__${para}.html`;

export const GUIDANCE: Record<CaseCategory, Guidance> = {
  reklamation: {
    steps: [
      { title: "Mangel beim Verkäufer anzeigen", detail: "Deine gesetzlichen Rechte richten sich gegen den Verkäufer – nicht gegen den Hersteller. Beschreibe den Mangel schriftlich." },
      { title: "Nacherfüllung verlangen und Frist setzen", detail: "Du kannst wählen: Reparatur oder Ersatz. Setze eine angemessene Frist – in der Praxis sind 14 Tage üblich, maßgeblich ist der Einzelfall." },
      { title: "Belege und Fotos sichern", detail: "Kaufbeleg, Fotos oder Videos des Mangels und deine Korrespondenz aufbewahren." },
      { title: "Nicht selbst reparieren", detail: "Eigenmächtige Reparaturen können deine Ansprüche gefährden. Warte die Reaktion des Verkäufers ab." },
      { title: "Wenn die Nacherfüllung scheitert", detail: "Dann kommen Rücktritt (Geld zurück) oder Minderung (Teil des Preises zurück) in Betracht." },
    ],
    sources: [
      { label: "§ 437 BGB – Rechte des Käufers bei Mängeln", href: BGB("437") },
      { label: "§ 439 BGB – Nacherfüllung", href: BGB("439") },
      { label: "§ 438 BGB – Verjährung (2 Jahre)", href: BGB("438") },
      { label: "§ 477 BGB – Beweislastumkehr (1 Jahr)", href: BGB("477") },
    ],
    caveat:
      "Zeigt sich der Mangel innerhalb eines Jahres nach Übergabe, wird bei Verbrauchsgüterkäufen vermutet, dass er schon bei Übergabe vorlag. Ausnahmen gelten z. B. bei typischem Verschleiß oder unsachgemäßer Nutzung.",
  },
  kuendigung: {
    steps: [
      { title: "Frist und Laufzeit prüfen", detail: "Sieh im Vertrag nach Mindestlaufzeit und Kündigungsfrist. Bei vielen Verträgen ab März 2022 gilt nach der Mindestlaufzeit eine Kündigungsfrist von höchstens einem Monat." },
      { title: "Kündigung eindeutig erklären", detail: "Nenne Vertrag, Kundennummer und gewünschten Termin („zum nächstmöglichen Zeitpunkt“). Online geschlossene Verträge kannst du meist über einen Kündigungsbutton beenden." },
      { title: "Bestätigung anfordern", detail: "Bitte um eine schriftliche Kündigungsbestätigung mit Enddatum." },
      { title: "Zahlungen im Blick behalten", detail: "Das Lastschriftmandat erst nach dem Vertragsende widerrufen, um Mahngebühren zu vermeiden." },
    ],
    sources: [
      { label: "§ 309 Nr. 9 BGB – Laufzeit bei Dauerschuldverhältnissen", href: BGB("309") },
      { label: "§ 312k BGB – Kündigung über Kündigungsbutton", href: BGB("312k") },
      { label: "§ 56 TKG – Vertragslaufzeit Telekommunikation", href: "https://www.gesetze-im-internet.de/tkg_2021/__56.html" },
    ],
    caveat: "Welche Regeln gelten, hängt von Vertragsart und Abschlussdatum ab. Für Versicherungen und Energie gibt es teils eigene Vorschriften.",
  },
  rechnung: {
    steps: [
      { title: "Rechnung mit Vertrag abgleichen", detail: "Prüfe Positionen, Zeitraum, Preise und Mengen gegen Vertrag oder Bestellung." },
      { title: "Einwand schriftlich begründen", detail: "Teile dem Unternehmen konkret mit, welche Positionen du beanstandest und warum." },
      { title: "Unstrittigen Teil prüfen", detail: "Ob du einen unstrittigen Teilbetrag zahlst, hängt vom Einzelfall ab – so lassen sich Mahnungen oft vermeiden." },
      { title: "SEPA-Lastschrift zurückholen", detail: "Eine autorisierte SEPA-Basislastschrift kannst du in der Regel innerhalb von acht Wochen ab Belastung über deine Bank erstatten lassen." },
    ],
    sources: [{ label: "§ 675x BGB – Erstattung bei Lastschriften", href: BGB("675x") }],
    caveat: "Eine zurückgeholte Lastschrift erledigt nicht die Frage, ob die Forderung berechtigt ist. Kläre das parallel mit dem Unternehmen.",
  },
  betrug: {
    steps: [
      { title: "Nicht reagieren, nichts zahlen", detail: "Keine Links öffnen, keine Daten eingeben, nicht antworten." },
      { title: "Absender unabhängig prüfen", detail: "Kontaktiere das angebliche Unternehmen über die dir bekannte, offizielle Website oder App – nicht über Links in der Nachricht." },
      { title: "Beweise sichern", detail: "Screenshot von Nachricht, Absender und ggf. Link machen, dann löschen." },
      { title: "Wenn du Daten eingegeben hast", detail: "Sofort Bank bzw. Kartenanbieter informieren, Passwörter ändern und eine Anzeige bei der Polizei erwägen." },
    ],
    sources: [
      { label: "Verbraucherzentrale – Warnungen & Hilfe", href: "https://www.verbraucherzentrale.de" },
      { label: "BSI – Bundesamt für Sicherheit in der Informationstechnik", href: "https://www.bsi.bund.de" },
    ],
    caveat: "KLARFALL kann Warnsignale benennen, aber nicht mit Sicherheit feststellen, ob eine Nachricht betrügerisch ist.",
  },
  widerruf: {
    steps: [
      { title: "Frist prüfen", detail: "Bei Online-Käufen hast du in der Regel 14 Tage Widerrufsrecht ab Erhalt der Ware – bei fehlender Belehrung länger." },
      { title: "Widerruf ausdrücklich erklären", detail: "Eine bloße Rücksendung reicht in der Regel nicht. Erkläre den Widerruf eindeutig, z. B. per E-Mail oder Formular. Eine Begründung ist nicht nötig." },
      { title: "Rücksendung dokumentieren", detail: "Einlieferungsbeleg und Sendungsnummer aufbewahren." },
      { title: "Erstattung einfordern", detail: "Der Händler muss empfangene Zahlungen spätestens nach 14 Tagen zurückgewähren; er darf aber warten, bis die Ware zurück ist oder du die Rücksendung nachweist." },
    ],
    sources: [
      { label: "§ 355 BGB – Widerrufsrecht", href: BGB("355") },
      { label: "§ 356 BGB – Widerrufsfrist", href: BGB("356") },
      { label: "§ 357 BGB – Rechtsfolgen des Widerrufs", href: BGB("357") },
    ],
    caveat: "Für einige Waren gibt es kein Widerrufsrecht, z. B. bei individuell angefertigten Produkten oder entsiegelter Hygieneware.",
  },
  reise: {
    steps: [
      { title: "Anspruch prüfen", detail: "Bei einer Ankunftsverspätung ab drei Stunden, Annullierung oder Nichtbeförderung kann eine Ausgleichszahlung nach der EU-Fluggastrechte-Verordnung bestehen." },
      { title: "Höhe nach Entfernung", detail: "250 € (bis 1.500 km), 400 € (innerhalb der EU über 1.500 km und sonst 1.500–3.500 km), 600 € (über 3.500 km)." },
      { title: "Bei der Airline fordern", detail: "Schriftlich mit Flugnummer, Datum, Buchungsnummer und Bankverbindung. Frist für die Antwort setzen." },
      { title: "Bei Ablehnung: Schlichtung", detail: "Die Schlichtungsstelle für den öffentlichen Personenverkehr (söp) vermittelt kostenlos." },
    ],
    sources: [
      { label: "Verordnung (EG) Nr. 261/2004 – Fluggastrechte", href: "https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:32004R0261" },
    ],
    caveat: "Bei außergewöhnlichen Umständen (z. B. bestimmte Wetterlagen) kann der Anspruch auf Ausgleichszahlung entfallen.",
  },
  sonstiges: {
    steps: [
      { title: "Sachverhalt festhalten", detail: "Notiere, was passiert ist – mit Datum, Beteiligten und Beträgen." },
      { title: "Unterlagen sammeln", detail: "Verträge, Belege, E-Mails und Fotos an einem Ort ablegen." },
      { title: "Unternehmen kontaktieren", detail: "Schildere dein Anliegen schriftlich und bitte um eine Lösung bis zu einem konkreten Datum." },
      { title: "Beratung einholen", detail: "Bei Unsicherheit helfen Verbraucherzentralen oder Anwält:innen weiter." },
    ],
    sources: [{ label: "Verbraucherzentrale", href: "https://www.verbraucherzentrale.de" }],
    caveat: "Für eine verbindliche Einschätzung deines Einzelfalls wende dich an eine Beratungsstelle.",
  },
};

/** Abgeleitete Kennzahlen, z. B. Ende der Gewährleistung. */
export function derivedFacts(c: CaseItem): { label: string; value: string; hint?: string }[] {
  const out: { label: string; value: string; hint?: string }[] = [];
  if (c.category === "reklamation" && c.purchaseDate) {
    const purchase = new Date(c.purchaseDate);
    out.push({ label: "Gewährleistung bis", value: formatDate(addMonths(purchase, 24).toISOString()), hint: "2 Jahre ab Übergabe (§ 438 BGB)" });
    const presumption = addMonths(purchase, 12);
    if (presumption > new Date()) out.push({ label: "Vermutungsfrist bis", value: formatDate(presumption.toISOString()), hint: "§ 477 BGB" });
  }
  if (c.category === "widerruf" && c.purchaseDate) {
    out.push({ label: "Widerrufsfrist (Regelfall)", value: `bis ${formatDate(addDays(new Date(c.purchaseDate), 14).toISOString())}`, hint: "14 Tage ab Erhalt der Ware – hier ab Kaufdatum geschätzt" });
  }
  return out;
}

/** Zusammenfassung ausschließlich aus den eigenen Falldaten – keine erfundene Analyse. */
export function caseSummary(c: CaseItem): string {
  const openDeadlines = c.deadlines.filter((d) => !d.done).length;
  const parts = [
    `${c.company}${c.amount ? ` · ${formatCurrency(c.amount)}` : ""}${c.purchaseDate ? ` · gekauft am ${formatDateShort(c.purchaseDate)}` : ""}.`,
    c.description,
    `${c.documentIds.length} ${c.documentIds.length === 1 ? "Dokument" : "Dokumente"}, ${openDeadlines} ${openDeadlines === 1 ? "offene Frist" : "offene Fristen"}, ${c.letters.length} ${c.letters.length === 1 ? "Schreiben" : "Schreiben"}.`,
  ];
  return parts.filter(Boolean).join(" ");
}

/** Briefvorlagen je Kategorie. Platzhalter in [eckigen Klammern] bitte ergänzen. */
export type LetterInput = Pick<CaseItem, "category" | "title" | "company" | "description" | "purchaseDate" | "amount">;

/** Zusatzangaben aus dem Assistenten (z. B. Produkt, gewünschte Nacherfüllung). */
export interface LetterExtras {
  produkt?: string;
  wunsch?: string;
  kundennummer?: string;
  vertrag?: string;
  lieferdatum?: string;
  flugnummer?: string;
  flugdatum?: string;
  verspaetung?: string;
}

const REMEDY: Record<string, string> = {
  Reparatur: "die Reparatur",
  Ersatzgerät: "die Lieferung eines mangelfreien Ersatzgeräts",
};

export function letterTemplate(
  c: LetterInput,
  sender: Pick<UserProfile, "firstName" | "lastName">,
  extra: LetterExtras = {},
): { title: string; subject: string; body: string } {
  const name = `${sender.firstName} ${sender.lastName}`.trim() || "[Dein Name]";
  const due = formatDate(addDays(new Date(), 14).toISOString());
  const purchase = c.purchaseDate ? formatDate(c.purchaseDate) : "[Kaufdatum]";
  const amount = c.amount ? formatCurrency(c.amount) : "[Betrag]";
  const greeting = "Sehr geehrte Damen und Herren,";
  const closing = `Mit freundlichen Grüßen\n${name}`;

  switch (c.category) {
    case "reklamation":
      return {
        title: "Mängelanzeige & Aufforderung zur Nacherfüllung",
        subject: `Mängelanzeige – Kauf vom ${purchase}`,
        body: `${greeting}\n\nam ${purchase} habe ich bei Ihnen folgenden Artikel zum Preis von ${amount} gekauft: ${extra.produkt ?? "[Artikel/Modell]"}.\n\nDer Artikel weist folgenden Mangel auf: ${c.description || "[Beschreibung des Mangels]"}\n\nIch fordere Sie hiermit auf, den Mangel im Wege der Nacherfüllung zu beseitigen (§ 439 BGB). Ich wähle ${(extra.wunsch && REMEDY[extra.wunsch]) ?? "[die Reparatur / die Lieferung eines mangelfreien Ersatzgeräts]"}. Bitte teilen Sie mir bis zum ${due} mit, wie Sie vorgehen möchten.\n\nEine Kopie des Kaufbelegs liegt bei.\n\n${closing}`,
      };
    case "kuendigung":
      return {
        title: "Kündigungsschreiben",
        subject: `Kündigung meines Vertrags – Kundennummer ${extra.kundennummer ?? "[Kundennummer]"}`,
        body: `${greeting}\n\nhiermit kündige ich meinen Vertrag ${extra.vertrag ?? "[Vertragsbezeichnung]"}, Kundennummer ${extra.kundennummer ?? "[Kundennummer]"}, fristgerecht zum nächstmöglichen Zeitpunkt.\n\nBitte bestätigen Sie mir den Eingang dieser Kündigung sowie das Vertragsende schriftlich.\n\n${closing}`,
      };
    case "rechnung":
      return {
        title: "Widerspruch gegen Rechnung / Erstattungsforderung",
        subject: `Beanstandung – ${c.title}`,
        body: `${greeting}\n\nich beanstande folgende Belastung bzw. Rechnungsposition über ${amount}: ${c.description || "[Beschreibung]"}\n\nBitte prüfen Sie den Vorgang und erstatten Sie den zu Unrecht berechneten Betrag bis zum ${due} auf mein Konto [IBAN].\n\n${closing}`,
      };
    case "widerruf":
      return {
        title: "Widerrufserklärung",
        subject: `Widerruf – Bestellung vom ${purchase}`,
        body: `${greeting}\n\nhiermit widerrufe ich den von mir abgeschlossenen Vertrag über den Kauf folgender Waren: [Artikel], bestellt am ${purchase}, erhalten am ${extra.lieferdatum ? formatDate(extra.lieferdatum) : "[Datum]"}.\n\nBitte erstatten Sie mir den Kaufpreis von ${amount} innerhalb der gesetzlichen Frist.\n\n${closing}`,
      };
    case "reise":
      return {
        title: "Forderung Ausgleichszahlung",
        subject: `Ausgleichszahlung nach VO (EG) 261/2004 – Flug ${extra.flugnummer ?? "[Flugnummer]"}`,
        body: `${greeting}\n\nmein Flug ${extra.flugnummer ?? "[Flugnummer]"} am ${extra.flugdatum ? formatDate(extra.flugdatum) : "[Datum]"} von [Abflugort] nach [Zielort] ${extra.verspaetung === "annulliert" ? "wurde annulliert" : `erreichte das Ziel mit einer Verspätung von ${extra.verspaetung ?? "[Dauer]"}`}. Buchungsnummer: [Buchungsnummer].\n\nGemäß Art. 7 der Verordnung (EG) Nr. 261/2004 fordere ich eine Ausgleichszahlung in Höhe von ${amount}. Bitte überweisen Sie den Betrag bis zum ${due} auf folgendes Konto: [IBAN].\n\n${closing}`,
      };
    case "betrug":
      return {
        title: "Vorfallsdokumentation",
        subject: `Dokumentation verdächtige Nachricht – ${formatDate(new Date().toISOString())}`,
        body: `Vorfallsdokumentation\n\nDatum: ${formatDate(new Date().toISOString())}\nAbsender: ${c.company}\nInhalt: ${c.description || "[Inhalt der Nachricht]"}\n\nErgriffene Maßnahmen:\n– [z. B. Link nicht geöffnet, Nachricht gelöscht]\n\nDiese Notiz dient als Gedächtnisstütze, z. B. für eine Rückfrage bei der Bank oder eine Anzeige.`,
      };
    default:
      return {
        title: "Anschreiben",
        subject: c.title,
        body: `${greeting}\n\n${c.description || "[Dein Anliegen]"}\n\nIch bitte Sie um eine Rückmeldung bis zum ${due}.\n\n${closing}`,
      };
  }
}
