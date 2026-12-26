import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CFError, fetchRecentAC, fetchSolvedSet, syncUser, type SyncData } from "./cf";
import { nextRank, rankOf } from "./data";
import { fetchCodeChef, type CodeChefData } from "./codechef";
import { EXTRAS } from "./extras";

const KEY = "ascend:v1"; // storage key kept from the first release so saved progress survives

export interface MockProblem {
  id: string;
  c: number;
  i: string;
  n: string;
  r: number;
  solvedAt?: number;
}
export interface MockRound {
  startedAt: number;
  durationMin: number;
  problems: MockProblem[];
  endedAt?: number;
}
export interface Settings {
  theme: "dark" | "light";
  hideTags: boolean;
  hideRatings: boolean;
  goal: number | null;
  dailyGoal: number;
}
export interface Timer {
  id: string;
  name: string;
  url: string;
  start: number;
}
export type Feel = 1 | 2 | 3; // easy, fine, hard
export interface MockResult {
  at: number;
  solved: number;
  total: number;
  durationMin: number;
  avgRating: number;
  perf?: number;
}
export interface Persisted {
  handle: string;
  codechef: string; // CodeChef handle
  ccData: CodeChefData | null;
  friends: string[];
  manual: Record<string, number>; // marked solved by hand (ms)
  learned: Record<string, number>;
  starred: Record<string, number>; // id -> next revision due (ms)
  revCount: Record<string, number>; // how many times revised
  notes: Record<string, string>;
  settings: Settings;
  sync: SyncData | null;
  friendSync: Record<string, { solved: string[]; at: number }>;
  mock: MockRound | null;
  mockHistory: MockResult[];
  timer: Timer | null;
  solveTimes: Record<string, number>; // id -> seconds from timer start to accepted
  feel: Record<string, Feel>;
  badges: Record<string, number>; // badge id -> unlocked at (ms)
  badgesSeeded: boolean;
  paths: Record<string, { startedAt: number; skipped: Record<string, number> }>; // guided paths by stage key
  activePath: string | null;
  coachId: string | null; // secret id of the shared progress page; "" once it has been switched off
  v: number; // stored-data version, for one-off migrations
}

export const DEFAULT: Persisted = {
  handle: "",
  codechef: "",
  ccData: null,
  friends: [],
  manual: {},
  learned: {},
  starred: {},
  revCount: {},
  notes: {},
  settings: { theme: "dark", hideTags: true, hideRatings: false, goal: null, dailyGoal: 2 },
  sync: null,
  friendSync: {},
  mock: null,
  mockHistory: [],
  timer: null,
  solveTimes: {},
  feel: {},
  badges: {},
  badgesSeeded: false,
  paths: {},
  activePath: null,
  coachId: null,
  v: 2,
};

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    const p = JSON.parse(raw);
    const out: Persisted = { ...DEFAULT, ...p, settings: { ...DEFAULT.settings, ...(p.settings || {}) } };
    // v2: topic tags are hidden by default (spoiler-free). Applied once to existing users too.
    if ((p.v ?? 1) < 2) out.settings.hideTags = true;
    out.v = 2;
    return out;
  } catch {
    return DEFAULT;
  }
}

export type Status = "solved" | "attempted" | "todo";

interface Store extends Persisted {
  set: (patch: Partial<Persisted> | ((s: Persisted) => Partial<Persisted>)) => void;
  setSettings: (patch: Partial<Settings>) => void;
  status: (id: string) => Status;
  solvedAt: (id: string) => number | null;
  toggleManual: (id: string) => void;
  toggleStar: (id: string) => void;
  markRevised: (id: string) => void;
  setNote: (id: string, text: string) => void;
  startTimer: (id: string, name: string, url: string) => void;
  stopTimer: (record: boolean) => void;
  setFeel: (id: string, f: Feel) => void;
  syncing: string | null;
  syncError: string | null;
  runSync: (handle?: string) => Promise<boolean>;
  ccError: string | null;
  syncCodeChef: (handle: string) => Promise<boolean>;
  friendSolved: (id: string) => string[];
  rating: number | null;
  toast: (msg: string) => void;
  toasts: { id: number; msg: string }[];
}

const Ctx = createContext<Store | null>(null);
export const REVISE_STEPS = [3, 7, 14, 30, 60]; // days

export const fmtMin = (sec: number) =>
  sec < 3600 ? `${Math.max(1, Math.round(sec / 60))} min` : `${Math.floor(sec / 3600)} h ${Math.round((sec % 3600) / 60)} min`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(load);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [ccError, setCcError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: progress stays in memory for this visit */
    }
  }, [state]);

  const set = useCallback<Store["set"]>((patch) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const solvedSet = state.sync?.solved;
  const attemptedSet = useMemo(() => new Set(state.sync?.attempted ?? []), [state.sync]);

  const status = useCallback(
    (id: string): Status => {
      if (solvedSet?.[id] !== undefined || state.manual[id]) return "solved";
      if (attemptedSet.has(id)) return "attempted";
      return "todo";
    },
    [solvedSet, attemptedSet, state.manual]
  );

  const solvedAt = useCallback(
    (id: string) => {
      const a = solvedSet?.[id];
      if (a !== undefined) return a * 1000;
      return state.manual[id] ?? null;
    },
    [solvedSet, state.manual]
  );

  const friendIndex = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const f of state.friends) {
      const fs = state.friendSync[f.toLowerCase()];
      if (!fs) continue;
      for (const id of fs.solved) {
        if (!m.has(id)) m.set(id, []);
        m.get(id)!.push(f);
      }
    }
    return m;
  }, [state.friends, state.friendSync]);

  const runSync = useCallback(
    async (handleArg?: string) => {
      const handle = (handleArg ?? stateRef.current.handle).trim();
      if (!handle) return false;
      setSyncError(null);
      try {
        const data = await syncUser(handle, (step) => setSyncing(step));
        set({ sync: data, handle: data.user.handle });
        const friends = stateRef.current.friends;
        const friendSync = { ...stateRef.current.friendSync };
        for (const f of friends) {
          const prev = friendSync[f.toLowerCase()];
          if (prev && Date.now() - prev.at < 30 * 60_000) continue;
          setSyncing(`Friend: ${f}`);
          try {
            friendSync[f.toLowerCase()] = { solved: await fetchSolvedSet(f), at: Date.now() };
          } catch {
            /* skip a friend that fails; keep their old data */
          }
        }
        set({ friendSync });
        return true;
      } catch (e) {
        setSyncError(e instanceof CFError ? e.message : "Sync failed. Try again in a moment.");
        return false;
      } finally {
        setSyncing(null);
      }
    },
    [set]
  );

  const syncCodeChef = useCallback(
    async (handle: string) => {
      setCcError(null);
      try {
        set({ codechef: handle, ccData: await fetchCodeChef(handle) });
        return true;
      } catch (e) {
        setCcError((e as Error).message);
        return false;
      }
    },
    [set]
  );
  // also runs when the handle arrives from another device
  useEffect(() => {
    const s = stateRef.current;
    const at = s.ccData?.handle === s.codechef ? s.ccData.at : 0;
    if (s.codechef && Date.now() - at > 30 * 60_000) syncCodeChef(s.codechef);
  }, [state.codechef, syncCodeChef]);

  // auto-sync on load if the last sync is older than 10 minutes
  const didAuto = useRef(false);
  useEffect(() => {
    if (didAuto.current) return;
    didAuto.current = true;
    const s = stateRef.current;
    if (s.handle && (!s.sync?.rounds || Date.now() - s.sync.at > 10 * 60_000)) runSync();
  }, [runSync]);

  // while a timer runs, look at your last few submissions every minute so an accepted one stops it on its own
  const timerId = state.timer?.id;
  useEffect(() => {
    if (!timerId || !state.handle || EXTRAS[timerId]) return;
    const check = async () => {
      const t = stateRef.current.timer;
      if (!t) return;
      try {
        const acs = await fetchRecentAC(stateRef.current.handle, 10);
        const hit = acs.find((a) => a.id === t.id && a.t * 1000 >= t.start - 60_000);
        if (!hit) return;
        const sec = Math.max(1, Math.round((hit.t * 1000 - t.start) / 1000));
        set((s) => (s.timer?.id === t.id ? { timer: null, solveTimes: { ...s.solveTimes, [t.id]: sec } } : {}));
        toast(`Accepted in ${fmtMin(sec)}. Rate how it felt on the problem.`);
        runSync();
      } catch {
        /* try again next minute */
      }
    };
    const iv = setInterval(check, 60_000);
    return () => clearInterval(iv);
  }, [timerId, state.handle, set, toast, runSync]);

  // the timed problem got accepted (sync) or marked solved: stop the clock and keep the time
  useEffect(() => {
    const t = state.timer;
    if (!t) return;
    const at = solvedAt(t.id);
    if (at === null || at < t.start - 60_000) return; // solved before this timer began: a re-solve, stopped by hand
    const sec = Math.max(1, Math.round((Math.min(at, Date.now()) - t.start) / 1000));
    set((s) => ({ timer: null, solveTimes: { ...s.solveTimes, [t.id]: sec } }));
    toast(`Solved in ${fmtMin(sec)}. Rate how it felt on the problem.`);
  }, [state.timer, solvedAt, set, toast]);

  const rating = state.sync?.user.rating ?? null;

  // theme + accent = colour of the rank you're working towards
  useEffect(() => {
    document.documentElement.dataset.theme = state.settings.theme;
    const target = state.settings.goal ? rankOf(state.settings.goal) : nextRank(rating ?? 1100) ?? rankOf(rating);
    document.documentElement.style.setProperty("--accent", `var(--rk-${target.key})`);
  }, [state.settings.theme, state.settings.goal, rating]);

  const store: Store = {
    ...state,
    set,
    setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
    status,
    solvedAt,
    toggleManual: (id) =>
      set((s) => {
        const manual = { ...s.manual };
        if (manual[id]) delete manual[id];
        else manual[id] = Date.now();
        return { manual };
      }),
    toggleStar: (id) =>
      set((s) => {
        const starred = { ...s.starred };
        if (starred[id]) delete starred[id];
        else starred[id] = Date.now() + REVISE_STEPS[0] * 86400_000;
        return { starred };
      }),
    markRevised: (id) =>
      set((s) => {
        const n = (s.revCount[id] || 0) + 1;
        const days = REVISE_STEPS[Math.min(n, REVISE_STEPS.length - 1)];
        return { revCount: { ...s.revCount, [id]: n }, starred: { ...s.starred, [id]: Date.now() + days * 86400_000 } };
      }),
    setNote: (id, text) =>
      set((s) => {
        const notes = { ...s.notes };
        if (text.trim()) notes[id] = text;
        else delete notes[id];
        return { notes };
      }),
    startTimer: (id, name, url) => {
      if (stateRef.current.timer?.id === id) return;
      set({ timer: { id, name, url, start: Date.now() } });
      toast(`Timer started for ${name}`);
    },
    stopTimer: (record) =>
      set((s) => {
        if (!s.timer) return {};
        if (!record) return { timer: null };
        const sec = Math.max(1, Math.round((Date.now() - s.timer.start) / 1000));
        return { timer: null, solveTimes: { ...s.solveTimes, [s.timer.id]: sec } };
      }),
    setFeel: (id, f) =>
      set((s) => {
        const feel = { ...s.feel, [id]: f };
        if (f === 3 && !s.starred[id]) return { feel, starred: { ...s.starred, [id]: Date.now() + REVISE_STEPS[0] * 86400_000 } };
        return { feel };
      }),
    syncing,
    syncError,
    runSync,
    ccError,
    syncCodeChef,
    friendSolved: (id) => friendIndex.get(id) ?? [],
    rating,
    toast,
    toasts,
  };

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}

export function exportProgress(): string {
  const s = load();
  const { sync: _sync, ccData: _cc, friendSync: _f, timer: _t, ...rest } = s;
  return JSON.stringify({ app: "yc-cp", version: 2, exportedAt: new Date().toISOString(), data: rest }, null, 2);
}
export function importProgress(text: string): boolean {
  try {
    const j = JSON.parse(text);
    if ((j.app !== "yc-cp" && j.app !== "ascend") || !j.data) return false;
    const cur = load();
    localStorage.setItem(KEY, JSON.stringify({ ...cur, ...j.data }));
    return true;
  } catch {
    return false;
  }
}
