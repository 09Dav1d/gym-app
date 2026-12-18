-- =====================================================================
-- Migration 5: Offline-Abgleich + "Nächstes Mal erhöhen" (Phase 4)
-- ---------------------------------------------------------------------
-- 1) increase_next (A12)
--    Im Training kann man bei einer Übung "Nächstes Mal erhöhen" markieren.
--    Beim nächsten Training erscheint dann der Hinweis "Heute erhöhen!",
--    bis man ihn selbst wegtippt (Entscheidung 18.12.).
--    Das ist ein Zustand der ÜBUNG (nicht eines einzelnen Eintrags), darum
--    eine Ja/Nein-Spalte direkt in exercises.
--
-- 2) changed_at (Offline-Abgleich, "letzte Änderung gewinnt")
--    Die App speichert jede Änderung zuerst auf dem iPhone und lädt sie
--    später hoch. Dabei kann es passieren, dass dieselbe Zeile an zwei
--    Orten geändert wurde (z. B. offline am iPhone um 10 Uhr, online am PC
--    um 11 Uhr; das iPhone hat erst um 12 Uhr wieder Empfang).
--    Regel des Nutzers: die zuletzt GEMACHTE Änderung gewinnt.
--
--    updated_at hilft dafür nicht: das setzt die Datenbank beim Speichern
--    (also um 12 Uhr, wenn das iPhone hochlädt). changed_at setzt dagegen
--    die App selbst – mit der Uhrzeit, zu der du die Änderung gemacht hast.
--    Beim Hochladen ändert die App eine Zeile nur, wenn ihre eigene
--    Änderung NEUER ist als das changed_at in der Datenbank:
--        update ... where id = … and changed_at < <Zeit der Änderung>
--    Ist die Zeile in der Datenbank neuer, passiert nichts – die neuere
--    Änderung bleibt.
--
--    default now(): bestehende Zeilen bekommen die Zeit dieser Migration.
--    (now() ist "stable" – Postgres rechnet den Wert einmal aus und muss
--    die Tabelle dafür nicht neu schreiben.)
--
-- Rechte/RLS: nichts zu tun. Die Rechte gelten für ganze Tabellen und die
-- Policies für ganze Zeilen – neue Spalten sind automatisch abgedeckt.
-- =====================================================================

alter table public.exercises
  add column increase_next boolean not null default false;

comment on column public.exercises.increase_next is
  'A12: Hinweis "Heute erhöhen!" anzeigen (im Training gesetzt, vom Nutzer weggetippt).';

alter table public.exercises          add column changed_at timestamptz not null default now();
alter table public.plan_days          add column changed_at timestamptz not null default now();
alter table public.plan_day_exercises add column changed_at timestamptz not null default now();
alter table public.workouts           add column changed_at timestamptz not null default now();
alter table public.workout_entries    add column changed_at timestamptz not null default now();

comment on column public.exercises.changed_at is
  'Zeitpunkt der Änderung auf dem Gerät (von der App gesetzt) – für "letzte Änderung gewinnt" beim Offline-Abgleich.';
