# Call It: a Beat The Odds prediction ledger

**Live:** https://ai-product-takehome.vercel.app

**Who it's for:** people who argue about the near future (AI, agents, startups, markets, sports business) and want to know who is actually right. I co-host *Beat The Odds*, a weekly show about the near future and the people pushing it forward. Every episode we make calls. Nobody keeps score. This app keeps score.

**Core loop:** ask a yes/no question about the near future, put a probability on it, and when it resolves see whether you beat the odds: your accuracy (Brier score) against the crowd's on the same questions.

## What currently works

- **Real auth.** Sign up and sign in with your own email and password. Passwords are hashed with scrypt (random salt, constant-time compare). Sessions are random 256-bit tokens; only their SHA-256 hash is stored in Postgres, the raw token lives in an httpOnly, SameSite=Lax, Secure cookie, and sign out deletes the session row. No demo logins.
- **Questions.** Post a yes/no question with resolution criteria, topic and close date (validated on the server: must end in "?", close date in the future and within 5 years). Optional opening call so the asker has skin in the game. Browse by status (open, closed, resolved) and topic. Seven starter questions so there is something to call on first visit.
- **Calls.** Put a 1 to 99% chance of YES on any open question with an optional reason. Update it or withdraw it until the question closes. Each question shows the crowd average and a distribution chart of where the calls land.
- **Resolution.** Only the asker can resolve, YES or NO, once. Resolving early also closes the question so nobody can call after the answer is known.
- **Scoring** (`src/lib/scoring.ts`, pure and unit tested):
  - Brier score per call: (p - outcome)^2. 0 is perfect, 0.25 is a coin flip.
  - Each call is judged against a **leave-one-out crowd**: the average of everyone else's call on that question, or a coin flip if you called it alone. Your own call never inflates the crowd you are compared to.
  - **Edge** = crowd Brier - your Brier. Positive means you beat the odds.
  - **Leaderboard** ranked by edge, then raw Brier, then volume, with right-side and beat-the-crowd counts.
  - **My record**: calls, rank, Brier, a plain-English verdict and a **calibration chart** (when you say 70%, does it happen ~70% of the time?).

## What is incomplete

- No email verification or password reset yet.
- No rate limiting on sign in (next step: per-IP and per-email limits in Postgres or an edge KV).
- Resolution is trust-based (the asker decides). Next: dispute flag, or a second resolver for questions with calls from others.
- No episode tie-in yet. The obvious next feature is tagging questions to a Beat The Odds episode and scoring each host's calls from the show.
- Calibration chart needs a handful of resolved calls before it is meaningful. Starter questions resolve in 2027.

## Stack and decisions

- TypeScript, Next.js 16 App Router, server actions (forms work with JavaScript off), Tailwind CSS 4.
- Neon serverless Postgres via `@neondatabase/serverless`. Schema in `db/schema.sql`.
- Hand-rolled auth instead of a provider: it is small, fully visible in `src/lib/auth.ts` and `src/lib/password.ts`, and easy to reason about in an interview. In production I would move to a managed provider for email verification, resets and rate limits.
- Leaderboard math runs in TypeScript over all resolved calls. That is fine at this size; past ~100k calls I would precompute per-user aggregates when a question resolves.

## Run locally

Needs Node 20+ and a Postgres database (a free Neon project works).

```bash
npm install
cp .env.example .env.local      # set DATABASE_URL
npm run db:migrate              # create tables
npm run db:seed                 # optional starter questions
npm run dev                     # http://localhost:3000
```

## Checks

```bash
npm run typecheck
npm run lint
npm test                        # unit tests for scoring and validation
npm run build
# end-to-end: drives the real forms (sign up, sign in, ask, call, resolve, leaderboard, sign out)
BASE_URL=http://localhost:3000 npm run e2e
```

`npm run e2e` needs no browser: Next renders server actions as plain HTML forms, so the script submits them like a user with JavaScript off. With `DATABASE_URL` set it deletes the users and question it created.

## Timebox

Two hours, started Sat Dec 12, 2026, 6:37 PM ET. The commit history is the clock.
