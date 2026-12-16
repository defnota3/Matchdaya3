import { createHmac } from "node:crypto";
import { getSecrets } from "./setup";

export const AUTH_COOKIE = "mda3_session";

/** Expected session cookie value, or null if no passcode has been set yet. */
export async function sessionToken(): Promise<string | null> {
  const s = await getSecrets();
  if (!s?.passcode_hash) return null;
  return createHmac("sha256", s.auth_secret).update(`owner:${s.passcode_hash}`).digest("hex");
}

/** True if the request carries a valid owner cookie (or no passcode can exist because there's no DB). */
export async function isOwner(): Promise<boolean> {
  const { cookies } = await import("next/headers");
  const { pgUrl } = await import("./setup");
  if (!pgUrl()) return true; // sample-data preview only
  const expected = await sessionToken();
  return Boolean(expected && (await cookies()).get(AUTH_COOKIE)?.value === expected);
}
