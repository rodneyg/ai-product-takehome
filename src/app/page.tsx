import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  const user = await getCurrentUser();
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="text-4xl font-black">Everyone has takes. <span className="text-[#F40000]">Who is actually right?</span></h1>
      <p className="mt-3 text-white/70">{user ? `Signed in as ${user.display_name}.` : <Link href="/signup" className="underline">Create an account to start making calls.</Link>}</p>
    </main>
  );
}
