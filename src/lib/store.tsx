import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CFError, fetchSolvedSet, syncUser, type SyncData } from "./cf";
import { nextRank, rankOf } from "./data";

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
}
interface Persisted {
  handle: string;
  friends: string[];
  manual: Record<string, number>; // marked solved by hand
  starred: Record<string, number>; // id -> next revision due (ms)
  revCount: Record<string, number>; // how many times revised
  notes: Record<string, string>;
  settings: Settings;
  sync: SyncData | null;
  friendSync: Record<string, { solved: string[]; at: number }>;
  mock: MockRound | null;
  mockHistory: { at: number; solved: number; total: number; durationMin: number; avgRating: number }[];
}

const DEFAULT: Persisted = {
  handle: "",
  friends: [],
  manual: {},
  starred: {},
  revCount: {},
  notes: {},
  settings: { theme: "dark", hideTags: false, hideRatings: false, goal: null },
  sync: null,
  friendSync: {},
  mock: null,
  mockHistory: [],
};

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    const p = JSON.parse(raw);
    return { ...DEFAULT, ...p, settings: { ...DEFAULT.settings, ...(p.settings || {}) } };
  } catch {
    return DEFAULT;
  }
}

export type Status = "solved" | "attempted" | "todo";

interface Store extends Persisted {
  set: (patch: Partial<Persisted> | ((s: Persisted) => Partial<Persisted>)) => void;
  setSettings: (patch: Partial<Settings>) => void;
  status: (id: string) => Status;
  toggleManual: (id: string) => void;
  toggleStar: (id: string) => void;
  markRevised: (id: string) => void;
  setNote: (id: string, text: string) => void;
  sync: SyncData | null;
  syncing: string | null;
  syncError: string | null;
  runSync: (handle?: string) => Promise<boolean>;
  friendSolved: (id: string) => string[];
  rating: number | null;
  toast: (msg: string) => void;
  toasts: { id: number; msg: string }[];
}

const Ctx = createContext<Store | null>(null);
const REVISE_STEPS = [3, 7, 14, 30, 60]; // days

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(load);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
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
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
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

  // auto-sync on load if the last sync is older than 10 minutes
  const didAuto = useRef(false);
  useEffect(() => {
    if (didAuto.current) return;
    didAuto.current = true;
    const s = stateRef.current;
    if (s.handle && (!s.sync || Date.now() - s.sync.at > 10 * 60_000)) runSync();
  }, [runSync]);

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
    syncing,
    syncError,
    runSync,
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
  const { sync: _sync, friendSync: _f, ...rest } = s;
  return JSON.stringify({ app: "yc-cp", version: 1, exportedAt: new Date().toISOString(), data: rest }, null, 2);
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
