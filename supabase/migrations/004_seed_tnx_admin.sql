-- Default TNX admin (dev). Password: 123456 (bcrypt cost 12).
-- Safe to re-run: upserts by email and resets password hash.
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