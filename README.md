# Call It: a Beat The Odds prediction ledger

**Who it's for:** people who argue about the near future (AI, agents, startups, markets, sports business) and want to know who is actually right. I co-host *Beat The Odds*, a weekly show about the near future and the people pushing it forward. Every episode we make calls. Nobody keeps score. This app keeps score.

**Core loop:** post a question about the near future, put a probability on it, and when it resolves see whether you beat the odds: your accuracy (Brier score) against the crowd's on the same questions.

## Timebox

Two hours, started Sat Dec 12, 2026, 6:37 PM ET. Commits are the clock.

## Plan

1. Real auth: email + password sign up and sign in (scrypt hashes, server-side sessions in Postgres, httpOnly cookie).
2. Questions: create, browse by category, open / closed / resolved states.
3. Calls: put a 1 to 99% probability on any open question, revise it until it closes.
4. Resolve: the question's author resolves YES or NO after it closes.
5. Scoring: Brier score, crowd Brier, "beat the odds" margin, calibration buckets, leaderboard.

Status, run notes and cuts are filled in below as the work lands.
