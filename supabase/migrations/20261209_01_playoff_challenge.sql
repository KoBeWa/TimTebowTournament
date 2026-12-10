-- Playoff-Challenge: users pick NFL players for each playoff round.
-- Reference data (teams, games, players) is written by the sync with the service role.
-- Users write only through the RPC functions below, which check login and kickoff locks.

create table public.pc_teams (
  season int not null,
  team text not null,            -- Sleeper abbreviation (LAR, not LA)
  conf text not null,
  seed int not null check (seed between 1 and 7),
  primary key (season, team)
);

create table public.pc_games (
  game_id text primary key,      -- nflverse game id
  season int not null,
  round int not null check (round between 1 and 4),
  kickoff timestamptz not null,
  home text not null,
  away text not null,
  home_score int,
  away_score int,
  final boolean not null default false
);
create index pc_games_season_round on public.pc_games (season, round);

create table public.pc_players (
  season int not null,
  player_id text not null,       -- Sleeper player id (team abbreviation for defenses)
  name text not null,
  position text not null check (position in ('QB','RB','WR','TE','K','DEF')),
  team text not null,
  primary key (season, player_id)
);

create table public.pc_entries (
  id uuid primary key default gen_random_uuid(),
  season int not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 30),
  created_at timestamptz not null default now(),
  unique (season, user_id)
);
create unique index pc_entries_name on public.pc_entries (season, lower(name));

create table public.pc_lineups (
  entry_id uuid not null references public.pc_entries (id) on delete cascade,
  round int not null check (round between 1 and 4),
  slot text not null check (slot in ('QB','RB1','RB2','WR1','WR2','TE','K','DEF')),
  player_id text not null,
  primary key (entry_id, round, slot)
);

alter table public.pc_teams enable row level security;
alter table public.pc_games enable row level security;
alter table public.pc_players enable row level security;
alter table public.pc_entries enable row level security;
alter table public.pc_lineups enable row level security;

create policy pc_teams_read on public.pc_teams for select to anon, authenticated using (true);
create policy pc_games_read on public.pc_games for select to anon, authenticated using (true);
create policy pc_players_read on public.pc_players for select to anon, authenticated using (true);
create policy pc_entries_read on public.pc_entries for select to anon, authenticated using (true);
-- Own lineup only; other lineups are revealed per player at kickoff via pc_public_lineups.
create policy pc_lineups_read_own on public.pc_lineups for select to authenticated
  using (exists (select 1 from public.pc_entries e where e.id = entry_id and e.user_id = (select auth.uid())));

revoke all on public.pc_teams, public.pc_games, public.pc_players, public.pc_entries, public.pc_lineups from anon, authenticated;
grant select on public.pc_teams, public.pc_games, public.pc_players, public.pc_entries to anon, authenticated;
grant select on public.pc_lineups to authenticated;

-- Kickoff of a team's game in a round (null: no game, e.g. bye or eliminated).
create or replace function public.pc_kickoff(p_season int, p_round int, p_team text)
returns timestamptz language sql stable set search_path = '' as $$
  select min(g.kickoff) from public.pc_games g
  where g.season = p_season and g.round = p_round and p_team in (g.home, g.away);
$$;

create or replace function public.pc_join(p_season int, p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_name text := btrim(p_name);
begin
  if auth.uid() is null then raise exception 'Bitte zuerst einloggen'; end if;
  if char_length(v_name) not between 2 and 30 then raise exception 'Der Name braucht 2 bis 30 Zeichen'; end if;
  insert into public.pc_entries (season, user_id, name) values (p_season, auth.uid(), v_name)
  on conflict (season, user_id) do update set name = excluded.name
  returning id into v_id;
  return v_id;
exception when unique_violation then
  raise exception 'Der Name ist schon vergeben';
end $$;

-- p_lineup: {"QB": "4984", "RB1": null, ...}. Replaces the round's lineup.
create or replace function public.pc_set_lineup(p_season int, p_round int, p_lineup jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_entry uuid;
  v_slot text;
  v_old text;
  v_new text;
  v_pos text;
  v_team text;
  v_kick timestamptz;
  v_seen text[] := '{}';
begin
  if auth.uid() is null then raise exception 'Bitte zuerst einloggen'; end if;
  select id into v_entry from public.pc_entries where season = p_season and user_id = auth.uid();
  if v_entry is null then raise exception 'Du nimmst an dieser Challenge noch nicht teil'; end if;
  if p_round not between 1 and 4 then raise exception 'Ungültige Runde'; end if;
  if not exists (select 1 from public.pc_games where season = p_season and round = p_round and kickoff > now()) then
    raise exception 'Diese Runde ist schon gestartet oder noch nicht angesetzt';
  end if;

  foreach v_slot in array array['QB','RB1','RB2','WR1','WR2','TE','K','DEF'] loop
    v_new := nullif(p_lineup ->> v_slot, '');
    select player_id into v_old from public.pc_lineups where entry_id = v_entry and round = p_round and slot = v_slot;

    if v_new is not null then
      if v_new = any (v_seen) then raise exception 'Ein Spieler kann nur einmal aufgestellt werden'; end if;
      v_seen := v_seen || v_new;
    end if;

    if v_old is not distinct from v_new then continue; end if;

    if v_old is not null then
      select team into v_team from public.pc_players where season = p_season and player_id = v_old;
      v_kick := public.pc_kickoff(p_season, p_round, v_team);
      if v_kick is not null and v_kick <= now() then
        raise exception 'Das Spiel von % hat schon begonnen', v_slot;
      end if;
    end if;

    if v_new is not null then
      select position, team into v_pos, v_team from public.pc_players where season = p_season and player_id = v_new;
      if v_pos is null then raise exception 'Unbekannter Spieler'; end if;
      if v_pos <> regexp_replace(v_slot, '[0-9]', '') then raise exception 'Falsche Position für %', v_slot; end if;
      v_kick := public.pc_kickoff(p_season, p_round, v_team);
      if v_kick is null then
        -- Without a game only top seeds in the first round (bye) may be picked.
        if not (p_round = 1 and exists (select 1 from public.pc_teams where season = p_season and team = v_team and seed = 1)) then
          raise exception 'Das Team dieses Spielers spielt in dieser Runde nicht';
        end if;
      elsif v_kick <= now() then
        raise exception 'Das Spiel dieses Spielers hat schon begonnen';
      end if;
    end if;
  end loop;

  delete from public.pc_lineups where entry_id = v_entry and round = p_round;
  insert into public.pc_lineups (entry_id, round, slot, player_id)
  select v_entry, p_round, s.key, s.value
  from jsonb_each_text(p_lineup) s
  where s.key in ('QB','RB1','RB2','WR1','WR2','TE','K','DEF') and nullif(s.value, '') is not null;
end $$;

-- All lineups with each player revealed once his game has kicked off
-- (players without a game in that round once the round's first game has started).
create or replace function public.pc_public_lineups(p_season int)
returns table (entry_id uuid, round int, slot text, player_id text)
language sql stable security definer set search_path = '' as $$
  select l.entry_id, l.round, l.slot, l.player_id
  from public.pc_lineups l
  join public.pc_entries e on e.id = l.entry_id and e.season = p_season
  join public.pc_players p on p.season = p_season and p.player_id = l.player_id
  where coalesce(public.pc_kickoff(p_season, l.round, p.team),
                 (select min(g.kickoff) from public.pc_games g where g.season = p_season and g.round = l.round)) <= now();
$$;

-- Carries each lineup into the next round once that round's games are known,
-- keeping only players whose team still plays. Run by the sync.
create or replace function public.pc_roll_forward(p_season int)
returns int language plpgsql security definer set search_path = '' as $$
declare v_round int; v_count int := 0; v_n int;
begin
  for v_round in 2..4 loop
    if not exists (select 1 from public.pc_games where season = p_season and round = v_round) then continue; end if;
    insert into public.pc_lineups (entry_id, round, slot, player_id)
    select l.entry_id, v_round, l.slot, l.player_id
    from public.pc_lineups l
    join public.pc_entries e on e.id = l.entry_id and e.season = p_season
    join public.pc_players p on p.season = p_season and p.player_id = l.player_id
    where l.round = v_round - 1
      and public.pc_kickoff(p_season, v_round, p.team) > now()
      and not exists (select 1 from public.pc_lineups x where x.entry_id = l.entry_id and x.round = v_round);
    get diagnostics v_n = row_count;
    v_count := v_count + v_n;
  end loop;
  return v_count;
end $$;

revoke all on function public.pc_join(int, text), public.pc_set_lineup(int, int, jsonb),
  public.pc_public_lineups(int), public.pc_roll_forward(int), public.pc_kickoff(int, int, text) from public, anon, authenticated;
grant execute on function public.pc_join(int, text), public.pc_set_lineup(int, int, jsonb) to authenticated;
grant execute on function public.pc_public_lineups(int), public.pc_kickoff(int, int, text) to anon, authenticated;
grant execute on function public.pc_roll_forward(int) to service_role;
