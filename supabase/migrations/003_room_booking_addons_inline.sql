-- If you already ran an older 002 that created `tnx_addon_bookings`, run this patch.

alter table public.room_booking_avl
  add column if not exists add_on_ids jsonb not null default '[]'::jsonb;

alter table public.room_booking_avl
  drop constraint if exists room_booking_avl_add_on_ids_array;

alter table public.room_booking_avl
  add constraint room_booking_avl_add_on_ids_array
  check (jsonb_typeof(add_on_ids) = 'array');

drop table if exists public.tnx_addon_bookings;