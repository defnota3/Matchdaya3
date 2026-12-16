// Single-owner access gate. Phase 1 uses a passcode + signed cookie (works with no
// third-party setup). Supabase Auth can replace this later if more users are added.
export const AUTH_COOKIE = "mda3_session";

export async function sessionToken(): Promise<string | null> {
  const pass = process.env.DASHBOARD_PASSWORD, secret = process.env.AUTH_SECRET;
  if (!pass || !secret) return null;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`owner:${pass}`));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
