import { describe, expect, it } from "vitest";
import { validateProbability, validateQuestion, validateSignUp } from "./validate";

const now = new Date("2026-12-12T12:00:00Z");

describe("validateSignUp", () => {
  it("normalizes email and accepts a good signup", () => {
    const r = validateSignUp({ email: " Ana@Example.com ", password: "longenough", displayName: "Ana" });
    expect(r).toEqual({ ok: true, value: { email: "ana@example.com", password: "longenough", displayName: "Ana" } });
  });
  it("rejects short passwords and bad emails", () => {
    expect(validateSignUp({ email: "ana@example.com", password: "short", displayName: "Ana" }).ok).toBe(false);
    expect(validateSignUp({ email: "nope", password: "longenough", displayName: "Ana" }).ok).toBe(false);
  });
});

describe("validateQuestion", () => {
  const good = { title: "Will an AI agent run a public company by 2030?", details: "", category: "AI & agents", closesOn: "2027-06-30" };
  it("accepts a well-formed yes/no question", () => {
    const r = validateQuestion(good, now);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.closesAt.toISOString()).toBe("2027-06-30T23:59:59.000Z");
  });
  it("requires a question mark, a known category and a future close date", () => {
    expect(validateQuestion({ ...good, title: "AI agents will run companies" }, now).ok).toBe(false);
    expect(validateQuestion({ ...good, category: "Cooking" }, now).ok).toBe(false);
    expect(validateQuestion({ ...good, closesOn: "2026-12-01" }, now).ok).toBe(false);
    expect(validateQuestion({ ...good, closesOn: "2035-01-01" }, now).ok).toBe(false);
  });
});

describe("validateProbability", () => {
  it("allows 1..99 whole numbers only", () => {
    expect(validateProbability("1")).toEqual({ ok: true, value: 1 });
    expect(validateProbability("99").ok).toBe(true);
    expect(validateProbability("0").ok).toBe(false);
    expect(validateProbability("100").ok).toBe(false);
    expect(validateProbability("55.5").ok).toBe(false);
    expect(validateProbability("abc").ok).toBe(false);
  });
});
