import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

// Set automatically by the Vercel ↔ Supabase integration.
const URL_ = () => process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;

export function dbConfigured() {
  return Boolean(URL_() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Server-only client using the service role key. Never import into client components. */
export function db(): SupabaseClient {
  if (!dbConfigured()) throw new Error("Database not configured: connect Supabase in Vercel → Storage");
  client ??= createClient(URL_()!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  return client;
}
