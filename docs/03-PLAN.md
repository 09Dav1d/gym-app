# 03 – Umsetzungsplan

> Legende: `[ ]` offen · `[x]` erledigt · 🧠 = Lernaufgabe für dich (SQL selbst schreiben)
> Pro Phase: empfohlene **Aufwandsstufe** und **Plugins/Tools**.

## Aktueller Stand

- **18.12.2026:** Plan und Kontext-Dateien angelegt. Plugins `supabase` und `frontend-design` sind aktiv, Context7 verbunden.
- **18.12.2026:** Geklärt: ein Eintrag pro Übung, GitHub Pages (öffentlich), Login E-Mail + Passwort, offline-fähig.
- **18.12.2026:** Plan wird komplett in der App eingestellt (keine Vorgaben). Supabase-Projekt „Gym App“ angelegt (Frankfurt, Free, läuft).
- **18.12.2026:** Übungsarten: Gewicht, Körpergewicht, Cardio. GitHub-Account vorhanden. Alle „vor Phase 0/1“-Fragen geklärt.
- **18.12.2026:** Phase 0 lokal erledigt (Git, Ordner, .gitignore, README).
- **18.12.2026:** Repo öffentlich auf GitHub: https://github.com/09Dav1d/gym-app. Neue Anforderung: geschlossener Nutzerkreis (Registrierung aus).
- **18.12.2026:** Daten komplett getrennt. Neu: Monats-/Jahresansicht (A9) und optionaler gemeinsamer Überblick mit zwei Farben (A10) – in App und Widget.
- **18.12.2026:** Partnerwahl per E-Mail bestätigt. Alle Fragen für Phase 1 geklärt.
- **18.12.2026:** Phase 1 Datenbank gebaut: 3 Migrationen eingespielt (7 Tabellen, RLS, Tage-Teilen), 16 Sicherheitstests bestanden (zurückgerollt, DB ist leer), Advisors geprüft.
- **Hinweis:** Supabase-Plugin-Skills waren in der Sitzung nicht ladbar (Plugin nach Sitzungsstart aktiviert) → Doku über Context7 genutzt. **18.12.: jetzt ladbar** (supabase + frontend-design geprüft).
- **18.12.2026:** Registrierung abgeschaltet (per API geprüft: `signup_disabled`), Konto des Nutzers angelegt. Testdaten eingespielt (5 Übungen, 2 Plan-Tage, 23 Trainings 2.11.–18.12., alle mit `notes = 'TESTDATEN'`).
- **18.12.2026:** Design geklärt (iPhone-Modus, Blau, „Gym“, Apple-Stil). Phase 2 gebaut: PWA (Manifest, Icons, Service Worker), Login, Tab-Leiste mit 4 Tabs (Platzhalter), lokal getestet (hell/dunkel, Offline-Cache, Eingabeprüfung). GitHub Pages per Actions: https://09dav1d.github.io/gym-app/
- **18.12.2026:** Fix v0.1.1: schwarzer Balken unter der Tab-Leiste (iOS-Höhenfehler in Home-Bildschirm-Apps) – `html`-Mindesthöhe + verlängerter Leisten-Hintergrund; Updates laden jetzt sofort (Service Worker `gym-v2`). Vom Nutzer auf dem iPhone bestätigt: Balken weg ✅.
- **Offen:** SQL-Übungen 1–4 (Nutzer, jederzeit). Login + „Zum Home-Bildschirm“ auf dem iPhone testen (Nutzer).
- **18.12.2026:** Phase-3-Fragen geklärt: ein Plan, Sortieren per Ziehen, Übungen zentral + im Plan-Tag anlegbar.
- **18.12.2026:** Phase 3 gebaut (v0.2.0, Service Worker `gym-v3`): Plan-Tab mit Umschalter „Tage | Übungen“, Tage anlegen/umbenennen/Wochentage/löschen/sortieren, Übungen anlegen/ändern/archivieren/wiederherstellen/löschen (nur ohne Einträge), im Tag hinzufügen/entfernen/sortieren. Keine DB-Änderung nötig. Lokal mit dem Konto des Nutzers getestet (375×812, hell/dunkel, XSS-Name, Eingabeprüfung, alle DB-Änderungen per SQL kontrolliert); Testdaten danach wieder im Ausgangszustand.
- **Offen:** Phase 3 auf dem iPhone testen (Nutzer) – besonders das Ziehen am Griff ≡. Neue Frage F-Plan-Offline (siehe `05-…`).
- **18.12.2026:** Nutzer hat eigenen Plan angelegt (Push, Pull, Oberkörper). Rückmeldung vom iPhone: Schrift in der oberen Leiste verschwommen → behoben (v0.2.1, `gym-v4`, Milchglas hinter die Schrift). Neu A11 „aktuelles Gewicht pro Übung“: Migration 4 (`current_weight_kg`) eingespielt, Advisors ohne neue Hinweise, Feld im Übungsformular. Neu A12 „Nächstes Mal erhöhen“ (nur im Training) → Phase 4.
- **18.12.2026:** Nutzer: Gewicht-Feld funktioniert ✅, Leiste aber immer noch verschwommen → zweiter Versuch v0.2.2 (`gym-v5`): Leiste fest angeheftet wie die Tab-Leiste.
- **18.12.2026:** Nutzer fand heraus: Unschärfe nur in der Home-Bildschirm-App, nicht in Safari → Ursache iOS-26-Unschärfe unter der Statusleiste. v0.2.2 jetzt: feste, deckende Leiste + deckender Streifen hinter der Statusleiste auf allen Seiten (kein Milchglas oben).
- **18.12.2026:** Immer noch verschwommen. Gründlicher recherchiert: Mit `black-translucent` bleibt die iOS-Unschärfe immer. v0.2.3 (`gym-v6`): Statusleiste `default`, 12-px-Streifen oben (nur Home-Bildschirm-App). Quellen: github.com/rexdotsh/ios-pwa-top-blur, quran-app.online/en/blog/ios-status-bar-blur.
- **18.12.2026 (Ende Sitzung):** v0.2.3 online, Nutzer hat das Symbol neu hinzugefügt → **oben immer noch verschwommen** (auf Unterseiten: „‹ Übungen / Übung / Sichern“; auch auf weiteren Seiten). In Safari selbst ist alles scharf – nur in der Home-Bildschirm-App.
- **Unschärfe oben – bisherige Versuche:**
  1. v0.2.1: Milchglas der Leiste auf `::before` hinter die Schrift
  2. v0.2.2: Leiste `position: fixed` statt `sticky`, deckende Farbe, kein `backdrop-filter`; deckender Streifen hinter der Statusleiste
  3. v0.2.3: `apple-mobile-web-app-status-bar-style` = `default` (statt `black-translucent`), 12-px-Streifen oben (`@media (display-mode: standalone)`, `body::before`, z-index 4 unter der Leiste)
  Ideen für die nächste Sitzung: (a) Nutzer: unter Einstellungen prüfen, ob wirklich „Version 0.2.3“ läuft, iOS-Version nennen, Screenshot inkl. Statusleiste schicken; (b) Meta-Tag ganz entfernen statt `default` (Quellen: „remove or default“); (c) `manifest.webmanifest` prüfen – dort steht `theme_color: #007aff` (Blau!) und `background_color: #f2f2f7` (nur hell), `display: standalone`; (d) kleine Test-Seite mit mehreren Varianten bauen, die der Nutzer auf dem iPhone durchschalten kann (schneller als je ein Release); (e) Quellen erneut lesen: github.com/rexdotsh/ios-pwa-top-blur (WebKit-Regeln: festes Element, ≥ 90 % Breite, deckend, Prüfpunkt oben Mitte 4 px tief, Unschärfe reicht ca. 105 pt), quran-app.online/en/blog/ios-status-bar-blur.
- **18.12.2026 (neue Sitzung):** Quellen erneut gelesen. Nach den dort beschriebenen WebKit-Regeln müsste unsere Leiste (fest, deckend, volle Breite, ganz oben, Dokument scrollt, kein `backdrop-filter`) die Unschärfe schon abschalten → Ursache unklar, deshalb kein weiteres Release auf Verdacht. Stattdessen **v0.2.4 (`gym-v7`): vorübergehende Testseite** `app/test-oben.html` (Link unter Einstellungen → „Test: Unschärfe oben“) mit 6 Varianten (Wie jetzt · Leiste rot · Ohne Streifen · Sticky · Tief · Nichts) und Messwerten (Home-Bildschirm-App ja/nein, iOS-Version, safe-area oben, Fenster-/Bildschirmgröße, Cache-Version). Lokal getestet.
- **18.12.2026:** Nutzer: In v0.2.3 sind die **Unterseiten scharf** ✅ (Schrift liegt in der festen 44-px-Leiste). Nur die **Plan-Startseite** war noch verschwommen: „Bearbeiten“/„+“ lagen im normalen Seiteninhalt direkt unter dem nur 12 px hohen Streifen. → **v0.2.5 (`gym-v8`):** deckende feste Fläche oben jetzt auf **allen** Seiten 44 px hoch (`body::before`, auch in Safari), „Bearbeiten“/„+“ (`.toolbar`) fest angeheftet wie `.navbar`, alle Seiten oben gleicher Abstand (`.page`). Testseite `test-oben.html` + Link wieder gelöscht (nicht mehr nötig). Lokal geprüft (375×812, hell/dunkel).
- **18.12.2026:** Nutzer hat v0.2.5 auf dem iPhone geprüft: **oben überall scharf** ✅ – Unschärfe-Problem erledigt.
- **18.12.2026:** Fragen für Phase 4 geklärt: Vorausfüllen mit letzten Werten (erstes Mal: aktuelles Gewicht + Vorgabe), aktuelles Gewicht springt automatisch mit, „Nächstes Mal erhöhen“ = Hinweis bis zum Wegtippen, Plan **offline auch änderbar** (letzte Änderung gewinnt).
- **18.12.2026:** Training-Tab-Fragen geklärt (Vorschlag für heute + alle Tage + letzte Trainings, eigene Seite pro Übung, kein „Beenden“, jedes Mal neues Training, Extra-Übung, Datum änderbar) → `04-ENTSCHEIDUNGEN.md`.
- **18.12.2026:** **Phase 4 gebaut (v0.3.0, `gym-v9`):** Migration 5 (`increase_next`, `changed_at` auf 5 Tabellen) eingespielt, Advisors ohne neue Hinweise durch die Migration. Neu: `js/store.js` (IndexedDB + Warteschlange), `js/sync.js` (Hoch-/Herunterladen, „letzte Änderung gewinnt“ über `changed_at`), `data.js` arbeitet nur noch lokal, Training-Tab `js/views/training.js`, gemeinsame Bausteine `js/views/common.js`, Pille „nicht synchronisiert“, Abmelden warnt bei nicht hochgeladenen Änderungen. Lokal getestet mit dem Konto des Nutzers (375×812, hell/dunkel): Training anlegen, Vorausfüllen, **offline speichern** (Supabase blockiert) → Warteschlange → Abgleich, „letzte Änderung gewinnt“ (neuere DB-Änderung blieb), „Heute erhöhen!“ + Ausblenden, Entwurf ohne Speichern erzeugt kein Training, Training löschen, Plan-Funktionen (anlegen, hinzufügen, Duplikat, löschen). DB danach exakt im Ausgangszustand (23 Trainings, 57 Einträge, Bankdrücken 50 kg).
- **Offen (Nutzer):** v0.3.0 auf dem iPhone testen – besonders im **Flugmodus** eintragen und danach mit Empfang prüfen, ob die Pille verschwindet.
- **19.12.2026:** F-Progression geklärt (geschaffte Wdh., Einstellung 1×/2× obere Grenze, ~3 Wochen, Gewicht + Körpergewicht, Hinweis ohne Zahl nur in der Übungsliste des Trainings, verschwindet bei höherem Gewicht oder Wegtippen) → `04-ENTSCHEIDUNGEN.md`. Neu offen: F-Progression-Details (Vorschläge von Claude, warten auf Bestätigung).
- **19.12.2026:** Details bestätigt, Vorrang der Hinweise geklärt. **Phase 5 gebaut (v0.4.0, `gym-v10`):** Migration 6 eingespielt (Advisors: keine neuen Hinweise). Neu `js/progress.js` (reine Rechen-Logik, 23 Testfälle mit Node bestanden), `data.js` (`progressHints`, `dismissHint`, `getSettings`, `setProgressConfirmations`), lokaler Speicher Version 2 mit Store `settings`, Abgleich inkl. Einstellungen. Training: Hinweis-Knopf „Zeit zu steigern“ (blau) / „Seit X Einheiten gleiches Gewicht“ (orange) unter dem Übungsnamen, antippen → „ausblenden?“. Einstellungen: Umschalter „Beim 1. Mal | 2× in Folge“. 🧠 Übung 5 in `06-SQL-UEBUNGEN.md` ausgeschrieben.
- **19.12.2026:** Phase 5 im Browser getestet (Nutzer hat sich selbst angemeldet; 375×812, hell/dunkel). Echte Übungen des Nutzers: noch kein Hinweis (≤ 2 Einträge) – korrekt. Anzeige mit **nur lokal** veränderter Kopie geprüft (archivierte Test-Übungen im Push-Tag, Schrägbank rep_max 8, Butterfly „Heute erhöhen!“): „Zeit zu steigern“, „Seit 10 / 4 Einheiten gleiches Gewicht“, Vorrang „Heute erhöhen!“ ✅. Fix: Hinweis-Knopf bekommt eigene Zeile (Text wurde abgeschnitten). Tippflächen: Zeile öffnet Übung, Knopf fragt „ausblenden?“ → merkt neuesten Eintrag, Hinweis weg ✅. Einstellung 1×/2× wird gespeichert, hochgeladen und bleibt nach Neuladen ✅. **Upgrade vom iPhone-Stand** (lokaler Speicher Version 1 mit wartender Änderung) → Version 2, Änderung kam in Supabase an ✅. Fix: nach `versionchange` öffnet die App die Datenbank neu. DB danach exakt im Ausgangszustand (23 Trainings, 58 Einträge, keine Markierungen, Einstellung 1).
- **19.12.2026:** v0.4.0 online. Nutzer-Rückmeldung vom iPhone: Hinweise erscheinen (Trizepsdrücken, Butterfly „Seit 3 Einheiten“), aber **unter einer Hinweis-Zeile fehlen die Trennlinien**. Ursache: Zeilenhöhe „normal“ der SF-Schrift → Hinweis-Zeile z. B. 67,6 px → alle Zeilen darunter auf halben Pixeln → iOS lässt 0,5-px-Linien weg. **Fix v0.4.1 (`gym-v11`):** feste Zeilenhöhen (Name/Werte 22 px, Knopf 18 px) → Hinweis-Zeile immer 68 px. Im Browser gemessen.
- **19.12.2026:** Nutzer hat v0.4.1 auf dem iPhone geprüft: **Trennlinien wieder da** ✅. Steigerungs-Hinweise laufen mit echten Daten (Trizepsdrücken, Butterfly „Seit 3 Einheiten gleiches Gewicht“).
- **Offen (Nutzer):** SQL-Übung 5 (und 1–4) im SQL Editor.
- **19.12.2026:** F-Heatmap geklärt (Gym-Tag = Tag mit Training, Kalenderjahr/Kalendermonat mit Blättern, Farbe wählbar, Standard Blau). Neu: **A13 Kraftsteigerungs-Diagramm** (Gewicht pro Übung) und **A14 Farbwahl**. Gemeinsame Ansicht (A10) **verschoben**, bis die zweite Person ein Konto hat.
- **19.12.2026:** **Phase 6 gebaut (v0.5.0, `gym-v12`):** Migration 7 (`settings.box_color`) eingespielt, Advisors ohne neue Hinweise. Neu `js/views/overview.js`: Umschalter Monat | Jahr (gespeichert in `view_mode`), Jahr = 12 kleine Monatskalender (Monat antippen → Monatsansicht), Monat = großer Kalender mit Tageszahlen, ‹ › blättern (vom ersten Training bis heute), heute mit Ring, Zukunft blass. Darunter „Kraftsteigerung“: Übung wählen (iPhone-Auswahlrad, archivierte unter „Archiviert“), aktuelles Gewicht groß + Veränderung seit dem ersten Training, Liniendiagramm (SVG), Finger drauflegen → Gewicht, Datum, Sätze × Wdh. des Punkts. Einstellungen: 8 Farbkreise „Farbe der Kästchen“. Farben nachgerechnet: Grün/Türkis/Orange im Hellmodus dunkler (Kontrast ≥ 3:1). 🧠 Übung 6 in `06-SQL-UEBUNGEN.md`.
- **19.12.2026:** Phase 6 im Browser getestet (Nutzer hat sich angemeldet; 375×812, hell/dunkel): 22 Gym-Tage 2026 = Nov 14 + Dez 8 ✅, Blättern + Grenzen ✅, Monat antippen ✅, Diagramm Kniebeugen 70 → 80 kg (+10 kg) ✅, Antippen im Diagramm ✅, Farbe Grün → in Supabase ✅ → wieder Blau. Fix: Monatsnamen in der Jahresansicht standen unterschiedlich hoch (Knopf zentriert senkrecht). Die Ansicht steht auf „Monat“ (vom Nutzer beim Testen gewählt).
- **19.12.2026:** v0.5.0 gepusht und auf GitHub Pages online (`gym-v12` geprüft).
- **Offen (Nutzer):** v0.5.0 auf dem iPhone ansehen (Übersicht, Diagramm mit dem Finger, Farbwahl). SQL-Übungen 1–6.
- **19.12.2026:** Nutzer: v0.5.0 läuft auf dem iPhone ✅.
- **19.12.2026:** F-Widget geklärt (alle Größen, Ansicht nach Größe, Sperrbildschirm rechteckig, Antippen ohne Aktion). **Phase 7 gebaut (v0.6.0, `gym-v13`):** Migration 8 (Widget-Code, nur Hash gespeichert; `widget_data` liefert nur Gym-Tage + Farbe) eingespielt, 15 Sicherheitstests (zurückgerollt) + HTTP-Test mit publishable Key bestanden, Advisors: nur beabsichtigte neue Warnungen. Neu `widget/gym-widget.js` (Scriptable) und `tools/widget-preview.html` (Vorschau aller Größen hell/dunkel im Browser). App: Einstellungen → „Widget einrichten“ (`js/views/widget.js`). Im Browser getestet: Code erstellen → Widget-Abfrage liefert 22 Tage → Code löschen → `null`; kein Code mehr in der DB.
- **19.12.2026:** v0.6.0 online. Nutzer hat das Widget eingerichtet (mittel läuft, 22 Gym-Tage ✅), aber **Kästchen im mittleren Widget zu klein** (Jahr = 53 Spalten, ~5 pt). → **v0.6.1 (`gym-v14`):** mittel zeigt die **letzten 6 Monate** (Kästchen 10 pt), Widget lädt dafür auch das Vorjahr. In der Vorschau geprüft.
- **19.12.2026:** v0.6.1 online, Nutzer hat das Skript ersetzt: **Widget passt in allen Größen** (auch Sperrbildschirm) ✅ – Phase 7 abgeschlossen (bis auf A10, später).
- **19.12.2026:** F-Erinnerung geklärt (Uhrzeit in den Einstellungen, nur Plan-Tage, keine Steigerungs-Hinweise als Mitteilung, Text „Zeit fürs Gym! 💪 / Heute ist Push dran.“, mit Ton, entfällt nach Training). **Phase 8 gebaut (v0.7.0, `gym-v15`):** Migration 9 (`widget_reminders`) eingespielt – Test mit falschem Code → `null`, Daten-Form geprüft (lesend; Test mit echtem Code wurde nicht gemacht, weil er den Widget-Code des Nutzers ersetzt hätte), Advisors: nur beabsichtigte neue Warnungen. App: Einstellungen → Erinnerung (Schalter + Uhrzeit, `settings.reminder_time` im Abgleich). Widget-Skript plant bei jedem Neuladen Mitteilungen für 14 Tage, Menü in Scriptable zeigt die nächste Erinnerung + „Test-Mitteilung“. In der Widget-Vorschau getestet (Mitteilungs-Nachbau): Plan-Tage, „Pull oder Beine“, Jahreswechsel, schon trainiert → entfällt, Uhrzeit vorbei, aus, ungültiger Code; 8 Widget-Läufe → nur 6× geplant (Unverändertes bleibt).
- **19.12.2026:** App-Einstellung im Browser mit dem Konto des Nutzers getestet (375×812): Schalter an → Uhrzeit-Zeile mit 17:00, Uhrzeit 18:30 → in Supabase `18:30:00` ✅, bleibt nach Neuladen ✅, ausschalten → Zeile weg, `null` in Supabase ✅. Ausgangszustand (aus) wiederhergestellt. v0.7.0 gepusht.
- **Offen (Nutzer):** In der App Einstellungen → Widget → „Skript kopieren“ → in Scriptable alles ersetzen; Skript einmal antippen (Mitteilungen erlauben); „Test-Mitteilung“ ausprobieren; in der App Erinnerung einschalten + Uhrzeit wählen; an echten Plan-Tagen prüfen (kommt sie? entfällt sie nach einem Training?).
- **19.12.2026:** Zweites Konto angelegt (Nutzer) – beide Konten sind die **endgültigen**. Entwürfe „beide waren da“ gezeigt → **Mischfarbe**. Geklärt: jede Person wählt beide Farben, Reiter erscheint bei gegenseitiger Freigabe, Name selbst eintragen. **Gemeinsame Übersicht gebaut (v0.8.0, `gym-v16`; Kommentar-Fix `gym-v17`):** Migration 10 (`partner_color`, `partner_name`, `view_mode` + `shared`) eingespielt, Advisors ohne neue Hinweise. Neu `js/sharing.js`, `js/views/share.js`; Übersicht mit drittem Reiter „Gemeinsam“ (Jahr, drei Farben, Legende mit Zählung). Getestet (375×812, hell/dunkel): Eingabeprüfung (ungültig, unbekannt, eigene E-Mail → nichts gespeichert), Ansicht mit lokal vorgetäuschtem Partner, Rückfall ohne Freigabe, dann **echt mit beiden Konten** (zweiter Tab unter `127.0.0.1`): gegenseitig geteilt ✅, Konto 1 „Du 22 · [Name] 1 · Beide 1“, Konto 2 „Du 1 · [Name] 22 · Beide 1“ mit eigenen Farben ✅. Ansicht von Konto 1 wieder auf „Monat“.
- **19.12.2026:** F-Gemeinsam-Widget geklärt: gemeinsame Übersicht **nur in der App**, Widget bleibt wie es ist.
- **Offen (Nutzer):** gemeinsame Übersicht und Phase 8 (Erinnerung) auf dem iPhone prüfen.
- **20.12.2026:** **Sicherheits-Review (Phase 9) gemacht** – keine ernste Lücke. Geprüft: Repo + kompletter Git-Verlauf (keine Schlüssel, nur publishable Key, nur noreply-Adresse), alle 10 Migrationen, Live-Datenbank (RLS, Rechte, Funktionen), Advisors, Auth-Einstellungen + Angriffe über HTTP als `anon`, App-Code (XSS: alle Namen laufen durch `esc()`), Service Worker (cacht keine Supabase-Antworten), Abmelden/Kontowechsel (lokaler Speicher wird geleert), Widget (Code nur im Keychain, POST statt URL). Kleine Punkte → neue Fragen F-CDN, F-Verlauf in `05-…`. „Leaked Password Protection“ nur im Pro-Plan → akzeptiert.
- **20.12.2026:** **F-CDN umgesetzt (v0.8.1, `gym-v18`):** supabase-js 2.120.1 liegt jetzt in `app/vendor/` (UMD aus dem npm-Paket, sha512 mit npm geprüft, Lizenz daneben), `index.html` lädt sie per `<script defer>` vor `app.js`; Content-Security-Policy im `<head>` (nur eigene Dateien; Verbindungen nur Supabase + GitHub-Raw; keine Inline-Styles → Farbkreise per CSS-Regel `.swatch[data-color=…]`); Service Worker cacht nur noch eigene Dateien. Im Browser getestet (abgemeldet): Bibliothek lädt aus `vendor/`, keine CSP-Fehler, Login-Anfrage erreicht Supabase (falsches Test-Passwort → „E-Mail oder Passwort ist falsch.“), jsDelivr wird blockiert, Widget-Skript von GitHub ladbar, alle 8 Farbkreise haben ihre Farbe. Danach **angemeldet getestet** (Nutzer hat sich angemeldet; 375×812): Abgleich lädt Plan + Trainings, keine CSP-Meldungen, Plan/Übersicht/Diagramm ok, Reiter „Gemeinsam“ (RPC `shared_gym_days`) ok, Farbkreise in Einstellungen + Gemeinsam sichtbar, Farbe Grün → in Supabase ✅ → zurück auf Blau, Widget-Seite zeigt „Aktiv seit …“ (RPC ok). Ausgangszustand wiederhergestellt (Blau, Ansicht Jahr). v0.8.1 gepusht.
- **Beobachtung (vorhanden schon vor v0.8.1, nicht dringend):** Ist die Anmeldung abgelaufen (Login-Seite sichtbar), versucht der Abgleich trotzdem weiter hochzuladen → Supabase lehnt als `anon` ab (Konsole: „permission denied“). Harmlos (RLS schützt), aber unnötig – beim Feinschliff ansehen.
- **20.12.2026:** Nutzer: **v0.8.1 läuft auf dem iPhone** ✅ (Einstellungen zeigt „Version 0.8.1“).
- **20.12.2026:** Nutzer: App ist **final**, ab jetzt private Nutzung. Auf Wunsch **Konto des Nutzers zurückgesetzt**: alle Trainings, Einträge, Plan-Tage und Übungen gelöscht (auch die eigenen Test-Einträge, nicht nur `TESTDATEN`). **Behalten:** Teilen mit der zweiten Person, Widget-Code, Einstellungen (Farben, Name, Erinnerung, 1×/2×). Konto der zweiten Person unverändert. Im Browser geprüft: Abgleich leert auch die lokale Kopie (Abgleich ersetzt immer alles), Server bleibt leer.
- **Hinweis:** Erinnerung bleibt eingeschaltet, kommt aber erst wieder, sobald Plan-Tage mit Wochentagen angelegt sind. Widget zeigt bis zum ersten echten Training leere Kästchen.
- **Nächster Schritt:** keiner geplant – App wird genutzt. Später möglich: Wunschliste/Feinschliff (z. B. Abgleich bei abgelaufener Anmeldung), SQL-Übungen mit echten Daten. F-Verlauf: so gelassen (Vorschlag); Testdaten löschen (nach SQL-Übungen 1–4); 1–2 Wochen echt testen.

---

## Phase 0 – Fundament
**Aufwand:** mittel · **Tools:** Git, GitHub CLI

- [x] Offene Fragen der Kategorie „vor Phase 0/1“ geklärt
- [x] GitHub CLI installieren + anmelden (Nutzer: Account `09Dav1d`)
- [x] Lokales Git-Repo (`main`), `.gitignore`, `README.md`; Commits mit noreply-Adresse
- [x] Ordnerstruktur `app/`, `supabase/migrations/`, `widget/`
- [x] Persönliche Angaben aus öffentlichen Dateien entfernt
- [x] Erster Commit + öffentliches GitHub-Repo `09Dav1d/gym-app` angelegt + gepusht
- [x] GitHub Pages: in Phase 2 eingerichtet (Actions-Workflow, nur `app/`)

## Phase 1 – Datenbank (SQL-Lernphase)
**Aufwand:** hoch (Sicherheit/RLS) · **Tools:** supabase-Plugin, Supabase-Connector, Context7

- [x] Supabase-Projekt anlegen (Free-Plan, Frankfurt) – „Gym App“, Ref `cbskkulpekuflylprfkt`, 18.12.
- [x] Migration 1: Tabellen (`CREATE TABLE`) – mit Erklärung jeder Zeile
- [x] Migration 2: Row Level Security + Policies
- [x] Migration 3: Freigabe der Gym-Tage (`day_shares`) + Funktion „Tage der anderen Person“ (nur bei gegenseitiger Freigabe, nur Datum)
- [x] Selbst-Registrierung abschalten + eigenes Konto angelegt (Konto der zweiten Person: später)
- [x] Testdaten eingespielt (markiert mit `TESTDATEN`; Bankdrücken bleibt absichtlich lange auf 60 kg → Testfall für Phase 5)
- [x] **Vor echter Nutzung:** Daten gelöscht – 20.12.: auf Wunsch des Nutzers **alle** Daten seines Kontos (Trainings, Plan-Tage, Übungen), nicht nur die mit `TESTDATEN` markierten
- [x] Sicherheitstests (16 Fälle, zwei Test-Konten, zurückgerollt) – alle bestanden
- [x] Supabase-Advisors prüfen (Sicherheit/Performance) – nur erwartete Hinweise, siehe `02-ARCHITEKTUR.md`
- [ ] 🧠 SQL-Übungen 1–4 aus `docs/06-SQL-UEBUNGEN.md` (optional; Testdaten sind weg → mit echten Daten, sobald ein paar Trainings da sind)

## Phase 2 – Web-App-Grundgerüst
**Aufwand:** mittel–hoch · **Tools:** frontend-design, Context7 (supabase-js, PWA), eingebauter Browser

- [x] PWA-Grundlage: `manifest.webmanifest`, App-Icons (`tools/make-icons.mjs`), Service Worker, Vollbild auf dem iPhone
- [x] Verbindung zu Supabase, Login (E-Mail + Passwort, deutsche Fehlermeldungen)
- [x] Navigation / Grundlayout: Tabs Training · Plan · Übersicht · Einstellungen (Abmelden) – vom Nutzer bestätigt
- [x] Lokal getestet (375×812, hell/dunkel, Cache, Eingabeprüfung) – Login selbst nur vom Nutzer testbar
- [x] GitHub Pages per Actions-Workflow (`.github/workflows/pages.yml`, veröffentlicht nur `app/`)
- [x] Nutzer: auf dem iPhone geöffnet, angemeldet, Home-Bildschirm – läuft (Balken-Fix bestätigt)

## Phase 3 – Trainingsplan & Übungen (A1, A2)
**Aufwand:** mittel · **Tools:** frontend-design, eingebauter Browser

- [x] Übungen anlegen, umbenennen, ändern (Art, Wdh.-Bereich, Sätze, Steigerung), archivieren – zentrale Übungsliste (+ wiederherstellen, löschen nur ohne Einträge)
- [x] Plan-Tage anlegen, umbenennen, Wochentage wählen, löschen, per Ziehen sortieren
- [x] Im Plan-Tag: Übung hinzufügen (vorhandene wählen oder neu anlegen), entfernen, per Ziehen sortieren
- [x] Lokal getestet (eingebauter Browser, iPhone-Größe, hell/dunkel)
- [ ] Nutzer: auf dem iPhone testen (Ziehen mit dem Finger!)
- [x] Fix: Schrift oben auf dem iPhone verschwommen – gelöst in v0.2.5 (feste, deckende 44-px-Leiste oben auf allen Seiten), vom Nutzer bestätigt ✅
- [x] A11: aktuelles Gewicht pro Übung im Übungsformular (Migration 4)

## Phase 4 – Training eintragen (A3, A12)
**Aufwand:** hoch (Offline-Speichern + Abgleich, auch für Plan-Änderungen) · **Tools:** frontend-design, supabase-Plugin, Context7 (IndexedDB/Service Worker), eingebauter Browser

- [x] Lokaler Speicher (IndexedDB) für Plan, Übungen und Trainings + Warteschlange für Änderungen
- [x] Plan + Übungen offline **lesbar und änderbar** (F-Plan-Offline); Abgleich bei Empfang, Konflikt: letzte Änderung gewinnt
- [x] Training starten (Plan-Tag wählen) und pro Übung Gewicht + Sätze × Wdh. eintragen
- [x] Vorausfüllen mit den letzten Werten; beim ersten Mal aktuelles Gewicht + Vorgabe (F-Vorausfüllen)
- [x] Eingetragenes Gewicht setzt automatisch das aktuelle Gewicht der Übung (F-Aktuelles-Gewicht)
- [x] Offline speichern + automatischer Abgleich mit Supabase bei Empfang
- [x] Anzeige „nicht synchronisiert“, solange etwas nur lokal liegt
- [x] Werte nachträglich ändern
- [x] A12: im Training „Nächstes Mal erhöhen“ markieren → Hinweis „Heute erhöhen!“ bei der Übung, bis er weggetippt wird (F-Erhöhen; braucht wahrscheinlich eine neue Spalte → Migration)
- [ ] Nutzer: auf dem iPhone testen (auch im Flugmodus)

## Phase 5 – Steigerungs-Vorschläge (A4, A5)
**Aufwand:** hoch · **Tools:** supabase-Plugin, Context7

- [x] Regeln final festlegen (F-Progression) – 19.12.
- [x] Details bestätigen (F-Progression-Details) – 19.12.
- [ ] 🧠 Übung 5: Wann wurde das Gewicht einer Übung zuletzt erhöht? (Fensterfunktion `LAG`)
- [x] Ort der Logik entschieden: **JavaScript** in der App – 19.12.
- [x] Klären: nur der wichtigste Hinweis pro Zeile (F-Hinweis-Vorrang) – 19.12.
- [x] Migration 6 (`progress_confirmations`, `hint_dismissed_entry_id`, `settings.changed_at`) eingespielt, Advisors ohne neue Hinweise
- [x] Logik umsetzen (JavaScript, `js/progress.js`) – 23 Testfälle mit Node bestanden
- [x] Anzeige in der App: Hinweis-Knopf in der Übungsliste des Trainings, antippen → ausblenden; Einstellung „1× / 2× in Folge“
- [x] Im Browser mit dem Konto des Nutzers getestet (375×812, hell/dunkel) – 19.12.
- [x] Nutzer: auf dem iPhone getestet (Hinweise erscheinen, Trennlinien-Fix v0.4.1 bestätigt) – 19.12.

## Phase 6 – Häufigkeits-Ansicht in der App (A6, A9, A10, A13, A14)
**Aufwand:** mittel · **Tools:** dataviz-Skill, frontend-design

- [x] Details laut F-Heatmap geklärt – 19.12.
- [x] Migration 7 (`settings.box_color`), Advisors ohne neue Hinweise
- [x] Kästchen-Raster, gefüllt an Gym-Tagen – Umschalter **Monat / Jahr**, blättern
- [x] A14: Farbe der Kästchen in den Einstellungen wählbar (Standard Blau)
- [x] A13: Kraftsteigerungs-Diagramm unter dem Raster
- [x] Im Browser getestet (375×812, hell/dunkel) – 19.12.
- [ ] Nutzer: auf dem iPhone testen
- [ ] 🧠 Übung 6: Gym-Tage pro Monat (`COUNT(DISTINCT …)`)
- [x] A10: Einstellungen → Gemeinsame Übersicht (E-Mail + Name, Status, beide Farben, Teilen beenden) + Reiter „Gemeinsam“ (Jahr) – Migration 10, mit beiden echten Konten getestet (19.12.)
- [x] Entwürfe für „beide waren da“ gezeigt → Mischfarbe (19.12.)
- [ ] Nutzer: gemeinsame Übersicht auf dem iPhone testen

## Phase 7 – Widget (A7)
**Aufwand:** hoch (sicherer Zugang) · **Tools:** Context7 (Scriptable), supabase-Plugin

- [x] Widget-Fragen geklärt (F-Widget) – 19.12.
- [x] Migration 8: Widget-Code (`private.widget_tokens`, nur Hash) + `widget_data(code, jahr)` (nur Gym-Tage + Farbe); 15 Sicherheitstests + HTTP-Test bestanden, Advisors geprüft
- [x] Scriptable-Skript `widget/gym-widget.js`: klein = Monat, mittel = letzte 6 Monate (seit v0.6.1), groß = Jahr, Sperrbildschirm rechteckig; offline letzter Stand; Vorschau `tools/widget-preview.html`
- [x] App: Einstellungen → Widget (Anleitung, Skript kopieren, Code erstellen/kopieren/löschen) – im Browser getestet
- [x] Nutzer: auf dem iPhone eingerichtet und geprüft – alles passt (19.12.)
- [x] ~~A10 im Widget~~ – entschieden: gemeinsame Übersicht nur in der App (19.12.)

## Phase 8 – Erinnerungen (A8)
**Aufwand:** mittel · **Tools:** Context7 (Scriptable)

- [x] F-Erinnerung geklärt – 19.12.
- [x] Migration 9: `widget_reminders(code)` (nur Uhrzeit + Plan-Tag-Namen/Wochentage), Advisors geprüft
- [x] App: Einstellungen → Erinnerung (Schalter + Uhrzeit, `settings.reminder_time`)
- [x] Widget-Skript plant Mitteilungen einzeln für 14 Tage (statt `setWeeklyTrigger`, weil Tage mit Training wegfallen sollen)
- [x] Aktualisieren, wenn sich Plan/Uhrzeit ändern (bei jedem Widget-Neuladen)
- [x] In der Widget-Vorschau getestet (alle Sonderfälle)
- [x] App-Einstellung im Browser mit Konto getestet – 19.12.
- [ ] Nutzer: auf dem iPhone testen, ob sie zuverlässig kommen (auch: entfällt sie nach einem Training?)

## Phase 9 – Testen, Sicherheit, Feinschliff
**Aufwand:** hoch · **Tools:** `/security-review`, `/code-review`, Supabase-Advisors, eingebauter Browser

- [x] Sicherheits-Review (RLS, Widget-Token, keine Geheimnisse im Repo; Advisor „Leaked Password Protection“ geprüft → nur Pro-Plan, akzeptiert) – 20.12.
- [x] F-CDN: supabase-js im Repo + Content-Security-Policy (v0.8.1) – 20.12.
- [ ] F-Verlauf (wartet auf Antwort)
- [ ] Test mit echten Trainings über 1–2 Wochen
- [ ] Deine Wunschliste für Verbesserungen sammeln
