# Call It

Live: https://ai-product-takehome.vercel.app

I co-host Beat The Odds. Each episode we make calls about the near future, and then the calls disappear. Call It is a ledger for them. You post a yes/no question, put a probability on it, and when it resolves you get a Brier score against the other people who called the same question.

A question has to end in a question mark and close within five years. A call is a whole number from 1 to 99, and you can change or withdraw it until the question closes. The person who asked it is the one who resolves it.

## Run it

Next.js 16 (App Router), Tailwind, Neon Postgres. Node 20 or newer, and a `DATABASE_URL`. A free Neon database is enough.

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL
npm run db:migrate
npm run db:seed              # optional, seven starter questions
npm run dev                  # http://localhost:3000
```

```bash
npm run typecheck
npm run lint
npm test
npm run build
BASE_URL=http://localhost:3000 npm run e2e
```

The forms are server actions, so they submit with JavaScript off. `npm run e2e` posts those forms against a running server and does not need a browser. With `DATABASE_URL` set, it deletes the users and the question it created.

## Auth

I wrote sign up and sign in myself. A provider would be less code, and I would switch before this had real users, mostly for password reset and email verification. For this I wanted the whole path in `src/lib/password.ts` and `src/lib/auth.ts`.

Passwords are scrypt, with a random salt and a constant-time compare. The session cookie is a 256-bit token, httpOnly, SameSite=Lax, and Secure in production. Postgres stores the SHA-256 of the token. Sign out deletes that row.

There is no email verification, no password reset, and no rate limit on sign in. Next I would count failures per IP and per email in Postgres. A missing email also skips the password hash, so it answers faster than a wrong password. I would hash a dummy on that path too.

## Scoring

Brier score is `(p - outcome)^2`, with `p` as a fraction. 0 is perfect. 0.25 is a coin flip. Each call is scored against a leave-one-out crowd: the average of everyone else's probability on that question, or 50% if you were the only caller. Your own number does not move the line you are graded on. Edge is the crowd's Brier minus yours. Positive means you beat the crowd.

The leaderboard sorts by edge, then by raw Brier, then by how many resolved calls you have. Your record page buckets calls into ten probability bands and compares what you said with how often it happened.

The math is pure functions in `src/lib/scoring.ts`, with unit tests. Pages load every resolved call and score them in process. That is the right shape at this size. Around a hundred thousand calls I would write a per-user aggregate when a question resolves, instead of scanning.

## Data model

Four tables, in `db/schema.sql`: users, sessions, questions, calls.

A call's primary key is `(question_id, user_id)`, so an update replaces the row. I kept no history. The product is your current probability, and a log of every edit would complicate scoring for a gain I do not need yet.

Starter questions have a null `author_id`. Nobody can resolve them early, so they stay open until `closes_at`. `outcome` is a nullable boolean, and null means unresolved. Resolving sets it and sets `closes_at` to `least(closes_at, now())`, so an early resolution also locks the question. Only the author can resolve, and only once.

That last rule is the one I trust the least. It fits a show where the host settles the question. It is easy to abuse once anyone can post. With more time I would let other callers flag a resolution. I would also tag questions to an episode, so the hosts' on-air calls can be scored on their own.

Calibration stays noise until a person has a pile of resolved calls. The starter questions close in 2027, so the leaderboard stays empty unless someone posts a question and resolves it.

Two hours, started Sat Dec 12, 2026, 6:37 PM ET. The commit history is the clock.
