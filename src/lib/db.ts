import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Names set by the Vercel ↔ Supabase integration vary by version; accept them all.
const URL_NAMES = ["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"];
const KEY_NAMES = ["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_KEY"];
// Also match prefixed names, e.g. STORAGE_SUPABASE_URL when a connection name was set.
export const envAny = (names: string[]) =>
  names.map((n) => process.env[n]).find(Boolean) ??
  Object.keys(process.env).filter((k) => names.some((n) => k.endsWith(`_${n}`))).map((k) => process.env[k]).find(Boolean);
const first = envAny;

let client: SupabaseClient | null = null;

export function dbConfigured() {
  return Boolean(first(URL_NAMES) && first(KEY_NAMES));
}

/** Which connection settings are present (names only — never values). */
export function dbDiagnostics() {
  const all = [...URL_NAMES, ...KEY_NAMES, "POSTGRES_URL", "POSTGRES_URL_NON_POOLING"];
  const found = all.filter((n) => process.env[n]);
  const supabaseLike = Object.keys(process.env).filter((n) => /SUPABASE|POSTGRES/.test(n) && !all.includes(n));
  return { found, missingUrl: !first(URL_NAMES), missingKey: !first(KEY_NAMES), otherNames: supabaseLike };
}

/** Server-only client using the service role key. Never import into client components. */
export function db(): SupabaseClient {
  if (!dbConfigured()) throw new Error("Database not configured: connect Supabase in Vercel → Storage, then Redeploy");
  client ??= createClient(first(URL_NAMES)!, first(KEY_NAMES)!, { auth: { persistSession: false } });
  return client;
}
