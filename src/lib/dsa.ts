// The interview DSA track. Most of the NeetCode 150 repeats what the CP sheets already train, so it's split:
// - core: patterns contests rarely ask in this form. Do all of these.
// - covered: patterns the CP sheets train harder. Do the two or three check problems, and only open the
//   rest if a check goes badly.
import { LEETCODE } from "./extras";
import type { Resource } from "./resources";
import type { Status } from "./store";

export interface Pattern {
  id: string;
  title: string;
  why: string;
  resources: Resource[];
  problems: string[]; // the ones to do
  rest: string[]; // optional: covered by CP
  sheet?: string; // the CP topic sheet that covers it
}

const lc = (slug: string) => `lc:${slug}`;
const article = (title: string, url: string): Resource => ({ title, url, kind: "Article" });

const core = (id: string, title: string, key: string, why: string, resources: Resource[]): Pattern => ({ id, title, why, resources, problems: LEETCODE[key], rest: [] });
const covered = (id: string, title: string, key: string, sheet: string, why: string, checks: string[]): Pattern => {
  const problems = checks.map(lc);
  return { id, title, why, resources: [], problems, rest: LEETCODE[key].filter((p) => !problems.includes(p)), sheet };
};

export const CORE: Pattern[] = [
  core("linked-list", "Linked lists", "Linked List", "Contests never ask for pointer surgery, interviews ask for it all the time. LRU cache is the one to know cold.", [
    article("Linked lists, visualised", "https://visualgo.net/en/list"),
  ]),
  core("stack", "Stack", "Stack", "Matching brackets and the monotonic stack: for each element, find the next one that's bigger or smaller.", [
    article("Stacks and monotonic stacks", "https://usaco.guide/gold/stacks"),
  ]),
  core("sliding-window", "Sliding window", "Sliding Window", "You know two pointers from CP. Here the window also carries counts, which is the version interviews like.", [
    article("Sliding window", "https://usaco.guide/gold/sliding-window"),
  ]),
  core("trees", "Binary trees", "Trees", "CP trees are adjacency lists. Interview trees are nodes with left and right, solved by short recursive functions.", [
    article("Binary search trees, visualised", "https://visualgo.net/en/bst"),
  ]),
  core("tries", "Tries", "Tries", "A tree of letters for prefix lookups. Three problems cover it.", [article("Aho-Corasick: the trie part", "https://cp-algorithms.com/string/aho_corasick.html")]),
  core("heap", "Heap and design", "Heap / Priority Queue", "Top k, running median and scheduling with a priority queue, plus design questions like Twitter.", [
    article("Binary heap, visualised", "https://visualgo.net/en/heap"),
  ]),
  core("backtracking", "Backtracking", "Backtracking", "Choose, recurse, undo. The same template solves all nine.", [
    article("Complete search with recursion", "https://usaco.guide/bronze/complete-rec"),
  ]),
  core("intervals", "Intervals", "Intervals", "Sort by start or end, then sweep. Short, and very common in online assessments.", [
    article("Greedy with sorting", "https://usaco.guide/silver/greedy-sorting"),
  ]),
];

export const COVERED: Pattern[] = [
  covered("arrays", "Arrays and hashing", "Arrays & Hashing", "prefix", "Prefix sums, sorting and maps from your CP sheets.", ["product-of-array-except-self", "top-k-frequent-elements", "longest-consecutive-sequence"]),
  covered("two-pointers", "Two pointers", "Two Pointers", "twoptr", "Same idea as the CP sheet, on smaller inputs.", ["3sum", "trapping-rain-water"]),
  covered("binary-search", "Binary search", "Binary Search", "binsearch", "CP goes further with binary search on the answer. Rotated arrays are the interview twist.", ["search-in-rotated-sorted-array", "median-of-two-sorted-arrays"]),
  covered("graphs", "Graphs", "Graphs", "graphs", "BFS, DFS and topological sort from the Graphs sheet and CSES.", ["clone-graph", "course-schedule-ii", "word-ladder"]),
  covered("advanced-graphs", "Weighted graphs", "Advanced Graphs", "shortest", "Dijkstra and spanning trees from the Shortest Paths and DSU sheets.", ["cheapest-flights-within-k-stops", "reconstruct-itinerary"]),
  covered("dp-1d", "1-D DP", "1-D Dynamic Programming", "dp", "CSES DP covers coin change, LIS and subset sums.", ["house-robber-ii", "word-break", "decode-ways"]),
  covered("dp-2d", "2-D DP", "2-D Dynamic Programming", "dp", "CSES DP covers edit distance, LCS and grid paths.", ["best-time-to-buy-and-sell-stock-with-cooldown", "regular-expression-matching"]),
  covered("greedy", "Greedy", "Greedy", "greedy", "The CP sheet asks for the same moves on harder problems.", ["jump-game-ii", "gas-station"]),
  covered("math", "Matrices and math", "Math & Geometry", "math", "The math is easy after CP. Doing it in place on a matrix is the part to practise.", ["rotate-image", "spiral-matrix"]),
  covered("bits", "Bit manipulation", "Bit Manipulation", "bits", "The CP sheet is much harder than these.", ["sum-of-two-integers"]),
];
export const PATTERNS = [...CORE, ...COVERED];
export const patternById = (id: string) => PATTERNS.find((p) => p.id === id);
export const CORE_IDS = CORE.flatMap((p) => p.problems);
export const CHECK_IDS = COVERED.flatMap((p) => p.problems);

// Interview problems that are close to a CSES task. Once the CSES one is solved, the interview one can be skipped.
const TWINS: Record<string, string> = {
  "two-sum": "1640",
  "3sum": "1641",
  "missing-number": "1083",
  "powx-n": "1095",
  "maximum-subarray": "1643",
  "koko-eating-bananas": "1620",
  "n-queens": "1624",
  "meeting-rooms-ii": "1619",
  "non-overlapping-intervals": "1629",
  "number-of-islands": "1192",
  "course-schedule": "1679",
  "course-schedule-ii": "1679",
  "network-delay-time": "1671",
  "min-cost-to-connect-all-points": "1675",
  "coin-change": "1634",
  "coin-change-ii": "1636",
  "climbing-stairs": "1633",
  "partition-equal-subset-sum": "1093",
  "longest-increasing-subsequence": "1145",
  "longest-common-subsequence": "3403",
  "edit-distance": "1639",
  "unique-paths": "1638",
};
export const twinOf = (id: string): string | null => {
  const t = id.startsWith("lc:") ? TWINS[id.slice(3)] : undefined;
  return t ? `cses:${t}` : null;
};
/** Solved, or its CSES twin is. */
export const dsaDone = (id: string, status: (id: string) => Status) => {
  if (status(id) === "solved") return true;
  const t = twinOf(id);
  return t !== null && status(t) === "solved";
};
