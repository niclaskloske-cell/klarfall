import { SITE } from "@/config/site";

/**
 * Rechtstexte als ENTWURF. Alles in <Fill> ist eine Platzhalterangabe,
 * die vor der Veröffentlichung durch echte Angaben ersetzt werden muss.
 * Die Texte beschreiben die tatsächliche Datenverarbeitung dieser App
 * (Demo: nur lokal; Produktiv: Supabase EU, KI über Anthropic, App Store).
 * Vor dem Store-Start anwaltlich prüfen lassen.
 */
export type LegalDocId = "datenschutz" | "nutzungsbedingungen" | "impressum";

export interface LegalSection {
  id: string;
  title: string;
  body: React.ReactNode;
}

export interface LegalDoc {
  title: string;
  short: string;
  updated: string;
  intro?: React.ReactNode;
  sections: LegalSection[];
}

/** Sichtbar markierte Platzhalterangabe. */
export function Fill({ children }: { children: React.ReactNode }) {
  return (
    <mark className="rounded bg-warning-soft px-1 py-0.5 font-medium text-warning-strong [box-decoration-break:clone]">
      <span className="sr-only">Platzhalter: </span>
      {children}
    </mark>
  );
}

const Provider = () => <Fill>Name bzw. Firma, Anschrift</Fill>;
const Contact = () => <Fill>E-Mail-Adresse für Datenschutzanfragen</Fill>;

export const LEGAL_DOCS: Record<LegalDocId, LegalDoc> = {
  impressum: {
    title: "Impressum",
    short: "Impressum",
    updated: "Entwurf, Dezember 2026",
    sections: [
      {
        id: "anbieter",
        title: "Angaben gemäß § 5 DDG",
        body: (
          <p>
            <Fill>Vor- und Nachname bzw. Firmenname mit Rechtsform</Fill>
            <br />
            <Fill>Straße und Hausnummer</Fill>
            <br />
            <Fill>PLZ und Ort</Fill>
            <br />
            Deutschland
          </p>
        ),
      },
      {
        id: "vertretung",
        title: "Vertreten durch",
        body: (
          <p>
            <Fill>Name der vertretungsberechtigten Person(en) – nur bei Gesellschaften</Fill>
          </p>
        ),
      },
      {
        id: "kontakt",
        title: "Kontakt",
        body: (
          <p>
            E-Mail: <Fill>kontakt@…</Fill>
            <br />
            Telefon: <Fill>optional, aber empfohlen</Fill>
          </p>
        ),
      },
      {
        id: "register",
        title: "Registereintrag und Umsatzsteuer",
        body: (
          <p>
            Registergericht und -nummer: <Fill>falls vorhanden, z. B. Amtsgericht …, HRB …</Fill>
            <br />
            Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: <Fill>falls vorhanden</Fill>
          </p>
        ),
      },
      {
        id: "redaktion",
        title: "Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV",
        body: (
          <p>
            <Fill>Name und Anschrift</Fill>
          </p>
        ),
      },
      {
        id: "streit",
        title: "Verbraucherstreitbeilegung",
        body: (
          <p>
            <Fill>Entscheidung eintragen:</Fill> Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer
            Verbraucherschlichtungsstelle teilzunehmen.
          </p>
        ),
      },
      {
        id: "hinweis",
        title: "Hinweis zu den Inhalten",
        body: (
          <p>
            {SITE.name} hilft bei der Organisation von Verbraucheranliegen und erstellt Entwürfe mit KI-Unterstützung. Die Inhalte sind allgemeine
            Informationen und ersetzen keine individuelle Rechtsberatung.
          </p>
        ),
      },
    ],
  },

  datenschutz: {
    title: "Datenschutzerklärung",
    short: "Datenschutz",
    updated: "Entwurf, Dezember 2026",
    intro: (
      <p>
        Hier erfährst du, welche Daten {SITE.name} verarbeitet, wozu und welche Rechte du hast. Kurz gesagt: Wir verarbeiten nur, was für deine Fälle nötig
        ist, verkaufen keine Daten und zeigen keine Werbung.
      </p>
    ),
    sections: [
      {
        id: "verantwortlich",
        title: "1. Verantwortliche Stelle",
        body: (
          <p>
            Verantwortlich im Sinne der DSGVO ist <Provider />. Du erreichst uns unter <Contact />.{" "}
            <Fill>Falls bestellt: Kontakt der/des Datenschutzbeauftragten.</Fill>
          </p>
        ),
      },
      {
        id: "demo",
        title: "2. Aktuelle Testversion: Daten nur auf deinem Gerät",
        body: (
          <p>
            In der derzeitigen Testversion (Demo-Modus) speichert {SITE.name} alle Angaben, Fälle, Verträge und Dateien ausschließlich lokal auf deinem Gerät
            (im App-Speicher bzw. Browser-Speicher). Es werden keine Daten an uns oder Dritte übertragen, es gibt kein Tracking und keine Cookies zu
            Werbezwecken. Wenn du die App löschst oder in den Einstellungen dein Konto löschst, sind die Daten entfernt.
          </p>
        ),
      },
      {
        id: "zwecke",
        title: "3. Welche Daten wir wofür verarbeiten",
        body: (
          <>
            <p>Mit dem Start des regulären Betriebs gilt:</p>
            <ul>
              <li>
                <strong>Konto</strong> (E-Mail-Adresse, Passwort als sicherer Hash, optional Vor- und Nachname): zur Bereitstellung deines Kontos.
                Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).
              </li>
              <li>
                <strong>Inhalte</strong> (Fälle, Verträge, Fristen, Dokumente, Schreiben, Gespräche mit dem Assistenten): um die Funktionen der App zu erbringen.
                Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
              </li>
              <li>
                <strong>Abrechnung</strong> bei kostenpflichtigen Tarifen: Den Kauf wickelt Apple bzw. Google oder ein Zahlungsdienstleister ab. Wir erhalten nur
                Tarif, Laufzeit und Status, keine Zahlungsdaten. Rechtsgrundlage: Art. 6 Abs. 1 lit. b und c DSGVO.
              </li>
              <li>
                <strong>Sicherheit</strong> (z. B. Zeitpunkt von Anmeldungen, technische Protokolle): um Missbrauch zu erkennen. Rechtsgrundlage: Art. 6 Abs. 1
                lit. f DSGVO.
              </li>
              <li>
                <strong>Anonyme Nutzungsstatistik</strong>: nur wenn du sie in den Einstellungen einschaltest. Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO,
                jederzeit widerruflich.
              </li>
            </ul>
            <p>
              Du musst keine Angaben machen, die für deinen Fall nicht nötig sind. Gesundheits- oder andere besonders schützenswerte Daten fragen wir nicht ab;
              gib sie bitte nur an, wenn sie für dein Anliegen erforderlich sind.
            </p>
          </>
        ),
      },
      {
        id: "ki",
        title: "4. KI-Assistent",
        body: (
          <p>
            Wenn du den KI-Assistenten nutzt oder ein Dokument analysieren lässt, werden der Text deiner Anfrage und die dafür ausgewählten Inhalte an unseren
            KI-Dienstleister Anthropic PBC übermittelt, um eine Antwort zu erzeugen. Anthropic verarbeitet die Daten in unserem Auftrag und nicht zum Training
            eigener Modelle. Die Übermittlung in die USA stützen wir auf <Fill>EU-US Data Privacy Framework bzw. Standardvertragsklauseln – prüfen</Fill>. Der
            Assistent kann sich irren; er trifft keine Entscheidungen mit rechtlicher Wirkung für dich (Art. 22 DSGVO).
          </p>
        ),
      },
      {
        id: "empfaenger",
        title: "5. Empfänger und Auftragsverarbeiter",
        body: (
          <ul>
            <li>
              Hosting, Datenbank und Anmeldung: Supabase, Rechenzentrum in der EU <Fill>Region Frankfurt beim Anlegen wählen</Fill> – Auftragsverarbeitung nach
              Art. 28 DSGVO.
            </li>
            <li>KI-Verarbeitung: Anthropic PBC, USA – siehe Abschnitt 4.</li>
            <li>App-Vertrieb, Käufe und Push-Mitteilungen: Apple bzw. Google nach deren eigenen Datenschutzbestimmungen.</li>
            <li>
              E-Mail-Versand (z. B. Passwort zurücksetzen): <Fill>Dienstleister eintragen</Fill>.
            </li>
          </ul>
        ),
      },
      {
        id: "dauer",
        title: "6. Speicherdauer",
        body: (
          <p>
            Wir speichern deine Daten, solange dein Konto besteht. Löschst du einzelne Inhalte oder dein Konto, entfernen wir die Daten unverzüglich, aus Sicherungskopien
            spätestens nach <Fill>Frist festlegen, z. B. 30 Tagen</Fill> – außer wir müssen sie aus gesetzlichen Gründen (z. B. Rechnungsunterlagen) länger aufbewahren.
          </p>
        ),
      },
      {
        id: "rechte",
        title: "7. Deine Rechte",
        body: (
          <>
            <p>
              Du hast das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung (Art. 18), Datenübertragbarkeit (Art. 20) und
              Widerspruch (Art. 21 DSGVO). Eine Einwilligung kannst du jederzeit mit Wirkung für die Zukunft widerrufen.
            </p>
            <p>
              Vieles geht direkt in der App: Unter <strong>Einstellungen → Datenschutz &amp; Daten</strong> exportierst du alle Daten als Datei oder löschst dein
              Konto. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren.
            </p>
          </>
        ),
      },
      {
        id: "sicherheit",
        title: "8. Sicherheit",
        body: (
          <p>
            Übertragungen sind verschlüsselt (TLS). Der Zugriff auf deine Inhalte ist technisch auf dein Konto beschränkt; Familienmitglieder sehen deine Daten
            nicht.
          </p>
        ),
      },
    ],
  },

  nutzungsbedingungen: {
    title: "Nutzungsbedingungen",
    short: "Nutzungsbedingungen",
    updated: "Entwurf, Dezember 2026",
    intro: (
      <p>
        Diese Bedingungen regeln die Nutzung von {SITE.name} zwischen dir und <Provider />. Wir haben sie so klar wie möglich formuliert.
      </p>
    ),
    sections: [
      {
        id: "leistung",
        title: "1. Was KLARFALL ist – und was nicht",
        body: (
          <>
            <p>
              {SITE.name} hilft dir, Verbraucheranliegen zu organisieren: Fälle anlegen, Fristen im Blick behalten, Dokumente ablegen und Schreiben mit
              KI-Unterstützung vorbereiten.
            </p>
            <p>
              <strong>{SITE.name} ist keine Rechtsberatung</strong> und ersetzt keine anwaltliche Prüfung im Einzelfall. Vorschläge und Entwürfe sind
              allgemeine Hilfen, die du vor dem Versand selbst prüfst. Bei hohen Beträgen, drohenden Fristversäumnissen oder Unsicherheit wende dich an eine
              Verbraucherzentrale oder eine Anwältin bzw. einen Anwalt.
            </p>
          </>
        ),
      },
      {
        id: "ki",
        title: "2. KI-Funktionen",
        body: (
          <p>
            Antworten des KI-Assistenten werden automatisch erzeugt und können unvollständig oder falsch sein. Wir kennzeichnen KI-Inhalte. Du entscheidest
            selbst, ob und wie du sie verwendest.
          </p>
        ),
      },
      {
        id: "konto",
        title: "3. Konto",
        body: (
          <p>
            Du musst mindestens 16 Jahre alt sein <Fill>Altersgrenze prüfen</Fill>. Halte deine Zugangsdaten geheim. Du kannst dein Konto jederzeit in den
            Einstellungen löschen.
          </p>
        ),
      },
      {
        id: "tarife",
        title: "4. Tarife, Preise und Laufzeit",
        body: (
          <>
            <p>
              Der Tarif Free ist kostenlos. Starter und Pro sind Abonnements mit monatlicher Laufzeit; alle Preise enthalten die gesetzliche Umsatzsteuer. Das
              Abo verlängert sich jeweils um einen Monat, wenn du es nicht vor Ablauf kündigst.
            </p>
            <p>
              Kaufst du über den App Store oder Google Play, schließt du den Kauf mit Apple bzw. Google ab; dort verwaltest und kündigst du das Abo. Im Web
              kündigst du in der App unter Einstellungen → Abonnement über den Button „Jetzt kündigen“.
            </p>
          </>
        ),
      },
      {
        id: "widerruf",
        title: "5. Widerrufsrecht",
        body: (
          <p>
            Als Verbraucher:in hast du ein gesetzliches Widerrufsrecht von 14 Tagen. <Fill>Vollständige Widerrufsbelehrung und Muster-Widerrufsformular
            ergänzen</Fill>. Für Käufe über App Store oder Google Play gelten zusätzlich deren Erstattungsregeln.
          </p>
        ),
      },
      {
        id: "pflichten",
        title: "6. Faire Nutzung",
        body: (
          <p>
            Nutze {SITE.name} nur für eigene oder dir anvertraute Anliegen und lade keine Inhalte hoch, an denen du keine Rechte hast oder die gegen Gesetze
            verstoßen.
          </p>
        ),
      },
      {
        id: "haftung",
        title: "7. Haftung",
        body: (
          <p>
            Wir haften unbeschränkt bei Vorsatz und grober Fahrlässigkeit sowie bei Verletzung von Leben, Körper oder Gesundheit. Bei leichter Fahrlässigkeit
            haften wir nur für die Verletzung wesentlicher Vertragspflichten und begrenzt auf den vorhersehbaren, typischen Schaden. Die Haftung nach dem
            Produkthaftungsgesetz bleibt unberührt.
          </p>
        ),
      },
      {
        id: "aenderungen",
        title: "8. Änderungen und Schluss",
        body: (
          <p>
            Über Änderungen dieser Bedingungen informieren wir dich rechtzeitig vorab. Es gilt deutsches Recht; zwingende Verbraucherschutzvorschriften deines
            Wohnsitzlandes bleiben unberührt.
          </p>
        ),
      },
    ],
  },
};
