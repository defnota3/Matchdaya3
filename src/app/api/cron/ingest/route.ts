import { NextResponse } from "next/server";
import { dbConfigured } from "@/lib/db";
import { runIngest } from "@/lib/ingest";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

// Called by Vercel Cron and by the GitHub Actions schedule (every 15 min).
// Both send `Authorization: Bearer <CRON_SECRET>`.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!dbConfigured()) return NextResponse.json({ error: "database not configured" }, { status: 503 });
  try {
    const report = await runIngest();
    return NextResponse.json({ ok: true, ...report });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
