import { readFileSync } from "node:fs";

// Trust Supabase's public CA only for its hosted Postgres connections.
// https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt
export function postgresTLS(connectionString) {
  const url = new URL(connectionString);
  if (["ssl", "sslmode", "sslcert", "sslkey", "sslrootcert"].some(key => url.searchParams.has(key)))
    throw Error("Remove SSL query options from NESVIST_PG_URL. NESVIST sets TLS verification.");
  const ssl = { rejectUnauthorized: true };
  if (url.hostname.endsWith(".supabase.com") || url.hostname.endsWith(".supabase.co"))
    ssl.ca = readFileSync(new URL("./supabase-ca.crt", import.meta.url), "utf8");
  return ssl;
}
