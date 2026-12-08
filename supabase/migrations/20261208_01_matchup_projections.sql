-- Projected against actual points per manager and game, from the starters each manager set.
-- A starter's projection is the one for that season's scoring (standard until 2025, half PPR
-- from 2026; NFL.com before 2018 has standard only). Defences carry no Sleeper id in the lineups,
-- so they are matched by team name to Sleeper's team abbreviations.
-- `projected` counts the starters with a projection. Sleeper (2018 on) lists every player, so a
-- missing one projected 0; NFL.com snapshots before 2018 only keep the top players of some weeks,
-- so there a game counts as complete only when every starter has a projection.

create or replace view public.v_matchup_projections
with (security_invoker = true) as
with def_ids as (
  select distinct player_name, sleeper_id
  from public.player_projections
  where position = 'DEF' and source = 'sleeper'
),
starters as (
  select l.season_year, l.week, l.manager_id,
         coalesce(nullif(l.sleeper_id, ''), d.sleeper_id) as sid
  from public.weekly_lineups l
  left join def_ids d on l.slot = 'DST' and d.player_name = l.player_name
  where l.is_starter
),
per_team as (
  select s.season_year, s.week, s.manager_id,
         count(*) as starters,
         count(p.sleeper_id) as projected,
         round(sum(case when se.scoring = 'half_ppr' then p.pts_half_ppr else p.pts_std end)::numeric, 2) as proj
  from starters s
  join public.seasons se on se.year = s.season_year
  left join public.player_projections p
    on p.season_year = s.season_year and p.week = s.week and p.sleeper_id = s.sid
  group by 1, 2, 3
),
sides as (
  select season_year, week, is_playoff, manager_a as manager_id, manager_b as opponent_id,
         score_a as score, score_b as opp_score from public.weekly_matchups
  union all
  select season_year, week, is_playoff, manager_b, manager_a, score_b, score_a from public.weekly_matchups
)
select g.season_year, g.week, g.is_playoff, g.manager_id, g.opponent_id,
       g.score, g.opp_score,
       a.proj, b.proj as opp_proj,
       coalesce(a.projected = a.starters or g.season_year >= 2018, false)
         and coalesce(b.projected = b.starters or g.season_year >= 2018, false)
         and a.projected > 0 and b.projected > 0 as complete
from sides g
left join per_team a on a.season_year = g.season_year and a.week = g.week and a.manager_id = g.manager_id
left join per_team b on b.season_year = g.season_year and b.week = g.week and b.manager_id = g.opponent_id;

grant select on public.v_matchup_projections to anon, authenticated;
