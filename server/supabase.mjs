import { createClient } from "@supabase/supabase-js";
import { sql } from "./db.mjs";

let client;
export async function accountFor(token) {
  if (!token) return null;
  client ??= createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    },
  );
  const {
    data: { user },
    error,
  } = await client.auth.getUser(token);
  if (error || !user?.email_confirmed_at || !user.email || user.is_anonymous)
    return null;
  // Bind imported profiles only after Supabase has verified the mailbox.
  const email = user.email.toLowerCase();
  return sql(`INSERT INTO users(email,auth_id,data,expires) VALUES(?,?,'{}',?)
    ON CONFLICT(email) DO UPDATE SET auth_id=excluded.auth_id,expires=excluded.expires
    WHERE users.auth_id IS NULL OR users.auth_id=excluded.auth_id
    RETURNING email,data,auth_id`).get(email, user.id, Date.now() + 604800000);
}
