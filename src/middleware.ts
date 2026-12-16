import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, sessionToken } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/login") || pathname.startsWith("/api/auth") || pathname.startsWith("/api/cron")) return NextResponse.next();
  const expected = await sessionToken();
  if (!expected) {
    // Fail closed in production if auth isn't configured
    if (process.env.NODE_ENV === "production") return new NextResponse("Set DASHBOARD_PASSWORD and AUTH_SECRET", { status: 503 });
    return NextResponse.next();
  }
  if (req.cookies.get(AUTH_COOKIE)?.value === expected) return NextResponse.next();
  if (pathname.startsWith("/api")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { runtime: "nodejs", matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
