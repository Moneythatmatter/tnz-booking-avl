-- Optional TNX market segment on shared tour_operators (run after tnx_market_segments exists).
alter table public.tour_operators
  add column if not exists market_segment_id text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'tour_operators_market_segment_id_fkey'
  ) then
    alter table public.tour_operators
      add constraint tour_operators_market_segment_id_fkey
      foreign key (market_segment_id)
      references public.tnx_market_segments (id)
      on delete set null;
  end if;
end $$;