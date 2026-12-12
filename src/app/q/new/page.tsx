import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/validate";
import { createQuestion } from "../../actions/questions";
import { ErrorBanner, button, input, isoDateFromNow } from "../../ui";

export default async function NewQuestion({ searchParams }: PageProps<"/q/new">) {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=/q/new");
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const defaultClose = isoDateFromNow(90);
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-black">Ask a question about the near future</h1>
      <p className="mb-6 text-sm text-white/60">Make it a yes/no question someone could settle on a specific date. Vague questions make bad calls.</p>
      <ErrorBanner error={error} />
      <form action={createQuestion} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm text-white/70">Question</span>
          <input className={input} name="title" required minLength={10} maxLength={200} placeholder="Will OpenAI ship a consumer device before July 1, 2027?" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm text-white/70">How it resolves (optional)</span>
          <textarea className={`${input} h-24`} name="details" maxLength={2000} placeholder="YES if a device is on sale to the public in the US. Announcements and preorders do not count." />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-sm text-white/70">Topic</span>
            <select className={input} name="category" required defaultValue={CATEGORIES[0]}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-white/70">Closes on (UTC)</span>
            <input className={input} type="date" name="closesOn" required defaultValue={defaultClose} />
          </label>
        </div>
        <label className="block">
          <span className="mb-1 block text-sm text-white/70">Your opening call: chance of YES, 1 to 99 (optional)</span>
          <input className={input} type="number" name="probability" min={1} max={99} placeholder="65" />
        </label>
        <button className={button}>Post question</button>
      </form>
    </main>
  );
}
