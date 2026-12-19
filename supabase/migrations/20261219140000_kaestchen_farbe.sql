-- =====================================================================
-- Migration 7: Farbe der Kästchen (Phase 6, Anforderung A14)
-- ---------------------------------------------------------------------
-- In der Übersicht werden Gym-Tage als gefüllte Kästchen gezeigt. Die
-- Farbe dieser Kästchen kann man in den Einstellungen wählen
-- (Entscheidung 19.12.): feste Auswahl an Apple-Farben, Standard Blau.
--
-- Gespeichert wird nur der NAME der Farbe ('blue', 'green' …), nicht der
-- Farbcode. Warum? Jede Apple-Farbe hat zwei Varianten: eine für den
-- Hellmodus und eine etwas hellere für den Dunkelmodus. Welche gerade
-- passt, entscheidet die App (CSS). Ein Name reicht deshalb – und das
-- Widget (Phase 7) kann denselben Namen lesen.
--
-- check (… in (…)) = die Datenbank nimmt nur diese acht Namen an. So
-- kann nie ein Tippfehler oder fremder Text in der Spalte landen.
--
-- Die Spalte view_mode ('month' / 'year', A9) gibt es schon seit
-- Migration 1 – die App benutzt sie ab jetzt, um sich die zuletzt
-- gewählte Ansicht zu merken. Dafür ist nichts zu tun.
--
-- Rechte/RLS: nichts zu tun. Policies gelten für ganze Zeilen, Rechte für
-- ganze Tabellen – neue Spalten sind automatisch abgedeckt.
-- =====================================================================

alter table public.settings
  add column box_color text not null default 'blue'
    check (box_color in ('blue', 'green', 'orange', 'red', 'pink', 'purple', 'indigo', 'teal'));

comment on column public.settings.box_color is
  'A14: Farbe der Gym-Tag-Kästchen (Name einer Apple-Farbe), Standard blue.';
