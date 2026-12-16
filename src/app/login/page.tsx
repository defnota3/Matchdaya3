import { getSecrets } from "@/lib/setup";

export const dynamic = "force-dynamic";

const ERR: Record<string, string> = {
  wrong: "Wrong passcode.", short: "Use at least 8 characters.", mismatch: "The two passcodes don't match.",
  taken: "A passcode was already set.", nodb: "No database connected yet.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const s = await getSecrets().catch(() => null);
  const firstRun = s && !s.passcode_hash;
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <form action="/api/auth/login" method="post" className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-panel p-6">
        <div className="font-display text-2xl tracking-tight">MATCHDAY <span className="text-accent">A3</span></div>
        <p className="text-sm text-muted">{firstRun ? "Welcome. Choose a passcode to lock your newsroom. You'll use it on your iPhone and MacBook." : "Newsroom access"}</p>
        <input name="password" type="password" autoFocus autoComplete={firstRun ? "new-password" : "current-password"} placeholder={firstRun ? "New passcode (8+ characters)" : "Passcode"} className="w-full rounded-md border border-line bg-ink px-3 py-2 outline-none focus:border-accent" />
        {firstRun && <input name="confirm" type="password" autoComplete="new-password" placeholder="Repeat passcode" className="w-full rounded-md border border-line bg-ink px-3 py-2 outline-none focus:border-accent" />}
        {error && <p className="text-sm text-live">{ERR[error] ?? "Something went wrong."}</p>}
        <button className="w-full rounded-md bg-accent py-2 font-semibold text-ink">{firstRun ? "Set passcode & enter" : "Enter"}</button>
      </form>
    </main>
  );
}
