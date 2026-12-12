// End-to-end smoke test against a running server, no browser needed.
// It submits the same HTML forms a user would (Next renders server actions as plain forms).
// Usage: BASE_URL=http://localhost:3000 node scripts/e2e.mjs
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
let failures = 0;
const check = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"} ${msg}`); if (!cond) failures++; };

class Agent {
  cookie = "";
  async get(path) {
    const res = await fetch(BASE + path, { headers: { cookie: this.cookie }, redirect: "manual" });
    this.take(res);
    return { status: res.status, location: res.headers.get("location"), html: (await res.text()).replace(/<!-- -->/g, "") };
  }
  take(res) {
    const sc = res.headers.getSetCookie?.() ?? [];
    for (const c of sc) {
      const [pair] = c.split(";");
      const [name, value] = pair.split("=");
      if (name === "bto_session") this.cookie = value ? `bto_session=${value}` : "";
    }
  }
  // Find the form on the page that contains `marker`, then submit it with fields.
  async submit(path, marker, fields) {
    const page = await this.get(path);
    const forms = [...page.html.matchAll(/<form[^>]*>([\s\S]*?)<\/form>/g)].map((m) => m[1]);
    const form = forms.find((f) => f.includes(marker));
    if (!form) throw new Error(`no form with ${marker} on ${path}`);
    const fd = new FormData();
    for (const m of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
      const name = /name="([^"]+)"/.exec(m[0])?.[1];
      const value = /value="([^"]*)"/.exec(m[0])?.[1] ?? "";
      if (name) fd.append(name, value.replace(/&amp;/g, "&"));
    }
    for (const [k, v] of Object.entries(fields)) fd.set(k, v);
    const res = await fetch(BASE + path, { method: "POST", body: fd, headers: { cookie: this.cookie }, redirect: "manual" });
    this.take(res);
    const location = res.headers.get("location") || res.headers.get("x-action-redirect")?.split(";")[0] || "";
    return { status: res.status, location };
  }
}

const decode = (s) => decodeURIComponent((s || "").replace(/\+/g, " "));
const stamp = Date.now();
const a = new Agent();
const b = new Agent();
const emailA = `ana+${stamp}@example.com`;
const emailB = `ben+${stamp}@example.com`;

let r = await a.submit("/signup", 'name="displayName"', { displayName: "Ana E2E", email: emailA, password: "correct-horse-1" });
check(a.cookie && r.location === "/", "sign up sets a session and redirects home");
check((await a.get("/")).html.includes("Ana E2E"), "home shows the signed-in user");

r = await new Agent().submit("/signup", 'name="displayName"', { displayName: "Dupe", email: emailA, password: "correct-horse-1" });
check(decode(r.location).includes("already exists"), "duplicate email is rejected");

r = await new Agent().submit("/signup", 'name="displayName"', { displayName: "Short", email: `s+${stamp}@example.com`, password: "short" });
check(decode(r.location).includes("at least 8"), "short password is rejected server-side");

const fresh = new Agent();
r = await fresh.submit("/signin", 'name="email"', { email: emailA, password: "wrong-password" });
check(!fresh.cookie && decode(r.location).includes("Wrong email or password"), "wrong password is rejected");
r = await fresh.submit("/signin", 'name="email"', { email: emailA.toUpperCase(), password: "correct-horse-1" });
check(fresh.cookie && r.location === "/", "sign in works (email is case-insensitive)");

r = await a.submit("/q/new", 'name="title"', { title: "Not a question", category: "AI & agents", closesOn: "2027-03-01", details: "", probability: "" });
check(decode(r.location).includes("question mark"), "question validation runs on the server");

r = await a.submit("/q/new", 'name="title"', { title: `E2E: Will this smoke test pass ${stamp}?`, category: "Tech", closesOn: "2027-03-01", details: "YES if every check passes.", probability: "80" });
const qPath = r.location;
check(/^\/q\/[0-9a-f-]{36}$/.test(qPath), "creating a question redirects to it");
let qa = await a.get(qPath);
check(qa.html.includes("80%") && qa.html.includes("Resolve it"), "author's opening call is recorded and author sees resolve controls");

r = await b.submit("/signup", 'name="displayName"', { displayName: "Ben E2E", email: emailB, password: "correct-horse-2" });
check(!!b.cookie, "second user signs up");
r = await b.submit(qPath, 'name="reasoning"', { probability: "150" });
check(decode(r.location).includes("1 to 99"), "out-of-range probability is rejected");
r = await b.submit(qPath, 'name="reasoning"', { probability: "30", reasoning: "Smoke tests always fail the first time." });
const qb = await b.get(qPath);
check(qb.html.includes("Smoke tests always fail") && qb.html.includes("Update your call") && !qb.html.includes("Resolve it"), "second user calls; non-author gets no resolve controls");
check(qb.html.includes("55%"), "crowd average updates (80 and 30 -> 55%)");

r = await b.submit(qPath, 'name="reasoning"', { probability: "35" });
check((await b.get(qPath)).html.includes("58%"), "updating a call replaces it instead of adding another (80 and 35 -> 58%)");

r = await a.submit(qPath, 'name="outcome"', { outcome: "yes" });
qa = await a.get(qPath);
check(qa.html.includes("Resolved YES") && qa.html.includes("Beat the crowd") && qa.html.includes("Crowd won"), "author resolves YES and each call is scored against the crowd");
check(!qa.html.includes("Lock it in") && !qa.html.includes("Update call"), "calls are locked after resolution");

const lb = await a.get("/leaderboard");
const iA = lb.html.indexOf("Ana E2E"), iB = lb.html.indexOf("Ben E2E");
check(iA > 0 && iB > 0 && iA < iB, "leaderboard ranks the better forecaster first");
const me = await a.get("/me");
check(me.html.includes("Calibration") && me.html.includes("called it"), "my record shows calibration and the hit");

r = await a.submit("/", "Sign out", {});
check(!a.cookie, "sign out clears the session cookie");
const after = await a.get("/me");
check(after.status >= 300 && after.status < 400 && (after.location || "").includes("/signin"), "signed-out user is redirected away from /me");

// Clean up this run's users and question when we can reach the database (cascades remove calls and sessions).
if (process.env.DATABASE_URL) {
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(process.env.DATABASE_URL);
  await sql`delete from questions where title like ${"E2E: %" + stamp + "?"}`;
  await sql`delete from users where email in (${emailA}, ${emailB})`;
  console.log("cleaned up e2e data");
}

console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
process.exit(failures ? 1 : 0);
