import "server-only";
import { sql } from "./db";
import type { ResolvedCall } from "./scoring";

export type QuestionRow = {
  id: string;
  title: string;
  details: string;
  category: string;
  closes_at: string;
  outcome: boolean | null;
  resolved_at: string | null;
  created_at: string;
  author_id: string | null;
  author: string | null;
  calls: number;
  crowd: number | null;
};

export async function listQuestions(): Promise<QuestionRow[]> {
  return (await sql()`
    select q.id, q.title, q.details, q.category, q.closes_at, q.outcome, q.resolved_at, q.created_at, q.author_id,
           u.display_name as author, count(c.user_id)::int as calls, avg(c.probability)::float as crowd
    from questions q
    left join users u on u.id = q.author_id
    left join calls c on c.question_id = q.id
    group by q.id, u.display_name
    order by q.created_at desc
    limit 200
  `) as QuestionRow[];
}

export async function getQuestion(id: string): Promise<QuestionRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = (await sql()`
    select q.id, q.title, q.details, q.category, q.closes_at, q.outcome, q.resolved_at, q.created_at, q.author_id,
           u.display_name as author, count(c.user_id)::int as calls, avg(c.probability)::float as crowd
    from questions q
    left join users u on u.id = q.author_id
    left join calls c on c.question_id = q.id
    where q.id = ${id}
    group by q.id, u.display_name
  `) as QuestionRow[];
  return rows[0] ?? null;
}

export type CallRow = { user_id: string; display_name: string; probability: number; reasoning: string; updated_at: string };

export async function callsFor(questionId: string): Promise<CallRow[]> {
  return (await sql()`
    select c.user_id, u.display_name, c.probability, c.reasoning, c.updated_at
    from calls c join users u on u.id = c.user_id
    where c.question_id = ${questionId}
    order by c.updated_at desc
  `) as CallRow[];
}

/** Every call on every resolved question; the scoring engine needs all of them to build the crowd. */
export async function resolvedCalls(): Promise<ResolvedCall[]> {
  const rows = (await sql()`
    select c.user_id, u.display_name, c.question_id, c.probability, q.outcome
    from calls c
    join questions q on q.id = c.question_id
    join users u on u.id = c.user_id
    where q.outcome is not null
  `) as { user_id: string; display_name: string; question_id: string; probability: number; outcome: boolean }[];
  return rows.map((r) => ({ userId: r.user_id, displayName: r.display_name, questionId: r.question_id, probability: r.probability, outcome: r.outcome }));
}

export type MyCallRow = { question_id: string; title: string; category: string; probability: number; reasoning: string; closes_at: string; outcome: boolean | null };

export async function myCalls(userId: string): Promise<MyCallRow[]> {
  return (await sql()`
    select c.question_id, q.title, q.category, c.probability, c.reasoning, q.closes_at, q.outcome
    from calls c join questions q on q.id = c.question_id
    where c.user_id = ${userId}
    order by c.updated_at desc
  `) as MyCallRow[];
}
