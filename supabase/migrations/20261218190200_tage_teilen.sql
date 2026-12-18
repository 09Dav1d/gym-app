-- =====================================================================
-- Migration 3: Gym-Tage teilen (gemeinsamer Überblick, Anforderung A10)
-- ---------------------------------------------------------------------
-- Regeln (vom Nutzer entschieden):
--   • Geteilt werden NUR Gym-Tage (Datum) – nie Gewichte, Übungen, Plan.
--   • Sichtbar nur, wenn BEIDE freigegeben haben (gegenseitig).
--   • Jede Person kann ihre Freigabe jederzeit zurücknehmen.
--   • Die Partner-Person wird per E-Mail-Adresse gewählt; niemand sieht
--     eine Liste aller Konten.
--
-- Eine Zeile (owner_id → viewer_id) heißt: "owner zeigt viewer seine Tage".
-- Aktiv ist das Teilen erst, wenn es auch die Gegenrichtung gibt.
-- =====================================================================

create table public.day_shares (
  owner_id    uuid        not null default auth.uid()
                          references auth.users (id) on delete cascade,
  viewer_id   uuid        not null
                          references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (owner_id, viewer_id),
  constraint day_shares_not_self check (owner_id <> viewer_id)
);

create index day_shares_viewer_id_idx on public.day_shares (viewer_id);

alter table public.day_shares enable row level security;

revoke all on public.day_shares from anon, authenticated;
-- Lesen + Löschen (= Freigabe zurücknehmen) direkt erlaubt.
-- Anlegen NUR über die Funktion share_gym_days(), weil dafür die
-- E-Mail-Adresse in eine Konto-ID übersetzt werden muss.
grant select, delete on public.day_shares to authenticated;

create policy "Eigene Freigaben lesen" on public.day_shares
  for select to authenticated
  using ( owner_id = (select auth.uid()) );

create policy "Eigene Freigaben zurücknehmen" on public.day_shares
  for delete to authenticated
  using ( owner_id = (select auth.uid()) );


-- ---------------------------------------------------------------------
-- Funktionen
-- ---------------------------------------------------------------------
-- "security definer" = die Funktion läuft mit den Rechten ihres Erstellers
-- und darf deshalb Dinge, die die aufrufende Person selbst nicht darf
-- (z. B. in auth.users nach einer E-Mail suchen). Genau deshalb geben
-- diese Funktionen nur das absolut Nötigste zurück.
-- search_path = '' + voll ausgeschriebene Namen (public.…, auth.…)
-- verhindern, dass jemand die Funktion auf eigene Objekte umlenkt.


-- Freigabe anlegen: "Ich zeige der Person mit dieser E-Mail meine Gym-Tage."
-- Gibt true zurück, wenn es das Konto gibt, sonst false.
create function public.share_gym_days(partner_email text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me      uuid := auth.uid();
  v_partner uuid;
begin
  if v_me is null then
    raise exception 'Nicht angemeldet';
  end if;

  select u.id into v_partner
  from auth.users u
  where lower(u.email) = lower(trim(partner_email));

  if v_partner is null or v_partner = v_me then
    return false;
  end if;

  insert into public.day_shares (owner_id, viewer_id)
  values (v_me, v_partner)
  on conflict do nothing;      -- schon freigegeben → nichts tun

  return true;
end;
$$;


-- Meine Freigaben anzeigen: an wen (E-Mail) und ob die Gegenseite auch
-- freigegeben hat (mutual = gemeinsame Ansicht ist aktiv).
-- Zeigt nur E-Mails von Personen, die ICH selbst eingetragen habe.
create function public.my_day_shares()
returns table (partner_email text, mutual boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select u.email::text,
         exists (select 1 from public.day_shares r
                 where r.owner_id = s.viewer_id
                   and r.viewer_id = s.owner_id)
  from public.day_shares s
  join auth.users u on u.id = s.viewer_id
  where s.owner_id = (select auth.uid());
$$;


-- Gym-Tage der Partner-Person im Zeitraum – NUR bei gegenseitiger Freigabe.
-- Gibt ausschließlich Datumswerte zurück.
create function public.shared_gym_days(p_from date, p_to date)
returns table (day date)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct w.date
  from public.workouts w
  where w.date between p_from and p_to
    and w.user_id in (
      -- Personen, die MIR ihre Tage zeigen …
      select s.owner_id
      from public.day_shares s
      where s.viewer_id = (select auth.uid())
        -- … und denen ICH meine Tage ebenfalls zeige (gegenseitig)
        and exists (select 1 from public.day_shares r
                    where r.owner_id = (select auth.uid())
                      and r.viewer_id = s.owner_id)
    )
  order by w.date;
$$;


-- Wer darf die Funktionen aufrufen? Nur angemeldete Personen.
-- Postgres erlaubt neue Funktionen standardmäßig ALLEN ("public") –
-- das nehmen wir zurück.
revoke execute on function public.share_gym_days(text)          from public, anon;
revoke execute on function public.my_day_shares()               from public, anon;
revoke execute on function public.shared_gym_days(date, date)   from public, anon;

grant execute on function public.share_gym_days(text)           to authenticated;
grant execute on function public.my_day_shares()                to authenticated;
grant execute on function public.shared_gym_days(date, date)    to authenticated;

-- Die interne Trigger-Funktion aus Migration 1 ebenfalls absichern
revoke execute on function private.set_updated_at() from public, anon, authenticated;
