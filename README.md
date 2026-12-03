# KLARFALL – Deine Rechte. Deine Klarheit.

KLARFALL hilft Verbraucherinnen und Verbrauchern, Reklamationen, Verträge, Kündigungen, Rechnungen und Fristen an einem Ort zu verwalten. Die App ist verständlich und barrierearm und hat einen KI-Assistenten.

Technik: Next.js (statischer Export) als Oberfläche, eingebettet mit **Capacitor** in eine native iPhone-App. Android folgt später.

> **Wichtig: Die App läuft derzeit im Demo-Modus.**
> - Konten, Fälle und Dokumente liegen nur auf dem Gerät.
> - Ein Tarifwechsel löst keine Zahlung aus.
> - Der Assistent arbeitet regelbasiert und ohne KI.
>
> Alle Demo-Stellen sind in der App gekennzeichnet. Was vor der Veröffentlichung im App Store fehlt, steht unter [Checkliste App Store](#checkliste-app-store).

---

## Inhalt

1. [App auf dem iPhone starten](#app-auf-dem-iphone-starten)
2. [Nach Änderungen neu bauen](#nach-änderungen-neu-bauen)
3. [TestFlight und App Store](#testflight-und-app-store)
4. [Checkliste App Store](#checkliste-app-store)
5. [Im Browser entwickeln](#im-browser-entwickeln)
6. [Backend (Supabase): vorbereitet, noch nicht angebunden](#backend-supabase-vorbereitet-noch-nicht-angebunden)
7. [Projektaufbau](#projektaufbau)
8. [Bekannte Grenzen](#bekannte-grenzen)

---

## App auf dem iPhone starten

### Einmalig vorbereiten

| Was | Wie |
| --- | --- |
| **Xcode** | Aus dem Mac App Store installieren und einmal starten. Die Zusatzkomponenten bestätigen. |
| **Node.js 24** | `brew install node@24` ([Homebrew](https://brew.sh)) oder `nvm install` im Projektordner, das liest `.nvmrc`. Prüfen mit `node -v`: Es muss mindestens `v24` angezeigt werden. |
| **Apple-ID in Xcode** | Xcode → Settings → Accounts → „+“ → Apple ID. Danach erscheint dort dein Team („Persönliches Team“ oder dein Developer-Account). |
| **iPhone** | Mit Kabel anschließen, entsperren, „Diesem Computer vertrauen“. Dann auf dem iPhone: Einstellungen → Datenschutz & Sicherheit → **Entwicklermodus** einschalten. Das iPhone startet danach neu. |

### Projekt holen und öffnen

```bash
git clone https://github.com/<dein-github-name>/klarfall.git
```

```bash
cd klarfall
```

```bash
npm ci
```

```bash
npm run ios
```

`npm run ios` macht drei Dinge:
1. Es baut die App.
2. Es kopiert sie ins iOS-Projekt.
3. Es öffnet Xcode.

### In Xcode signieren und starten

1. Links oben im Navigator auf **App** (blaues Symbol) klicken. Unter *Targets* **App** wählen und den Reiter **Signing & Capabilities** öffnen.
2. **Automatically manage signing** aktiviert lassen. Bei **Team** dein Team wählen.
3. Meldet Xcode, dass der **Bundle Identifier** `de.klarfall.app` schon vergeben ist, nimm einen eigenen, z. B. `de.deinname.klarfall`. Trage denselben Wert in `capacitor.config.json` bei `appId` ein.
4. Oben in der Leiste dein iPhone als Ziel auswählen und auf **▶** klicken (oder `⌘R` drücken).
5. Beim ersten Start meldet das iPhone „Nicht vertrauenswürdiger Entwickler“. Abhilfe: Einstellungen → Allgemein → VPN & Geräteverwaltung → dein Entwicklerprofil → **Vertrauen**. Danach die App erneut starten.

> **Persönliches (kostenloses) Team:** Die App läuft 7 Tage, danach musst du sie aus Xcode neu aufspielen. Mit dem kostenpflichtigen Apple Developer Program (99 €/Jahr) läuft sie ein Jahr, und TestFlight und der App Store stehen offen.

**Fehlerbehebung**

- *„Missing package product CapApp-SPM“* oder fehlende Pakete: Das iOS-Projekt bindet die Capacitor-Plugins direkt aus `node_modules` ein. Prüfe also, ob `npm ci` gelaufen ist. Dann in Xcode: File → Packages → **Reset Package Caches**.
- *Weißer Bildschirm*: Die Web-Dateien fehlen im iOS-Projekt. Führe `npm run build:app` aus und starte danach erneut.
- *„requires NodeJS >=24“*: Die Node-Version ist zu alt (siehe oben).

---

## Nach Änderungen neu bauen

```bash
npm run build:app
```

Danach in Xcode erneut auf **▶** klicken. Xcode muss dafür nicht geschlossen werden.

---

## TestFlight und App Store

Dafür brauchst du das **kostenpflichtige Apple Developer Program**.

1. **App anlegen:** In [App Store Connect](https://appstoreconnect.apple.com) unter Apps → „+“ → Neue App eintragen:
   - Plattform iOS
   - Name, z. B. „KLARFALL“. Ist er vergeben, ergänze einen Zusatz.
   - Primärsprache Deutsch
   - Bundle-ID wie in Xcode
   - SKU frei wählbar
2. **Version und Build:** In Xcode im Reiter *General* stehen die Felder *Version* (z. B. `1.0`) und *Build*. Erhöhe *Build* bei jedem Upload um 1.
3. **Archiv hochladen:**
   1. Als Ziel **Any iOS Device (arm64)** wählen.
   2. Menü **Product → Archive** ausführen.
   3. Im Organizer **Distribute App → App Store Connect → Upload** wählen.
4. **TestFlight:** Nach der Verarbeitung (meist 10 bis 30 Minuten) erscheint der Build in App Store Connect unter *TestFlight*. Lege eine interne Testgruppe an, füge dich selbst hinzu und installiere die App über die TestFlight-App auf dem iPhone.

Bereits erledigt:
- Das App-Icon hat 1024 px und keinen Alphakanal.
- Der Startbildschirm ist hell und dunkel angelegt.
- Die App läuft nur auf dem iPhone und nur im Hochformat.
- Die Exportverschlüsselungs-Angabe ist gesetzt (`ITSAppUsesNonExemptEncryption = false`).
- Die Berechtigungstexte sind auf Deutsch (Kamera, Fotos, Mikrofon, Spracherkennung).

---

## Checkliste App Store

Für **TestFlight** reicht der jetzige Stand. Für die **Veröffentlichung** prüft Apple strenger:

- [ ] **Kein reiner Demo-Betrieb.** Apple lehnt Apps ab, die nur Beispielinhalte zeigen oder deren Kernfunktionen nicht echt arbeiten (App Review Guidelines 2.1 und 4.2). Es braucht echte Konten, gespeicherte Daten und den KI-Assistenten über das Backend (siehe unten).
- [ ] **In-App-Käufe:** Kostenpflichtige Tarife müssen in der iOS-App über StoreKit laufen (Guideline 3.1.1), z. B. mit dem RevenueCat-Plugin für Capacitor. Die Oberfläche fragt den Abrechnungskanal schon ab (`src/lib/billing.ts`). Solange das fehlt, keine Bezahltarife anbieten.
- [ ] **Anbieter:** Apps, die sensible Daten verarbeiten (Verträge, Rechnungen, Ausweisdokumente), sollten über eine Organisation eingereicht werden, nicht als Privatperson (Guideline 5.1.1). Bei einem Privatkonto erscheint dein Name als Anbieter.
- [ ] **Rechtstexte:** Impressum, Datenschutzerklärung und Nutzungsbedingungen sind **Entwürfe**. Platzhalter sind in der App gelb markiert. Sie müssen ausgefüllt und anwaltlich geprüft werden, auch im Hinblick auf das Rechtsdienstleistungsgesetz (RDG).
- [ ] **Öffentliche Adressen:** App Store Connect verlangt eine Datenschutz-URL und eine Support-URL. Der statische Export (`out/`) lässt sich auf jedem Webhosting veröffentlichen. Damit sind `/datenschutz/` und `/hilfe/` erreichbar.
- [ ] **Datenschutzangaben** („App Privacy“) in App Store Connect ausfüllen, passend zum echten Backend.
- [ ] **Konto löschen:** Das ist in der App vorhanden (Einstellungen → Datenschutz & Daten). Mit Backend muss es auch die Daten auf dem Server löschen (Guideline 5.1.1 (v)).
- [ ] **Screenshots** für die größte iPhone-Größe (6,9 Zoll), dazu Beschreibung, Schlüsselwörter und Altersfreigabe.
- [ ] **Zugang für die Prüfung:** In *App Review Information* einen Testzugang hinterlegen.
- [ ] **Support-Adresse** setzen: Mit `NEXT_PUBLIC_SUPPORT_EMAIL` erscheint in der Hilfe ein Kontakt-Button.

---

## Im Browser entwickeln

```bash
npm ci
```

```bash
npm run dev
```

Danach <http://localhost:3000> öffnen. Mit den Entwicklerwerkzeugen des Browsers lässt sich ein iPhone simulieren.

Qualität prüfen:

```bash
npm run lint
```

```bash
npx tsc --noEmit
```

```bash
npm run build
```

`npm run build` erzeugt den statischen Export in `out/`. Genau diese Dateien laufen später auch in der iPhone-App.

---

## Backend (Supabase): vorbereitet, noch nicht angebunden

**Was schon da ist:**
- `supabase/migrations/0001_init.sql`: Datenbankschema mit Row Level Security. Jede Person sieht nur ihre eigenen Daten.
- `supabase/functions/assistant/`: Edge Function für den KI-Assistenten mit Claude. Sie streamt Antworten im selben Format wie die Demo-Engine, prüft Eingaben und verbraucht Kontingente serverseitig.
- Klare Schnittstellen in `src/lib/auth.ts`, `src/lib/session.ts`, `src/lib/file-store.ts` und `src/lib/assistant/client.ts`. In den Kommentaren steht jeweils, welcher Supabase-Aufruf eine Demo-Funktion ersetzt.

**Was noch fehlt:**
- Anmeldung, Registrierung und Passwort-Reset über Supabase Auth.
- Speichern von Fällen, Verträgen und Dokumenten in der Datenbank und in Storage statt auf dem Gerät.

**Einrichtung**, sobald angebunden wird. Dafür brauchst du die [Supabase CLI](https://supabase.com/docs/guides/cli):

```bash
supabase link --project-ref <projekt-ref>
```

```bash
supabase db push
```

```bash
supabase secrets set ANTHROPIC_API_KEY=<schlüssel> ALLOWED_ORIGIN="https://<deine-web-adresse>,capacitor://localhost"
```

```bash
supabase functions deploy assistant
```

- `capacitor://localhost` ist die Herkunft der iPhone-App. Ohne diesen Eintrag blockiert die Funktion Anfragen aus der App.
- Das Modell steht in der Konstante `MODEL` in der Edge Function.
- Die Funktion nutzt den **serverseitigen Fallback** der Claude API (`fallbacks: "default"`). Ist das Hauptmodell gerade nicht verfügbar, antwortet automatisch ein Ersatzmodell, statt dass die Anfrage scheitert. Soll immer nur das eingestellte Modell antworten, entferne die Zeile `fallbacks` und den Beta-Eintrag darüber.

**Umgebungsvariablen** für die App, z. B. in `.env.production.local` (nicht einchecken). Sie werden beim Bauen fest eingebaut, also danach `npm run build:app` ausführen.

| Variable | Bedeutung |
| --- | --- |
| `NEXT_PUBLIC_DATA_SOURCE` | `supabase` schaltet den Demo-Modus und seine Hinweise ab. **Erst setzen, wenn Anmeldung und Speicherung angebunden sind.** |
| `NEXT_PUBLIC_SUPABASE_URL` | Projekt-URL aus Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Öffentlicher Anon-Key. Er ist durch Row Level Security abgesichert. |
| `NEXT_PUBLIC_SITE_URL` | Öffentliche Web-Adresse, z. B. für Links. |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Support-Adresse. Ohne Angabe ist der Kontakt-Button ausgeblendet. |

---

## Projektaufbau

```
src/app/                Seiten (App Router). (app)/ = Bereich nach der Anmeldung
src/components/         Oberfläche, nach Bereichen sortiert
src/components/native/  Brücke zur iPhone-App (Statusleiste, Startbild, Teilen)
src/lib/                Logik: Speicher (store/), Anmeldung, Assistent, Abrechnung
src/config/             Tarife, Hilfe-Themen, Seiteneinstellungen
ios/                    Xcode-Projekt (von Capacitor erzeugt, Swift Package Manager)
resources/              Quellbilder für App-Icon und Startbildschirm
supabase/               Datenbankschema und Edge Function
capacitor.config.json   App-ID, Name, Startbildschirm, Statusleiste, Tastatur
```

Auf dem iPhone öffnet die App Downloads (Briefe, Exporte, Dokumente) im **Teilen-Menü**. Von dort lassen sie sich in „Dateien“ sichern, per Mail versenden oder drucken (`src/lib/download.ts`).

---

## Bekannte Grenzen

- **Daten nur auf dem Gerät (Demo):** Beim Löschen der App sind sie weg. iOS kann Web-Speicher bei sehr wenig freiem Platz leeren. Für echte Nutzung braucht es das Backend.
- **Unbekannte Adressen** führen in der iPhone-App zur Startseite statt zur 404-Seite.
- **Android** ist noch nicht eingerichtet. Das geht später mit `npm i @capacitor/android` und `npx cap add android`.
- **Push-Mitteilungen** für Fristen sind noch nicht umgesetzt. Erinnerungen erscheinen derzeit in der App.
