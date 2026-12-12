import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { resolvedCalls } from "@/lib/queries";
import { buildRecords } from "@/lib/scoring";

export default async function Leaderboard() {
  const [user, calls] = await Promise.all([getCurrentUser(), resolvedCalls()]);
  const records = buildRecords(calls);
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-black">Leaderboard</h1>
      <p className="mt-2 max-w-2xl text-sm text-white/60">
        Ranked by <strong className="text-white">edge</strong>: how much lower your Brier score is than the crowd&apos;s on the same questions.
        The crowd for each of your calls is everyone else&apos;s average (a coin flip if you were alone). Being loud does not help. Being right, early and against the crowd does.
      </p>
      {records.length === 0 ? (
        <p className="mt-8 border border-dashed border-white/20 p-8 text-center text-white/60">No resolved questions yet. Ask one, call it, and resolve it to get on the board.</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-white/50">
              <tr className="border-b border-white/10">
                <th className="py-2">#</th><th>Forecaster</th><th className="text-right">Resolved</th><th className="text-right">Right side</th>
                <th className="text-right">Beat crowd</th><th className="text-right">Brier</th><th className="text-right">Crowd Brier</th><th className="text-right">Edge</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r, i) => (
                <tr key={r.userId} className={`border-b border-white/5 ${user?.id === r.userId ? "bg-[#F40000]/10" : ""}`}>
                  <td className="py-2 font-black">{i + 1}</td>
                  <td className="font-semibold">{r.displayName}{user?.id === r.userId && " (you)"}</td>
                  <td className="text-right">{r.resolved}</td>
                  <td className="text-right">{r.correctSide}/{r.resolved}</td>
                  <td className="text-right">{r.beatCrowd}/{r.resolved}</td>
                  <td className="text-right font-mono">{r.brier.toFixed(3)}</td>
                  <td className="text-right font-mono text-white/50">{r.crowdBrier.toFixed(3)}</td>
                  <td className={`text-right font-mono font-bold ${r.edge > 0 ? "text-green-400" : r.edge < 0 ? "text-[#F40000]" : ""}`}>{r.edge > 0 ? "+" : ""}{r.edge.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-6 text-xs text-white/40">Brier score: (probability - outcome)². 0 is perfect, 0.25 is a coin flip. <Link className="underline" href="/me">See your calibration</Link>.</p>
    </main>
  );
}
