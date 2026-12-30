import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const cloud =
  url && key ? createClient(url, key, { auth: { flowType: "pkce" } }) : null;
export async function sessionHeaders() {
  if (!cloud) return {};
  const {
    data: { session },
    error,
  } = await cloud.auth.getSession();
  if (error) throw error;
  return session ? { Authorization: "Bearer " + session.access_token } : {};
}
export async function enter(email, signup) {
  const redirectTo = location.origin + "/";
  const { error } = email
    ? await cloud.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectTo, shouldCreateUser: signup },
      })
    : await cloud.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
  if (error) throw error;
}
export const vault = () => cloud.storage.from("documents");
