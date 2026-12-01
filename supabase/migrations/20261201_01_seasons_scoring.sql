alter table public.seasons add column if not exists scoring text not null default 'std'
  check (scoring in ('std', 'half_ppr', 'ppr'));
comment on column public.seasons.scoring is 'Scoring of that season: std (no points per reception) through 2025, half_ppr from 2026. Pick the matching player_projections column (pts_std / pts_half_ppr / pts_ppr).';
update public.seasons set scoring = case when year >= 2026 then 'half_ppr' else 'std' end;
