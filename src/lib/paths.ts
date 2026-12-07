// Guided paths: each roadmap stage turned into one ordered run of problems, split into short units.
//
// A path alternates three kinds of unit:
// - topic: learn one idea, then solve that topic's problems in the stage's rating range, easiest first
// - mixed: the next slice of the rating ladders, with no topic named (like a real round)
// - contest: real round problems at the stage's level (Div 3 and 4 below 1200, Div 2 above), as a checkpoint after every two topics
// Every problem in the stage's ladders, its Div 2 sheet and its topic sheets (within range) appears once.
import { PROBLEMS, sheetById } from "./data";
import { RESOURCES, type Resource } from "./resources";
import type { Status } from "./store";
import { STAGES, type Stage } from "./trainer";

export type UnitKind = "topic" | "mixed" | "contest";
export interface PathUnit {
  kind: UnitKind;
  title: string;
  note: string;
  sheet?: string; // topic sheet id
  resources: Resource[];
  problems: string[];
}
export interface Path {
  key: string; // stage start rating, e.g. "1200"
  from: number;
  to: number;
  title: string;
  goal: string;
  focus: string[];
  units: PathUnit[];
  problems: string[]; // every problem, in path order
  unitOf: Record<string, number>;
  next: string | null; // key of the following path
}
export interface PathState {
  startedAt: number;
  skipped: Record<string, number>; // problem id -> when it was skipped
}

const DIV2: Record<string, { label: string; minutes: number }> = {
  d34: { label: "Div 3 and 4", minutes: 25 },
  d2b: { label: "Div 2 B", minutes: 20 },
  d2c: { label: "Div 2 C", minutes: 40 },
  d2d: { label: "Div 2 D", minutes: 60 },
  d2e: { label: "Div 2 E", minutes: 75 },
};

const rating = (id: string) => PROBLEMS[id]?.r ?? 0;
const byRating = (ids: string[]) => [...ids].sort((a, b) => rating(a) - rating(b)); // stable: keeps sheet order within a rating
const within = (ids: string[], lo: number, hi: number) => ids.filter((id) => PROBLEMS[id] && rating(id) >= lo && rating(id) <= hi);

function split<T>(arr: T[], parts: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < parts; i++) out.push(arr.slice(Math.round((i * arr.length) / parts), Math.round(((i + 1) * arr.length) / parts)));
  return out;
}
const listJoin = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

function buildPath(s: Stage, idx: number): Path {
  const k = s.topics.length;
  const ladder = s.ladders.flatMap((id) => sheetById(id)?.problems ?? []);
  const [clo, chi] = s.contestRange ?? [s.from - 100, s.to + 100];
  const div2 = byRating(within(sheetById(s.div2)?.problems ?? [], clo, chi));
  const checkpoints = s.topics.map((_, i) => i % 2 === 1 || i === k - 1);
  const mixed = split(ladder, k);
  const contests = split(div2, checkpoints.filter(Boolean).length);
  const d2 = DIV2[s.div2] ?? { label: "Div 2", minutes: 45 };

  const raw: PathUnit[] = [];
  let c = 0;
  s.topics.forEach((t, i) => {
    const sh = sheetById(t);
    const title = (sh?.title ?? t).replace(" (bridge)", "");
    raw.push({
      kind: "topic",
      title,
      sheet: t,
      note: `Read up on ${title.toLowerCase()} first, then solve these from easiest to hardest.`,
      resources: (RESOURCES[t] ?? []).slice(0, 3),
      problems: byRating(within(sh?.problems ?? [], s.from - 100, s.to)),
    });
    const rs = [...new Set(mixed[i].map(rating))].sort((a, b) => a - b).map(String);
    raw.push({
      kind: "mixed",
      title: "Mixed practice",
      note: `From the ${listJoin(rs)} ${rs.length > 1 ? "ladders" : "ladder"}. No topic is given, just like in a round.`,
      resources: [],
      problems: mixed[i],
    });
    if (checkpoints[i])
      raw.push({
        kind: "contest",
        title: `${d2.label} check`,
        note: `Real ${d2.label} problems from recent rounds. Give each one ${d2.minutes} minutes before you open the editorial.`,
        resources: [],
        problems: contests[c++] ?? [],
      });
  });

  // each problem once, in the first unit that claims it
  const seen = new Set<string>();
  const units = raw
    .map((u) => ({ ...u, problems: u.problems.filter((id) => (seen.has(id) ? false : (seen.add(id), true))) }))
    .filter((u) => u.problems.length > 0)
    // long units are split into parts of about 12, so each one fits a sitting or two
    .flatMap((u) => {
      const parts = Math.ceil(u.problems.length / 12);
      if (u.problems.length <= 14 || parts < 2) return [u];
      return split(u.problems, parts).map((ps, j) => ({
        ...u,
        title: `${u.title}, part ${j + 1}`,
        note: j > 0 && u.kind === "topic" ? `More ${u.title.toLowerCase()}, a step harder than part ${j}.` : u.note,
        resources: j === 0 ? u.resources : [],
        problems: ps,
      }));
    });
  const problems = units.flatMap((u) => u.problems);
  const unitOf: Record<string, number> = {};
  units.forEach((u, i) => u.problems.forEach((id) => (unitOf[id] = i)));
  return {
    key: String(s.from),
    from: s.from,
    to: s.to,
    title: s.title,
    goal: s.goal,
    focus: s.focus,
    units,
    problems,
    unitOf,
    next: STAGES[idx + 1] ? String(STAGES[idx + 1].from) : null,
  };
}

export const PATHS: Path[] = STAGES.map(buildPath);
export const pathByKey = (key: string) => PATHS.find((p) => p.key === key);

export function pathDone(path: Path, status: (id: string) => Status) {
  return path.problems.filter((id) => status(id) === "solved").length;
}

// Where the path continues after position `after` (-1 = from the start): the next unsolved problem that
// wasn't skipped, wrapping around; then skipped ones; null once everything is solved.
export function nextInPath(path: Path, status: (id: string) => Status, skipped: Record<string, number>, after = -1): string | null {
  const n = path.problems.length;
  let fallback: string | null = null;
  for (let step = 1; step <= n; step++) {
    const id = path.problems[(after + step + n) % n];
    if (status(id) === "solved") continue;
    if (!skipped[id]) return id;
    fallback ??= id;
  }
  return fallback;
}

export const pathHours = (path: Path) => Math.round((path.problems.length * 40) / 60 / 5) * 5; // ~40 min a problem
