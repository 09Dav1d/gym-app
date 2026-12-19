-- =====================================================================
-- Migration 10: Gemeinsame Übersicht (Anforderung A10)
-- ---------------------------------------------------------------------
-- Das Teilen selbst gibt es schon seit Migration 3 (day_shares,
-- share_gym_days, my_day_shares, shared_gym_days): nur Gym-Tage (Datum),
-- nur bei GEGENSEITIGER Freigabe. Hier kommen nur Einstellungen dazu.
--
-- Entscheidungen des Nutzers (19.12.2026):
--   • In der Übersicht ein dritter Reiter "Gemeinsam" (Jahresansicht),
--     sichtbar sobald sich beide gegenseitig freigegeben haben.
--   • Jede Person wählt in IHREN Einstellungen beide Farben:
--     ihre eigene (= Kästchen-Farbe box_color aus Migration 7) und die der
--     anderen Person (partner_color, neu).
--   • Tage, an denen beide da waren: Mischfarbe aus beiden (rechnet die App).
--   • Den Namen der anderen Person trägt man selbst ein (partner_name, neu).
--     Er steht nur in den eigenen Einstellungen – die andere Person sieht ihn nicht.
--
-- Neue SQL-Bausteine:
--   alter table … drop constraint / add constraint   eine Prüfregel ersetzen
--   char_length(text)                                Anzahl Zeichen
-- =====================================================================


-- Farbe der anderen Person: dieselbe Auswahl wie box_color, Standard Lila
alter table public.settings
  add column partner_color text not null default 'purple'
    check (partner_color in ('blue', 'green', 'orange', 'red', 'pink', 'purple', 'indigo', 'teal')),
  -- Name der anderen Person (nur für die Legende "Du 22 · Name 18").
  -- null = noch kein Name → die App zeigt "Partner".
  add column partner_name text
    check (char_length(partner_name) between 1 and 30);

comment on column public.settings.partner_color is
  'A10: Farbe der anderen Person in der gemeinsamen Übersicht (eigene Farbe = box_color).';
comment on column public.settings.partner_name is
  'A10: selbst gewählter Name der anderen Person für die gemeinsame Übersicht. null = "Partner".';


-- Ansicht der Übersicht: zusätzlich 'shared' (Reiter "Gemeinsam").
-- Eine Prüfregel (check) kann man nicht ändern, nur ersetzen.
alter table public.settings drop constraint settings_view_mode_check;
alter table public.settings add constraint settings_view_mode_check
  check (view_mode in ('month', 'year', 'shared'));
