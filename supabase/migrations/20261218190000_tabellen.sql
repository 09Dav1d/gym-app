-- =====================================================================
-- Migration 1: Tabellen
-- ---------------------------------------------------------------------
-- Hier entsteht die Struktur der Datenbank. Jede Tabelle ist wie ein
-- Excel-Blatt: Spalten = Eigenschaften, Zeilen = Einträge.
--
-- Wiederkehrende Bausteine (einmal erklärt):
--   uuid ... default gen_random_uuid()
--       Eindeutige Zufalls-ID. UUIDs statt fortlaufender Zahlen, weil die
--       App offline Einträge anlegen kann – die ID entsteht dann schon auf
--       dem iPhone, und beim späteren Hochladen gibt es keine Dopplungen.
--   user_id ... default auth.uid()
--       Wem gehört die Zeile? auth.uid() = die ID der angemeldeten Person.
--       Die App muss user_id also nicht selbst mitschicken.
--   references auth.users (id) on delete cascade
--       Fremdschlüssel: verweist auf das Konto. Wird das Konto gelöscht,
--       werden seine Zeilen automatisch mit gelöscht ("cascade").
--   check (...)
--       Regel, die jede Zeile erfüllen muss – sonst lehnt die DB sie ab.
--   timestamptz not null default now()
--       Zeitstempel mit Zeitzone, automatisch beim Anlegen gesetzt.
-- =====================================================================


-- Eigenes Schema für interne Hilfsfunktionen.
-- "private" wird NICHT über die API veröffentlicht – niemand kann diese
-- Funktionen von außen aufrufen.
create schema if not exists private;


-- ---------------------------------------------------------------------
-- Übungen (z. B. "Bankdrücken")
-- ---------------------------------------------------------------------
create table public.exercises (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        not null default auth.uid()
                            references auth.users (id) on delete cascade,
  name          text        not null check (char_length(name) between 1 and 100),
  -- Übungsart: Gewicht (kg), Körpergewicht (+ optional Zusatzgewicht), Cardio
  type          text        not null default 'weight'
                            check (type in ('weight', 'bodyweight', 'cardio')),
  -- Wiederholungsbereich + Ziel-Sätze + Steigerungsschritt.
  -- Bewusst ohne Standardwerte: die genauen Regeln (F-Progression) sind
  -- noch offen und werden in der App pro Übung eingestellt.
  rep_min       smallint    check (rep_min > 0),
  rep_max       smallint    check (rep_max > 0),
  target_sets   smallint    check (target_sets > 0),
  increment_kg  numeric(5,2) check (increment_kg >= 0),
  notes         text,
  -- "Archivieren" statt löschen, damit alte Trainings ihre Übung behalten
  archived      boolean     not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint exercises_rep_range
    check (rep_min is null or rep_max is null or rep_min <= rep_max)
);

-- Index = Inhaltsverzeichnis für schnelles Suchen nach user_id
create index exercises_user_id_idx on public.exercises (user_id);


-- ---------------------------------------------------------------------
-- Plan-Tage (z. B. "Push"), optional mit festen Wochentagen
-- ---------------------------------------------------------------------
create table public.plan_days (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null default auth.uid()
                          references auth.users (id) on delete cascade,
  name        text        not null check (char_length(name) between 1 and 50),
  -- Wochentage nach ISO: 1 = Montag … 7 = Sonntag.
  -- Ein Array (Liste), weil ein Plan-Tag an mehreren Wochentagen sein kann
  -- (z. B. Push am Montag UND Donnerstag). Leer = kein fester Tag.
  -- "<@" heißt "ist enthalten in": nur Werte 1–7 erlaubt.
  weekdays    smallint[]  not null default '{}'
                          check (weekdays <@ array[1,2,3,4,5,6,7]::smallint[]),
  position    smallint    not null default 0,   -- Reihenfolge in der App
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index plan_days_user_id_idx on public.plan_days (user_id);


-- ---------------------------------------------------------------------
-- Welche Übungen gehören zu welchem Plan-Tag? (Verbindungstabelle)
-- Eine Übung kann an mehreren Plan-Tagen vorkommen und umgekehrt
-- ("viele-zu-viele"-Beziehung).
-- ---------------------------------------------------------------------
create table public.plan_day_exercises (
  plan_day_id  uuid     not null references public.plan_days (id) on delete cascade,
  exercise_id  uuid     not null references public.exercises (id) on delete cascade,
  user_id      uuid     not null default auth.uid()
                        references auth.users (id) on delete cascade,
  position     smallint not null default 0,
  -- Zusammengesetzter Primärschlüssel: dieselbe Übung nur 1× pro Plan-Tag
  primary key (plan_day_id, exercise_id)
);

create index plan_day_exercises_exercise_id_idx on public.plan_day_exercises (exercise_id);
create index plan_day_exercises_user_id_idx     on public.plan_day_exercises (user_id);


-- ---------------------------------------------------------------------
-- Trainings (ein Gym-Besuch) – Grundlage für die Kästchen-Ansicht
-- ---------------------------------------------------------------------
create table public.workouts (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null default auth.uid()
                           references auth.users (id) on delete cascade,
  -- Das Datum schickt die App mit (deutsche Zeit). Der Standardwert
  -- current_date wäre UTC und nur eine Notlösung.
  date         date        not null default current_date,
  -- Wird ein Plan-Tag gelöscht, bleibt das Training erhalten (set null)
  plan_day_id  uuid        references public.plan_days (id) on delete set null,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Zusammengesetzter Index: schnell "alle Trainings von Person X im Zeitraum"
create index workouts_user_id_date_idx    on public.workouts (user_id, date);
create index workouts_plan_day_id_idx     on public.workouts (plan_day_id);


-- ---------------------------------------------------------------------
-- Einträge: EIN Eintrag pro Übung und Training (Entscheidung F-Logging)
-- ---------------------------------------------------------------------
create table public.workout_entries (
  id            uuid         primary key default gen_random_uuid(),
  user_id       uuid         not null default auth.uid()
                             references auth.users (id) on delete cascade,
  workout_id    uuid         not null references public.workouts (id) on delete cascade,
  -- "restrict": eine Übung mit Einträgen kann nicht gelöscht werden
  -- (die App archiviert sie stattdessen) – so geht kein Verlauf verloren.
  exercise_id   uuid         not null references public.exercises (id) on delete restrict,
  -- Gewicht bzw. bei Körpergewicht das Zusatzgewicht
  weight_kg     numeric(6,2) check (weight_kg >= 0),
  sets          smallint     check (sets > 0),
  reps          smallint     check (reps > 0),
  -- Nur für Cardio
  duration_min  numeric(6,1) check (duration_min > 0),
  distance_km   numeric(6,2) check (distance_km >= 0),
  created_at    timestamptz  not null default now(),
  updated_at    timestamptz  not null default now()
);

create index workout_entries_workout_id_idx  on public.workout_entries (workout_id);
create index workout_entries_exercise_id_idx on public.workout_entries (exercise_id);
create index workout_entries_user_id_idx     on public.workout_entries (user_id);


-- ---------------------------------------------------------------------
-- Einstellungen: genau eine Zeile pro Person (user_id ist Primärschlüssel)
-- ---------------------------------------------------------------------
create table public.settings (
  user_id        uuid        primary key default auth.uid()
                             references auth.users (id) on delete cascade,
  view_mode      text        not null default 'year'
                             check (view_mode in ('month', 'year')),     -- A9
  show_shared    boolean     not null default false,                     -- A10
  reminder_time  time,                                                    -- A8
  updated_at     timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- updated_at automatisch aktualisieren
-- ---------------------------------------------------------------------
-- Ein Trigger ist eine Funktion, die die DB bei jeder Änderung selbst
-- ausführt. Hier: vor jedem UPDATE den Zeitstempel auf "jetzt" setzen.
-- Wichtig für den Offline-Abgleich (was ist neuer?).
-- search_path = '' ist eine Sicherheitsregel: die Funktion nutzt nur
-- ausdrücklich benannte Objekte.
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.exercises
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.plan_days
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.workouts
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.workout_entries
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.settings
  for each row execute function private.set_updated_at();
