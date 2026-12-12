"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { validateProbability, validateQuestion } from "@/lib/validate";
import { questionStatus } from "@/lib/scoring";
import { getQuestion } from "@/lib/queries";

function fail(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

async function requireUser(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(next)}&error=${encodeURIComponent("Sign in first.")}`);
  return user;
}

export async function createQuestion(form: FormData) {
  const user = await requireUser("/q/new");
  const v = validateQuestion({
    title: String(form.get("title") ?? ""),
    details: String(form.get("details") ?? ""),
    category: String(form.get("category") ?? ""),
    closesOn: String(form.get("closesOn") ?? ""),
  });
  if (!v.ok) fail("/q/new", v.error);
  const rows = (await sql()`
    insert into questions (author_id, title, details, category, closes_at)
    values (${user.id}, ${v.value.title}, ${v.value.details}, ${v.value.category}, ${v.value.closesAt.toISOString()})
    returning id
  `) as { id: string }[];
  // The author's opening call is optional but encouraged: you should have skin in your own question.
  const p = String(form.get("probability") ?? "").trim();
  if (p) {
    const pv = validateProbability(p);
    if (pv.ok) await sql()`insert into calls (question_id, user_id, probability) values (${rows[0].id}, ${user.id}, ${pv.value})`;
  }
  revalidatePath("/");
  redirect(`/q/${rows[0].id}`);
}

export async function placeCall(form: FormData) {
  const id = String(form.get("questionId") ?? "");
  const path = `/q/${id}`;
  const user = await requireUser(path);
  const q = await getQuestion(id);
  if (!q) fail("/", "That question does not exist.");
  const status = questionStatus(q);
  if (status !== "open") fail(path, status === "resolved" ? "This question is already resolved." : "This question is closed to new calls.");
  const pv = validateProbability(String(form.get("probability") ?? ""));
  if (!pv.ok) fail(path, pv.error);
  const reasoning = String(form.get("reasoning") ?? "").trim().slice(0, 500);
  await sql()`
    insert into calls (question_id, user_id, probability, reasoning)
    values (${id}, ${user.id}, ${pv.value}, ${reasoning})
    on conflict (question_id, user_id)
    do update set probability = excluded.probability, reasoning = excluded.reasoning, updated_at = now()
  `;
  revalidatePath(path);
  redirect(path);
}

export async function withdrawCall(form: FormData) {
  const id = String(form.get("questionId") ?? "");
  const path = `/q/${id}`;
  const user = await requireUser(path);
  const q = await getQuestion(id);
  if (!q) fail("/", "That question does not exist.");
  if (questionStatus(q) !== "open") fail(path, "Calls are locked once a question closes.");
  await sql()`delete from calls where question_id = ${id} and user_id = ${user.id}`;
  redirect(path);
}

export async function resolveQuestion(form: FormData) {
  const id = String(form.get("questionId") ?? "");
  const path = `/q/${id}`;
  const user = await requireUser(path);
  const q = await getQuestion(id);
  if (!q) fail("/", "That question does not exist.");
  if (q.author_id !== user.id) fail(path, "Only the person who asked can resolve it.");
  if (q.outcome !== null) fail(path, "Already resolved.");
  const raw = String(form.get("outcome") ?? "");
  if (raw !== "yes" && raw !== "no") fail(path, "Pick YES or NO.");
  // Resolving early also closes it, so nobody can call after the answer is known.
  await sql()`
    update questions set outcome = ${raw === "yes"}, resolved_at = now(), closes_at = least(closes_at, now())
    where id = ${id} and outcome is null
  `;
  revalidatePath(path);
  redirect(path);
}
