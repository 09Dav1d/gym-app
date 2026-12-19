# 01 – Projekt & Anforderungen

> Quelle: die Wünsche des Nutzers (18.12.2026). Nur hier stehende oder später bestätigte Funktionen werden gebaut.

## Ziel

Eine **private Gym-App fürs iPhone** als persönliche „Gym-Übersicht“ – als Ersatz für Gym-Apps mit Abo.
Nebenziel: dabei **Programmieren und SQL lernen**.

## Anforderungen (Must-have)

| # | Anforderung | Worte des Nutzers (sinngemäß) |
|---|---|---|
| A1 | **Trainingsplan eintragen** | „dass ich meinen Trainingsplan da eintragen kann“ |
| A2 | **Übungen ändern** | „dass ich die Übungen auch ändern kann“ |
| A3 | **Gewichte eintragen & aktualisieren** | „meine Gewichte jeweils eintragen … immer wieder neu aktualisieren“ |
| A4 | **Steigerungs-Vorschläge** | App schlägt vor, wann das Gewicht gesteigert werden soll, und erinnert, wenn man zu lange auf demselben Gewicht bleibt |
| A5 | **Grundlage für A4** | berücksichtigt, wie oft man pro Woche ins Gym geht und wie oft die Übung ausgeführt wird |
| A6 | **Jahresansicht** | kleine Kästchen, die ausgefüllt werden, wenn man im Gym war |
| A7 | **Widget** | die Jahresansicht als iPhone-Widget, als Motivation außerhalb der App |
| A8 | **Trainings-Erinnerung** | App erinnert, an welchem Tag man laut Plan ins Gym soll |
| A9 | **Monats- oder Jahresansicht** wählbar (18.12.) | „zu wählen zwischen Monats- und Jahresansicht, was die Trainingshäufigkeit betrifft“ |
| A10 | **Gemeinsamer Häufigkeits-Überblick** – einstellbar (18.12.) | „einstellen können, dass ich auch einen gemeinsamen Trainingsüberblick für die Häufigkeit habe, z. B. mit zwei unterschiedlichen Farben“ |
| A11 | **Aktuelles Gewicht pro Übung** jederzeit eintragen (18.12.) | „das Gewicht für die jeweilige Übung immer eintragen können“ |
| A12 | **„Nächstes Mal erhöhen“** markieren – nur während des Trainings (18.12.) | „nur während der Übung soll man eintragen können, dass man beim nächsten Mal das Gewicht erhöhen will“ |
| A13 | **Kraftsteigerungs-Diagramm** in der Übersicht, unter dem Kästchenraster (19.12.) | „Man soll in einem Diagramm die Kraftsteigerung sehen bei Übersicht“ |
| A14 | **Farbe der Kästchen** in der App wählbar, Standard Blau (19.12.) | „die Farben soll man in der App wählen können, standardmäßig soll Blau sein, das selbe Blau wie in der App“ |

> Daten der Personen sind **komplett getrennt** (18.12.). A10 ist die einzige Ausnahme und nur, wenn eingeschaltet – Details siehe F-Gemeinsam.

## Rahmenbedingungen

- Zielgerät: **iPhone**. Entwicklung unter **Windows**, **kein Mac**.
- **Komplett kostenlos** – kein Apple-Developer-Account (99 €/Jahr), keine Abos.
- **Nur ausgewählte Personen** dürfen die App nutzen: der Nutzer selbst und ggf. eine weitere vertraute Person. Nicht für die Öffentlichkeit, nicht für viele Nutzer ausgelegt. (18.12.2026)
  - Niemand kann sich selbst registrieren; Konten werden nur vom Nutzer im Supabase-Dashboard angelegt.
  - Öffentlich ist nur der **Code** (GitHub) – die App selbst ist ohne Konto nutzlos, die Daten sind geschützt.
- Arbeitsweise: Claude baut und erklärt; SQL-Abfragen teilweise selbst schreiben (Lernziel).

## Nicht gewünscht / nicht Teil des Projekts

- Veröffentlichung im App Store
- Viele Nutzer, öffentliche Registrierung, soziale Funktionen (Ausnahme: A10, nur zwischen den ausgewählten Personen)
- Alles, was nicht oben steht, bis der Nutzer es bestätigt (Ideen → `05-OFFENE-FRAGEN.md`)
