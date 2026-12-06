import raw from "../data/sheet.json";

export interface Problem {
  c: number;
  i: string;
  n: string;
  r: number;
  tg: string[];
  s: number;
}
export interface Sheet {
  id: string;
  title: string;
  subtitle: string;
  tags?: string[];
  problems: string[];
}
export interface Section {
  id: string;
  title: string;
  blurb: string;
  sheets: Sheet[];
}
interface Quant {
  p25: number;
  med: number;
  p75: number;
  n: number;
}
export interface Analysis {
  indexStats: Record<string, Record<string, Quant>>;
  tagTrends: { lo: number; hi: number; nNow: number; nThen: number; tags: { tag: string; now: number; then: number }[] }[];
  analyzedContests: number;
  analyzedProblems: number;
}
interface SheetData {
  generatedAt: string;
  sections: Section[];
  problems: Record<string, Problem>;
  contests: Record<string, { n: string; t: number }>;
  analysis: Analysis;
}

export const DATA = raw as unknown as SheetData;
export const SECTIONS = DATA.sections;
export const PROBLEMS = DATA.problems;
export const CONTESTS = DATA.contests;
export const ANALYSIS = DATA.analysis;

export const ALL_SHEETS: (Sheet & { section: Section })[] = SECTIONS.flatMap((s) =>
  s.sheets.map((sh) => ({ ...sh, section: s }))
);
export const sheetById = (id: string) => ALL_SHEETS.find((s) => s.id === id);
export const ALL_PROBLEM_IDS = Object.keys(PROBLEMS);

// ---------- ranks ----------
export interface Rank {
  key: string;
  name: string;
  min: number;
}
export const RANKS: Rank[] = [
  { key: "newbie", name: "Newbie", min: -Infinity },
  { key: "pupil", name: "Pupil", min: 1200 },
  { key: "specialist", name: "Specialist", min: 1400 },
  { key: "expert", name: "Expert", min: 1600 },
  { key: "cm", name: "Candidate Master", min: 1900 },
  { key: "master", name: "Master", min: 2100 },
  { key: "im", name: "International Master", min: 2300 },
  { key: "gm", name: "Grandmaster", min: 2400 },
  { key: "igm", name: "International Grandmaster", min: 2600 },
  { key: "lgm", name: "Legendary Grandmaster", min: 3000 },
];
export function rankOf(rating: number | undefined | null): Rank {
  if (rating == null) return RANKS[0];
  let r = RANKS[0];
  for (const k of RANKS) if (rating >= k.min) r = k;
  return r;
}
export function nextRank(rating: number | undefined | null): Rank | null {
  const cur = rankOf(rating ?? 0);
  const i = RANKS.indexOf(cur);
  return RANKS[i + 1] ?? null;
}
export const rankVar = (rating: number | undefined | null) => `var(--rk-${rankOf(rating).key})`;

// ---------- links ----------
export const pid = (c: number, i: string) => `${c}${i}`;
export const problemUrl = (p: Problem) => `https://codeforces.com/problemset/problem/${p.c}/${p.i}`;
export const contestName = (p: Problem) => CONTESTS[p.c]?.n ?? `Contest ${p.c}`;
export const contestYear = (p: Problem) => (CONTESTS[p.c] ? new Date(CONTESTS[p.c].t * 1000).getFullYear() : 0);
export function editorialUrl(c: number, cname?: string) {
  const q = cname ? `"${cname}" editorial site:codeforces.com` : `codeforces ${c} editorial`;
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}
export function videoUrl(c: number, i: string, name: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`codeforces ${c}${i} ${name} solution`)}`;
}
export const submitUrl = (c: number, i: string) => `https://codeforces.com/problemset/submit/${c}/${i}`;
export const statusUrl = (c: number, i: string) => `https://codeforces.com/problemset/status/${c}/problem/${i}`;

export function shortContest(name: string) {
  return name
    .replace(/Codeforces Round\s*#?/i, "Round ")
    .replace(/Educational Codeforces Round/i, "Edu Round")
    .replace(/\(Rated for Div\.\s*2\)/i, "")
    .replace(/\s+/g, " ")
    .trim();
}
