export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="min-h-screen grid place-items-center p-6">
      <form action="/api/auth/login" method="post" className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-panel p-6">
        <div className="font-display text-2xl tracking-tight">MATCHDAY <span className="text-accent">A3</span></div>
        <p className="text-sm text-muted">Newsroom access</p>
        <input name="password" type="password" autoFocus placeholder="Passcode" className="w-full rounded-md border border-line bg-ink px-3 py-2 outline-none focus:border-accent" />
        {error && <p className="text-sm text-live">Wrong passcode.</p>}
        <button className="w-full rounded-md bg-accent py-2 font-semibold text-ink">Enter</button>
      </form>
    </main>
  );
}
