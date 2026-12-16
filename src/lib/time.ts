export const PT = "America/Los_Angeles";

export function fmtPT(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" }) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-US", { timeZone: PT, ...opts }).format(new Date(iso)) + " PT";
}

export function ago(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return "never";
  const m = Math.round((now - Date.parse(iso)) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

/** Start of the "overnight" window: 10pm PT the previous evening (or today if it's after 10pm). */
export function overnightStart(now = new Date()): Date {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: PT, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now).map((p) => [p.type, p.value]));
  const hourPT = Number(parts.hour);
  const hoursBack = hourPT >= 22 ? hourPT - 22 : hourPT + 2;
  const d = new Date(now.getTime() - hoursBack * 3600e3);
  d.setUTCMinutes(0, 0, 0);
  return d;
}
