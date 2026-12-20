/**
 * Upsert default TNX admin into tnx_admin_users.
 * Usage: node --env-file=.env.local scripts/seed-admin.mjs
 */
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";

const EMAIL = "tnx-admin@gmail.com";
const PASSWORD = "123456";
const ID = "tnx-seed-admin";
const NAME = "TNX Admin";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const passwordHash = await bcrypt.hash(PASSWORD, 12);
const supabase = createClient(url, key, { auth: { persistSession: false } });

const { data: existing } = await supabase
  .from("tnx_admin_users")
  .select("id")
  .eq("email", EMAIL)
  .maybeSingle();

if (existing?.id) {
  const { error } = await supabase
    .from("tnx_admin_users")
    .update({
      name: NAME,
      password_hash: passwordHash,
      active: true,
      full_access: true,
      page_ids: [],
    })
    .eq("email", EMAIL);
  if (error) {
    console.error(error.message);
    process.exit(1);
  }
  console.log(`Updated admin ${EMAIL} (password reset to ${PASSWORD}).`);
} else {
  const { error } = await supabase.from("tnx_admin_users").insert({
    id: ID,
    name: NAME,
    email: EMAIL,
    password_hash: passwordHash,
    active: true,
    full_access: true,
    page_ids: [],
  });
  if (error) {
    console.error(error.message);
    process.exit(1);
  }
  console.log(`Created admin ${EMAIL} / password: ${PASSWORD}`);
}