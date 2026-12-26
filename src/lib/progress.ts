// The part of the saved state that follows you between devices, and how two copies of it combine.
// Codeforces sync data isn't included: it's re-fetched from your handle on each device.
import { DEFAULT, type Persisted } from "./store";

export const SYNCED = ["handle", "codechef", "friends", "manual", "starred", "revCount", "notes", "settings", "mockHistory", "solveTimes", "feel", "badges", "badgesSeeded", "learned", "paths", "activePath", "coachId"] as const;
export type Progress = Pick<Persisted, (typeof SYNCED)[number]>;

export function pickProgress(s: Persisted): Progress {
  const out = {} as Record<string, unknown>;
  for (const k of SYNCED) out[k] = s[k];
  return out as Progress;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
function numMap(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (isObj(v)) for (const [k, x] of Object.entries(v)) if (typeof x === "number" && Number.isFinite(x)) out[k] = x;
  return out;
}

// Parses a cloud copy defensively: anything missing or malformed falls back to the default.
export function parseProgress(json: string): Progress | null {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isObj(raw)) return null;
  const notes: Record<string, string> = {};
  if (isObj(raw.notes)) for (const [k, x] of Object.entries(raw.notes)) if (typeof x === "string") notes[k] = x;
  const feel: Progress["feel"] = {};
  if (isObj(raw.feel)) for (const [k, x] of Object.entries(raw.feel)) if (x === 1 || x === 2 || x === 3) feel[k] = x;
  return {
    handle: typeof raw.handle === "string" ? raw.handle : "",
    codechef: typeof raw.codechef === "string" ? raw.codechef : "",
    friends: Array.isArray(raw.friends) ? raw.friends.filter((f): f is string => typeof f === "string") : [],
    manual: numMap(raw.manual),
    learned: numMap(raw.learned),
    starred: numMap(raw.starred),
    revCount: numMap(raw.revCount),
    notes,
    settings: { ...DEFAULT.settings, ...(isObj(raw.settings) ? (raw.settings as Partial<Persisted["settings"]>) : {}) },
    mockHistory: Array.isArray(raw.mockHistory) ? (raw.mockHistory.filter((m) => isObj(m) && typeof m.at === "number") as Progress["mockHistory"]) : [],
    solveTimes: numMap(raw.solveTimes),
    feel,
    badges: numMap(raw.badges),
    badgesSeeded: raw.badgesSeeded === true,
    paths: parsePaths(raw.paths),
    activePath: typeof raw.activePath === "string" ? raw.activePath : null,
    coachId: typeof raw.coachId === "string" ? raw.coachId : null,
  };
}

function parsePaths(v: unknown): Progress["paths"] {
  const out: Progress["paths"] = {};
  if (isObj(v))
    for (const [k, x] of Object.entries(v))
      if (isObj(x) && typeof x.startedAt === "number") out[k] = { startedAt: x.startedAt, skipped: numMap(x.skipped) };
  return out;
}

function unionNum(a: Record<string, number>, b: Record<string, number>, pick: (x: number, y: number) => number) {
  const out = { ...b, ...a };
  for (const k of Object.keys(a)) if (k in b) out[k] = pick(a[k], b[k]);
  return out;
}

// Combines two copies. Solves, stars, badges and notes from either side are kept; where both sides
// set the same single value (handle, settings, a note, how a problem felt), `base` wins.
export function mergeProgress(base: Progress, other: Progress): Progress {
  const friends = [...base.friends];
  for (const f of other.friends) if (!friends.some((g) => g.toLowerCase() === f.toLowerCase())) friends.push(f);
  const notes = { ...other.notes };
  for (const [k, v] of Object.entries(base.notes)) if (v.trim()) notes[k] = v;
  const seen = new Set(base.mockHistory.map((m) => m.at));
  const mockHistory = [...base.mockHistory, ...other.mockHistory.filter((m) => !seen.has(m.at))].sort((a, b) => a.at - b.at).slice(-50);
  return {
    handle: base.handle || other.handle,
    codechef: base.codechef || other.codechef,
    friends,
    manual: unionNum(base.manual, other.manual, Math.min),
    learned: unionNum(base.learned, other.learned, Math.min),
    starred: unionNum(base.starred, other.starred, Math.max),
    revCount: unionNum(base.revCount, other.revCount, Math.max),
    notes,
    settings: { ...other.settings, ...base.settings },
    mockHistory,
    solveTimes: unionNum(base.solveTimes, other.solveTimes, Math.min),
    feel: { ...other.feel, ...base.feel },
    badges: unionNum(base.badges, other.badges, Math.min),
    badgesSeeded: base.badgesSeeded || other.badgesSeeded,
    paths: mergePaths(base.paths, other.paths),
    activePath: base.activePath ?? other.activePath,
    coachId: base.coachId ?? other.coachId, // "" (switched off) also wins over an older link
  };
}

function mergePaths(a: Progress["paths"], b: Progress["paths"]): Progress["paths"] {
  const out = { ...b, ...a };
  for (const k of Object.keys(a))
    if (b[k]) out[k] = { startedAt: Math.min(a[k].startedAt, b[k].startedAt), skipped: { ...b[k].skipped, ...a[k].skipped } };
  return out;
}

// True when a copy holds nothing worth keeping (a fresh device).
export function isEmptyProgress(p: Progress): boolean {
  return !p.handle && !Object.keys(p.learned).length && !Object.keys(p.manual).length && !Object.keys(p.starred).length && !Object.keys(p.notes).length && !p.mockHistory.length;
}
