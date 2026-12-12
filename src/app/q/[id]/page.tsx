import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { callsFor, getQuestion } from "@/lib/queries";
import { brier, crowdExcluding, distribution, questionStatus } from "@/lib/scoring";
import { placeCall, resolveQuestion, withdrawCall } from "../../actions/questions";
import { ErrorBanner, button, fmtDate, ghost, input, pct } from "../../ui";

export default async function QuestionPage({ params, searchParams }: PageProps<"/q/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const [user, q] = await Promise.all([getCurrentUser(), getQuestion(id)]);
  if (!q) notFound();
  const calls = await callsFor(q.id);
  const status = questionStatus(q);
  const mine = user ? calls.find((c) => c.user_id === user.id) : undefined;
  const probs = calls.map((c) => c.probability);
  const bins = distribution(probs);
  const maxBin = Math.max(1, ...bins);
  const isAuthor = !!user && q.author_id === user.id;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <Link href="/" className="text-sm text-white/50 hover:text-white">← All questions</Link>
      <p className="mt-4 text-xs uppercase tracking-widest text-[#F40000]">{q.category}</p>
      <h1 className="mt-1 text-3xl font-black">{q.title}</h1>
      {q.details && <p className="mt-3 whitespace-pre-wrap text-white/70">{q.details}</p>}
      <p className="mt-3 text-sm text-white/50">
        {q.author ? `Asked by ${q.author}` : "Starter question"} ·{" "}
        {status === "resolved" ? (
          <span className={q.outcome ? "font-semibold text-green-400" : "font-semibold text-[#F40000]"}>Resolved {q.outcome ? "YES" : "NO"} on {fmtDate(q.resolved_at!)}</span>
        ) : status === "closed" ? `Closed ${fmtDate(q.closes_at)}, waiting on the author to resolve` : `Open until ${fmtDate(q.closes_at)}`}
      </p>

      <ErrorBanner error={error} />

      <section className="mt-8 grid gap-6 sm:grid-cols-[160px_1fr]">
        <div className="border border-white/10 p-4 text-center">
          <div className="text-5xl font-black">{q.crowd === null ? "–" : pct(q.crowd)}</div>
          <div className="mt-1 text-xs uppercase text-white/50">crowd says YES</div>
          <div className="mt-2 text-xs text-white/40">{q.calls} {q.calls === 1 ? "call" : "calls"}</div>
        </div>
        <div className="border border-white/10 p-4">
          <div className="mb-2 text-xs uppercase text-white/50">Where the calls land</div>
          <div className="flex h-24 items-end gap-1" aria-label="Distribution of calls">
            {bins.map((n, i) => (
              <div key={i} className="flex flex-1 flex-col items-center justify-end">
                <div className="w-full bg-[#F40000]" style={{ height: `${(n / maxBin) * 100}%`, minHeight: n ? 4 : 0 }} title={`${n} calls at ${i * 10 + 1}-${i === 9 ? 99 : i * 10 + 10}%`} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-white/40"><span>1% NO way</span><span>50%</span><span>99% lock</span></div>
        </div>
      </section>

      {status === "open" && (
        <section className="mt-8 border border-white/10 p-4">
          <h2 className="mb-3 font-bold">{mine ? "Update your call" : "Make your call"}</h2>
          {user ? (
            <>
              <form action={placeCall} className="space-y-3">
                <input type="hidden" name="questionId" value={q.id} />
                <label className="block">
                  <span className="mb-1 block text-sm text-white/70">Chance of YES (1 to 99)</span>
                  <input className={input} type="number" name="probability" min={1} max={99} required defaultValue={mine?.probability ?? 50} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm text-white/70">Why (optional, shows next to your call)</span>
                  <textarea className={`${input} h-20`} name="reasoning" maxLength={500} defaultValue={mine?.reasoning ?? ""} />
                </label>
                <button className={button}>{mine ? "Update call" : "Lock it in"}</button>
              </form>
              {mine && (
                <form action={withdrawCall} className="mt-2">
                  <input type="hidden" name="questionId" value={q.id} />
                  <button className="text-xs text-white/50 underline hover:text-white">Withdraw my call</button>
                </form>
              )}
            </>
          ) : (
            <p className="text-white/70"><Link className="text-[#F40000] underline" href={`/signin?next=/q/${q.id}`}>Sign in</Link> or <Link className="text-[#F40000] underline" href={`/signup?next=/q/${q.id}`}>create an account</Link> to make a call.</p>
          )}
        </section>
      )}

      {isAuthor && status !== "resolved" && (
        <section className="mt-6 border border-[#F40000]/50 p-4">
          <h2 className="font-bold">Resolve it</h2>
          <p className="mb-3 text-sm text-white/60">You asked it, you settle it. Resolving locks all calls and scores everyone. This cannot be undone.</p>
          <form action={resolveQuestion} className="flex gap-2">
            <input type="hidden" name="questionId" value={q.id} />
            <button name="outcome" value="yes" className={button}>It happened: YES</button>
            <button name="outcome" value="no" className={ghost}>It did not: NO</button>
          </form>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 font-bold">Calls</h2>
        {calls.length === 0 ? (
          <p className="text-white/50">No calls yet. Be first.</p>
        ) : (
          <ul className="divide-y divide-white/10 border-y border-white/10">
            {calls.map((c) => {
              const scored = status === "resolved" && q.outcome !== null;
              const b = scored ? brier(c.probability, q.outcome!) : 0;
              const cb = scored ? brier(crowdExcluding(probs, c.probability), q.outcome!) : 0;
              return (
                <li key={c.user_id} className="flex gap-4 py-3">
                  <div className="w-14 shrink-0 text-xl font-black">{pct(c.probability)}</div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold">{c.display_name}{user?.id === c.user_id && " (you)"}</div>
                    {c.reasoning && <p className="text-sm text-white/70">{c.reasoning}</p>}
                  </div>
                  {scored && (
                    <div className="text-right text-xs">
                      <div>Brier {b.toFixed(3)}</div>
                      <div className={b < cb ? "text-green-400" : "text-[#F40000]"}>{b < cb ? "Beat the crowd" : b === cb ? "Even with crowd" : "Crowd won"}</div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
