-- =====================================================================
-- Migration 4: Aktuelles Gewicht pro Übung
-- ---------------------------------------------------------------------
-- Wunsch des Nutzers (18.12.): Das Gewicht einer Übung soll man jederzeit
-- eintragen können – nicht nur während eines Trainings.
--
--   current_weight_kg
--     Gewicht, mit dem man die Übung im Moment macht (z. B. 60 kg).
--     Bei Körpergewicht-Übungen: das Zusatzgewicht. Bei Cardio: leer.
--     Leer (null) = noch nichts eingetragen.
--     numeric(6,2) = bis 9999,99 kg mit 2 Nachkommastellen – gleiche Art
--     wie weight_kg in workout_entries, damit die Werte zusammenpassen.
--
-- Rechte/RLS: nichts zu tun. Die Policies auf exercises gelten für die
-- ganze Zeile, also automatisch auch für die neue Spalte.
--
-- Hinweis Postgres: Eine neue Spalte OHNE Standardwert wird sofort
-- angelegt, ohne die Tabelle neu zu schreiben – kein Warten, kein Sperren.
-- =====================================================================

alter table public.exercises
  add column current_weight_kg numeric(6,2)
    check (current_weight_kg >= 0);

comment on column public.exercises.current_weight_kg is
  'Aktuelles Arbeitsgewicht in kg (bei Körpergewicht: Zusatzgewicht). Jederzeit änderbar.';
