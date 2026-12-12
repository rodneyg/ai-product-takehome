export const CATEGORIES = ["AI & agents", "Startups", "Markets", "Sports business", "Careers", "Tech"] as const;
export type Category = (typeof CATEGORIES)[number];

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export function validateSignUp(input: { email: string; password: string; displayName: string }): Result<{ email: string; password: string; displayName: string }> {
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email." };
  if (displayName.length < 2 || displayName.length > 32) return { ok: false, error: "Display name must be 2 to 32 characters." };
  if (input.password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (input.password.length > 200) return { ok: false, error: "Password is too long." };
  return { ok: true, value: { email, password: input.password, displayName } };
}

export function validateQuestion(
  input: { title: string; details: string; category: string; closesOn: string },
  now: Date = new Date(),
): Result<{ title: string; details: string; category: Category; closesAt: Date }> {
  const title = input.title.trim();
  const details = input.details.trim();
  if (title.length < 10 || title.length > 200) return { ok: false, error: "Question must be 10 to 200 characters." };
  if (!title.endsWith("?")) return { ok: false, error: "Phrase it as a yes/no question ending in a question mark." };
  if (details.length > 2000) return { ok: false, error: "Resolution criteria must be under 2000 characters." };
  if (!(CATEGORIES as readonly string[]).includes(input.category)) return { ok: false, error: "Pick a category." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.closesOn)) return { ok: false, error: "Pick a close date." };
  const closesAt = new Date(`${input.closesOn}T23:59:59Z`);
  if (Number.isNaN(closesAt.getTime())) return { ok: false, error: "Pick a valid close date." };
  if (closesAt.getTime() <= now.getTime()) return { ok: false, error: "Close date must be in the future." };
  const fiveYears = 5 * 365 * 24 * 3600 * 1000;
  if (closesAt.getTime() - now.getTime() > fiveYears) return { ok: false, error: "Close date must be within 5 years." };
  return { ok: true, value: { title, details, category: input.category as Category, closesAt } };
}

export function validateProbability(raw: string): Result<number> {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 99) return { ok: false, error: "Probability must be a whole number from 1 to 99." };
  return { ok: true, value: n };
}
