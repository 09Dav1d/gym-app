# 06 – SQL-Übungen 🧠

> Hier schreibst **du** die Abfragen. Claude gibt Hinweise und prüft deine Lösung – verrät sie aber nicht sofort.
> Ausprobieren: Supabase-Dashboard → Projekt „Gym App“ → **SQL Editor** → Abfrage eintippen → **Run**.
> Keine Sorge: `SELECT` liest nur, es kann nichts kaputtgehen.

## Die Tabellen (Spickzettel)

| Tabelle | Wichtige Spalten |
|---|---|
| `exercises` | `id`, `name`, `type`, `current_weight_kg`, `rep_min`, `rep_max`, `target_sets`, `increment_kg`, `archived` |
| `plan_days` | `id`, `name`, `weekdays` |
| `plan_day_exercises` | `plan_day_id`, `exercise_id`, `position` |
| `workouts` | `id`, `date`, `plan_day_id` |
| `workout_entries` | `workout_id`, `exercise_id`, `weight_kg`, `sets`, `reps` |

Hinweis: Im SQL Editor bist du Admin und siehst **alle** Zeilen (RLS gilt dort nicht). In der App sieht jede Person nur ihre eigenen.

---

## Übung 1 – Alle Übungen alphabetisch
**Ziel:** Name und Art aller nicht archivierten Übungen, sortiert von A bis Z.
**Neue Befehle:** `SELECT … FROM …`, `WHERE`, `ORDER BY`
<details><summary>Hinweis</summary>

`archived` ist `true` oder `false`. Sortieren: `ORDER BY spalte` (aufsteigend ist Standard).
</details>

**Deine Lösung:**
```sql

```

## Übung 2 – An welchen Tagen warst du dieses Jahr im Gym?
**Ziel:** Jedes Datum nur einmal, nur 2026, neuestes zuerst.
**Neue Befehle:** `DISTINCT`, Vergleich mit Datum (`>=`), `ORDER BY … DESC`
<details><summary>Hinweis</summary>

Ein Datum schreibt man als Text: `'2026-01-01'`. `DISTINCT` entfernt doppelte Zeilen.
</details>

**Deine Lösung:**
```sql

```

## Übung 3 – Höchstes Gewicht pro Übung
**Ziel:** Für jede Übung den Namen und das höchste je eingetragene Gewicht.
**Neue Befehle:** `JOIN`, `GROUP BY`, `MAX()`
<details><summary>Hinweis</summary>

Das Gewicht steht in `workout_entries`, der Name in `exercises`. Verbinde sie über `workout_entries.exercise_id = exercises.id`. Dann pro Name gruppieren.
</details>

**Deine Lösung:**
```sql

```

## Übung 4 – Wie oft pro Woche trainierst du?
**Ziel:** Pro Kalenderwoche die Anzahl der Trainings.
**Neue Befehle:** `date_trunc('week', …)`, `COUNT(*)`
<details><summary>Hinweis</summary>

`date_trunc('week', date)` macht aus jedem Datum den Montag seiner Woche. Danach danach gruppieren und zählen.
</details>

**Deine Lösung:**
```sql

```

---

## Übung 5 – Wann wurde das Gewicht zuletzt erhöht? (Phase 5)
**Ziel:** Für **eine** Übung (z. B. Bankdrücken) alle Einträge nach Datum, und daneben das Gewicht vom **vorherigen** Mal. Danach nur die Zeilen, in denen das Gewicht **höher** war als vorher – die neueste davon ist die letzte Erhöhung.
**Neue Befehle:** Fensterfunktion `LAG(spalte) OVER (ORDER BY …)`, Unterabfrage (`SELECT … FROM (SELECT …) AS t`)
**Warum?** Genau das rechnet die App in `app/js/progress.js` für den Hinweis „Seit X Einheiten gleiches Gewicht“. Mit deiner Abfrage kannst du die App gegenprüfen.

<details><summary>Hinweis 1 – die Daten zusammenholen</summary>

Das Datum steht in `workouts`, das Gewicht in `workout_entries`, der Name in `exercises`. Du brauchst also zwei `JOIN`s. Filtere mit `WHERE exercises.name = 'Bankdrücken'`.
</details>

<details><summary>Hinweis 2 – LAG</summary>

`LAG(weight_kg) OVER (ORDER BY workouts.date)` liefert in jeder Zeile das Gewicht der **Zeile davor** (in der ersten Zeile `NULL`). Gib der Spalte mit `AS vorher` einen Namen.
</details>

<details><summary>Hinweis 3 – nur die Erhöhungen</summary>

Eine Fensterfunktion darf nicht direkt im `WHERE` stehen (das `WHERE` wird vorher ausgeführt). Packe deshalb die Abfrage aus Hinweis 2 in eine Unterabfrage und filtere außen: `… WHERE weight_kg > vorher`. Zum Schluss neueste zuerst sortieren.
</details>

**Deine Lösung:**
```sql

```

**Bonus:** Mach es für **alle** Übungen auf einmal. Tipp: `OVER (PARTITION BY … ORDER BY …)` – `PARTITION BY` startet das „vorherige Mal“ für jede Übung neu.

---

## Übung 6 – Gym-Tage pro Monat (Phase 6)
**Ziel:** Für jeden Monat die Anzahl der **Gym-Tage** – also wie viele *verschiedene* Tage mit Training. Zwei Trainings am selben Tag zählen als **ein** Tag.
**Neue Befehle:** `COUNT(DISTINCT …)`, `to_char(datum, 'YYYY-MM')`
**Warum?** Genau diese Zahl steht in der Übersicht unter „Dezember 2026“ (z. B. „8 Gym-Tage“). Mit deiner Abfrage kannst du die App gegenprüfen.

<details><summary>Hinweis 1 – Unterschied zu Übung 4</summary>

`COUNT(*)` zählt Zeilen, also Trainings. `COUNT(DISTINCT date)` zählt jedes Datum nur einmal.
</details>

<details><summary>Hinweis 2 – nach Monat gruppieren</summary>

`to_char(date, 'YYYY-MM')` macht aus `2026-12-19` den Text `2026-12`. Danach gruppieren (`GROUP BY`) und sortieren. Alternative aus Übung 4: `date_trunc('month', date)`.
</details>

**Deine Lösung:**
```sql

```

**Bonus:** Die Gym-Tage für das ganze Jahr 2026 in **einer** Zahl (Vergleich mit der Jahresansicht).
