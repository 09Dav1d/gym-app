-- =====================================================================
-- Migration 9: Trainings-Erinnerung (Phase 8, Anforderung A8)
-- ---------------------------------------------------------------------
-- Die Erinnerung kommt als Mitteilung von Scriptable – also vom selben
-- Skript wie das Widget. Bei jedem Neuladen plant das Widget die
-- Mitteilungen für die nächsten 14 Tage neu. Dafür braucht es:
--   • die Uhrzeit aus den Einstellungen (settings.reminder_time,
--     gibt es schon seit Migration 1; leer = Erinnerung aus),
--   • Name + Wochentage deiner Plan-Tage ("Heute ist Push dran."),
--   • deine Gym-Tage (liefert schon widget_data): Hast du heute schon
--     trainiert, fällt die Erinnerung weg.
--
-- Neue Funktion widget_reminders(code) – wie widget_data aus Migration 8:
--   • darf ohne Anmeldung (anon) aufgerufen werden, braucht aber den
--     geheimen Widget-Code; falscher Code → null,
--   • liefert NUR Uhrzeit, Plan-Tag-Namen und Wochentage. Keine Übungen,
--     keine Gewichte, kein Schreiben.
--
-- Beispiel-Antwort:
--   {"time": "17:30",
--    "plan": [{"name": "Push", "weekdays": [1, 4]},
--             {"name": "Pull", "weekdays": [2, 5]}]}
--
-- Neue SQL-Bausteine:
--   to_char(zeit, 'HH24:MI')  Uhrzeit als Text "17:30" (24-Stunden-Format)
--   cardinality(liste)        Anzahl Elemente einer Liste (Array)
--   left join                 verbindet zwei Tabellen; findet sich rechts
--                             nichts (noch keine Einstellungen), bleiben
--                             deren Spalten einfach leer (null)
-- =====================================================================


comment on column public.settings.reminder_time is
  'A8: Uhrzeit der Gym-Erinnerung an Plan-Tagen (Ortszeit des iPhones). null = Erinnerung aus.';


create function public.widget_reminders(p_token text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'time', to_char(s.reminder_time, 'HH24:MI'),
    'plan', coalesce((
      select json_agg(json_build_object('name', d.name, 'weekdays', d.weekdays)
                      order by d.position, d.name)
      from public.plan_days d
      where d.user_id = t.user_id
        and cardinality(d.weekdays) > 0          -- Tage ohne Wochentag: keine Erinnerung
    ), '[]'::json)
  )
  from private.widget_tokens t
  left join public.settings s on s.user_id = t.user_id
  where t.token_hash = private.widget_hash(p_token);
$$;


-- Rechte: erst allen wegnehmen, dann gezielt erlauben (wie Migration 8)
revoke execute on function public.widget_reminders(text) from public, anon, authenticated;
grant  execute on function public.widget_reminders(text) to anon, authenticated;
