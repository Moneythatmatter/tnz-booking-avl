-- Portal credentials for rows in existing `tour_operators` (read-only from this app).
-- Run once in the Supabase SQL editor for project rcciaasdxuytkbrzzsbp.

create table if not exists public.tnx_travel_agent_auth (
  tour_operator_id uuid primary key references public.tour_operators (id) on delete cascade,
  login_id text not null unique,
  password_hash text not null,
  role text not null default 'agent' check (role = 'agent'),
  market_segment_id text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tnx_travel_agent_auth_login_id_idx
  on public.tnx_travel_agent_auth (login_id);

alter table public.tnx_travel_agent_auth enable row level security;

-- No RLS policies: anon/authenticated cannot read or write.
-- Server uses the service role key only in Route Handlers (bypasses RLS).

create or replace function public.tnx_travel_agent_auth_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tnx_travel_agent_auth_updated_at on public.tnx_travel_agent_auth;

create trigger tnx_travel_agent_auth_updated_at
  before update on public.tnx_travel_agent_auth
  for each row
  execute function public.tnx_travel_agent_auth_set_updated_at();