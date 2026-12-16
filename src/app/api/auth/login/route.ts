import { NextResponse } from "next/server";
import { AUTH_COOKIE, sessionToken } from "@/lib/auth";
import { checkPasscode, getSecrets, setInitialPasscode } from "@/lib/setup";

export async function POST(req: Request) {
  const form = await req.formData();
  const pass = String(form.get("password") ?? "");
  const back = (q: string) => NextResponse.redirect(new URL(`/login?${q}`, req.url), 303);
  const s = await getSecrets();
  if (!s) return back("error=nodb");
  if (!s.passcode_hash) {
    if (pass.length < 8) return back("error=short");
    if (pass !== String(form.get("confirm") ?? "")) return back("error=mismatch");
    if (!(await setInitialPasscode(pass))) return back("error=taken");
  } else if (!checkPasscode(pass, s.passcode_hash)) {
    return back("error=wrong");
  }
  const res = NextResponse.redirect(new URL("/", req.url), 303);
  res.cookies.set(AUTH_COOKIE, (await sessionToken())!, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 180 });
  return res;
}
