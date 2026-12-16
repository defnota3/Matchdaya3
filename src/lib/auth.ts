import { createHmac } from "node:crypto";
import { getSecrets } from "./setup";

export const AUTH_COOKIE = "mda3_session";

/** Expected session cookie value, or null if no passcode has been set yet. */
export async function sessionToken(): Promise<string | null> {
  const s = await getSecrets();
  if (!s?.passcode_hash) return null;
  return createHmac("sha256", s.auth_secret).update(`owner:${s.passcode_hash}`).digest("hex");
}
