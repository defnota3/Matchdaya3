import { NextResponse } from "next/server";
import { isOwner } from "@/lib/auth";
import { runIngest } from "@/lib/ingest";
import { refreshScores, scoresConfigured } from "@/lib/scores";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

// "Fetch news now" button — owner only.
export async function POST() {
  if (!(await isOwner())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const report = await runIngest();
    if (scoresConfigured()) await refreshScores().catch(() => {});
    return NextResponse.json({ ok: true, ...report });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
