export function ErrorBanner({ error }: { error?: string }) {
  if (!error) return null;
  return <p role="alert" className="mb-4 border border-[#F40000] bg-[#F40000]/10 px-3 py-2 text-sm text-white">{error}</p>;
}

export const input = "w-full border border-white/20 bg-black px-3 py-2 text-white placeholder:text-white/40 focus:border-[#F40000] focus:outline-none";
export const button = "bg-[#F40000] px-4 py-2 font-semibold text-white hover:bg-[#c80000] disabled:opacity-50";
export const ghost = "border border-white/30 px-4 py-2 text-white hover:border-white";

export function pct(n: number) {
  return `${Math.round(n)}%`;
}

export function fmtDate(d: string | Date) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function isoDateFromNow(days: number) {
  return new Date(Date.now() + days * 24 * 3600 * 1000).toISOString().slice(0, 10);
}
