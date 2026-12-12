import Link from "next/link";
import { signIn } from "../actions/auth";
import { ErrorBanner, button, input } from "../ui";

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const next = typeof sp.next === "string" ? sp.next : "/";
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-12">
      <h1 className="mb-6 text-3xl font-black">Sign in</h1>
      <ErrorBanner error={error} />
      <form action={signIn} className="space-y-3">
        <input type="hidden" name="next" value={next} />
        <input className={input} name="email" type="email" placeholder="Email" required autoComplete="email" />
        <input className={input} name="password" type="password" placeholder="Password" required autoComplete="current-password" />
        <button className={`${button} w-full`}>Sign in</button>
      </form>
      <p className="mt-4 text-sm text-white/60">New here? <Link className="text-[#F40000] underline" href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></p>
    </main>
  );
}
