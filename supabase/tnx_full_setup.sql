-- =============================================================================
-- TNX Room Availability — full Supabase setup (run once in SQL Editor)
-- Requires existing FMR table: public.tour_operators
-- Does NOT modify user_profiles or other FMR tables.
-- Safe to re-run: uses IF NOT EXISTS / IF EXISTS where possible.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Travel agent portal logins (links to tour_operators)
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 2) Reference data (categories, rooms, segments, rates, add-on catalog)
-- -----------------------------------------------------------------------------
create table if not exists public.tnx_room_categories (
  id text primary key,
  name text not null,
  description text not null default '',
  base_rate numeric(12, 2) not null default 0,
  created_at timestamptz not null default now()
);

alter table public.tnx_room_categories enable row level security;

create table if not exists public.tnx_rooms (
  id text primary key,
  number text not null,
  category_id text not null references public.tnx_room_categories (id) on delete restrict,
  floor integer not null default 1,
  capacity integer not null default 2,
  status text not null default 'available' check (status in ('available', 'occupied', 'maintenance')),
  created_at timestamptz not null default now()
);

create index if not exists tnx_rooms_category_idx on public.tnx_rooms (category_id);
alter table public.tnx_rooms enable row level security;

create table if not exists public.tnx_market_segments (
  id text primary key,
  code text not null,
  name text not null,
  description text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.tnx_market_segments enable row level security;

-- Optional segment on shared FMR tour_operators (TNX-managed field).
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

create table if not exists public.tnx_segment_rates (
  id text primary key,
  market_segment_id text not null references public.tnx_market_segments (id) on delete cascade,
  season text not null check (season in ('high', 'mid', 'low')),
  valid_from date not null,
  valid_to date not null,
  amount numeric(12, 2) not null,
  created_at timestamptz not null default now(),
  constraint tnx_segment_rates_dates check (valid_to >= valid_from)
);

alter table public.tnx_segment_rates enable row level security;

create table if not exists public.tnx_addons (
  id text primary key,
  name text not null,
  description text not null default '',
  price numeric(12, 2) not null,
  charge_type text not null check (charge_type in ('per_stay', 'per_night', 'per_person')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.tnx_addons enable row level security;

-- -----------------------------------------------------------------------------
-- 3) Bookings — table room_booking_avl (add-on ids stored on the row)
-- -----------------------------------------------------------------------------
create table if not exists public.room_booking_avl (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  guest_name text not null,
  guest_email text not null default '',
  nationality text,
  remark text,
  pax integer not null default 1 check (pax >= 1),
  travel_agent_id uuid references public.tour_operators (id) on delete set null,
  check_in date not null,
  check_out date not null,
  status text not null check (
    status in (
      'provisional',
      'confirmed',
      'complementary',
      'checked-in',
      'checked-out',
      'cancelled'
    )
  ),
  add_on_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint room_booking_avl_dates check (check_out > check_in),
  constraint room_booking_avl_add_on_ids_array check (jsonb_typeof(add_on_ids) = 'array')
);

-- If room_booking_avl existed from an older script without add_on_ids:
alter table public.room_booking_avl
  add column if not exists add_on_ids jsonb not null default '[]'::jsonb;

alter table public.room_booking_avl
  drop constraint if exists room_booking_avl_add_on_ids_array;

alter table public.room_booking_avl
  add constraint room_booking_avl_add_on_ids_array
  check (jsonb_typeof(add_on_ids) = 'array');

create index if not exists room_booking_avl_room_id_idx on public.room_booking_avl (room_id);
create index if not exists room_booking_avl_stay_idx on public.room_booking_avl (check_in, check_out);
create index if not exists room_booking_avl_travel_agent_idx on public.room_booking_avl (travel_agent_id);

alter table public.room_booking_avl enable row level security;

-- Remove deprecated separate add-on booking table if present
drop table if exists public.tnx_addon_bookings;

-- -----------------------------------------------------------------------------
-- 4) Activity log & admin users (optional app tables)
-- -----------------------------------------------------------------------------
create table if not exists public.tnx_activity_log (
  id text primary key,
  action text not null,
  detail text not null default '',
  actor text not null default 'system',
  created_at timestamptz not null default now()
);

alter table public.tnx_activity_log enable row level security;

create table if not exists public.tnx_admin_users (
  id text primary key,
  name text not null,
  email text not null unique,
  password_hash text not null,
  active boolean not null default true,
  full_access boolean not null default false,
  page_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.tnx_admin_users enable row level security;

-- -----------------------------------------------------------------------------
-- 5) Lock down direct client access (Next.js uses service role only)
-- -----------------------------------------------------------------------------
revoke all on table public.room_booking_avl from anon, authenticated;
revoke all on table public.tnx_room_categories from anon, authenticated;
revoke all on table public.tnx_rooms from anon, authenticated;
revoke all on table public.tnx_market_segments from anon, authenticated;
revoke all on table public.tnx_segment_rates from anon, authenticated;
revoke all on table public.tnx_addons from anon, authenticated;
revoke all on table public.tnx_activity_log from anon, authenticated;
revoke all on table public.tnx_admin_users from anon, authenticated;
revoke all on table public.tnx_travel_agent_auth from anon, authenticated;
revoke all on table public.tour_operators from anon, authenticated;

-- -----------------------------------------------------------------------------
-- 6) Default admin login (dev) — email: tnx-admin@gmail.com, password: 123456
-- -----------------------------------------------------------------------------
insert into public.tnx_admin_users (id, name, email, password_hash, active, full_access, page_ids)
values (
  'tnx-seed-admin',
  'TNX Admin',
  'tnx-admin@gmail.com',
  '$2b$12$eV0CZVRNO4vD3MO3B3TI1.WSImmKNRAQkD4YHPspMldGG4RF.c2q.',
  true,
  true,
  '[]'::jsonb
)
on conflict (email) do update set
  name = excluded.name,
  password_hash = excluded.password_hash,
  active = true,
  full_access = true;

-- Done.