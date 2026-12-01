alter table public.player_projections add column if not exists source text not null default 'sleeper'
  check (source in ('sleeper', 'nfl.com'));
comment on column public.player_projections.source is 'sleeper: Sleeper projections (2018 on, all three scorings). nfl.com: NFL.com weekly projections 2015-2017 from Wayback Machine snapshots, standard scoring only (pts_std); sleeper_id is nfl:<NFL.com id> where no Sleeper player matched.';
