// The week-by-week prep plan: which CSES tasks, handbook chapters, ladder problems, contests and DSA
// patterns belong to which week, plus the rating targets. Weeks start on Monday.
//
// Problems come from three places and are never repeated within the plan:
// - CSES sections, by position in the section
// - the site's own Codeforces sheets (the rating ladders stand in for the CP-31 bands of the same rating)
// - the DSA track, in the last weeks
import { PROBLEMS, sheetById } from "./data";
import { CORE } from "./dsa";
import { csesById } from "./extras";
import type { Status } from "./store";

export interface PlanItem {
  key: string; // stable: ticks are saved under it
  kind: "problems" | "read" | "contest" | "practice";
  title: string;
  note?: string;
  href?: string; // where it opens (a "#/..." address or a site)
  problems: string[];
  stretch?: boolean;
}
export interface PlanWeek {
  n: number;
  start: Date;
  end: Date; // Sunday, end of day
  title: string;
  items: PlanItem[];
  problems: string[]; // everything that isn't stretch
}
export const CHECKPOINTS = [
  { rating: 1250, by: new Date(2027, 0, 3, 23, 59, 59) },
  { rating: 1450, by: new Date(2027, 1, 28, 23, 59, 59) },
  { rating: 1600, by: new Date(2027, 3, 30, 23, 59, 59) },
  { rating: 1700, by: new Date(2027, 5, 15, 23, 59, 59) },
];

type Draft = Omit<PlanItem, "key"> & { key: string };

// ---------- item builders ----------
const HANDBOOK: Record<number, [string, number]> = {
  // chapter -> title, page in the PDF file
  1: ["Introduction", 13], 2: ["Time complexity", 27], 3: ["Sorting", 35], 4: ["Data structures", 45], 5: ["Complete search", 57],
  6: ["Greedy algorithms", 67], 7: ["Dynamic programming", 75], 8: ["Amortized analysis", 87], 9: ["Range queries", 93],
  10: ["Bit manipulation", 105], 11: ["Basics of graphs", 119], 12: ["Graph traversal", 127], 13: ["Shortest paths", 133],
  14: ["Tree algorithms", 143], 15: ["Spanning trees", 151], 16: ["Directed graphs", 159], 18: ["Tree queries", 173],
  21: ["Number theory", 207], 22: ["Combinatorics", 217], 24: ["Probability", 235], 25: ["Game theory", 245],
  26: ["String algorithms", 253], 28: ["Segment trees revisited", 267],
};
const read = (ch: number, note?: string): Draft => ({
  key: `ch${ch}`,
  kind: "read",
  title: `Handbook chapter ${ch}: ${HANDBOOK[ch][0]}`,
  note,
  href: `https://cses.fi/book/book.pdf#page=${HANDBOOK[ch][1]}`,
  problems: [],
});

const ranges = (ns: number[]) => {
  const out: string[] = [];
  for (let i = 0; i < ns.length; ) {
    let j = i;
    while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++;
    out.push(j > i ? `${ns[i]} to ${ns[j]}` : `${ns[i]}`);
    i = j + 1;
  }
  return out.join(", ");
};
const span = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const cses = (section: string, at: number[], label?: string, extra: Partial<Draft> = {}): Draft => {
  const s = csesById(section)!;
  const where = `${s.title} ${ranges(at)}`;
  return { key: `cses-${section}-${at[0]}`, kind: "problems", title: label ? `CSES ${label}` : `CSES ${where}`, note: label ? where : undefined, href: `#/cses/${section}`, problems: at.map((k) => s.problems[k - 1]), ...extra };
};
/** The first `count` problems of a sheet within a rating range, after skipping `from`. */
const sheet = (id: string, lo: number, hi: number, count: number, title: string, from = 0, extra: Partial<Draft> = {}): Draft => ({
  key: `cf-${id}-${lo}-${from}`,
  kind: "problems",
  title,
  href: `#/sheet/${id}`,
  problems: sheetById(id)!.problems.filter((p) => PROBLEMS[p].r >= lo && PROBLEMS[p].r <= hi).slice(from, from + count),
  ...extra,
});
const ladder = (r: number, a: number, b: number, extra: Partial<Draft> = {}): Draft => sheet(`r${r}`, r, r, b - a + 1, `${r} ladder, ${a} to ${b}`, a - 1, extra);
const cf: Draft = { key: "cf-round", kind: "contest", title: "Codeforces round", note: "Rated, or a virtual one. Upsolve one problem past your last solve.", href: "#/contests", problems: [] };
const cf2: Draft = { ...cf, key: "cf-round-2", title: "Second Codeforces round" };
const abc: Draft = { key: "abc", kind: "contest", title: "AtCoder Beginner Contest", note: "Saturday, 5:30 pm IST. Aim for C to E, then upsolve.", href: "https://atcoder.jp/contests/", problems: [] };
const mock = (n: number): Draft => ({ key: `mock-${n}`, kind: "practice", title: `Mock assessment ${n}`, note: "75 minutes, four problems, no breaks.", href: "#/practice", problems: [] });
const mistakes: Draft = { key: "mistakes", kind: "practice", title: "Go through your mistakes", note: "Re-solve what you saved or didn't get, without looking.", href: "#/revise", problems: [] };
const dsa = (id: string, extra: Partial<Draft> = {}): Draft => {
  const p = CORE.find((x) => x.id === id)!;
  return { key: `dsa-${id}`, kind: "problems", title: `DSA: ${p.title.toLowerCase()}`, href: `#/dsa/${id}`, problems: p.problems, ...extra };
};
const STRETCH = { stretch: true };

// ---------- the weeks ----------
const FIRST = new Date(2026, 10, 30); // Monday 30 November 2026
const DRAFT: [string, Draft[]][] = [
  ["Restart: introductory problems", [read(1), read(2), cses("intro", span(1, 12)), cf, abc]],
  ["Sorting, two pointers, binary search", [read(3), read(5), read(8, "Two pointers and the sliding window minimum."), cses("intro", span(13, 24)), cses("sort", span(1, 8)), sheet("twoptr", 1200, 1300, 3, "Two pointers"), sheet("binsearch", 1200, 1300, 4, "Binary search on the answer"), cf, cf2, abc]],
  ["Prefix sums and greedy", [read(4), read(6), read(9, "The static part: prefix sums."), cses("sort", span(9, 20)), sheet("prefix", 1200, 1400, 4, "Prefix sums and difference arrays"), sheet("greedy", 1200, 1300, 4, "Greedy"), cf, cf2, abc]],
  ["Finish sorting and searching", [read(10), cses("sort", span(21, 35)), sheet("bits", 1200, 1300, 4, "Bit manipulation"), ladder(1200, 1, 10, { note: "In place of the CP-31 1200 band." }), cf, cf2, abc]],
  ["Graphs: BFS and DFS", [read(11), read(12), cses("graph", span(1, 8)), sheet("graphs", 1200, 1300, 4, "Graph traversal"), cf, cf2, abc]],
  ["Shortest paths, DSU, topological sort", [read(13), read(15), read(16), cses("graph", span(9, 14)), cses("graph", [15, 16, 17], "Topological sort"), cses("graph", [22, 23], "Disjoint sets"), cf, abc]],
  ["DP: knapsack, LIS, grids", [read(7), cses("dp", span(1, 7)), cses("dp", [18], "Longest increasing subsequence"), cf, abc]],
  ["DP: two sequences, intervals, bitmasks", [cses("dp", span(8, 13)), cses("dp", [15], "Interval DP"), cses("dp", [20], "Bitmask DP"), cf, abc]],
  ["Number theory", [read(21), read(22), cses("math", span(1, 6)), cses("math", [11, 12, 13], "nCr mod p"), sheet("numtheory", 1200, 1400, 4, "Number theory"), cf, abc]],
  ["1300 ladder", [ladder(1300, 1, 10, { note: "In place of the CP-31 1300 band." }), cf, abc]],
  ["Mixed graphs and DP", [cses("dp", [14, 16, 17, 19], "More DP"), cses("graph", span(18, 21), "More graphs"), cf, abc]],
  ["Trees", [read(14), cses("tree", span(1, 5)), sheet("trees", 1200, 1400, 4, "Trees"), cf, abc]],
  ["Checkpoint and mistakes", [mistakes, ladder(1400, 1, 10, { ...STRETCH, note: "In place of the CP-31 1400 band." }), cf, abc]],
  ["LCA and rerooting", [read(18), cses("tree", span(6, 12)), cf, abc]],
  ["Segment and Fenwick trees", [read(9), read(28, "Lazy propagation.") , cses("range", span(1, 8)), cses("range", [19, 22], "Lazy propagation", STRETCH), cf, abc]],
  ["Strings: hashing and KMP", [read(26), cses("string", [2, 3, 4, 6], "String matching"), sheet("strings", 1300, 1500, 4, "Strings"), cf, abc]],
  ["Counting and expected value", [read(24), cses("math", [14, 17, 18], "Combinatorics"), cses("math", span(28, 31), "Expected value and probability"), sheet("combi", 1300, 1500, 4, "Combinatorics"), cf, abc]],
  ["Mixed practice, 1500", [ladder(1500, 1, 10), cf, abc]],
  ["Mixed practice, 1600", [ladder(1600, 1, 10), cf, abc]],
  ["Light week", [ladder(1600, 11, 15), cf]],
  ["Exam week", [cf]],
  ["Exam week, checkpoint", [cf]],
  ["Digit DP and DP on trees", [cses("dp", [22], "Digit DP"), sheet("trees", 1600, 1700, 6, "DP on trees"), sheet("dp", 1600, 1700, 8, "Harder DP"), cf, cf2, abc]],
  ["Game theory and constructive problems", [read(25), cses("math", span(32, 36), "Nim and Grundy numbers"), sheet("games", 1400, 1600, 5, "Game theory"), sheet("constructive", 1500, 1600, 6, "Constructive"), cf, cf2, abc]],
  ["First mock assessment", [mock(1), sheet("d2c", 1500, 1600, 8, "Div 2 C, timed"), cf, abc]],
  ["Mock assessment and interview DSA", [mock(2), dsa("linked-list"), dsa("stack"), dsa("sliding-window"), cf, abc]],
  ["Mock assessment", [mock(3), sheet("d2c", 1700, 1700, 6, "Div 2 C, the hard ones"), cf, abc]],
  ["Mocks and interview DSA", [mock(4), mock(5), mock(6), dsa("trees"), dsa("tries"), dsa("heap"), cf]],
  ["Checkpoint: final form", [mock(7), mock(8), mock(9), dsa("backtracking", STRETCH), dsa("intervals", STRETCH), cf, abc]],
];

const used = new Set<string>();
export const PLAN: PlanWeek[] = DRAFT.map(([title, drafts], i) => {
  const start = new Date(FIRST.getFullYear(), FIRST.getMonth(), FIRST.getDate() + 7 * i);
  const items = drafts.map((d) => ({
    ...d,
    key: `plan:${i + 1}:${d.key}`,
    problems: d.problems.filter((p) => (used.has(p) ? false : (used.add(p), true))),
  }));
  return {
    n: i + 1,
    start,
    end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59),
    title,
    items,
    problems: items.filter((x) => !x.stretch).flatMap((x) => x.problems),
  };
});

/** Index of the week that holds `now`; clamped to the plan's first and last weeks. */
export function weekIndex(now = new Date()) {
  const i = PLAN.findIndex((w) => now <= w.end);
  return i === -1 ? PLAN.length - 1 : i;
}
const day = (d: Date, month = true) => d.toLocaleDateString("en-GB", month ? { day: "numeric", month: "short" } : { day: "numeric" });
export const weekDates = (w: PlanWeek) => `${day(w.start, w.start.getMonth() !== w.end.getMonth())} to ${day(w.end)}`;
export const shortDate = (d: Date) => day(d);

type StatusFn = (id: string) => Status;
export const itemDone = (it: PlanItem, status: StatusFn, ticks: Record<string, number>) =>
  it.problems.length ? it.problems.every((p) => status(p) === "solved") : ticks[it.key] !== undefined;

/** Unsolved problems up to and including the current week, oldest first; then the weeks ahead. */
export function planQueue(status: StatusFn, now = new Date()) {
  const cur = weekIndex(now);
  const open: { id: string; week: number }[] = [];
  PLAN.forEach((w) => w.problems.forEach((id) => status(id) !== "solved" && open.push({ id, week: w.n })));
  return { queue: open, behind: open.filter((o) => o.week <= cur).length };
}
