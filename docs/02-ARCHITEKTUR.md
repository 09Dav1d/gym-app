# 02 – Architektur & Technik

> Status-Kennzeichnung: ✅ entschieden · 🟡 Vorschlag (noch vom Nutzer zu bestätigen) · ❓ offen

## Überblick

```
 iPhone
 ┌────────────────────────────┐        ┌───────────────────────────┐
 │ Web-App (PWA)              │ ─────► │ Supabase (kostenlos)      │
 │ auf dem Home-Bildschirm    │ ◄───── │ PostgreSQL-Datenbank      │
 │ Plan, Übungen, Gewichte,   │  HTTPS │ + Login (Auth)            │
 │ Vorschläge, Jahresansicht  │        │ + Sicherheitsregeln (RLS) │
 └────────────────────────────┘        └─────────────▲─────────────┘
 ┌────────────────────────────┐                      │
 │ Scriptable (Gratis-App)    │ ─────────────────────┘
 │ • Widget: Jahres-Kästchen  │   liest nur Trainingstage + Plan-Tage
 │ • Erinnerungen an Plan-Tage│
 └────────────────────────────┘
```

## Bausteine

| Baustein | Technik | Status | Warum |
|---|---|---|---|
| App | **PWA** (HTML, CSS, JavaScript) | ✅ | Läuft ohne Mac, kostenlos, über „Zum Home-Bildschirm“ wie eine App |
| JS-Stil | Vanilla JavaScript mit ES-Modulen, **ohne Build-Tool** | 🟡 | Einfach zu verstehen, kein Framework-Ballast, direkt hostbar |
| Datenbank | **Supabase** (PostgreSQL 17), Free-Plan, Region Frankfurt – Projekt „Gym App“, Ref `cbskkulpekuflylprfkt` | ✅ | Echtes SQL zum Lernen; App und Widget teilen dieselben Daten |
| Datenbank als Code | SQL-Dateien in `supabase/migrations/` | ✅ | Jede Änderung nachvollziehbar, ideal zum SQL-Lernen |
| Login | Supabase Auth mit **E-Mail + Passwort** | ✅ | Magic-Links öffnen auf dem iPhone in Safari statt in der Home-Bildschirm-App → Login landet am falschen Ort |
| Hosting | **GitHub Pages**, öffentliches Repo | ✅ | Kostenlos; Daten sind trotzdem geschützt (liegen in Supabase hinter RLS) |
| Offline | **Offline-first:** Service Worker cached die App; Einträge werden zuerst lokal auf dem iPhone gespeichert (IndexedDB) und bei Empfang zu Supabase hochgeladen | ✅ | Im Gym ist meistens, aber nicht immer Empfang |
| Widget | **Scriptable**-Skript (JavaScript) | ✅ | Einzige kostenlose Möglichkeit für eigene Homescreen-Widgets ohne Mac |
| Erinnerungen | Scriptable `Notification` mit **festem Datum** (`setTriggerDate`), geplant vom Widget-Skript | ✅ gebaut, 🟡 iPhone-Test | Lokale Mitteilung, braucht keinen Server. Nicht `setWeeklyTrigger`, weil die Erinnerung an Tagen mit Training wegfallen soll (Phase 8) |

### App-Aufbau (Phase 2, 18.12.2026)

```
app/
├─ index.html              Einstieg, iPhone-Meta-Tags
├─ manifest.webmanifest    Name „Gym“, Icons, Vollbild
├─ sw.js                   Service Worker (Offline-Cache, VERSION bei Änderungen erhöhen!)
├─ css/app.css             Apple-Stil, hell/dunkel per prefers-color-scheme
├─ icons/                  erzeugt von tools/make-icons.mjs
└─ js/
   ├─ app.js               Start, Login-Weiche, Hash-Router (#/plan …)
   ├─ config.js            Supabase-URL + publishable Key (öffentlich, ok)
   ├─ supabase.js          Verbindung; nutzt app/vendor/supabase-js-2.120.1.js (eigene Kopie, seit gym-v18)
   ├─ ui.js                esc() gegen XSS, SVG-Icons, toast(), errorText(), href()
   ├─ data.js              alle Daten-Funktionen (Plan, Übungen, Trainings) – nur lokal (Phase 4)
   ├─ store.js             lokaler Speicher: IndexedDB + Warteschlange (outbox) (Phase 4)
   ├─ sync.js              Abgleich mit Supabase: hochladen, herunterladen, Status (Phase 4)
   ├─ progress.js          Steigerungs-Hinweise: reine Rechen-Logik, ohne Speicher/Oberfläche (Phase 5)
   ├─ sortable.js          Sortieren per Ziehen am Griff ≡ (Pointer Events, ohne Bibliothek)
   ├─ sharing.js           Gemeinsame Übersicht (A10): Freigabe + Gym-Tage der anderen Person (online, mit Zwischenspeicher)
   └─ views/               login.js, tabs.js, plan.js, training.js, overview.js (Phase 6), widget.js (Phase 7), share.js (A10), common.js (gemeinsame Bausteine)
```

### Offline-first (Phase 4, 18.12.2026) ✅

```
 Seite (views/…) ──► data.js ──► store.js (IndexedDB auf dem iPhone)
                                   ├─ Tabellen-Kopie (exercises, plan_days, …)
                                   └─ outbox (Warteschlange der Änderungen)
                                          │  sync.js, sobald Empfang da ist
                                          ▼
                                   Supabase (RLS wie bisher)
```

- **Lesen und Schreiben nur lokal.** Jede Änderung speichert die Zeile **und** einen Warteschlangen-Eintrag in **einer** IndexedDB-Transaktion. IDs (UUID) entstehen auf dem Gerät.
- **Abgleich** (`sync.js`): beim Start, nach jeder Änderung (0,4 s gesammelt), bei `online` und beim Wieder-Öffnen der App. Erst Warteschlange hochladen (der Reihe nach; kein Empfang → abbrechen), dann – nur wenn sie leer ist – alles herunterladen (seitenweise à 1000 Zeilen) und die lokale Kopie ersetzen. Listen-Seiten werden neu gezeichnet, wenn sich etwas geändert hat (nicht Formulare, nicht im Bearbeiten-Modus).
- **Warteschlangen-Arten:** `insert` = `upsert … ignoreDuplicates` (nichts doppelt bei Wiederholung), `update` = nur geänderte Felder **und nur, wenn `changed_at` in der DB älter ist** (letzte Änderung gewinnt, zeilenweise), `delete` = `match`. Vom Server endgültig abgelehnte Einträge (4xx außer 401/408/429) werden verworfen + Hinweis; vorübergehende Fehler (kein Empfang, 401, 5xx) bleiben liegen.
- **`changed_at`** setzt die App (Uhrzeit der Änderung auf dem Gerät, streng steigend). `updated_at` (Trigger) bleibt = Zeit des Hochladens.
- **Lokaler Speicher Version 2 (Phase 5):** neuer Store `settings`. Beim Update werden nur fehlende Stores angelegt – Daten und Warteschlange bleiben (getestet). Will eine neuere Version umbauen (`versionchange`), schließt die App ihre Verbindung und öffnet beim nächsten Zugriff neu.
- **Konto-Wechsel / Abmelden:** lokale Daten werden gelöscht; Abmelden warnt, wenn noch Änderungen warten.
- **Erster Start** braucht einmal Internet (sonst Hinweis „Keine Verbindung“ + „Erneut versuchen“).
- Grenze: Uhr des Geräts muss ungefähr stimmen (für „letzte Änderung gewinnt“).

- **Adressen (Hash-Router):** `#/<tab>/<unterseite…>`, z. B. `#/plan/tag/<id>/uebung/<id>` oder `#/training/<id>/uebung/<id>`. `tabs.js` zerlegt die Adresse, `plan.js` / `training.js` zeichnen die passende Unterseite.
- **Kein Build-Tool**, Vanilla JS mit ES-Modulen ✅ (bewährt, Nutzer hat nicht widersprochen).
- **Service Worker:** App-Dateien + supabase-js „stale-while-revalidate“ (sofort aus Cache, im Hintergrund aktualisieren → neue Version erst beim **nächsten** Öffnen sichtbar). Supabase-API-Anfragen werden **nicht** gecacht.
- **Hosting:** https://09dav1d.github.io/gym-app/ – GitHub Actions veröffentlicht bei jedem Push auf `main` (nur Änderungen in `app/`).
- **Lokal testen:** `.claude/launch.json` → `python -m http.server 5173 -d app`.

### Geprüfte Fakten (per Context7, 18.12.2026)

- **Supabase Free-Plan pausiert** Projekte bei zu wenig Aktivität über 7 Tage. Laut Doku reichen meist „ein paar Anfragen pro Tag“. Das Widget fragt regelmäßig Daten ab → hält das Projekt aktiv. Pausierte Projekte lassen sich im Dashboard wieder starten.
- **Scriptable** hat `Notification.setWeeklyTrigger(weekday, hour, minute, repeats)` + `schedule()` für wöchentlich wiederkehrende Mitteilungen.

## Sicherheit

- **Geschlossener Nutzerkreis ✅:** Öffentliche Registrierung in Supabase Auth **abgeschaltet** („Allow new users to sign up“ = aus). Konten (Nutzer + ggf. eine weitere Person) legt der Nutzer selbst im Supabase-Dashboard an (Authentication → Users → „Add user“). Die App hat **keine** Registrieren-Seite, nur Login.
- Jede Person sieht **nur ihre eigenen Daten** (RLS über `user_id`) ✅ (F-Teilen: komplett getrennt).
- **Einzige Ausnahme – gemeinsamer Häufigkeits-Überblick (A10) ✅:** Geteilt werden **nur die Gym-Tage** (Datum), nie Gewichte, Übungen oder Plan. Sichtbar nur, wenn **beide** Personen das Teilen eingeschaltet haben; jede kann es jederzeit ausschalten. Partner wird **per E-Mail-Adresse** gewählt ✅ (eine SQL-Funktion sucht die passende Konto-ID, ohne eine Kontenliste preiszugeben). Umsetzung ✅: Tabelle `day_shares(owner_id, viewer_id)` + SQL-Funktionen (Migration 3), die nur Datumswerte zurückgeben und nur bei gegenseitiger Freigabe. **App (19.12.2026):** `js/sharing.js` ruft `share_gym_days`, `my_day_shares`, `shared_gym_days` (seitenweise, 1000 Zeilen) auf und löscht zum Beenden die eigene `day_shares`-Zeile. Diese Daten liegen **nicht** in der Warteschlange (Teilen braucht Internet), der letzte Stand wird aber im lokalen Speicher (`meta`: `share`, `partnerDays`) gemerkt → Übersicht auch offline; Abfrage höchstens 1× pro Minute. Einstellungen: `partner_color`, `partner_name`, `view_mode = 'shared'` (Migration 10). Seite `js/views/share.js` (Einstellungen → Gemeinsame Übersicht). Mit beiden echten Konten getestet.
- In der App steht nur der **öffentliche** Supabase-Key. Schutz der Daten über **Row Level Security (RLS)**: jede Zeile gehört einem Benutzer (`user_id`), Policies erlauben nur Zugriff auf eigene Zeilen.
- **Widget-Zugang ✅ (Migration 8, 19.12.2026):** Das Widget meldet sich nicht mit dem Passwort an. In der App (Einstellungen → Widget) erstellt `create_widget_token()` einen **Widget-Code** (`gym_` + 64 Hex-Zeichen aus zwei UUIDs = 244 Zufalls-Bits). Gespeichert wird nur der **sha256-Hash** in `private.widget_tokens` (Schema nicht über die API erreichbar, RLS an, keine Rechte für anon/authenticated). Der Code wird **einmal** angezeigt; im Widget liegt er nur im **Keychain**. `widget_data(p_token, p_year)` (security definer, auch für `anon`) gibt bei gültigem Code **nur** `{color, days[]}` zurück – keine Gewichte, kein Schreibzugriff –, sonst `null`. Neuer Code ersetzt den alten, `delete_widget_token()` schaltet das Widget ab. 15 Sicherheitstests (zurückgerollt) + Test über HTTP bestanden. Später (A10): Gym-Tage der anderen Person bei gegenseitiger Freigabe ergänzen.
- **Widget-Skript** (`widget/gym-widget.js`, Scriptable): ruft `/rest/v1/rpc/widget_data` (für dieses und das vorige Jahr – das mittlere Widget zeigt die letzten 6 Monate) nur mit dem publishable Key in der Kopfzeile `apikey` auf (neue Schlüssel sind keine JWTs → nicht als `Authorization: Bearer`). Letzter Stand wird in `FileManager.local()` zwischengespeichert (ohne Empfang). Kästchen werden als Bild gezeichnet (DrawContext); ein Bild behält seine Farben beim Wechsel hell/dunkel → je Farbe ein Ton, der auf beiden Hintergründen ≈ 3:1 Kontrast zum leeren Kästchen hat. Sperrbildschirm: Weiß mit Transparenz (iOS färbt selbst). Vorschau ohne iPhone: `tools/widget-preview.html` (Server `widget-preview` in `.claude/launch.json`, Port 5180).
- **Erinnerungen ✅ (Migration 9, 19.12.2026):** `widget_reminders(p_token)` (security definer, auch für `anon`, gleicher Widget-Code wie oben) liefert bei gültigem Code **nur** `{time: "17:30" | null, plan: [{name, weekdays}]}` (nur Plan-Tage mit Wochentagen), sonst `null`. Uhrzeit = `settings.reminder_time` (gab es seit Migration 1; `null` = aus), in der App unter Einstellungen → Erinnerung. Das Widget-Skript plant bei **jedem Neuladen** die Mitteilungen der **nächsten 14 Tage** einzeln (Kennung `gym-reminder-JJJJ-MM-TT`): nur Plan-Tage, nur Zeitpunkte in der Zukunft, **ohne Tage mit Training** (aus `widget_data`). Unveränderte bleiben liegen, geänderte werden ersetzt, überflüssige gelöscht (andere Scriptable-Mitteilungen bleiben unberührt). Kein Empfang → geplante bleiben; Code ungültig/entfernt → alle gelöscht. Grenzen: Änderungen (Uhrzeit, Plan, heutiges Training) kommen erst mit dem nächsten Widget-Neuladen an (iOS entscheidet, meist 15–60 Min.); ein **offline** eingetragenes Training kennt die Datenbank erst nach dem Abgleich.
- Vor dem Online-Stellen: Supabase-Advisors + `/security-review`.

## Datenbank ✅ (eingespielt 18.12.2026)

> Quelle der Wahrheit sind die SQL-Dateien in `supabase/migrations/` (mit Erklärungen). Die Tabelle hier ist nur der Überblick.
> IDs sind UUIDs (Offline-fähig), `user_id` wird automatisch per `auth.uid()` gesetzt, `updated_at` per Trigger.
> Rechte: `anon` bekommt nichts; `authenticated` nur über RLS-Policies (eigene Zeilen). Policies prüfen zusätzlich, dass verknüpfte Zeilen (Plan-Tag, Übung, Training) auch der Person gehören.

| Tabelle | Zweck | Wichtige Spalten |
|---|---|---|
| `exercises` | Übungen | `name`, `type` (`weight` / `bodyweight` / `cardio`), `current_weight_kg` (A11), `rep_min`, `rep_max`, `target_sets`, `increment_kg`, `archived`, `increase_next` (A12, Migration 5), `hint_dismissed_entry_id` (Phase 5, Migration 6) |
| `plan_days` | Trainingstage im Plan (z. B. „Push“) | `name`, `weekday` (0–6, evtl. leer), `position` |
| `plan_day_exercises` | Welche Übungen an welchem Plan-Tag | `plan_day_id`, `exercise_id`, `position` |
| `workouts` | Ein Gym-Besuch | `date`, `plan_day_id`, `notes` |
| `workout_entries` | **Ein Eintrag pro Übung** in einem Training (F-Logging ✅) | `workout_id`, `exercise_id`, `weight_kg` (bei Körpergewicht = Zusatzgewicht), `sets`, `reps`, `duration_min` + `distance_km` (nur Cardio) |
| `settings` | Einstellungen (eine Zeile pro Person) | `reminder_time`, `view_mode` (`month`/`year`), `show_shared`, `progress_confirmations` (1/2, Migration 6), `box_color` (A14, Migration 7: `blue` · `green` · `teal` · `indigo` · `purple` · `pink` · `red` · `orange`, Standard `blue`), `changed_at` – offline abgeglichen werden `progress_confirmations`, `view_mode`, `box_color` |
| `day_shares` | Freigabe der Gym-Tage an eine andere Person (A10) | `owner_id`, `viewer_id` – aktiv nur, wenn es die Zeile in **beide** Richtungen gibt |

> Steigerungs-Hinweise (Phase 5) gelten für Gewicht und Körpergewicht (Zusatzgewicht), nicht für Cardio ✅ – siehe „Steigerungs-Logik“.

> Offline: Jeder Eintrag bekommt seine `id` (UUID) schon auf dem iPhone, damit beim späteren Hochladen nichts doppelt entsteht.

Jede Tabelle: `id`, `user_id` (→ `auth.users`), `created_at`, RLS an. Seit Migration 5 zusätzlich `changed_at` (exercises, plan_days, plan_day_exercises, workouts, workout_entries; seit Migration 6 auch settings) für den Offline-Abgleich.

### Funktionen (API, nur für angemeldete Personen)

| Funktion | Zweck |
|---|---|
| `share_gym_days(partner_email)` | Freigabe meiner Gym-Tage an Person mit dieser E-Mail; `true`/`false` |
| `my_day_shares()` | Meine Freigaben: E-Mail + ob gegenseitig |
| `shared_gym_days(von, bis)` | Gym-Tage der Partner-Person – nur bei gegenseitiger Freigabe, nur Datum |
| `private.set_updated_at()` | Trigger, intern, nicht aufrufbar |

### Advisor-Ergebnis (18.12.2026)

- **Sicherheit:** 3× WARN „Signed-In Users Can Execute SECURITY DEFINER Function“ – **beabsichtigt**: die drei Funktionen oben müssen für angemeldete Personen aufrufbar sein und geben nur das Nötigste zurück. Bewusst akzeptiert.
- Bekannte kleine Lücke (akzeptiert): `share_gym_days` verrät per `true/false`, ob es ein Konto zu einer E-Mail gibt – bei 2 Konten im geschlossenen Kreis unkritisch.
- **Performance:** nur INFO „Unused Index“ – normal, weil die Datenbank noch leer ist.
- **20.12.2026 (Sicherheits-Review Phase 9):** Advisors unverändert (nur die beabsichtigten WARN/INFO oben). „Leaked Password Protection“ gibt es laut Supabase-Doku **nur im Pro-Plan** → im Free-Plan nicht einschaltbar, bewusst akzeptiert (Ausgleich: lange, nirgends sonst benutzte Passwörter). Live geprüft: RLS auf allen 8 Tabellen, `anon` hat auf keine Tabelle Rechte, Schema `private` für `anon`/`authenticated` nicht erreichbar, alle Funktionen mit festem `search_path`, nur `widget_data`/`widget_reminders` für `anon`. Über HTTP mit dem publishable Key: Tabelle lesen → `permission denied`, Registrierung → `signup_disabled`, `share_gym_days` als anon → `permission denied`, `widget_data` mit falschem Code → `null`.
- **Achtung bei neuen Tabellen/Funktionen:** Die Standard-Rechte (default privileges) in `public` geben `anon` und `authenticated` automatisch **alle** Rechte auf neue Tabellen, Sequenzen und Funktionen. Deshalb in jeder Migration `revoke all … from anon, authenticated` (Tabellen) bzw. `revoke execute … from public, anon, authenticated` (Funktionen) und dann gezielt `grant`.
- **19.12.2026 (nach Migration 10):** keine neuen Hinweise.
- **19.12.2026 (nach Migration 9):** neu und **beabsichtigt**: WARN „anon …“ und „authenticated kann SECURITY-DEFINER-Funktion ausführen“ für `widget_reminders` (wie `widget_data`). Sonst unverändert.
- **19.12.2026 (nach Migration 8):** neu und **beabsichtigt**: WARN „anon kann SECURITY-DEFINER-Funktion ausführen“ für `widget_data` (das Widget ist nicht angemeldet; ohne gültigen Code nur `null`), WARN „authenticated …“ für `create_widget_token`, `delete_widget_token`, `widget_token_created_at`, `widget_data`, INFO „RLS ohne Policy“ für `private.widget_tokens` (Zugriff absichtlich nur über die Funktionen).
- **19.12.2026 (nach Migration 7):** keine neuen Hinweise (nur die bekannten 3 beabsichtigten WARN + Leaked Password Protection).
- **19.12.2026 (nach Migration 6):** keine neuen Hinweise (gleiche 3 beabsichtigten WARN + Leaked Password Protection; Performance nur INFO „Unused Index“).
- **18.12.2026 (nach Migration 5):** keine neuen Hinweise durch die Migration. Zusätzlich gemeldet: WARN „Leaked Password Protection Disabled“ (Auth-Einstellung, nicht DB) → in Phase 9 prüfen (evtl. nur im bezahlten Plan verfügbar).

## Steigerungs-Logik ✅ (F-Progression, 19.12.2026 – umgesetzt in `app/js/progress.js`)

Gilt für Übungsarten **Gewicht** und **Körpergewicht** (dort zählt das Zusatzgewicht, 0 kg zählt auch). Cardio: keine Hinweise. Eingetragene Wiederholungen = **geschaffte** Wiederholungen.

1. **„Zeit zu steigern“ (Double Progression):** Eintrag erreicht die obere Grenze = Sätze ≥ Ziel-Sätze **und** Wdh. ≥ `rep_max` beim selben Gewicht. **Einstellung** (unter Einstellungen): schon nach **1×** oder erst nach **2× in Folge**. Anzeige **nur als Hinweis, ohne Zahl** (kein vorgeschlagenes Gewicht, Feld bleibt unverändert).
2. **„Seit X Einheiten gleiches Gewicht“:** Die App zählt die Einheiten dieser Übung seit der letzten Gewichtserhöhung. Hinweis nach **ca. 3 Wochen** gleichem Gewicht.
3. **Bezug zur Trainingshäufigkeit (A5):** „3 Wochen“ wird in Einheiten umgerechnet – aus der echten Häufigkeit dieser Übung (z. B. 2×/Woche → nach 6 Einheiten).
4. **Verschwinden:** automatisch, sobald ein höheres Gewicht eingetragen wird, **oder** durch Wegtippen.
5. **Ort:** kleines Zeichen neben der Übung in der **Übungsliste des Trainings** (nicht auf der Eingabeseite, nicht im Plan-Tab).

6. **Details (F-Progression-Details, bestätigt 19.12.):** Weggetippt → „Zeit zu steigern“ kommt beim nächsten Training mit erfüllter Bedingung wieder, „zu lange“ nach weiteren ~3 Wochen. Ohne `rep_max` nur „zu lange“; ohne Ziel-Sätze zählen nur die Wdh. Häufigkeit aus den letzten 4 Wochen, „zu lange“ frühestens nach 3 Einheiten.
