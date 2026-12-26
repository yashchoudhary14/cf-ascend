// Thin client for the public Codeforces API. Calls are queued ~1.1s apart and
// retried on "Call limit exceeded", so the whole app stays within CF's limits.
const API = "https://codeforces.com/api/";
let last = 0;
let chain: Promise<unknown> = Promise.resolve();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class CFError extends Error {}

export function cf<T>(method: string): Promise<T> {
  const run = async (): Promise<T> => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const gap = 1100 - (Date.now() - last);
      if (gap > 0) await wait(gap);
      last = Date.now();
      let json: { status: string; result?: T; comment?: string };
      try {
        const res = await fetch(API + method);
        json = await res.json();
      } catch {
        if (attempt === 3) throw new CFError("Can't reach Codeforces. Check your connection and try again.");
        await wait(1500 * (attempt + 1));
        continue;
      }
      if (json.status === "OK") return json.result as T;
      const msg = json.comment || "Codeforces returned an error.";
      if (/limit exceeded/i.test(msg)) {
        await wait(2200 * (attempt + 1));
        continue;
      }
      if (/not found/i.test(msg)) throw new CFError(msg.replace(/^handles?: /i, ""));
      throw new CFError(msg);
    }
    throw new CFError("Codeforces is rate-limiting requests. Wait a few seconds and sync again.");
  };
  const p = chain.then(run, run);
  chain = p.catch(() => undefined);
  return p;
}

// ---------- types ----------
export interface CFUser {
  handle: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
  maxRank?: string;
  titlePhoto?: string;
}
interface CFSubmission {
  id: number;
  contestId?: number;
  creationTimeSeconds: number;
  problem: { contestId?: number; index: string; name: string; rating?: number; tags: string[] };
  verdict?: string;
  author?: { participantType?: string; startTimeSeconds?: number };
}
interface CFRatingChange {
  contestId: number;
  contestName: string;
  rank: number;
  ratingUpdateTimeSeconds: number;
  oldRating: number;
  newRating: number;
}
export interface CFContest {
  id: number;
  name: string;
  phase: string;
  startTimeSeconds?: number;
  durationSeconds: number;
  type: string;
}
export interface CFProblem {
  contestId: number;
  index: string;
  name: string;
  rating?: number;
  tags: string[];
}

export interface SyncData {
  at: number;
  user: CFUser;
  solved: Record<string, number>; // problem id -> first AC (unix s)
  attempted: string[]; // tried, never accepted
  tried?: Record<string, { n: string; r?: number; t: number }>; // name, rating and last try of those problems
  days: Record<string, number>; // YYYY-MM-DD -> submissions that day (last ~400 days)
  acDays: Record<string, number>; // YYYY-MM-DD -> new problems solved that day
  tagStats: Record<string, { n: number; sum: number }>; // solved count & rating sum per tag (rated problems)
  ratingDist: Record<string, number>; // problem rating -> solved count
  history: { t: number; r: number; d: number; rank: number; name: string; id: number }[];
  rounds?: Record<string, number>; // rounds taken part in, live or virtual: contest id -> start (unix s)
  totalSubs: number;
}

export const dayKey = (unix: number) => {
  const d = new Date(unix * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export async function syncUser(handle: string, onStep?: (s: string) => void): Promise<SyncData> {
  onStep?.("Profile");
  const [user] = await cf<CFUser[]>(`user.info?handles=${encodeURIComponent(handle)}`);
  onStep?.("Submissions");
  const subs = await cf<CFSubmission[]>(`user.status?handle=${encodeURIComponent(user.handle)}`);
  onStep?.("Rating history");
  const changes = await cf<CFRatingChange[]>(`user.rating?handle=${encodeURIComponent(user.handle)}`).catch(
    () => [] as CFRatingChange[]
  );

  const solved: Record<string, number> = {};
  const tried = new Map<string, { n: string; r?: number; t: number }>();
  const days: Record<string, number> = {};
  const acDays: Record<string, number> = {};
  const tagStats: Record<string, { n: number; sum: number }> = {};
  const ratingDist: Record<string, number> = {};
  const cutoff = Date.now() / 1000 - 400 * 86400;
  const rounds: Record<string, number> = {};

  // oldest first so the first AC wins
  for (let k = subs.length - 1; k >= 0; k--) {
    const s = subs[k];
    const c = s.problem.contestId;
    if (!c || c >= 100000) continue; // skip gym / acmsguru
    const id = `${c}${s.problem.index}`;
    const as = s.author?.participantType;
    if (as === "CONTESTANT" || as === "OUT_OF_COMPETITION" || as === "VIRTUAL") rounds[c] ??= s.author?.startTimeSeconds ?? s.creationTimeSeconds;
    if (s.creationTimeSeconds > cutoff) {
      const dk = dayKey(s.creationTimeSeconds);
      days[dk] = (days[dk] || 0) + 1;
    }
    if (s.verdict === "OK") {
      if (solved[id] === undefined) {
        solved[id] = s.creationTimeSeconds;
        if (s.creationTimeSeconds > cutoff) {
          const dk = dayKey(s.creationTimeSeconds);
          acDays[dk] = (acDays[dk] || 0) + 1;
        }
        const r = s.problem.rating;
        if (r) {
          ratingDist[r] = (ratingDist[r] || 0) + 1;
          for (const t of s.problem.tags) {
            if (t.startsWith("*")) continue;
            const ts = (tagStats[t] ||= { n: 0, sum: 0 });
            ts.n++;
            ts.sum += r;
          }
        }
      }
    } else {
      tried.set(id, { n: s.problem.name, r: s.problem.rating, t: s.creationTimeSeconds });
    }
  }
  const attempted = [...tried.keys()].filter((id) => solved[id] === undefined);
  const triedInfo: NonNullable<SyncData["tried"]> = {};
  for (const id of attempted) triedInfo[id] = tried.get(id)!;
  const history = changes.map((ch) => ({
    t: ch.ratingUpdateTimeSeconds,
    r: ch.newRating,
    d: ch.newRating - ch.oldRating,
    rank: ch.rank,
    name: ch.contestName,
    id: ch.contestId,
  }));

  return { at: Date.now(), user, solved, attempted, tried: triedInfo, days, acDays, tagStats, ratingDist, history, rounds, totalSubs: subs.length };
}

/** Lightweight solved-set fetch for friends. */
export async function fetchSolvedSet(handle: string): Promise<string[]> {
  const subs = await cf<CFSubmission[]>(`user.status?handle=${encodeURIComponent(handle)}`);
  const set = new Set<string>();
  for (const s of subs) if (s.verdict === "OK" && s.problem.contestId) set.add(`${s.problem.contestId}${s.problem.index}`);
  return [...set];
}

/** Recent submissions only — used while a mock round is running. */
export async function fetchRecentAC(handle: string, count = 40): Promise<{ id: string; t: number }[]> {
  const subs = await cf<CFSubmission[]>(`user.status?handle=${encodeURIComponent(handle)}&from=1&count=${count}`);
  return subs
    .filter((s) => s.verdict === "OK" && s.problem.contestId)
    .map((s) => ({ id: `${s.problem.contestId}${s.problem.index}`, t: s.creationTimeSeconds }));
}

let contestCache: { at: number; list: CFContest[] } | null = null;
export async function fetchContests(): Promise<CFContest[]> {
  if (contestCache && Date.now() - contestCache.at < 10 * 60_000) return contestCache.list;
  const list = await cf<CFContest[]>("contest.list?gym=false");
  contestCache = { at: Date.now(), list };
  return list;
}

let problemsetCache: Promise<{ problems: CFProblem[]; stats: Map<string, number> }> | null = null;
export function fetchProblemset() {
  problemsetCache ||= cf<{ problems: CFProblem[]; problemStatistics: { contestId: number; index: string; solvedCount: number }[] }>(
    "problemset.problems?lang=en"
  )
    .then((r) => ({
      problems: r.problems,
      stats: new Map(r.problemStatistics.map((s) => [`${s.contestId}${s.index}`, s.solvedCount])),
    }))
    .catch((e) => {
      problemsetCache = null;
      throw e;
    });
  return problemsetCache;
}
