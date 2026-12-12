import Link from "next/link";
import { signUp } from "../actions/auth";
import { ErrorBanner, button, input } from "../ui";

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const next = typeof sp.next === "string" ? sp.next : "/";
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-12">
      <h1 className="mb-2 text-3xl font-black">Join the ledger</h1>
      <p className="mb-6 text-white/60">Make calls. Get scored. Find out if you actually beat the odds.</p>
      <ErrorBanner error={error} />
      <form action={signUp} className="space-y-3">
        <input type="hidden" name="next" value={next} />
        <input className={input} name="displayName" placeholder="Display name" required minLength={2} maxLength={32} />
        <input className={input} name="email" type="email" placeholder="Email" required autoComplete="email" />
        <input className={input} name="password" type="password" placeholder="Password (8+ characters)" required minLength={8} autoComplete="new-password" />
        <button className={`${button} w-full`}>Create account</button>
      </form>
      <p className="mt-4 text-sm text-white/60">Have an account? <Link className="text-[#F40000] underline" href={`/signin?next=${encodeURIComponent(next)}`}>Sign in</Link></p>
    </main>
  );
}
