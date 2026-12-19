-- =====================================================================
-- Migration 8: Zugang fürs Widget (Phase 7, Anforderung A7)
-- ---------------------------------------------------------------------
-- Das Widget (Scriptable auf dem iPhone) soll deine Gym-Tage zeigen, ohne
-- sich mit deinem Passwort anzumelden. Lösung: ein geheimer Widget-Code.
--
-- Ablauf:
--   1. In der App (angemeldet) tippst du auf "Code erstellen". Die
--      Datenbank erzeugt einen langen Zufalls-Code und zeigt ihn EINMAL.
--   2. Du gibst den Code einmal im Widget-Skript ein. Es speichert ihn im
--      Schlüsselbund (Keychain) des iPhones.
--   3. Das Widget ruft widget_data(code, jahr) auf und bekommt NUR:
--      die Kästchen-Farbe und die Daten deiner Gym-Tage dieses Jahres.
--      Keine Gewichte, keine Übungen, kein Schreiben.
--
-- Sicherheit:
--   • Gespeichert wird nur der HASH des Codes (sha256). Ein Hash ist wie
--     ein Fingerabdruck: aus dem Code kann man ihn berechnen, aber aus dem
--     Hash nie den Code zurückgewinnen. Selbst wer die Tabelle lesen
--     könnte, kennt damit den Code nicht.
--   • Der Code besteht aus zwei Zufalls-UUIDs = 244 Zufalls-Bits.
--     Durchprobieren ist praktisch unmöglich.
--   • Pro Person höchstens EIN Code. "Neuen Code erstellen" ersetzt den
--     alten – das alte Widget bekommt dann sofort nichts mehr.
--   • Die Tabelle liegt im Schema "private" (nicht über die API
--     erreichbar). Zugriff nur über die Funktionen unten.
--   • widget_data darf auch "anon" aufrufen (das Widget ist nicht
--     angemeldet). Supabase-Advisor warnt deshalb – bewusst akzeptiert:
--     ohne gültigen Code kommt nur null zurück.
--
-- SQL-Bausteine:
--   gen_random_uuid()      Zufalls-UUID (eingebaut, keine Erweiterung nötig)
--   sha256(bytea)          Hash-Funktion (eingebaut seit Postgres 11)
--   convert_to(text, 'UTF8') Text → Bytes (sha256 braucht Bytes)
--   encode(…, 'hex')       Bytes → lesbarer Text aus 0–9 und a–f
-- =====================================================================


-- ---------------------------------------------------------------------
-- Tabelle: ein Code-Hash pro Person
-- ---------------------------------------------------------------------
create table private.widget_tokens (
  user_id     uuid        primary key
                          references auth.users (id) on delete cascade,
  token_hash  text        not null unique,       -- unique = schnelle Suche (Index)
  created_at  timestamptz not null default now()
);

comment on table private.widget_tokens is
  'A7: Hash des geheimen Widget-Codes (sha256, hex). Nie den Code selbst speichern.';

-- Regel des Projekts: jede Tabelle mit RLS, und niemand außer den
-- Funktionen (security definer) kommt heran.
alter table private.widget_tokens enable row level security;
revoke all on private.widget_tokens from anon, authenticated;


-- Hilfsfunktion: Hash eines Codes
create function private.widget_hash(p_token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
$$;


-- ---------------------------------------------------------------------
-- Code erstellen (ersetzt einen vorhandenen). Nur angemeldet.
-- Gibt den Code zurück – das ist das EINZIGE Mal, dass es ihn gibt.
-- ---------------------------------------------------------------------
create function public.create_widget_token()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me    uuid := auth.uid();
  v_token text;
begin
  if v_me is null then
    raise exception 'Nicht angemeldet';
  end if;

  -- "gym_" + 64 Zeichen (zwei UUIDs ohne Bindestriche)
  v_token := 'gym_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  insert into private.widget_tokens (user_id, token_hash)
  values (v_me, private.widget_hash(v_token))
  on conflict (user_id) do update
    set token_hash = excluded.token_hash,
        created_at = now();

  return v_token;
end;
$$;


-- ---------------------------------------------------------------------
-- Code löschen (Widget bekommt danach nichts mehr). Nur angemeldet.
-- ---------------------------------------------------------------------
create function public.delete_widget_token()
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  delete from private.widget_tokens where user_id = (select auth.uid());
$$;


-- ---------------------------------------------------------------------
-- Seit wann gibt es meinen Code? (null = kein Code). Nur angemeldet.
-- Für die Anzeige "Code aktiv seit …" in der App.
-- ---------------------------------------------------------------------
create function public.widget_token_created_at()
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select created_at from private.widget_tokens where user_id = (select auth.uid());
$$;


-- ---------------------------------------------------------------------
-- Daten fürs Widget. Darf auch ohne Anmeldung (anon) aufgerufen werden.
-- Falscher Code → null. Richtiger Code → z. B.
--   {"color": "blue", "days": ["2026-11-02", "2026-11-05", …]}
-- Nur Daten des gewünschten Jahres; jeder Tag nur einmal (distinct).
-- ---------------------------------------------------------------------
create function public.widget_data(p_token text, p_year integer)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'color', coalesce((select s.box_color from public.settings s where s.user_id = t.user_id), 'blue'),
    'days', coalesce((
      select json_agg(d.date order by d.date)
      from (select distinct w.date
            from public.workouts w
            where w.user_id = t.user_id
              and w.date >= make_date(p_year, 1, 1)
              and w.date <  make_date(p_year + 1, 1, 1)) d
    ), '[]'::json)
  )
  from private.widget_tokens t
  where t.token_hash = private.widget_hash(p_token)
    and p_year between 2000 and 2100;
$$;


-- ---------------------------------------------------------------------
-- Rechte. Supabase gibt neue Funktionen automatisch allen Rollen frei –
-- erst alles zurücknehmen, dann gezielt erlauben.
-- ---------------------------------------------------------------------
revoke execute on function private.widget_hash(text)              from public, anon, authenticated;
revoke execute on function public.create_widget_token()           from public, anon, authenticated;
revoke execute on function public.delete_widget_token()           from public, anon, authenticated;
revoke execute on function public.widget_token_created_at()       from public, anon, authenticated;
revoke execute on function public.widget_data(text, integer)      from public, anon, authenticated;

grant execute on function public.create_widget_token()            to authenticated;
grant execute on function public.delete_widget_token()            to authenticated;
grant execute on function public.widget_token_created_at()        to authenticated;
grant execute on function public.widget_data(text, integer)       to anon, authenticated;
