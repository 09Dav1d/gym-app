# 06 – SQL-Übungen 🧠

> Hier schreibst **du** die Abfragen. Claude gibt Hinweise und prüft deine Lösung – verrät sie aber nicht sofort.
> Ausprobieren: Supabase-Dashboard → Projekt „Gym App“ → **SQL Editor** → Abfrage eintippen → **Run**.
> Keine Sorge: `SELECT` liest nur, es kann nichts kaputtgehen.

## Die Tabellen (Spickzettel)

| Tabelle | Wichtige Spalten |
|---|---|
| `exercises` | `id`, `name`, `type`, `current_weight_kg`, `rep_min`, `rep_max`, `increment_kg`, `archived` |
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

## Später (Phase 5)
- Übung 5: Wann wurde das Gewicht einer Übung zuletzt erhöht? (Fensterfunktion `LAG`)
