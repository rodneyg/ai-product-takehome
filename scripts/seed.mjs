// Seeds starter questions so a new visitor has something to call right away.
// They have no author, so they stay open until their close date. Safe to re-run.
// Usage: node --env-file=.env.local scripts/seed.mjs
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const starters = [
  ["AI & agents", "Will an AI agent be credited as a named author on a peer-reviewed paper in Nature or Science before 2028?", "2027-12-31"],
  ["AI & agents", "Will a major US airline let customers fully rebook a cancelled flight through an AI agent with no human, before July 2027?", "2027-06-30"],
  ["Startups", "Will a startup with fewer than 10 employees reach $100M in annual revenue and say so publicly before 2028?", "2027-12-31"],
  ["Markets", "Will Nvidia still be the most valuable public company in the world on June 30, 2027?", "2027-06-30"],
  ["Sports business", "Will an NFL team be sold for more than $8 billion before the end of 2027?", "2027-12-31"],
  ["Careers", "Will the US unemployment rate for recent college graduates be higher in Dec 2027 than in Dec 2026?", "2028-01-31"],
  ["Tech", "Will Apple ship a foldable iPhone before Oct 1, 2027?", "2027-09-30"],
];
let added = 0;
for (const [category, title, closes] of starters) {
  const rows = await sql`
    insert into questions (author_id, title, category, closes_at)
    select null, ${title}, ${category}, ${closes + "T23:59:59Z"}
    where not exists (select 1 from questions where title = ${title})
    returning id`;
  added += rows.length;
}
console.log(`seeded ${added} new starter questions`);
