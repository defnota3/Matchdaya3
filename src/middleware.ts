import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, sessionToken } from "@/lib/auth";
import { pgUrl } from "@/lib/setup";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/login") || pathname.startsWith("/api/auth") || pathname.startsWith("/api/cron")) return NextResponse.next();
  if (!pgUrl()) return NextResponse.next(); // no database yet: sample-data preview only
  let expected: string | null;
  try { expected = await sessionToken(); } catch (e) {
    return new NextResponse(`Database setup failed: ${e instanceof Error ? e.message : e}`, { status: 503 });
  }
  if (expected && req.cookies.get(AUTH_COOKIE)?.value === expected) return NextResponse.next();
  if (pathname.startsWith("/api")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { runtime: "nodejs", matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
