-- =====================================================================
-- Migration 6: Steigerungs-Hinweise (Phase 5, Anforderungen A4 + A5)
-- ---------------------------------------------------------------------
-- Die Hinweise selbst ("Zeit zu steigern", "Seit X Einheiten gleiches
-- Gewicht") rechnet die App auf dem iPhone aus den Trainings-Einträgen aus
-- (Entscheidung 19.12.: JavaScript statt SQL-View, damit es offline
-- klappt). Die Datenbank muss sich nur zwei Dinge MERKEN:
--
-- 1) settings.progress_confirmations  (Einstellung des Nutzers)
--    Wie oft muss die obere Wiederholungs-Grenze geschafft sein, bevor
--    "Zeit zu steigern" erscheint?  1 = schon beim ersten Mal,
--    2 = erst zweimal hintereinander.  Standard: 1.
--    In der Datenbank (nicht nur auf dem iPhone), damit die Einstellung
--    auf jedem Gerät gleich ist.
--
-- 2) exercises.hint_dismissed_entry_id  (Hinweis weggetippt)
--    Tippst du einen Hinweis weg, merkt sich die Übung, welcher Eintrag zu
--    diesem Zeitpunkt der neueste war. Die App zählt danach nur Einträge,
--    die NACH diesem Eintrag kommen. Dadurch gilt (Entscheidung 19.12.):
--      • "Zeit zu steigern" kommt erst beim nächsten Training wieder, das
--        die Bedingung erneut erfüllt.
--      • "Seit X Einheiten gleiches Gewicht" kommt erst nach weiteren
--        ~3 Wochen gleichem Gewicht wieder.
--    Absichtlich OHNE Fremdschlüssel (references): Es ist nur eine
--    Markierung. Wird der Eintrag gelöscht, findet die App ihn nicht mehr
--    und tut so, als wäre nichts weggetippt worden – das ist harmlos.
--    Ein Fremdschlüssel würde außerdem eine zusätzliche RLS-Prüfung
--    brauchen ("gehört der Eintrag mir?"), ohne etwas zu schützen: die ID
--    allein verrät nichts.
--
-- 3) settings.changed_at  (Offline-Abgleich)
--    Wie bei den anderen Tabellen seit Migration 5: Uhrzeit der Änderung
--    auf dem Gerät, für "letzte Änderung gewinnt".
--
-- Rechte/RLS: nichts zu tun. Policies gelten für ganze Zeilen, Rechte für
-- ganze Tabellen – neue Spalten sind automatisch abgedeckt.
--
-- Hinweis Postgres: Neue Spalten mit festem Standardwert (1, false, now())
-- werden ohne Umschreiben der Tabelle angelegt – geht sofort.
-- =====================================================================

alter table public.settings
  add column progress_confirmations smallint not null default 1
    check (progress_confirmations in (1, 2)),
  add column changed_at timestamptz not null default now();

comment on column public.settings.progress_confirmations is
  'A4: "Zeit zu steigern" nach 1× oder erst nach 2× in Folge oberer Wdh.-Grenze.';
comment on column public.settings.changed_at is
  'Zeitpunkt der Änderung auf dem Gerät (von der App gesetzt) – für "letzte Änderung gewinnt".';

alter table public.exercises
  add column hint_dismissed_entry_id uuid;

comment on column public.exercises.hint_dismissed_entry_id is
  'A4: neuester Eintrag zum Zeitpunkt des Wegtippens. Hinweise zählen nur Einträge danach.';


-- ---------------------------------------------------------------------
-- Jede vorhandene Person bekommt ihre Einstellungs-Zeile (mit Standard-
-- werten). So muss die App sie offline nicht erst anlegen. Für später
-- angelegte Konten legt die App die Zeile beim ersten Ändern selbst an.
-- "on conflict do nothing" = gibt es die Zeile schon, passiert nichts.
-- ---------------------------------------------------------------------
insert into public.settings (user_id)
select id from auth.users
on conflict (user_id) do nothing;
