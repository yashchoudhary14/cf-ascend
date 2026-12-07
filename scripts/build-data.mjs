// Builds src/data/sheet.json from the public Codeforces API.
// Run: node scripts/build-data.mjs            (fetches fresh data)
//      node scripts/build-data.mjs --cache DIR (reuses DIR/problems.json + DIR/contests.json)
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src", "data", "sheet.json");
const API = "https://codeforces.com/api/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const YEAR = 365.25 * 86400;
const NOW = Math.floor(Date.now() / 1000);

async function api(method) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(API + method);
      const json = await res.json();
      if (json.status === "OK") return json.result;
      throw new Error(json.comment || "API error");
    } catch (e) {
      console.warn(`  ${method} failed (${e.message}), retrying...`);
      await sleep(3000);
    }
  }
  throw new Error(`Codeforces API unreachable: ${method}`);
}

async function load() {
  const i = process.argv.indexOf("--cache");
  if (i > 0) {
    const dir = process.argv[i + 1];
    const read = async (f) => JSON.parse(await fs.readFile(path.join(dir, f), "utf8")).result;
    return [await read("problems.json"), await read("contests.json")];
  }
  console.log("Fetching problemset...");
  const ps = await api("problemset.problems?lang=en");
  await sleep(2200);
  console.log("Fetching contests...");
  const cs = await api("contest.list?gym=false&lang=en");
  return [ps, cs];
}

// ---------- classification ----------
function contestKind(name) {
  if (/April Fools|Kotlin|Unrated|Testing Round|Q#|Microsoft/i.test(name)) return null;
  if (/Div\.?\s*1\s*\+\s*Div\.?\s*2|Global Round|Div\.\s*1\s*\+\s*2/i.test(name)) return "div12";
  if (/Educational/i.test(name)) return "edu";
  if (/Div\.?\s*4/i.test(name)) return "div4";
  if (/Div\.?\s*3/i.test(name)) return "div3";
  if (/Div\.?\s*2/i.test(name)) return "div2";
  if (/Div\.?\s*1/i.test(name)) return "div1";
  return "other";
}
const SHEET_KINDS = new Set(["div2", "edu", "div3", "div4", "div12"]);
const GENERIC = new Set(["implementation", "brute force", "sortings", "*special"]);
const letter = (idx) => idx.replace(/\d+$/, "");
const quantiles = (arr) => {
  const a = [...arr].sort((x, y) => x - y);
  const q = (p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
  return a.length ? { p25: q(0.25), med: q(0.5), p75: q(0.75), n: a.length } : null;
};

// ---------- main ----------
const [ps, contestList] = await load();
const contests = new Map(contestList.map((c) => [c.id, c]));
const solvedCount = new Map(ps.problemStatistics.map((s) => [s.contestId + s.index, s.solvedCount]));

const all = [];
for (const p of ps.problems) {
  const c = contests.get(p.contestId);
  if (!c || c.phase !== "FINISHED") continue;
  all.push({
    id: p.contestId + p.index,
    c: p.contestId,
    i: p.index,
    n: p.name,
    r: p.rating || 0,
    tg: p.tags.filter((t) => t !== "*special"),
    special: p.tags.includes("*special"),
    s: solvedCount.get(p.contestId + p.index) || 0,
    t: c.startTimeSeconds,
    kind: contestKind(c.name),
  });
}

// quality = solve-count percentile within (rating, year) cohort, blended with recency
const cohorts = new Map();
for (const p of all) {
  if (!p.r) continue;
  const key = p.r + "|" + new Date(p.t * 1000).getUTCFullYear();
  if (!cohorts.has(key)) cohorts.set(key, []);
  cohorts.get(key).push(p);
}
for (const list of cohorts.values()) {
  list.sort((a, b) => a.s - b.s);
  list.forEach((p, k) => (p.pct = list.length > 1 ? k / (list.length - 1) : 0.5));
}
for (const p of all) {
  const y = (NOW - p.t) / YEAR;
  p.rec = y <= 2 ? 1 : y >= 8 ? 0.15 : 1 - ((y - 2) / 6) * 0.85;
  p.q = 0.65 * (p.pct ?? 0) + 0.35 * p.rec;
}

const pool = all.filter(
  (p) => p.r && !p.special && SHEET_KINDS.has(p.kind) && NOW - p.t > 21 * 86400 && p.s >= 150
);
const byId = new Map(all.map((p) => [p.id, p]));

function tagTarget(list) {
  const cnt = {};
  for (const p of list) for (const t of p.tg) cnt[t] = (cnt[t] || 0) + 1;
  const out = {};
  for (const [t, v] of Object.entries(cnt)) out[t] = (v / list.length) * (GENERIC.has(t) ? 0.4 : 1);
  return out;
}

// Greedy pick: quality + bonus for covering tags still below their target share.
function pick(cands, n, target, { maxPerContest = 1, used = new Set(), extra = () => 0 } = {}) {
  const chosen = [];
  const tagCount = {};
  const perContest = {};
  const left = cands.filter((p) => !used.has(p.id));
  while (chosen.length < n && left.length) {
    let best = -1, bestScore = -Infinity;
    for (let k = 0; k < left.length; k++) {
      const p = left[k];
      if ((perContest[p.c] || 0) >= maxPerContest) continue;
      let div = 0, m = 0;
      for (const t of p.tg) {
        if (!target[t]) continue;
        const want = target[t] * n;
        div += Math.max(0, want - (tagCount[t] || 0)) / (want + 0.5);
        m++;
      }
      const score = p.q + (m ? (0.55 * div) / Math.sqrt(m) : 0) + extra(p);
      if (score > bestScore) (bestScore = score), (best = k);
    }
    if (best < 0) break;
    const p = left.splice(best, 1)[0];
    chosen.push(p);
    used.add(p.id);
    perContest[p.c] = (perContest[p.c] || 0) + 1;
    for (const t of p.tg) tagCount[t] = (tagCount[t] || 0) + 1;
  }
  return chosen;
}

const recent3 = pool.filter((p) => NOW - p.t < 3 * YEAR);
const previous = process.argv.includes("--add-beginner") ? JSON.parse(await fs.readFile(OUT, "utf8")) : null;
const lowLevels = [800, 900, 1000, 1100];
const lowIds = new Set(lowLevels.map((r) => `r${r}`));
const levels = [];
for (let r = 1200; r <= 2100; r += 100) levels.push(r);

// ---------- 1. Rating ladder ----------
const ladderUsed = new Set();
function ratingLadder(r, used) {
  const target = tagTarget(recent3.filter((p) => Math.abs(p.r - r) <= 100));
  const cands = pool.filter((p) => p.r === r && NOW - p.t < 6.5 * YEAR);
  const chosen = pick(cands, 30, target, { used });
  return {
    id: `r${r}`,
    title: `${r}`,
    subtitle: `30 problems rated ${r}`,
    problems: chosen.map((p) => p.id),
  };
}
const ladder = previous ? [] : levels.map((r) => ratingLadder(r, ladderUsed));

// Other sheets lean away from ladder picks so the whole site covers more distinct problems.
const avoidLadder = (p) => (ladderUsed.has(p.id) ? -0.3 : 0);
const topicUsed = new Set();

// ---------- 2. Div 2 ladders ----------
function div2Ladder(id, title, subtitle, idxLetter, ratings, perRating) {
  const used = new Set();
  const out = [];
  for (const r of ratings) {
    const cands = pool.filter(
      (p) => (p.kind === "div2" || p.kind === "div12") && letter(p.i) === idxLetter && p.r === r && NOW - p.t < 6 * YEAR
    );
    const target = tagTarget(recent3.filter((p) => Math.abs(p.r - r) <= 100));
    out.push(...pick(cands, perRating, target, { used, extra: avoidLadder }));
  }
  return { id, title, subtitle, problems: out.map((p) => p.id) };
}
const div2 = previous ? [] : [
  div2Ladder("d2b", "Div 2 · B (bridge)", "Harder B's, 1100–1300", "B", [1100, 1200, 1300], 12),
  div2Ladder("d2c", "Div 2 · C", "Real Div 2 C's, 1300–1700", "C", [1300, 1400, 1500, 1600, 1700], 10),
  div2Ladder("d2d", "Div 2 · D", "Real Div 2 D's, 1700–2100", "D", [1700, 1800, 1900, 2000, 2100], 10),
  div2Ladder("d2e", "Div 2 · E", "Stretch goal, 2000–2300", "E", [2000, 2100, 2200, 2300], 8),
];

// ---------- 3. Topic sheets ----------
const HANDPICKED_PREFIX = [
  "433B", "1520D", "1915E", "1899D", "816B", "295A", "2000E", "1426D",
  "1398C", "1748C", "1996E", "466C", "1343D", "1879D", "1042D", "817D",
];
const TOPICS = [
  { id: "greedy", title: "Greedy", tags: ["greedy"], lo: 1200, hi: 2100, n: 40 },
  { id: "constructive", title: "Constructive Algorithms", tags: ["constructive algorithms"], lo: 1200, hi: 2100, n: 40 },
  { id: "binsearch", title: "Binary Search", tags: ["binary search"], lo: 1200, hi: 2100, n: 40 },
  { id: "prefix", title: "Prefix Sums & Contribution", handpicked: HANDPICKED_PREFIX },
  { id: "twoptr", title: "Two Pointers & Sliding Window", tags: ["two pointers"], lo: 1200, hi: 2000, n: 30 },
  { id: "bits", title: "Bit Manipulation", tags: ["bitmasks"], lo: 1200, hi: 2100, n: 35 },
  { id: "math", title: "Math & Observations", tags: ["math"], lo: 1200, hi: 2100, n: 40 },
  { id: "numtheory", title: "Number Theory", tags: ["number theory"], lo: 1200, hi: 2200, n: 40 },
  { id: "combi", title: "Combinatorics & Probability", tags: ["combinatorics", "probabilities"], lo: 1300, hi: 2200, n: 35 },
  { id: "dp", title: "Dynamic Programming", tags: ["dp"], lo: 1200, hi: 2200, n: 50 },
  { id: "graphs", title: "Graphs: BFS, DFS & Connectivity", tags: ["graphs", "dfs and similar"], lo: 1200, hi: 2100, n: 40 },
  { id: "trees", title: "Trees", tags: ["trees"], lo: 1200, hi: 2200, n: 40 },
  { id: "dsu", title: "Disjoint Set Union", tags: ["dsu"], lo: 1300, hi: 2200, n: 25 },
  { id: "shortest", title: "Shortest Paths", tags: ["shortest paths"], lo: 1500, hi: 2300, n: 20 },
  { id: "ds", title: "Segment Tree, Fenwick & Co.", tags: ["data structures"], lo: 1600, hi: 2300, n: 35 },
  { id: "strings", title: "Strings & Hashing", tags: ["strings", "hashing", "string suffix structures"], lo: 1200, hi: 2200, n: 35 },
  { id: "games", title: "Game Theory", tags: ["games"], lo: 1200, hi: 2200, n: 25 },
  { id: "interactive", title: "Interactive Problems", tags: ["interactive"], lo: 1200, hi: 2200, n: 25 },
];

function topicSheet(tp, used = new Set()) {
  if (tp.handpicked) {
    const ids = tp.handpicked.filter((id) => byId.has(id)).sort((a, b) => byId.get(a).r - byId.get(b).r);
    return { id: tp.id, title: tp.title, subtitle: `${ids.length} hand-picked classics`, tags: [], problems: ids };
  }
  const has = (p) => tp.tags.some((t) => p.tg.includes(t));
  const cands = pool.filter((p) => has(p) && p.r >= tp.lo && p.r <= tp.hi && NOW - p.t < 8 * YEAR);
  const lv = [];
  for (let r = tp.lo; r <= tp.hi; r += 100) lv.push(r);
  // allocate evenly, then hand any shortfall to the next level
  const chosen = [];
  let carry = 0;
  lv.forEach((r, k) => {
    const want = Math.round(((k + 1) * tp.n) / lv.length) - Math.round((k * tp.n) / lv.length) + carry;
    const at = cands.filter((p) => p.r === r);
    const got = pick(at, want, {}, {
      used,
      maxPerContest: 1,
      extra: (p) => 0.35 / Math.max(1, p.tg.filter((t) => !GENERIC.has(t)).length) + avoidLadder(p) - (topicUsed.has(p.id) ? 0.15 : 0),
    });
    carry = want - got.length;
    for (const p of got) topicUsed.add(p.id);
    chosen.push(...got);
  });
  return {
    id: tp.id,
    title: tp.title,
    subtitle: `${chosen.length} problems, ${tp.lo}–${tp.hi}`,
    tags: tp.tags,
    problems: chosen.map((p) => p.id),
  };
}
const topics = previous ? [] : TOPICS.map((tp) => topicSheet(tp));

// ---------- 4. Fresh picks (last 6 months) ----------
const freshPool = pool.filter((p) => NOW - p.t < 0.5 * YEAR && p.r >= 1300 && p.r <= 2000 && p.kind !== "div4");
const freshUsed = new Set();
const fresh = [];
for (let r = 1300; !previous && r <= 2000; r += 100) {
  const target = tagTarget(recent3.filter((p) => Math.abs(p.r - r) <= 100));
  fresh.push(...pick(freshPool.filter((p) => p.r === r), 5, target, { used: freshUsed, extra: avoidLadder }));
}

// ---------- analysis (shown on the Insights page) ----------
const ratedRecent = all.filter((p) => p.r && p.kind && NOW - p.t < 2 * YEAR);
const indexStats = {};
for (const k of ["div2", "edu", "div3", "div12"]) {
  indexStats[k] = {};
  for (const L of ["A", "B", "C", "D", "E", "F"]) {
    const qs = quantiles(ratedRecent.filter((p) => p.kind === k && letter(p.i) === L).map((p) => p.r));
    if (qs) indexStats[k][L] = qs;
  }
}
const bands = [[1200, 1300], [1400, 1500], [1600, 1700], [1800, 1900], [2000, 2100]];
const inBand = (list, lo, hi) => list.filter((p) => p.r >= lo && p.r <= hi && p.kind && p.kind !== "div1" && !p.special);
const oldSet = all.filter((p) => p.r && NOW - p.t > 6 * YEAR && NOW - p.t < 9 * YEAR);
const tagTrends = bands.map(([lo, hi]) => {
  const now = inBand(ratedRecent, lo, hi);
  const then = inBand(oldSet, lo, hi);
  const share = (list) => {
    const m = {};
    for (const p of list) for (const t of p.tg) m[t] = (m[t] || 0) + 1;
    for (const t in m) m[t] = +((m[t] / list.length) * 100).toFixed(1);
    return m;
  };
  const a = share(now), b = share(then);
  const tags = Object.keys(a).sort((x, y) => a[y] - a[x]).slice(0, 14).map((t) => ({ tag: t, now: a[t], then: b[t] || 0 }));
  return { lo, hi, nNow: now.length, nThen: then.length, tags };
});
const analyzedContests = new Set(ratedRecent.map((p) => p.c)).size;

// ---------- emit ----------
const sections = previous?.sections ?? [
  { id: "ladder", title: "Rating Ladder", blurb: "Picks rated 1200 to 2100, weighted toward the topics that come up most in recent contests at each rating.", sheets: ladder },
  { id: "div2", title: "Div 2 Ladders", blurb: "Real B/C/D/E problems from recent Div 2 and Div 1+2 rounds, in rating order.", sheets: div2 },
  { id: "topics", title: "Topic Sheets", blurb: "One topic at a time, from easy to hard. Each sheet links free resources to learn the topic first.", sheets: topics },
  {
    id: "fresh",
    title: "Fresh From Contests",
    blurb: "Problems from the last six months, to stay current with what setters are writing now.",
    sheets: [{ id: "fresh", title: "Last 6 months", subtitle: `${fresh.length} recent problems, 1300–2000`, problems: fresh.map((p) => p.id) }],
  },
];

const ladderSection = sections.find((s) => s.id === "ladder");
const oldBasics = sections.findIndex((s) => s.id === "basics");
const replaced = new Set(oldBasics < 0 ? [] : sections[oldBasics].sheets.flatMap((sh) => sh.problems));
if (oldBasics >= 0) sections.splice(oldBasics, 1);
for (const sh of ladderSection.sheets.filter((sh) => lowIds.has(sh.id))) {
  for (const id of sh.problems) replaced.add(id);
}
ladderSection.sheets = ladderSection.sheets.filter((sh) => !lowIds.has(sh.id));
// Only the beginner picks are eligible for reuse on reruns.
const beginnerUsed = new Set(Object.keys(previous?.problems ?? {}).filter((id) => !replaced.has(id)));
for (const s of sections) for (const sh of s.sheets) for (const id of sh.problems) beginnerUsed.add(id);
ladderSection.sheets.unshift(...lowLevels.map((r) => ratingLadder(r, beginnerUsed)));
for (const sh of ladderSection.sheets) for (const id of sh.problems) ladderUsed.add(id);
ladderSection.blurb = ladderSection.blurb.replace("1200 to 2100", "800 to 2100");
const d34 = [];
for (const r of [...lowLevels, 1200]) {
  const cands = pool.filter((p) => (p.kind === "div3" || p.kind === "div4") && ["A", "B", "C"].includes(letter(p.i)) && p.r === r && NOW - p.t < 4 * YEAR);
  const target = tagTarget(recent3.filter((p) => Math.abs(p.r - r) <= 100));
  d34.push(...pick(cands, 8, target, { used: beginnerUsed, extra: avoidLadder }));
}
const basics = [{ id: "d34", title: "Div 3 & 4 · A to C", subtitle: "Real A–C problems, 800–1200", problems: d34.map((p) => p.id) }];
for (const [id, title, tags] of [
  ["impl", "Implementation & Simulation", ["implementation"]],
  ["brute", "Brute Force", ["brute force"]],
  ["sorting", "Sorting & Counting", ["sortings"]],
  ["greedy0", "Greedy, First Steps", ["greedy"]],
  ["strbasic", "Strings, the Basics", ["strings"]],
  ["mathbasic", "Math Basics", ["math", "number theory"]],
]) basics.push(topicSheet({ id, title, tags, lo: 800, hi: 1200, n: 30 }, beginnerUsed));
sections.unshift({ id: "basics", title: "Beginner Basics", blurb: "Start here if you're below 1200: real Div 3 and Div 4 problems and the topics that decide easy rounds, from 800 to 1200.", sheets: basics });

// --fresh-only keeps the existing ladders/topics stable (progress stays meaningful)
// and only refreshes the "Fresh" sheet and the analysis. Used by the monthly workflow.
if (process.argv.includes("--fresh-only")) {
  try {
    const prev = JSON.parse(await fs.readFile(OUT, "utf8"));
    for (let k = 0; k < sections.length; k++) {
      const old = prev.sections.find((s) => s.id === sections[k].id);
      if (old && old.id !== "fresh") sections[k] = old;
    }
  } catch {
    console.warn("No previous sheet.json found, building everything.");
  }
}

const used = new Set(sections.flatMap((s) => s.sheets.flatMap((sh) => sh.problems)));
const problems = previous?.problems ?? {};
const contestOut = previous?.contests ?? {};
for (const id of used) {
  const p = byId.get(id);
  if (!p) continue;
  problems[id] ??= { c: p.c, i: p.i, n: p.n, r: p.r, tg: p.tg, s: p.s };
  const c = contests.get(p.c);
  contestOut[p.c] ??= { n: c.name, t: c.startTimeSeconds };
}
const out = previous ?? {
  generatedAt: new Date().toISOString(),
  sections,
  problems,
  contests: contestOut,
  analysis: { indexStats, tagTrends, analyzedContests, analyzedProblems: ratedRecent.length },
};
await fs.mkdir(path.dirname(OUT), { recursive: true });
await fs.writeFile(OUT, JSON.stringify(out));

console.log(`Wrote ${path.relative(ROOT, OUT)}: ${used.size} unique problems`);
for (const s of sections) for (const sh of s.sheets) console.log(`  ${s.id}/${sh.id}: ${sh.problems.length}`);
