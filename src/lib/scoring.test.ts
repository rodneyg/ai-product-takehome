import { describe, expect, it } from "vitest";
import { brier, buildRecords, calibration, crowdExcluding, distribution, questionStatus, scoreCalls, verdict } from "./scoring";

describe("brier", () => {
  it("is 0 for a perfect call and 0.25 for a coin flip", () => {
    expect(brier(99, true)).toBeCloseTo(0.0001);
    expect(brier(50, false)).toBeCloseTo(0.25);
    expect(brier(90, false)).toBeCloseTo(0.81);
  });
});

describe("crowdExcluding", () => {
  it("falls back to a coin flip when you are the only caller", () => {
    expect(crowdExcluding([80], 80)).toBe(50);
  });
  it("averages everyone else", () => {
    expect(crowdExcluding([80, 20, 50], 80)).toBe(35);
  });
});

describe("scoreCalls / buildRecords", () => {
  const calls = [
    { userId: "a", displayName: "Ana", questionId: "q1", probability: 90, outcome: true },
    { userId: "b", displayName: "Ben", questionId: "q1", probability: 30, outcome: true },
    { userId: "a", displayName: "Ana", questionId: "q2", probability: 20, outcome: false },
    { userId: "b", displayName: "Ben", questionId: "q2", probability: 60, outcome: false },
  ];
  it("computes edge over the leave-one-out crowd", () => {
    const s = scoreCalls(calls);
    const anaQ1 = s.find((x) => x.userId === "a" && x.questionId === "q1")!;
    expect(anaQ1.crowd).toBe(30);
    expect(anaQ1.edge).toBeCloseTo(brier(30, true) - brier(90, true));
    expect(anaQ1.correctSide).toBe(true);
  });
  it("ranks the better forecaster first", () => {
    const r = buildRecords(calls);
    expect(r.map((x) => x.displayName)).toEqual(["Ana", "Ben"]);
    expect(r[0].beatCrowd).toBe(2);
    expect(r[0].correctSide).toBe(2);
    expect(r[1].edge).toBeLessThan(0);
  });
  it("returns nothing for no calls", () => {
    expect(buildRecords([])).toEqual([]);
  });
});

describe("calibration", () => {
  it("buckets calls and computes hit rate", () => {
    const b = calibration([
      { probability: 75, outcome: true },
      { probability: 72, outcome: false },
      { probability: 99, outcome: true },
    ]);
    expect(b).toHaveLength(10);
    expect(b[7].count).toBe(2);
    expect(b[7].hitRate).toBe(50);
    expect(b[9].label).toBe("91-99%");
    expect(b[9].count).toBe(1);
  });
});

describe("distribution", () => {
  it("bins 1..99 into ten bins", () => {
    expect(distribution([1, 10, 11, 99, 95])).toEqual([2, 1, 0, 0, 0, 0, 0, 0, 0, 2]);
  });
});

describe("questionStatus", () => {
  const now = new Date("2026-12-12T00:00:00Z");
  it("reports open, closed and resolved", () => {
    expect(questionStatus({ closes_at: "2027-01-01T00:00:00Z", outcome: null }, now)).toBe("open");
    expect(questionStatus({ closes_at: "2026-12-01T00:00:00Z", outcome: null }, now)).toBe("closed");
    expect(questionStatus({ closes_at: "2027-01-01T00:00:00Z", outcome: false }, now)).toBe("resolved");
  });
});

describe("verdict", () => {
  it("reads the edge in plain English", () => {
    expect(verdict(0.1, 3)).toBe("You are beating the odds.");
    expect(verdict(-0.1, 3)).toBe("The crowd is beating you.");
    expect(verdict(0, 0)).toBe("No resolved calls yet.");
  });
});
