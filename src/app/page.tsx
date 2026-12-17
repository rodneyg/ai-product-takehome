import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { listQuestions } from "@/lib/queries";
import { questionStatus, type QuestionStatus } from "@/lib/scoring";
import { CATEGORIES } from "@/lib/validate";
import { fmtDate, pct } from "./ui";

const STATUSES: (QuestionStatus | "all")[] = ["open", "closed", "resolved", "all"];

function chip(active: boolean) {
  return `border px-3 py-1 text-xs ${active ? "border-[#F40000] bg-[#F40000] text-white" : "border-white/20 text-white/70 hover:border-white"}`;
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const cat = typeof sp.cat === "string" ? sp.cat : "";
  const status = typeof sp.status === "string" && (STATUSES as string[]).includes(sp.status) ? sp.status : "open";
  const [user, all] = await Promise.all([getCurrentUser(), listQuestions()]);
  const now = new Date();
  const rows = all
    .map((q) => ({ ...q, status: questionStatus(q, now) }))
    .filter((q) => (status === "all" ? true : q.status === status) && (!cat || q.category === cat))
    .sort((a, b) => {
      if (status === "open") return new Date(a.closes_at).getTime() - new Date(b.closes_at).getTime();
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  const href = (c: string, s: string) => `/?${new URLSearchParams({ ...(c ? { cat: c } : {}), status: s }).toString()}`;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <section className="mb-10">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#F40000]">Beat The Odds</p>
        <h1 className="text-4xl font-black leading-tight sm:text-5xl">
          Everyone has takes on the near future.<br /><span className="text-[#F40000]">Who is actually right?</span>
        </h1>
        <p className="mt-4 max-w-2xl text-white/70">
          On the show we make calls every week about AI, agents, startups, markets and sports business. Nobody keeps score. Call It does:
          put a probability on a question, and when it resolves you get a Brier score against the crowd. Beat the crowd, you beat the odds.
        </p>
        {!user && (
          <div className="mt-6 flex gap-3">
            <Link href="/signup" className="bg-[#F40000] px-4 py-2 font-semibold">Start making calls</Link>
            <Link href="/signin" className="border border-white/30 px-4 py-2">Sign in</Link>
          </div>
        )}
      </section>

      <div className="mb-3 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link key={s} href={href(cat, s)} className={chip(status === s)}>{s[0].toUpperCase() + s.slice(1)}</Link>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href={href("", status)} className={chip(!cat)}>All topics</Link>
        {CATEGORIES.map((c) => (
          <Link key={c} href={href(c, status)} className={chip(cat === c)}>{c}</Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="border border-dashed border-white/20 p-8 text-center text-white/60">
          Nothing here yet. {user ? <Link href="/q/new" className="text-[#F40000] underline">Ask the first question.</Link> : <Link href="/signup" className="text-[#F40000] underline">Sign up and ask the first one.</Link>}
        </div>
      ) : (
        <ul className="divide-y divide-white/10 border-y border-white/10">
          {rows.map((q) => (
            <li key={q.id}>
              <Link href={`/q/${q.id}`} className="flex items-center gap-4 py-4 hover:bg-white/5">
                <div className="w-16 shrink-0 text-center">
                  <div className="text-2xl font-black">{q.crowd === null ? "–" : pct(q.crowd)}</div>
                  <div className="text-[10px] uppercase text-white/40">crowd</div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{q.title}</div>
                  <div className="mt-1 text-xs text-white/50">
                    {q.category} · {q.calls} {q.calls === 1 ? "call" : "calls"} · {q.status === "resolved" ? (
                      <span className={q.outcome ? "text-green-400" : "text-[#F40000]"}>Resolved {q.outcome ? "YES" : "NO"}</span>
                    ) : q.status === "closed" ? "Closed, awaiting resolution" : `Closes ${fmtDate(q.closes_at)}`}
                    {q.author ? ` · asked by ${q.author}` : " · starter question"}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
