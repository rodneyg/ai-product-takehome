"use server";

import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { validateSignUp } from "@/lib/validate";

function back(path: string, error: string, next?: string): never {
  const q = new URLSearchParams({ error });
  if (next) q.set("next", next);
  redirect(`${path}?${q.toString()}`);
}

function safeNext(raw: FormDataEntryValue | null): string {
  const s = typeof raw === "string" ? raw : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

export async function signUp(form: FormData) {
  const next = safeNext(form.get("next"));
  const v = validateSignUp({
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
    displayName: String(form.get("displayName") ?? ""),
  });
  if (!v.ok) back("/signup", v.error, next);
  const hash = await hashPassword(v.value.password);
  const rows = (await sql()`
    insert into users (email, display_name, password_hash)
    values (${v.value.email}, ${v.value.displayName}, ${hash})
    on conflict (email) do nothing
    returning id
  `) as { id: string }[];
  if (!rows[0]) back("/signup", "An account with that email already exists. Sign in instead.", next);
  await createSession(rows[0].id);
  redirect(next);
}

export async function signIn(form: FormData) {
  const next = safeNext(form.get("next"));
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const rows = (await sql()`select id, password_hash from users where email = ${email}`) as { id: string; password_hash: string }[];
  const ok = rows[0] ? await verifyPassword(password, rows[0].password_hash) : false;
  if (!ok) back("/signin", "Wrong email or password.", next);
  await createSession(rows[0].id);
  redirect(next);
}

export async function signOut() {
  await destroySession();
  redirect("/");
}
