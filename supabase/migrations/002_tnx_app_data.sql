-- TNX room availability app tables (separate from FMR `tour_operators` / `user_profiles`).
-- Run in Supabase SQL editor. Server access only via service role (RLS on, no client policies).

-- Bookings (requested name: room-booking-avl → physical table `room_booking_avl`)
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
  -- Selected add-ons from `tnx_addons` (ids only, no separate booking table)
  add_on_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint room_booking_avl_dates check (check_out > check_in),
  constraint room_booking_avl_add_on_ids_array check (jsonb_typeof(add_on_ids) = 'array')
);

create index if not exists room_booking_avl_room_id_idx on public.room_booking_avl (room_id);
create index if not exists room_booking_avl_stay_idx on public.room_booking_avl (check_in, check_out);
create index if not exists room_booking_avl_travel_agent_idx on public.room_booking_avl (travel_agent_id);

alter table public.room_booking_avl enable row level security;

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

-- Revoke direct API access from anon/authenticated (service role bypasses RLS).
revoke all on table public.room_booking_avl from anon, authenticated;
revoke all on table public.tnx_room_categories from anon, authenticated;
revoke all on table public.tnx_rooms from anon, authenticated;
revoke all on table public.tnx_market_segments from anon, authenticated;
revoke all on table public.tnx_segment_rates from anon, authenticated;
revoke all on table public.tnx_addons from anon, authenticated;
revoke all on table public.tnx_activity_log from anon, authenticated;
revoke all on table public.tnx_admin_users from anon, authenticated;
revoke all on table public.tnx_travel_agent_auth from anon, authenticated;

-- `tour_operators` is owned by the other app — do not grant broad access here.
revoke all on table public.tour_operators from anon, authenticated;