import type { SyncData } from "./cf";
import { ANALYSIS, PROBLEMS, sheetById } from "./data";
import { TAG_TO_TOPIC } from "./resources";
import type { Status } from "./store";

/** The rating to practise at: about 200 above your current rating, within the sheet's range. */
export function practiceLevel(rating: number | null) {
  const base = rating ?? 800;
  return Math.max(800, Math.min(2100, Math.floor(base / 100) * 100 + 200));
}

const CORE_TAGS = [
  "greedy", "math", "constructive algorithms", "dp", "binary search", "data structures", "number theory",
  "bitmasks", "two pointers", "combinatorics", "dfs and similar", "graphs", "trees", "strings", "dsu", "games",
];

export interface TagRow {
  tag: string;
  solved: number;
  avg: number;
  yourShare: number; // % of your rated solves with this tag
  metaShare: number; // % of recent contest problems near your level with this tag
  ratio: number; // yourShare / metaShare
  topic?: string;
}

export function metaBand(level: number) {
  let best = ANALYSIS.tagTrends[0];
  for (const b of ANALYSIS.tagTrends) if (Math.abs((b.lo + b.hi) / 2 - level) < Math.abs((best.lo + best.hi) / 2 - level)) best = b;
  return best;
}

export function tagReport(sync: SyncData | null, level: number): TagRow[] {
  const band = metaBand(level);
  const total = sync ? Object.values(sync.ratingDist).reduce((a, b) => a + b, 0) : 0;
  return CORE_TAGS.map((tag) => {
    const st = sync?.tagStats[tag];
    const metaShare = band.tags.find((t) => t.tag === tag)?.now ?? 0;
    const yourShare = total && st ? (st.n / total) * 100 : 0;
    return {
      tag,
      solved: st?.n ?? 0,
      avg: st ? Math.round(st.sum / st.n) : 0,
      yourShare,
      metaShare,
      ratio: metaShare ? yourShare / metaShare : 1,
      topic: TAG_TO_TOPIC[tag],
    };
  })
    .filter((r) => r.metaShare >= 4)
    .sort((a, b) => b.metaShare - a.metaShare);
}

export function weakTags(sync: SyncData | null, level: number, n = 3) {
  if (!sync) return [];
  return tagReport(sync, level)
    .filter((r) => r.topic && r.metaShare >= 8)
    .sort((a, b) => a.ratio - b.ratio)
    .slice(0, n);
}

export interface Pick {
  id: string;
  reason: string;
  sheet: string;
}

export function nextUp(status: (id: string) => Status, sync: SyncData | null, rating: number | null): Pick[] {
  const level = practiceLevel(rating);
  const picks: Pick[] = [];
  const taken = new Set<string>();
  const firstOpen = (sheetId: string, lo = 0, hi = 9999) => {
    const sh = sheetById(sheetId);
    if (!sh) return null;
    return sh.problems.find((id) => !taken.has(id) && status(id) !== "solved" && PROBLEMS[id].r >= lo && PROBLEMS[id].r <= hi) ?? null;
  };
  const add = (id: string | null, reason: string, sheet: string) => {
    if (!id) return;
    taken.add(id);
    picks.push({ id, reason, sheet });
  };

  // 1. the ladder at your practice level (fall back one level if it's done)
  for (const r of [level - 100, level, level + 100]) {
    const id = firstOpen(`r${r}`);
    if (id) {
      add(id, `Next in the ${r} ladder`, `r${r}`);
      break;
    }
  }
  // 2. your weakest topic compared to recent contests
  const weak = weakTags(sync, level, 3);
  for (const w of weak) {
    const id = firstOpen(w.topic!, level - 300, level + 200);
    if (id) {
      add(id, `${cap(w.tag)} shows up in ${Math.round(w.metaShare)}% of problems at your level`, w.topic!);
      break;
    }
  }
  // 3. a real round problem at the right slot
  const d2 = level <= 1200 ? "d34" : level < 1700 ? "d2c" : "d2d";
  const label = { d34: "Div 3 or 4", d2c: "Div 2 C", d2d: "Div 2 D" }[d2];
  add(firstOpen(d2, level - 200, level + 200), `Real ${label} at your level`, d2);
  // fill up
  for (const r of [level, level + 100, level - 100]) {
    if (picks.length >= 3) break;
    add(firstOpen(`r${r}`), `From the ${r} ladder`, `r${r}`);
  }
  return picks.slice(0, 3);
}

export const cap = (s: string) =>
  ({ dp: "DP", dsu: "DSU", "dfs and similar": "DFS and similar" })[s] ?? s.charAt(0).toUpperCase() + s.slice(1);

export function streak(acDays: Record<string, number> | undefined) {
  if (!acDays) return { current: 0, best: 0 };
  const has = (d: Date) => {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return (acDays[k] || 0) > 0;
  };
  const d = new Date();
  if (!has(d)) d.setDate(d.getDate() - 1); // today not done yet: streak can still continue
  let current = 0;
  while (has(d)) {
    current++;
    d.setDate(d.getDate() - 1);
  }
  // best within the stored window
  const keys = Object.keys(acDays).filter((k) => acDays[k] > 0).sort();
  let best = 0, run = 0, prev: number | null = null;
  for (const k of keys) {
    const t = new Date(k + "T00:00:00").getTime();
    run = prev !== null && Math.round((t - prev) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return { current, best: Math.max(best, current) };
}
