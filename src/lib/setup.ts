import "server-only";
import postgres from "postgres";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { SCHEMA_SQL } from "./schema";
import { envAny } from "./db";

// Everything the owner would otherwise configure by hand happens here, once:
// tables, secrets, and the 10-minute ingestion schedule (Supabase pg_cron + pg_net).

export type Secrets = { cron_secret: string; auth_secret: string; passcode_hash: string | null };

export function pgUrl() {
  return envAny(["POSTGRES_URL_NON_POOLING", "POSTGRES_URL", "DATABASE_URL"]) || null;
}

function appUrl() {
  const host = process.env.APP_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!host) return null;
  return host.startsWith("http") ? host : `https://${host}`;
}

let sqlClient: ReturnType<typeof postgres> | null = null;
function sql() {
  const url = pgUrl();
  if (!url) throw new Error("No database connected");
  sqlClient ??= postgres(url, { max: 1, prepare: false, idle_timeout: 20, ssl: url.includes("localhost") ? false : "require" });
  return sqlClient;
}

let ready: Promise<Secrets> | null = null;
let cached: { s: Secrets; at: number } | null = null;

export function ensureSetup(): Promise<Secrets> {
  ready ??= (async () => {
    const db = sql();
    // Several parts of the app may start at once: serialise setup with a lock.
    await db.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(7313)`;
      await tx.unsafe(SCHEMA_SQL);
    });
    await db`insert into app_secrets (id, cron_secret, auth_secret) values (1, ${randomBytes(32).toString("hex")}, ${randomBytes(32).toString("hex")}) on conflict (id) do nothing`;
    const [s] = await db<Secrets[]>`select cron_secret, auth_secret, passcode_hash from app_secrets where id = 1`;
    await scheduleIngest(s.cron_secret);
    cached = { s, at: Date.now() };
    return s;
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

/** Schedules the 10-minute ingestion inside Supabase. Safe to call repeatedly. */
async function scheduleIngest(cronSecret: string) {
  const url = appUrl();
  if (!url) return; // local dev: no public URL to call
  const db = sql();
  try {
    await db.unsafe("create extension if not exists pg_cron; create extension if not exists pg_net;");
    const cmd = `select net.http_get(url := '${url}/api/cron/ingest', headers := jsonb_build_object('Authorization', 'Bearer ${cronSecret}'), timeout_milliseconds := 60000)`;
    await db`select cron.schedule('matchday-ingest', '*/10 * * * *', ${cmd})`;
    await db`insert into settings (key, value) values ('scheduler', ${db.json({ ok: true, url, every: "10 minutes" })}) on conflict (key) do update set value = excluded.value`;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db`insert into settings (key, value) values ('scheduler', ${db.json({ ok: false, error: msg })}) on conflict (key) do update set value = excluded.value`;
  }
}

/** Secrets, cached for 60s so the login check doesn't hit the database every request. */
export async function getSecrets(): Promise<Secrets | null> {
  if (!pgUrl()) return null;
  // Never trust a cached "no passcode yet": it may have just been set in another worker.
  if (cached && cached.s.passcode_hash && Date.now() - cached.at < 60_000) return cached.s;
  const s = await ensureSetup();
  const [fresh] = await sql()<Secrets[]>`select cron_secret, auth_secret, passcode_hash from app_secrets where id = 1`;
  cached = { s: fresh ?? s, at: Date.now() };
  return cached.s;
}

export function hashPasscode(p: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(p, salt, 32).toString("hex")}`;
}
export function checkPasscode(p: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const a = scryptSync(p, salt, 32), b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Sets the passcode only if none exists yet (first visit claims the newsroom). */
export async function setInitialPasscode(p: string): Promise<boolean> {
  await ensureSetup();
  const rows = await sql()`update app_secrets set passcode_hash = ${hashPasscode(p)} where id = 1 and passcode_hash is null returning id`;
  cached = null;
  return rows.length === 1;
}
