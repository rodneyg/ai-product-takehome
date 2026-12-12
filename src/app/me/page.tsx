import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { myCalls, resolvedCalls } from "@/lib/queries";
import { buildRecords, calibration, questionStatus, verdict } from "@/lib/scoring";
import { pct } from "../ui";

export default async function MyRecord() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/me");
  const [mine, allResolved] = await Promise.all([myCalls(user.id), resolvedCalls()]);
  const records = buildRecords(allResolved);
  const rank = records.findIndex((r) => r.userId === user.id);
  const rec = rank >= 0 ? records[rank] : null;
  const resolvedMine = mine.filter((c) => c.outcome !== null).map((c) => ({ probability: c.probability, outcome: c.outcome! }));
  const buckets = calibration(resolvedMine);
  const open = mine.filter((c) => questionStatus(c) === "open").length;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-black">{user.display_name}&apos;s record</h1>
      <p className="mt-1 text-lg text-[#F40000]">{verdict(rec?.edge ?? 0, rec?.resolved ?? 0)}</p>

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Calls made" value={String(mine.length)} />
        <Stat label="Still open" value={String(open)} />
        <Stat label="Brier score" value={rec ? rec.brier.toFixed(3) : "–"} />
        <Stat label="Rank" value={rec ? `#${rank + 1} of ${records.length}` : "–"} />
      </section>

      <section className="mt-10">
        <h2 className="font-bold">Calibration</h2>
        <p className="mb-3 text-sm text-white/60">When you say 70%, does it happen about 70% of the time? Grey is what you said, red is what happened.</p>
        {resolvedMine.length === 0 ? (
          <p className="border border-dashed border-white/20 p-6 text-center text-white/50">Resolve a few questions to see your calibration.</p>
        ) : (
          <div className="space-y-1">
            {buckets.filter((b) => b.count > 0).map((b) => (
              <div key={b.label} className="grid grid-cols-[70px_1fr_90px] items-center gap-3 text-xs">
                <span className="text-white/60">{b.label}</span>
                <div className="relative h-5 bg-white/5">
                  <div className="absolute inset-y-0 left-0 bg-white/25" style={{ width: `${b.avgPredicted}%` }} />
                  <div className="absolute inset-y-1 left-0 bg-[#F40000]" style={{ width: `${b.hitRate}%` }} />
                </div>
                <span className="text-right text-white/60">{pct(b.hitRate)} hit · n={b.count}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-3 font-bold">Your calls</h2>
        {mine.length === 0 ? (
          <p className="text-white/50">No calls yet. <Link href="/" className="text-[#F40000] underline">Find a question.</Link></p>
        ) : (
          <ul className="divide-y divide-white/10 border-y border-white/10">
            {mine.map((c) => (
              <li key={c.question_id}>
                <Link href={`/q/${c.question_id}`} className="flex items-center gap-4 py-3 hover:bg-white/5">
                  <span className="w-12 text-lg font-black">{pct(c.probability)}</span>
                  <span className="flex-1 text-sm">{c.title}</span>
                  <span className="text-xs text-white/50">
                    {c.outcome === null ? questionStatus(c) : (
                      <span className={(c.probability > 50) === c.outcome ? "text-green-400" : "text-[#F40000]"}>{c.outcome ? "YES" : "NO"} · {(c.probability > 50) === c.outcome ? "called it" : "missed"}</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-white/10 p-4">
      <div className="text-2xl font-black">{value}</div>
      <div className="text-xs uppercase text-white/50">{label}</div>
    </div>
  );
}
