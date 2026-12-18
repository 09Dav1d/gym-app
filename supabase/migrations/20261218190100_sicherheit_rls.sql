-- =====================================================================
-- Migration 2: Sicherheit – Zugriffsrechte + Row Level Security (RLS)
-- ---------------------------------------------------------------------
-- Zwei Schutz-Schichten:
--
-- 1) GRANT/REVOKE – WER darf eine Tabelle überhaupt benutzen?
--    Rollen in Supabase:
--      anon          = nicht angemeldet  → bekommt GAR NICHTS
--      authenticated = angemeldet        → darf lesen/schreiben …
--
-- 2) RLS-Policies – … aber nur WELCHE ZEILEN?
--    Jede Policy ist eine Bedingung, die für jede Zeile geprüft wird.
--    Hier immer: user_id muss die eigene ID sein.
--      using (...)       → welche bestehenden Zeilen man sehen/ändern/löschen darf
--      with check (...)  → welche Zeilen man neu schreiben darf
--
--    (select auth.uid()) statt auth.uid(): Laut Supabase-Doku wird der Wert
--    so nur 1× pro Abfrage berechnet statt für jede Zeile → schneller.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) RLS einschalten – ohne passende Policy ist danach alles gesperrt
-- ---------------------------------------------------------------------
alter table public.exercises          enable row level security;
alter table public.plan_days          enable row level security;
alter table public.plan_day_exercises enable row level security;
alter table public.workouts           enable row level security;
alter table public.workout_entries    enable row level security;
alter table public.settings           enable row level security;


-- ---------------------------------------------------------------------
-- 2) Rechte: erst alles wegnehmen, dann nur das Nötige geben
-- ---------------------------------------------------------------------
revoke all on public.exercises, public.plan_days, public.plan_day_exercises,
              public.workouts, public.workout_entries, public.settings
  from anon, authenticated;

grant select, insert, update, delete
  on public.exercises, public.plan_days, public.plan_day_exercises,
     public.workouts, public.workout_entries
  to authenticated;

-- Einstellungen werden nie gelöscht, nur angelegt und geändert
grant select, insert, update on public.settings to authenticated;


-- ---------------------------------------------------------------------
-- 3) Policies: Übungen
-- ---------------------------------------------------------------------
create policy "Eigene Übungen lesen" on public.exercises
  for select to authenticated
  using ( user_id = (select auth.uid()) );

create policy "Eigene Übungen anlegen" on public.exercises
  for insert to authenticated
  with check ( user_id = (select auth.uid()) );

create policy "Eigene Übungen ändern" on public.exercises
  for update to authenticated
  using      ( user_id = (select auth.uid()) )
  with check ( user_id = (select auth.uid()) );   -- Besitzer nicht änderbar

create policy "Eigene Übungen löschen" on public.exercises
  for delete to authenticated
  using ( user_id = (select auth.uid()) );


-- ---------------------------------------------------------------------
-- Plan-Tage
-- ---------------------------------------------------------------------
create policy "Eigene Plan-Tage lesen" on public.plan_days
  for select to authenticated
  using ( user_id = (select auth.uid()) );

create policy "Eigene Plan-Tage anlegen" on public.plan_days
  for insert to authenticated
  with check ( user_id = (select auth.uid()) );

create policy "Eigene Plan-Tage ändern" on public.plan_days
  for update to authenticated
  using      ( user_id = (select auth.uid()) )
  with check ( user_id = (select auth.uid()) );

create policy "Eigene Plan-Tage löschen" on public.plan_days
  for delete to authenticated
  using ( user_id = (select auth.uid()) );


-- ---------------------------------------------------------------------
-- Plan-Tag ↔ Übung
-- Zusätzlich: Plan-Tag UND Übung müssen einem selbst gehören.
-- Sonst könnte man (theoretisch) eine fremde ID eintragen.
-- "exists (select 1 …)" heißt: "es gibt mindestens eine passende Zeile".
-- ---------------------------------------------------------------------
create policy "Eigene Plan-Übungen lesen" on public.plan_day_exercises
  for select to authenticated
  using ( user_id = (select auth.uid()) );

create policy "Eigene Plan-Übungen anlegen" on public.plan_day_exercises
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.plan_days d
                where d.id = plan_day_id and d.user_id = (select auth.uid()))
    and exists (select 1 from public.exercises e
                where e.id = exercise_id and e.user_id = (select auth.uid()))
  );

create policy "Eigene Plan-Übungen ändern" on public.plan_day_exercises
  for update to authenticated
  using ( user_id = (select auth.uid()) )
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.plan_days d
                where d.id = plan_day_id and d.user_id = (select auth.uid()))
    and exists (select 1 from public.exercises e
                where e.id = exercise_id and e.user_id = (select auth.uid()))
  );

create policy "Eigene Plan-Übungen löschen" on public.plan_day_exercises
  for delete to authenticated
  using ( user_id = (select auth.uid()) );


-- ---------------------------------------------------------------------
-- Trainings (Plan-Tag ist optional, muss aber – falls gesetzt – eigener sein)
-- ---------------------------------------------------------------------
create policy "Eigene Trainings lesen" on public.workouts
  for select to authenticated
  using ( user_id = (select auth.uid()) );

create policy "Eigene Trainings anlegen" on public.workouts
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and ( plan_day_id is null
          or exists (select 1 from public.plan_days d
                     where d.id = plan_day_id and d.user_id = (select auth.uid())) )
  );

create policy "Eigene Trainings ändern" on public.workouts
  for update to authenticated
  using ( user_id = (select auth.uid()) )
  with check (
    user_id = (select auth.uid())
    and ( plan_day_id is null
          or exists (select 1 from public.plan_days d
                     where d.id = plan_day_id and d.user_id = (select auth.uid())) )
  );

create policy "Eigene Trainings löschen" on public.workouts
  for delete to authenticated
  using ( user_id = (select auth.uid()) );


-- ---------------------------------------------------------------------
-- Einträge (Training UND Übung müssen eigene sein)
-- ---------------------------------------------------------------------
create policy "Eigene Einträge lesen" on public.workout_entries
  for select to authenticated
  using ( user_id = (select auth.uid()) );

create policy "Eigene Einträge anlegen" on public.workout_entries
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.workouts w
                where w.id = workout_id and w.user_id = (select auth.uid()))
    and exists (select 1 from public.exercises e
                where e.id = exercise_id and e.user_id = (select auth.uid()))
  );

create policy "Eigene Einträge ändern" on public.workout_entries
  for update to authenticated
  using ( user_id = (select auth.uid()) )
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.workouts w
                where w.id = workout_id and w.user_id = (select auth.uid()))
    and exists (select 1 from public.exercises e
                where e.id = exercise_id and e.user_id = (select auth.uid()))
  );

create policy "Eigene Einträge löschen" on public.workout_entries
  for delete to authenticated
  using ( user_id = (select auth.uid()) );


-- ---------------------------------------------------------------------
-- Einstellungen
-- ---------------------------------------------------------------------
create policy "Eigene Einstellungen lesen" on public.settings
  for select to authenticated
  using ( user_id = (select auth.uid()) );

create policy "Eigene Einstellungen anlegen" on public.settings
  for insert to authenticated
  with check ( user_id = (select auth.uid()) );

create policy "Eigene Einstellungen ändern" on public.settings
  for update to authenticated
  using      ( user_id = (select auth.uid()) )
  with check ( user_id = (select auth.uid()) );
