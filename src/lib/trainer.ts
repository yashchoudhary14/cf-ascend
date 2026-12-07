import type { SyncData } from "./cf";
import { PROBLEMS, SECTIONS, sheetById } from "./data";
import { practiceLevel, streak } from "./recommend";
import type { MockResult, Status } from "./store";

// ---------- dates ----------
export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Distinct problems solved today, from Codeforces and from manual ticks. */
export function solvedToday(sync: SyncData | null, manual: Record<string, number>) {
  const from = startOfToday();
  const ids = new Set<string>();
  if (sync) for (const [id, t] of Object.entries(sync.solved)) if (t * 1000 >= from) ids.add(id);
  for (const [id, t] of Object.entries(manual)) if (t >= from) ids.add(id);
  return ids;
}

// ---------- performance rating of a mock round ----------
/**
 * Codeforces rates a problem R when a contestant rated R solves it in-round about half the time.
 * So the rating that "explains" a result is the R where the expected number of solves equals
 * the actual number: sum over problems of 1 / (1 + 10^((r_i - R) / 400)) = solved.
 * With 0 or all solved there is no exact answer, so half a problem is used and the result is a bound.
 */
export function performance(ratings: number[], solved: number): { value: number; bound: "exact" | "at most" | "at least" } | null {
  const n = ratings.length;
  if (!n) return null;
  const target = solved <= 0 ? 0.5 : solved >= n ? n - 0.5 : solved;
  const expected = (R: number) => ratings.reduce((a, r) => a + 1 / (1 + Math.pow(10, (r - R) / 400)), 0);
  let lo = -500, hi = 4500;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    if (expected(mid) < target) lo = mid;
    else hi = mid;
  }
  return { value: Math.round(lo / 10) * 10, bound: solved <= 0 ? "at most" : solved >= n ? "at least" : "exact" };
}

// ---------- rating ETA ----------
export type Eta =
  | { kind: "none" }
  | { kind: "flat"; avg: number; n: number }
  | { kind: "eta"; avg: number; n: number; perMonth: number; rounds: number; months: number };

export function ratingEta(history: SyncData["history"], rating: number, goal: number): Eta {
  const cutoff = Date.now() / 1000 - 365 * 86400;
  const recent = history.filter((h) => h.t >= cutoff).slice(-12);
  if (recent.length < 3 || goal <= rating) return { kind: "none" };
  const avg = recent.reduce((a, h) => a + h.d, 0) / recent.length;
  if (avg < 3) return { kind: "flat", avg: Math.round(avg), n: recent.length };
  const spanMonths = Math.max(1, (Date.now() / 1000 - recent[0].t) / (30 * 86400));
  const perMonth = recent.length / spanMonths;
  const rounds = Math.ceil((goal - rating) / avg);
  return { kind: "eta", avg: Math.round(avg), n: recent.length, perMonth, rounds, months: rounds / perMonth };
}

// ---------- problem of the day ----------
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * One problem a day from the ladders around your practice level. The pool doesn't depend on what
 * you've solved, so the pick stays put after you solve it today; it just skips older solves.
 */
export function problemOfDay(status: (id: string) => Status, solvedAt: (id: string) => number | null, rating: number | null, handle: string) {
  const level = practiceLevel(rating);
  const pool: string[] = [];
  for (const r of [level, level + 100]) pool.push(...(sheetById(`r${r}`)?.problems ?? []));
  if (!pool.length) return null;
  const from = startOfToday();
  const start = hash(todayKey() + handle.toLowerCase()) % pool.length;
  for (let k = 0; k < pool.length; k++) {
    const id = pool[(start + k) % pool.length];
    const at = solvedAt(id);
    if (status(id) !== "solved" || (at !== null && at >= from)) return id;
  }
  return null;
}

// ---------- mastery ----------
export function sheetProgress(id: string, status: (id: string) => Status) {
  const sh = sheetById(id);
  if (!sh) return { done: 0, total: 0, pct: 0 };
  const done = sh.problems.filter((p) => status(p) === "solved").length;
  return { done, total: sh.problems.length, pct: done / sh.problems.length };
}
export function mastery(pct: number) {
  if (pct >= 1) return { label: "Mastered", tier: 4 };
  if (pct >= 0.7) return { label: "Solid", tier: 3 };
  if (pct >= 0.3) return { label: "Practising", tier: 2 };
  if (pct > 0) return { label: "Learning", tier: 1 };
  return { label: "Not started", tier: 0 };
}

// ---------- roadmap ----------
export interface Stage {
  from: number;
  to: number;
  title: string;
  goal: string;
  ladders: string[];
  div2: string; // the stage's real-contest sheet
  contestRange?: [number, number]; // which ratings of that sheet the checkpoints use (default: from-100 to to+100)
  topics: string[];
  focus: string[];
}
export const STAGES: Stage[] = [
  {
    from: 800,
    to: 1000,
    title: "First steps",
    goal: "Solve Div 4 A and B, and Div 3 A, without help.",
    ladders: ["r800", "r900"],
    div2: "d34",
    contestRange: [800, 900],
    topics: ["impl", "brute", "sorting"],
    focus: [
      "Read the statement twice and work the examples by hand before you write any code.",
      "Most problems here ask you to do exactly what the statement says. Simulate it carefully.",
      "When n is small, try every option. A loop over all cases is often the whole solution.",
    ],
  },
  {
    from: 1000,
    to: 1200,
    title: "Newbie to Pupil",
    goal: "Solve Div 3 A to C, and Div 2 A, in a live round.",
    ladders: ["r1000", "r1100"],
    div2: "d34",
    contestRange: [1000, 1200],
    topics: ["greedy0", "strbasic", "mathbasic"],
    focus: [
      "Look for the simple idea first: sort the array, count what you have, try the obvious greedy choice.",
      "Use long long as soon as a value can pass about 2 billion.",
      "Start taking Div 3 and Div 4 rounds, and upsolve one problem after each.",
    ],
  },
  {
    from: 1200,
    to: 1400,
    title: "Pupil to Specialist",
    goal: "Solve Div 2 A and B in every round, cleanly and fast.",
    ladders: ["r1200", "r1300"],
    div2: "d2b",
    topics: ["greedy", "constructive", "prefix", "twoptr", "math"],
    focus: [
      "Aim for A and B together in under 30 minutes. Speed on easy problems is rating.",
      "For greedy, find what stays true after each step and check it with a small swap argument.",
      "Sorting, prefix sums and two pointers solve most B problems.",
    ],
  },
  {
    from: 1400,
    to: 1600,
    title: "Specialist to Expert",
    goal: "Get Div 2 C in most rounds.",
    ladders: ["r1400", "r1500"],
    div2: "d2c",
    topics: ["binsearch", "bits", "numtheory", "combi", "graphs"],
    focus: [
      "Div 2 C is the gate. Give it 45 minutes before reading the editorial.",
      "Binary search on the answer and XOR tricks show up all the time at this level.",
      "Number theory basics: gcd, divisors, primes, modular inverse.",
    ],
  },
  {
    from: 1600,
    to: 1900,
    title: "Expert to Candidate Master",
    goal: "Solve Div 2 D regularly.",
    ladders: ["r1600", "r1700", "r1800"],
    div2: "d2d",
    topics: ["dp", "trees", "dsu", "shortest", "ds"],
    focus: [
      "D needs real tools: DP states, segment trees, Fenwick trees, DSU.",
      "Trees: DFS order, rerooting, binary lifting.",
      "Write fast, bug-free code. Keep your templates ready.",
    ],
  },
  {
    from: 1900,
    to: 2100,
    title: "Candidate Master to Master",
    goal: "Reach Div 2 E and Div 1 B.",
    ladders: ["r1900", "r2000", "r2100"],
    div2: "d2e",
    topics: ["strings", "games", "interactive", "combi"],
    focus: [
      "Harder counting, hashing and game theory decide rounds here.",
      "Interactive problems and proofs matter more than tricks.",
      "Do virtual contests and upsolve one problem past your last solve.",
    ],
  },
];
export const stageFor = (rating: number | null) => {
  const r = rating ?? 800; // unknown rating: start at the beginning
  return STAGES.findIndex((s) => r < s.to) === -1 ? STAGES.length - 1 : STAGES.findIndex((s) => r < s.to);
};

// ---------- achievements ----------
export interface BadgeCtx {
  status: (id: string) => Status;
  sync: SyncData | null;
  mockHistory: MockResult[];
  revCount: Record<string, number>;
  notes: Record<string, string>;
  solveTimes: Record<string, number>;
  rating: number | null;
}
export interface Badge {
  id: string;
  title: string;
  how: string;
  icon: string;
  hue: string; // rank colour key
  check: (c: Computed) => [number, number]; // progress, target
}
interface Computed {
  sheetSolved: number;
  laddersDone: number;
  topLadderDone: boolean;
  topicsDone: number;
  streakBest: number;
  mocks: number;
  perfectMock: boolean;
  bestPerf: number;
  revisions: number;
  notes: number;
  timed: number;
  quick: number;
  maxRating: number;
  d2c: number;
  d2d: number;
}

export function computeBadgeCtx(c: BadgeCtx): Computed {
  const ladder = SECTIONS.find((s) => s.id === "ladder")!;
  const topics = SECTIONS.find((s) => s.id === "topics")!;
  const done = (ids: string[]) => ids.every((id) => c.status(id) === "solved");
  const level = practiceLevel(c.rating);
  return {
    sheetSolved: Object.keys(PROBLEMS).filter((id) => c.status(id) === "solved").length,
    laddersDone: ladder.sheets.filter((s) => done(s.problems)).length,
    topLadderDone: done(sheetById("r2100")?.problems ?? ["-"]),
    topicsDone: topics.sheets.filter((s) => done(s.problems)).length,
    streakBest: streak(c.sync?.acDays).best,
    mocks: c.mockHistory.length,
    perfectMock: c.mockHistory.some((m) => m.total > 0 && m.solved === m.total),
    bestPerf: Math.max(0, ...c.mockHistory.map((m) => m.perf ?? 0)),
    revisions: Object.values(c.revCount).reduce((a, b) => a + b, 0),
    notes: Object.keys(c.notes).length,
    timed: Object.keys(c.solveTimes).length,
    quick: Object.entries(c.solveTimes).filter(([id, sec]) => sec <= 20 * 60 && (PROBLEMS[id]?.r ?? 0) >= level - 100).length,
    maxRating: c.sync?.user.maxRating ?? 0,
    d2c: (sheetById("d2c")?.problems ?? []).filter((id) => c.status(id) === "solved").length,
    d2d: (sheetById("d2d")?.problems ?? []).filter((id) => c.status(id) === "solved").length,
  };
}

const n = (v: number, t: number): [number, number] => [Math.min(v, t), t];
export const BADGES: Badge[] = [
  { id: "solve-1", title: "First step", how: "Solve a problem from any sheet", icon: "check", hue: "pupil", check: (c) => n(c.sheetSolved, 1) },
  { id: "solve-10", title: "Warmed up", how: "Solve 10 sheet problems", icon: "flame", hue: "pupil", check: (c) => n(c.sheetSolved, 10) },
  { id: "solve-50", title: "Half century", how: "Solve 50 sheet problems", icon: "flame", hue: "specialist", check: (c) => n(c.sheetSolved, 50) },
  { id: "solve-100", title: "Centurion", how: "Solve 100 sheet problems", icon: "flame", hue: "expert", check: (c) => n(c.sheetSolved, 100) },
  { id: "solve-250", title: "Grinder", how: "Solve 250 sheet problems", icon: "flame", hue: "cm", check: (c) => n(c.sheetSolved, 250) },
  { id: "solve-500", title: "Machine", how: "Solve 500 sheet problems", icon: "bolt", hue: "master", check: (c) => n(c.sheetSolved, 500) },
  { id: "ladder-1", title: "Rung cleared", how: "Finish one level of the rating ladder", icon: "sheets", hue: "specialist", check: (c) => n(c.laddersDone, 1) },
  { id: "ladder-5", title: "Halfway up", how: "Finish five ladder levels", icon: "sheets", hue: "cm", check: (c) => n(c.laddersDone, 5) },
  { id: "summit", title: "Summit", how: "Finish the 2100 ladder", icon: "trophy", hue: "gm", check: (c) => n(c.topLadderDone ? 1 : 0, 1) },
  { id: "topic-1", title: "Topic cleared", how: "Finish a whole topic sheet", icon: "book", hue: "expert", check: (c) => n(c.topicsDone, 1) },
  { id: "topic-5", title: "Well rounded", how: "Finish five topic sheets", icon: "book", hue: "master", check: (c) => n(c.topicsDone, 5) },
  { id: "d2c-10", title: "C slayer", how: "Solve 10 from the Div 2 C ladder", icon: "target", hue: "specialist", check: (c) => n(c.d2c, 10) },
  { id: "d2d-10", title: "D tier", how: "Solve 10 from the Div 2 D ladder", icon: "target", hue: "cm", check: (c) => n(c.d2d, 10) },
  { id: "streak-3", title: "On a roll", how: "Solve something three days running", icon: "calendar", hue: "pupil", check: (c) => n(c.streakBest, 3) },
  { id: "streak-7", title: "Full week", how: "Keep a seven-day streak", icon: "calendar", hue: "expert", check: (c) => n(c.streakBest, 7) },
  { id: "streak-30", title: "Habit", how: "Keep a 30-day streak", icon: "calendar", hue: "master", check: (c) => n(c.streakBest, 30) },
  { id: "mock-1", title: "Under the clock", how: "Finish a mock round", icon: "timer", hue: "specialist", check: (c) => n(c.mocks, 1) },
  { id: "mock-perfect", title: "Full clear", how: "Solve every problem in a mock round", icon: "trophy", hue: "cm", check: (c) => n(c.perfectMock ? 1 : 0, 1) },
  { id: "perf-1600", title: "Expert pace", how: "Perform at 1600+ in a mock round", icon: "bolt", hue: "expert", check: (c) => n(c.bestPerf >= 1600 ? 1 : 0, 1) },
  { id: "timed-10", title: "Clocked in", how: "Time 10 solves with the timer", icon: "timer", hue: "pupil", check: (c) => n(c.timed, 10) },
  { id: "quick", title: "Quick draw", how: "Solve one at your level in under 20 minutes, timed", icon: "bolt", hue: "master", check: (c) => n(c.quick, 1) },
  { id: "revise-10", title: "Spaced out", how: "Log 10 revisions", icon: "star", hue: "specialist", check: (c) => n(c.revisions, 10) },
  { id: "notes-10", title: "Note keeper", how: "Write notes on 10 problems", icon: "note", hue: "expert", check: (c) => n(c.notes, 10) },
  { id: "rank-specialist", title: "Specialist", how: "Reach 1400 on Codeforces", icon: "trophy", hue: "specialist", check: (c) => n(c.maxRating >= 1400 ? 1 : 0, 1) },
  { id: "rank-expert", title: "Expert", how: "Reach 1600 on Codeforces", icon: "trophy", hue: "expert", check: (c) => n(c.maxRating >= 1600 ? 1 : 0, 1) },
  { id: "rank-cm", title: "Candidate Master", how: "Reach 1900 on Codeforces", icon: "trophy", hue: "cm", check: (c) => n(c.maxRating >= 1900 ? 1 : 0, 1) },
];

// ---------- upsolve queue: tried on Codeforces, never accepted ----------
export function upsolveQueue(sync: SyncData | null) {
  if (!sync) return [];
  const tried = sync.tried ?? {};
  return sync.attempted
    .map((id) => ({ id, n: tried[id]?.n ?? PROBLEMS[id]?.n ?? `Problem ${id}`, r: tried[id]?.r ?? PROBLEMS[id]?.r ?? 0, t: tried[id]?.t ?? 0 }))
    .sort((a, b) => b.t - a.t);
}
export const recentUpsolves = (sync: SyncData | null, days = 30) => upsolveQueue(sync).filter((u) => u.t * 1000 >= Date.now() - days * 86400_000);
