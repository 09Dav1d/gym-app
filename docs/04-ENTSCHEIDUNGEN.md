# 04 – Entscheidungen

> Was hier steht, ist entschieden und wird nicht neu diskutiert (außer der Nutzer will es).
> Format: Datum · Entscheidung · Begründung

| Datum | Entscheidung | Begründung |
|---|---|---|
| 18.12.2026 | Keine native iOS-App (Swift), sondern **Web-App (PWA)** | Kein Mac vorhanden; Xcode läuft nur auf macOS |
| 18.12.2026 | **Komplett kostenlos**, kein Apple-Developer-Account | Wunsch des Nutzers: Abo-Kosten anderer Gym-Apps vermeiden |
| 18.12.2026 | Arbeitsmodus **„Claude baut, erklärt“** | Wunsch des Nutzers |
| 18.12.2026 | **Supabase (PostgreSQL)** als eigene Datenbank, Schema in SQL-Dateien | Nutzer will SQL lernen; App + Widget brauchen gemeinsame Online-Daten |
| 18.12.2026 | SQL-Teil **gemeinsam**: Claude entwirft Tabellen, Nutzer schreibt ausgewählte Abfragen selbst | Lernziel SQL |
| 18.12.2026 | Widget + Erinnerungen über **Scriptable** | Einzige kostenlose Widget-Möglichkeit ohne Mac |
| 18.12.2026 | Kontext steht in `CLAUDE.md` + `docs/*.md`, wird jede Sitzung gelesen | Wunsch des Nutzers |
| 18.12.2026 | **Ein Eintrag pro Übung** und Training (Gewicht + Sätze × Wdh.), nicht pro Satz | Wunsch des Nutzers: schneller eintragen |
| 18.12.2026 | Hosting auf **GitHub Pages, öffentliches Repo** | Wunsch des Nutzers; Daten bleiben über RLS geschützt, Code dient als Portfolio |
| 18.12.2026 | Login mit **E-Mail + Passwort** (Supabase Auth) | Magic-Links öffnen auf dem iPhone in Safari statt in der Home-Bildschirm-App |
| 18.12.2026 | **Offline-fähig:** Eintragen muss ohne Empfang funktionieren, Abgleich später | Meistens Empfang im Gym, aber nicht immer |
| 18.12.2026 | Trainingsplan, Tage und Übungen werden **komplett in der App** angelegt und geändert | Wunsch des Nutzers |
| 18.12.2026 | Eigenes Supabase-Projekt **„Gym App“** (Ref `cbskkulpekuflylprfkt`, eu-central-1, Free-Plan, 0 $/Monat) | Wunsch des Nutzers; angelegt von Claude |
| 18.12.2026 | Übungsarten (pro Übung wählbar): **Gewicht (kg)**, **Körpergewicht** (+ optional Zusatzgewicht), **Cardio** (Dauer/Distanz) | Wunsch des Nutzers; keine Maschinen-Stufen |
| 18.12.2026 | **Geschlossener Nutzerkreis:** nur der Nutzer + ggf. eine weitere vertraute Person. Selbst-Registrierung aus, Konten nur manuell im Dashboard | Wunsch des Nutzers: App ist privat, nicht für die Öffentlichkeit |
| 18.12.2026 | Daten der Personen **komplett getrennt** | Wunsch des Nutzers |
| 18.12.2026 | **Monats- oder Jahresansicht** wählbar – in App **und** Widget | Neue Idee des Nutzers (A9) |
| 18.12.2026 | **Gemeinsamer Häufigkeits-Überblick** (zwei Farben), optional: nur Gym-Tage geteilt, beide müssen zustimmen, in App **und** Widget (**19.12. geändert: nur App**) | Neue Idee des Nutzers (A10); Datenschutz: keine Gewichte/Übungen teilen |
| 18.12.2026 | Partner für den gemeinsamen Überblick wird **per E-Mail-Adresse** ausgewählt (keine Kontenliste sichtbar) | Wunsch des Nutzers; Datenschutz |
| 18.12.2026 | IDs als **UUID**, `user_id` per `auth.uid()`, 1 Eintrag pro Übung, Wochentage als Liste (ISO 1–7) | Offline-fähig, einfach für die App |
| 18.12.2026 | Tage-Teilen über **SECURITY-DEFINER-Funktionen**; Advisor-Warnung bewusst akzeptiert | Nur so lassen sich Datumswerte teilen, ohne fremde Trainings-Zeilen sichtbar zu machen |
| 18.12.2026 | Design: hell/dunkel **folgt dem iPhone**, Hauptfarbe **Blau**, App-Name **„Gym“**, **Apple-Stil** (klare Listen, große Titel, Tab-Leiste) | Wunsch des Nutzers (F-Design) |
| 18.12.2026 | ~~supabase-js vom CDN (jsDelivr), Version gepinnt~~ → **20.12. ersetzt:** eigene Kopie im Repo (siehe unten) | Kein Build-Tool nötig; feste Version = keine Überraschungen |
| 18.12.2026 | Veröffentlichung per **GitHub Actions**, nur Ordner `app/` | `docs/` ist Doku und soll nicht als Website erscheinen |
| 18.12.2026 | Tabs **Training · Plan · Übersicht · Einstellungen** bestätigt | Nutzer |
| 18.12.2026 | **Ein** Trainingsplan mit beliebig vielen Tagen (keine mehreren Pläne) | Nutzer; einfacher, passt zum bestehenden Schema |
| 18.12.2026 | Reihenfolge per **Ziehen** (Bearbeiten-Modus mit Griff ≡, wie iOS) | Nutzer |
| 18.12.2026 | Übungen: zentrale Liste **und** „Übung hinzufügen“ im Plan-Tag (vorhandene wählen oder neu anlegen); eine Übung kann an mehreren Tagen vorkommen | Nutzer; Verlauf bleibt pro Übung erhalten |
| 18.12.2026 | Plugins **supabase** und **frontend-design** installiert und werden genutzt | Wunsch des Nutzers: Plugins aktiv einsetzen |
| 18.12.2026 | **Archivieren** einer Übung entfernt sie automatisch aus allen Plan-Tagen; Wiederherstellen fügt sie nicht automatisch wieder ein | Nutzer; alte Trainings behalten die Übung |
| 18.12.2026 | Übungsliste im Plan-Tab über **Umschalter „Tage \| Übungen“** oben | Nutzer; iOS-typisch |
| 18.12.2026 | **Aktuelles Gewicht** als Spalte `exercises.current_weight_kg` (Migration 4), im Übungsformular jederzeit änderbar; bei Körpergewicht = Zusatzgewicht, bei Cardio keins | Nutzer (A11) |
| 18.12.2026 | **„Nächstes Mal erhöhen“** nur im Training markierbar → Teil von Phase 4 | Nutzer (A12) |
| 18.12.2026 | Statusleiste **`default`** statt `black-translucent` (App beginnt unter der Statusleiste). Oben **kein Milchglas**: obere Leiste fest angeheftet (`position: fixed`) mit **deckender** Farbe + in der Home-Bildschirm-App ein deckender, 12 px hoher fester Streifen ganz oben (`body::before`). Nach Änderung der Statusleisten-Einstellung: App-Symbol löschen und neu hinzufügen | Nur in der Home-Bildschirm-App (nicht in Safari) war oben alles verschwommen: iOS 26 legt dort einen Unschärfe-Effekt („Scroll Edge Effect“) über die Seite. Laut WebKit-Bugberichten wird stattdessen eine einfarbige Fläche gezeigt, wenn oben ein festes, deckendes Element liegt (`sticky` wird nicht erkannt) |
| 18.12.2026 | Oben auf **jeder** Seite eine feste, deckende Fläche von 44 px (+ Statusleiste); Knöpfe oben (`.toolbar`, `.navbar`) liegen fest darin, scrollender Inhalt beginnt erst darunter. Gilt auch in Safari (gleiches Layout überall) | iPhone-Test: Schrift in der festen 44-px-Leiste scharf, Inhalt direkt unter dem 12-px-Streifen verschwommen – die iOS-Unschärfe reicht ca. 44 px in die Seite |
| 18.12.2026 | **Endgültig löschen** nur für Übungen ohne Trainings-Einträge (z. B. Tippfehler), sonst nur archivieren | Nutzer; die DB verhindert das Löschen mit Einträgen zusätzlich (`on delete restrict`) |
| 18.12.2026 | Training: Werte werden mit den **letzten Werten** der Übung vorausgefüllt; beim ersten Mal mit aktuellem Gewicht + Vorgabe der Übung | Nutzer (F-Vorausfüllen) – schneller eintragen |
| 18.12.2026 | Gewicht im Training eingetragen → **aktuelles Gewicht** der Übung springt automatisch darauf | Nutzer (F-Aktuelles-Gewicht) |
| 18.12.2026 | „Nächstes Mal erhöhen“ = nur **Hinweis „Heute erhöhen!“**, bleibt bis zum Wegtippen; kein automatisch höheres Gewicht | Nutzer (F-Erhöhen) |
| 18.12.2026 | Plan + Übungen **offline lesbar und änderbar**, Abgleich bei Empfang; Konflikt: **letzte Änderung gewinnt** | Nutzer (F-Plan-Offline); nur eine Person ändert ihren Plan, daher reicht die einfache Regel |
| 18.12.2026 | Training-Tab: oben **Vorschlag für heute** (Plan-Tag nach Wochentag), darunter **alle Plan-Tage**, darunter **„Letzte Trainings“** (antippen = ansehen, ändern, löschen, weitermachen) | Nutzer |
| 18.12.2026 | Pro Übung eine **eigene Eingabe-Seite** (Felder, letzte Werte, Schalter „Nächstes Mal erhöhen“) | Nutzer; wie Apple-Apps |
| 18.12.2026 | **Kein „Training beenden“** – jede Übung wird beim Sichern gespeichert | Nutzer; weniger Tippen |
| 18.12.2026 | Plan-Tag antippen = **jedes Mal ein neues Training**; weitermachen über „Letzte Trainings“. Ein Training wird erst beim Sichern der ersten Übung angelegt (keine leeren Trainings) | Nutzer („Jedes Mal neu“); Zusammenführung mit „kein Beenden“ von Claude, dem Nutzer mitgeteilt |
| 18.12.2026 | Im Training **„Übung hinzufügen“** (vorhandene Übung, nur für dieses Training, Plan bleibt gleich) | Nutzer |
| 18.12.2026 | **Datum** eines Trainings änderbar (Standard: heute) – zum Nachtragen | Nutzer |
| 19.12.2026 | Im Training werden die **geschafften** Wiederholungen eingetragen (nicht das Ziel) | Nutzer (F-Progression); nötig für „Ziel erreicht → steigern“ |
| 19.12.2026 | „Zeit zu steigern“ bei Erreichen der oberen Wdh.-Grenze (alle Ziel-Sätze); **Einstellung: 1× oder 2× in Folge** | Nutzer (F-Progression) |
| 19.12.2026 | „Seit X Einheiten gleiches Gewicht“ nach **ca. 3 Wochen**, umgerechnet in Einheiten nach Häufigkeit der Übung (A5) | Nutzer (F-Progression) |
| 19.12.2026 | Steigerungs-Hinweise für **Gewicht + Körpergewicht** (Zusatzgewicht, 0 kg zählt), **nicht Cardio** | Nutzer (F-Progression) |
| 19.12.2026 | Hinweis **nur als Text ohne Zahl**, **nur in der Übungsliste des Trainings**; verschwindet bei **höherem Gewicht oder Wegtippen** | Nutzer (F-Progression) |
| 19.12.2026 | Weggetippter Hinweis kommt wieder: „Zeit zu steigern“ beim nächsten Training, das die Bedingung erneut erfüllt; „zu lange“ nach weiteren ~3 Wochen gleichem Gewicht | Nutzer (F-Progression-Details a) |
| 19.12.2026 | Ohne `rep_max` kein „Zeit zu steigern“ (nur „zu lange“); ohne Ziel-Sätze zählen nur die Wdh. | Nutzer (F-Progression-Details b) |
| 19.12.2026 | Häufigkeit einer Übung aus den **letzten 4 Wochen**; „zu lange“ frühestens nach **3 Einheiten** | Nutzer (F-Progression-Details c) |
| 19.12.2026 | Steigerungs-Logik läuft in **JavaScript auf dem iPhone** (nicht als SQL-View). SQL-Übung 5 (`LAG`) bleibt Lernaufgabe im SQL Editor und dient zum Gegenprüfen | Nutzer; App ist offline-first, Hinweise sollen auch ohne Empfang sofort stimmen |
| 19.12.2026 | Wegtippen: der Hinweis ist ein **eigener kleiner Knopf** in der Zeile → Antippen → Frage „Hinweis ausblenden?“ → OK | Nutzer; Zeile selbst öffnet weiter die Eingabeseite |
| 19.12.2026 | Ist **„Heute erhöhen!“** gesetzt, entfällt **„Zeit zu steigern“** bei dieser Übung | Nutzer |
| 19.12.2026 | Pro Zeile **nur ein Hinweis**: „Heute erhöhen!“ vor „Zeit zu steigern“ vor „Seit X Einheiten gleiches Gewicht“ | Nutzer (F-Hinweis-Vorrang) |
| 19.12.2026 | Migration 6: `settings.progress_confirmations` (1/2) + `settings.changed_at`; `exercises.hint_dismissed_entry_id` (ohne Fremdschlüssel – reine Markierung). Einstellungen werden jetzt offline gespeichert und abgeglichen | Claude (Umsetzung der Entscheidungen oben) |
| 19.12.2026 | Gewicht der Einträge des **geöffneten** Trainings zählt nicht für die Hinweise dieses Trainings | Claude; sonst würde ein gerade gesicherter Eintrag den Hinweis für heute verändern |
| 19.12.2026 | **Gym-Tag** = jeder Tag mit mindestens einem eingetragenen Training; Kästchen nur **an/aus** (keine Abstufung) | Nutzer (F-Heatmap) |
| 19.12.2026 | Jahresansicht = **Kalenderjahr** (1.1.–31.12.), Monatsansicht = **Kalendermonat**; mit ‹ › zu früheren Monaten/Jahren **blättern** | Nutzer (F-Heatmap) |
| 19.12.2026 | **Farbe der Kästchen wählbar** aus fester Auswahl an Apple-Farben, ändert **nur die Kästchen**; Standard **Blau** (= App-Blau `#007aff` / dunkel `#0a84ff`) | Nutzer (F-Heatmap, A14); feste Farben sehen hell und dunkel gut aus |
| 19.12.2026 | **Kraftsteigerungs-Diagramm** (A13): Übung wählen → Gewicht jedes Trainings über die Zeit; Körpergewicht = Zusatzgewicht; Cardio ausgenommen. In der Übersicht **unter dem Kästchenraster** | Nutzer (F-Extras) |
| 19.12.2026 | Jahresansicht als **12 kleine Monatskalender** (3 × 4, Woche ab Montag), Monat antippen → Monatsansicht; Monatsansicht = großer Kalender mit Tageszahlen; heute = Ring, Zukunft = blass | Claude (Design, Apple-Kalender-Stil), dem Nutzer zur Prüfung gezeigt |
| 19.12.2026 | Diagramm: **ein Punkt pro Tag** (schwerstes Gewicht des Tages), Linie in App-Blau (nicht Kästchenfarbe – die gilt nur für Kästchen); Standard-Übung = zuletzt trainierte | Claude (Umsetzung von A13) |
| 19.12.2026 | Widget in **allen Größen**; Ansicht nach Größe: **klein = Monat**, **mittel = Jahr** als Raster (Spalten = Wochen, Zeilen = Mo–So), **groß = Jahr** als 12 Monatskalender (4 × 3); **Sperrbildschirm rechteckig** = aktueller Monat; Antippen ohne eigene Aktion | Nutzer (F-Widget) |
| 19.12.2026 | Widget-Zugang über **Widget-Code**: in der App erstellt (Einstellungen → Widget), 244 Zufalls-Bits, in der DB nur der **sha256-Hash** (`private.widget_tokens`, ein Code pro Person, neuer ersetzt alten). Im Widget nur im **Keychain** des iPhones. `widget_data(code, jahr)` liefert nur **Gym-Tage + Kästchen-Farbe**, auch für `anon` (Advisor-Warnung bewusst akzeptiert) | Claude (Umsetzung von A7, wie in `02-ARCHITEKTUR.md` vorgeschlagen) |
| 19.12.2026 | Widget-Kästchen als **Bild** (DrawContext) mit **einem** Farbton je Farbe, der hell und dunkel funktioniert (ein Bild behält seine Farben beim Wechsel hell/dunkel); Texte/Hintergrund wechseln automatisch | Claude; laut Scriptable-Doku bleiben Farben in Bildern fest |
| 19.12.2026 | Widget-Skript kommt per **„Skript kopieren“** in der App aufs iPhone (von `raw.githubusercontent.com`, Zweig `main`); ohne Empfang zeigt das Widget den letzten Stand | Claude; kein Abtippen nötig |
| 19.12.2026 | **Mittleres Widget = letzte 6 Monate** (dieser + 5 davor, Spalten = Wochen, Kästchen 10 pt); ganzes Jahr nur noch im großen Widget. Das Widget lädt dafür dieses **und** das vorige Jahr | Nutzer nach iPhone-Test: im Jahres-Raster (53 Spalten) waren die Kästchen zu klein |
| 19.12.2026 | **Erinnerung (A8):** Uhrzeit **in der App einstellbar** (Einstellungen → Erinnerung, Schalter + Uhrzeit), **nur an Plan-Tagen**, **nicht**, wenn an dem Tag schon trainiert wurde. **Keine** Steigerungs-Hinweise als Mitteilung. Text: Titel „Zeit fürs Gym! 💪“, darunter „Heute ist Push dran.“ (mehrere Plan-Tage: „Pull oder Beine“). **Mit Ton** | Nutzer (F-Erinnerung) |
| 19.12.2026 | Erinnerungen plant das **Widget-Skript** bei jedem Neuladen einzeln mit festem Datum für die **nächsten 14 Tage** (statt `setWeeklyTrigger`); Daten über neue Funktion `widget_reminders` (Migration 9, gleicher Widget-Code). Beim Einschalten steht **17:00** vorausgewählt | Claude: Wochen-Wiederholung kann einzelne Tage nicht auslassen; 14 Tage Vorrat, falls das Widget länger nicht lädt |
| 19.12.2026 | **Gemeinsame Übersicht (A10) gebaut:** dritter Reiter **„Gemeinsam“** in der Übersicht (nur **Jahresansicht**), nur sichtbar bei **gegenseitiger Freigabe**; sonst ausgeblendet (gespeicherte Ansicht fällt auf „Jahr“ zurück). Tage mit beiden = **Mischfarbe** (`color-mix`, je zur Hälfte). **Jede Person wählt beide Farben** (eigene = Kästchen-Farbe A14, `partner_color` neu, Standard Lila; gleiche Farbe → die zwei tauschen). **Name der anderen Person selbst eingetragen** (`partner_name`, leer = „Partner“). Legende = Zählung „Du · Name · Beide“ | Nutzer (F-Beide-Tage, F-Gemeinsam-Details); Tausch + Legende als Zählung: Claude |
| 19.12.2026 | Die zwei Konten (Nutzer + zweite Person) sind die **endgültigen Konten** | Nutzer |
| 19.12.2026 | Gemeinsame Übersicht **nur in der App**, nicht im Widget (ändert F-Gemeinsam vom 18.12.: „App und Widget“) | Nutzer (F-Gemeinsam-Widget) |
| 20.12.2026 | supabase-js **als eigene Datei im Repo** (`app/vendor/supabase-js-2.120.1.js`, offizielle UMD-Fassung aus dem npm-Paket, sha512 mit npm verglichen, MIT-Lizenz daneben) statt vom CDN; **Content-Security-Policy** als Meta-Tag in `index.html`: nur eigene Dateien, Verbindungen nur zu Supabase + `raw.githubusercontent.com`, keine Inline-Styles (Farbkreise jetzt per CSS-Regel). Ersetzt die CDN-Entscheidung vom 18.12. | Nutzer (F-CDN); ein gehackter fremder Server könnte sonst Code mit dem Login ausführen |
| 20.12.2026 | App ist **final**, private Nutzung. Konto des Nutzers **komplett zurückgesetzt** (Trainings, Plan-Tage, Übungen gelöscht); Teilen, Widget-Code und Einstellungen **behalten** | Nutzer: alle bisherigen Daten waren Testdaten |
| 20.12.2026 | Advisor **„Leaked Password Protection“** bleibt aus | Laut Supabase-Doku nur im Pro-Plan; App muss kostenlos bleiben. Ausgleich: lange, nur hier benutzte Passwörter |
| 20.12.2026 | `share_gym_days` darf weiter per `true/false` verraten, ob es zu einer E-Mail ein Konto gibt | Nur für angemeldete Personen; geschlossener Kreis mit 2 Konten, Registrierung aus |
| 19.12.2026 | **Gemeinsame Ansicht** (A10: Teilen, zwei Farben, Entwürfe „beide waren da“) wird **später** gebaut, wenn die zweite Person ein Konto bekommt | Nutzer; dann echt testbar |
