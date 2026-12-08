-- Playoff odds of past seasons, computed afterwards (Scrape ONLY=playoff_history): model "history"
alter table public.playoff_odds drop constraint playoff_odds_model_check;
alter table public.playoff_odds add constraint playoff_odds_model_check
  check (model = any (array['projections', 'averages', 'history']));
