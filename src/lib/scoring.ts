export type ResolvedCall = {
  userId: string;
  displayName: string;
  questionId: string;
  probability: number; // 1..99, chance of YES
  outcome: boolean;
};

export function brier(probability: number, outcome: boolean): number {
  const p = probability / 100;
  const o = outcome ? 1 : 0;
  return (p - o) ** 2;
}

// Average of everyone else on this question. 50 if you were the only caller.
export function crowdExcluding(probabilities: number[], own: number): number {
  if (probabilities.length <= 1) return 50;
  const sum = probabilities.reduce((a, b) => a + b, 0) - own;
  return sum / (probabilities.length - 1);
}

type CallScore = ResolvedCall & {
  brier: number;
  crowd: number;
  crowdBrier: number;
  edge: number;
  correctSide: boolean;
};

export function scoreCalls(calls: ResolvedCall[]): CallScore[] {
  const byQuestion = new Map<string, number[]>();
  for (const c of calls) {
    const probs = byQuestion.get(c.questionId);
    if (probs) probs.push(c.probability);
    else byQuestion.set(c.questionId, [c.probability]);
  }
  return calls.map((c) => {
    const crowd = crowdExcluding(byQuestion.get(c.questionId)!, c.probability);
    const b = brier(c.probability, c.outcome);
    const cb = brier(crowd, c.outcome);
    return { ...c, brier: b, crowd, crowdBrier: cb, edge: cb - b, correctSide: c.probability > 50 === c.outcome };
  });
}

export type ForecasterRecord = {
  userId: string;
  displayName: string;
  resolved: number;
  brier: number;
  crowdBrier: number;
  edge: number; // positive means you beat the crowd
  beatCrowd: number;
  correctSide: number;
};

export function buildRecords(calls: ResolvedCall[]): ForecasterRecord[] {
  const scored = scoreCalls(calls);
  const byUser = new Map<string, CallScore[]>();
  for (const s of scored) {
    const list = byUser.get(s.userId);
    if (list) list.push(s);
    else byUser.set(s.userId, [s]);
  }
  const records: ForecasterRecord[] = [];
  for (const [userId, list] of byUser) {
    const n = list.length;
    const avg = (f: (s: CallScore) => number) => list.reduce((a, s) => a + f(s), 0) / n;
    records.push({
      userId,
      displayName: list[0].displayName,
      resolved: n,
      brier: avg((s) => s.brier),
      crowdBrier: avg((s) => s.crowdBrier),
      edge: avg((s) => s.edge),
      beatCrowd: list.filter((s) => s.edge > 0).length,
      correctSide: list.filter((s) => s.correctSide).length,
    });
  }
  return rankRecords(records);
}

function rankRecords(records: ForecasterRecord[]): ForecasterRecord[] {
  return [...records].sort((a, b) => b.edge - a.edge || a.brier - b.brier || b.resolved - a.resolved);
}

type Bucket = { label: string; low: number; high: number; count: number; avgPredicted: number; hitRate: number };

export function calibration(calls: { probability: number; outcome: boolean }[]): Bucket[] {
  const buckets: Bucket[] = [];
  for (let i = 0; i < 10; i++) {
    const low = i * 10 + 1;
    const high = i === 9 ? 99 : i * 10 + 10;
    const inB = calls.filter((c) => c.probability >= low && c.probability <= high);
    const count = inB.length;
    buckets.push({
      label: `${low}-${high}%`,
      low,
      high,
      count,
      avgPredicted: count ? inB.reduce((a, c) => a + c.probability, 0) / count : 0,
      hitRate: count ? (inB.filter((c) => c.outcome).length / count) * 100 : 0,
    });
  }
  return buckets;
}

export function distribution(probabilities: number[]): number[] {
  const bins = Array.from({ length: 10 }, () => 0);
  for (const p of probabilities) bins[Math.min(9, Math.floor((p - 1) / 10))]++;
  return bins;
}

export type QuestionStatus = "open" | "closed" | "resolved";

export function questionStatus(q: { closes_at: string | Date; outcome: boolean | null }, now: Date = new Date()): QuestionStatus {
  if (q.outcome !== null) return "resolved";
  return new Date(q.closes_at).getTime() <= now.getTime() ? "closed" : "open";
}

export function verdict(edge: number, resolved: number): string {
  if (resolved === 0) return "No resolved calls yet.";
  if (edge > 0.05) return "You are beating the odds.";
  if (edge > 0) return "Slightly ahead of the crowd.";
  if (edge === 0) return "Dead even with the crowd.";
  if (edge > -0.05) return "Slightly behind the crowd.";
  return "The crowd is beating you.";
}
