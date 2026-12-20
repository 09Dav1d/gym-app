# 05 – Offene Fragen

> Claude baut nichts, was von diesen Fragen abhängt, bevor sie beantwortet sind.
> Beantwortete Fragen → Antwort eintragen und nach `04-ENTSCHEIDUNGEN.md` übernehmen.

## Vor Phase 0/1 klären (bestimmen das Datenbank-Design)

| ID | Frage | Vorschlag von Claude | Antwort |
|---|---|---|---|
| F-Plan | Wie sieht dein Trainingsplan aus? (Split, z. B. Push/Pull/Beine; wie viele Tage; **feste Wochentage** oder flexibel?) | – | ✅ **Alles in der App selbst einstellbar** (Plan anlegen, Tage, Übungen) – keine vorgefertigten Daten. 18.12. |
| F-Logging | Was willst du pro Übung eintragen? Gewicht + Wiederholungen **pro Satz**, oder nur ein Gewicht pro Übung? | pro Satz (Gewicht + Wdh.) – nötig für Double Progression | ✅ **Ein Wert pro Übung** (Gewicht + Sätze × Wdh. als Ganzes) – 18.12. |
| F-Übungsarten | Nur Gewichtsübungen in kg? Oder auch Körpergewicht (Klimmzüge), Maschinen mit Stufen, Cardio? | | ✅ Pro Übung wählbar: **Gewicht (kg)**, **Körpergewicht** (optional + Zusatzgewicht), **Cardio** (Dauer/Distanz). Keine Maschinen-Stufen. – 18.12. |
| F-Hosting | GitHub Pages ist nur mit **öffentlichem** Repo kostenlos (Code sichtbar, deine Daten nicht). Alternative: Cloudflare Pages mit privatem Repo (zusätzlicher Account). | | ✅ **GitHub Pages, öffentlich** – 18.12. |
| F-Login | Login mit E-Mail + Passwort ok? | ja (siehe Architektur) | ✅ **E-Mail + Passwort** – 18.12. |
| F-Accounts | Hast du einen GitHub-Account? Hast du schon Supabase-Projekte (Free-Plan erlaubt 2 aktive)? | | 🟡 Supabase: **eigenes Projekt „Gym App“ anlegen** (Claude) – 18.12. ✅ GitHub-Account **vorhanden** – 18.12. |
| F-Teilen | Hat die zweite Person **eigene, getrennte Daten** (eigener Plan, eigene Gewichte, eigenes Widget)? Oder sollt ihr etwas gemeinsam sehen (z. B. gemeinsame Jahresansicht)? | getrennt (jede Person nur eigene Daten) | ✅ **Komplett getrennt** – 18.12. Ausnahme: optionaler gemeinsamer Häufigkeits-Überblick (A10, F-Gemeinsam) |
| F-Gemeinsam | Gemeinsamer Überblick (A10): Was wird geteilt? Wer muss zustimmen? Wo verfügbar? | | ✅ **Nur Gym-Tage**; **beide** müssen einschalten (jederzeit abschaltbar); **in der App und im Widget** (**19.12. geändert: nur App**); Monat/Jahr ebenfalls in App **und** Widget – 18.12. |
| F-Partnerwahl | Wie wählt man in der App die Person aus, mit der man Tage teilt? | E-Mail-Adresse der Person eingeben (keine Liste aller Konten sichtbar) | ✅ **Per E-Mail-Adresse** – 18.12. |
| F-Beide-Tage | Wie sieht ein Tag aus, an dem **beide** trainiert haben? | Nutzer will **Entwürfe sehen**: (a) dritte Mischfarbe, (b) Kästchen diagonal geteilt → beide bauen und vergleichen | ✅ Entwürfe gezeigt → **(a) Mischfarbe** – 19.12. |
| F-Gemeinsam-Details | Wer wählt die zwei Farben? Wann erscheint der Reiter „Gemeinsam“? Wie heißt die andere Person in der Legende? | | ✅ **Jede Person wählt beide Farben** in ihren Einstellungen (eigene = Kästchen-Farbe). Reiter erscheint, **sobald beide geteilt haben** (Teilen beenden → bei beiden weg). **Name selbst eintragen** (nur in den eigenen Einstellungen) – 19.12. |
| F-Gemeinsam-Widget | Soll auch das **Widget** die gemeinsame Ansicht zeigen (laut F-Gemeinsam: App **und** Widget)? Wenn ja: in welcher Größe / welche Ansicht? | | ✅ **Nein, nur in der App** – das Widget zeigt weiter nur die eigenen Gym-Tage – 19.12. |

## Vor Phase 2 klären

| ID | Frage | Vorschlag | Antwort |
|---|---|---|---|
| F-Design | Hell/dunkel? Lieblingsfarbe? App-Name? Vorbilder (Apps, die dir gefallen)? | | ✅ **Wie das iPhone** (hell/dunkel automatisch), Hauptfarbe **Blau** (= eigene Farbe in den Kästchen), Name **„Gym“**, Stil **wie Apple-Apps** (Fitness/Health) – 18.12. |
| F-Offline | Hast du im Gym Handyempfang? Muss das Eintragen offline funktionieren? | | ✅ Meistens Empfang, aber **Eintragen muss auch offline funktionieren** – 18.12. |

## Fehlersuche (laufend)

| ID | Frage | Vorschlag | Antwort |
|---|---|---|---|
| F-Unschärfe | Was zeigt die Testseite in der Home-Bildschirm-App? | – | ✅ Nicht mehr nötig: Nutzer sah, dass Unterseiten seit v0.2.3 scharf sind, nur die Plan-Startseite nicht → Ursache gefunden, Fix v0.2.5 – 18.12. |

## Aus dem Sicherheits-Review (Phase 9, 20.12.2026)

| ID | Frage | Vorschlag | Antwort |
|---|---|---|---|
| F-CDN | supabase-js wird beim Start von **jsDelivr** (fremder Server) geladen – ohne Prüfsumme. Würde jsDelivr gehackt, liefe fremder Code mit deinem Login in der App. Datei selbst ins Repo legen (`app/vendor/`) + Content-Security-Policy (erlaubt nur noch eigene Dateien + Supabase)? | Ja: Datei ins Repo, CSP-Meta-Tag. Gleiche Version 2.120.1, kein Build-Tool nötig | ✅ **Ja, umsetzen** – umgesetzt in v0.8.1 (`gym-v18`) – 20.12. |
| F-Verlauf | Im **Git-Verlauf** (Commit `ac27685`, öffentlich) stehen noch zwei **Vornamen** aus einer Testnotiz (in der aktuellen Datei schon entfernt). Verlauf umschreiben (Force-Push) oder so lassen? | So lassen: nur Vornamen, kein Nachname/E-Mail; Umschreiben ist aufwendig und fehleranfällig | |

## Vor Phase 4–8 klären

| ID | Frage | Vorschlag | Antwort |
|---|---|---|---|
| F-Progression | Wiederholungsbereich-Standard (z. B. 8–12)? Steigerungsschritt (2,5 kg / 1,25 kg / je Übung)? Ab wann „zu lange“? **Neu wegen F-Logging:** Trägst du die *geschafften* Wiederholungen ein (z. B. „3×12 geschafft“) oder nur das Ziel? Davon hängt ab, ob die App „Ziel erreicht → steigern“ erkennen kann oder nur nach Zeit erinnert. | Double Progression, pro Übung einstellbar, Hinweis nach ca. 3 Wochen gleicher Last (umgerechnet in Einheiten) | ✅ **Geschaffte** Wdh. werden eingetragen. „Zeit zu steigern“ bei oberer Grenze – **in den Einstellungen wählbar: 1× oder 2× in Folge**. „Zu lange“ nach **ca. 3 Wochen** (in Einheiten umgerechnet). Für **Gewicht + Körpergewicht** (Zusatzgewicht), nicht Cardio. Steigerungsschritt: schon pro Übung vorhanden (`increment_kg`). Anzeige **nur Hinweis ohne Zahl**, **nur in der Übungsliste des Trainings**; verschwindet bei **höherem Gewicht oder Wegtippen** – 19.12. |
| F-Progression-Details | (a) Wann kommt ein **weggetippter** Hinweis wieder? (b) Was gilt, wenn bei einer Übung **keine obere Wdh.-Grenze / keine Ziel-Sätze** eingetragen sind? (c) „Zu lange“ bei Übungen, die erst **wenige Male** trainiert wurden (Häufigkeit noch unklar)? | (a) „Zeit zu steigern“: beim nächsten Training, das die Bedingung wieder erfüllt; „zu lange“: nach weiteren ~3 Wochen gleichem Gewicht. (b) Ohne `rep_max` kein „Zeit zu steigern“, nur „zu lange“; ohne Ziel-Sätze zählen nur die Wdh. (c) Häufigkeit aus den letzten 4 Wochen; mindestens 3 Einheiten, bevor „zu lange“ erscheint | ✅ **Vorschläge (a)–(c) so übernommen** – 19.12. |
| F-Hinweis-Vorrang | Geklärt: „Heute erhöhen!“ verdrängt „Zeit zu steigern“. Offen: Was gilt bei **„Heute erhöhen!“ + „Seit X Einheiten gleich“** und bei **„Zeit zu steigern“ + „Seit X Einheiten gleich“**? | Beide Male nur ein Hinweis: „Heute erhöhen!“ vor „Zeit zu steigern“ vor „Seit X Einheiten gleich“ (alle drei sagen „mehr Gewicht“) | ✅ **Immer nur der wichtigste Hinweis** in dieser Reihenfolge – 19.12. |
| F-Vorausfüllen | Beim Training die letzten Werte vorausfüllen? | ja | ✅ **Ja, letzte Werte** dieser Übung. Noch nie trainiert → aktuelles Gewicht (falls eingetragen) + Vorgabe der Übung (Sätze × untere Wdh.-Grenze) – 18.12. |
| F-Aktuelles-Gewicht | Wenn du im Training ein anderes Gewicht einträgst: Soll das **aktuelle Gewicht** der Übung (A11) automatisch darauf springen? | ja – dann stimmt es immer mit dem letzten Training überein | ✅ **Ja, automatisch** – 18.12. |
| F-Erhöhen | Was passiert nach „Nächstes Mal erhöhen“ (A12)? Beim nächsten Training aktuelles Gewicht + Steigerung vorschlagen? Und: ersetzt das die automatischen Vorschläge (A4) oder kommt es dazu? | Vorschlag Gewicht + Steigerung; A4 bleibt zusätzlich als Erinnerung | ✅ **Nur Hinweis** „Heute erhöhen!“ bei der Übung (Gewicht wird nicht automatisch erhöht). Hinweis bleibt, **bis du ihn selbst wegtippst**. Automatische Hinweise aus Phase 5 bleiben davon unberührt – 18.12. |
| F-Plan-Offline | Plan ändern geht im Moment nur mit Internet (Phase 3). Für Phase 4 muss der Plan offline **lesbar** sein. Reicht das, oder soll auch das **Ändern** des Plans offline gehen? | Offline nur lesen, Ändern mit Internet (einfacher, weniger Abgleich-Konflikte) | ✅ **Offline auch ändern** (Tage, Übungen, Reihenfolge); Abgleich bei Empfang. Bei doppelter Änderung derselben Sache: **letzte Änderung gewinnt** – 18.12. |
| F-Heatmap | Zählt jeder Tag mit eingetragenem Training als Gym-Tag? Nur an/aus oder Farbabstufung? Kalenderjahr oder letzte 365 Tage? Monatsansicht: Kalender-Monat oder letzte 30 Tage? Farben für dich / die andere Person? | | ✅ **Jeder Tag mit eingetragenem Training = Gym-Tag** (an/aus, keine Abstufung). Jahr = **immer Kalenderjahr**, Monat = **Kalendermonat**, mit ‹ › **blättern**. Farbe der Kästchen **in der App wählbar** (feste Auswahl an Apple-Farben, ändert nur die Kästchen), Standard **Blau wie in der App**. Farbe der anderen Person: kommt mit der gemeinsamen Ansicht (später) – 19.12. |
| F-Widget | Welche Widget-Größe (klein/mittel/groß)? Auch Sperrbildschirm? (Ein ganzes Jahr = 365 Kästchen passt nur in mittel/groß gut) | | ✅ **Alle Größen**; Ansicht **nach Größe**: klein = Monat, mittel = Jahr (Raster Wochen × Mo–So), groß = Jahr (12 Monatskalender). **Sperrbildschirm: ja, rechteckig** (aktueller Monat). **Antippen: nichts Besonderes** (öffnet Scriptable) – 19.12. **Änderung nach iPhone-Test:** mittel = **letzte 6 Monate** (Kästchen im Jahres-Raster zu klein) – 19.12. |
| F-Erinnerung | Uhrzeit der Erinnerung? Nur an Plan-Tagen? Steigerungs-Hinweis auch als Mitteilung oder nur in der App? | | ✅ Uhrzeit **in den Einstellungen wählbar**; **nur an Plan-Tagen**; Steigerungs-Hinweise **nicht** als Mitteilung. Text „Zeit fürs Gym! 💪 / Heute ist Push dran.“, **mit Ton**, **entfällt, wenn schon trainiert** – 19.12. |
| F-Extras | Willst du zusätzlich z. B. Gewichtsverlauf-Diagramme, Notizen, Pausentimer? (Nicht angefragt – nur bauen, wenn du ja sagst) | | ✅ **Ja: Kraftsteigerungs-Diagramm** (A13) – Gewicht pro Übung über die Zeit, in der Übersicht unter dem Kästchenraster – 19.12. Notizen/Pausentimer: nicht angefragt |
