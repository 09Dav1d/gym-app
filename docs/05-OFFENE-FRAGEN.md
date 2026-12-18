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
| F-Teilen | Hat die zweite Person **eigene, getrennte Daten** (eigener Plan, eigene Gewichte, eigenes Widget)? Oder sollt ihr etwas gemeinsam sehen (z. B. gemeinsame Jahresansicht)? | getrennt (jede Person nur eigene Daten) | |

## Vor Phase 2 klären

| ID | Frage | Vorschlag | Antwort |
|---|---|---|---|
| F-Design | Hell/dunkel? Lieblingsfarbe? App-Name? Vorbilder (Apps, die dir gefallen)? | | |
| F-Offline | Hast du im Gym Handyempfang? Muss das Eintragen offline funktionieren? | | ✅ Meistens Empfang, aber **Eintragen muss auch offline funktionieren** – 18.12. |

## Vor Phase 4–8 klären

| ID | Frage | Vorschlag | Antwort |
|---|---|---|---|
| F-Progression | Wiederholungsbereich-Standard (z. B. 8–12)? Steigerungsschritt (2,5 kg / 1,25 kg / je Übung)? Ab wann „zu lange“? **Neu wegen F-Logging:** Trägst du die *geschafften* Wiederholungen ein (z. B. „3×12 geschafft“) oder nur das Ziel? Davon hängt ab, ob die App „Ziel erreicht → steigern“ erkennen kann oder nur nach Zeit erinnert. | Double Progression, pro Übung einstellbar, Hinweis nach ca. 3 Wochen gleicher Last (umgerechnet in Einheiten) | |
| F-Vorausfüllen | Beim Training die letzten Werte vorausfüllen? | ja | |
| F-Heatmap | Zählt jeder Tag mit eingetragenem Training als Gym-Tag? Nur an/aus oder Farbabstufung? Kalenderjahr oder letzte 365 Tage? | | |
| F-Widget | Welche Widget-Größe (klein/mittel/groß)? Auch Sperrbildschirm? (Ein ganzes Jahr = 365 Kästchen passt nur in mittel/groß gut) | | |
| F-Erinnerung | Uhrzeit der Erinnerung? Nur an Plan-Tagen? Steigerungs-Hinweis auch als Mitteilung oder nur in der App? | | |
| F-Extras | Willst du zusätzlich z. B. Gewichtsverlauf-Diagramme, Notizen, Pausentimer? (Nicht angefragt – nur bauen, wenn du ja sagst) | | |
