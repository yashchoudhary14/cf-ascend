// Signed-in state and keeping this device's progress in step with the cloud copy.
//
// How the two copies stay in sync:
// - Every local change marks this device "dirty" and is pushed about two seconds later.
// - A live listener on users/{uid} applies changes from other devices when this one has nothing unsent.
// - The first time a device meets an account, the two copies are merged (solves from both are kept).
// - If both sides changed at once, they're merged before pushing, so solves aren't lost either way.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { authMessage, cloudEnabled, createAccount, deleteShared, newCoachId, pushDoc, pushShared, resetPassword, signInEmail, signInGoogle, signOutCloud, watchDoc, watchUser, type CloudDoc, type CloudUser } from "./cloud";
import { isEmptyProgress, mergeProgress, parseProgress, pickProgress, type Progress } from "./progress";
import { buildReport } from "./report";
import { useStore } from "./store";

const META_KEY = "yc:cloud";
interface Meta {
  uid: string | null; // account this device last synced with
  at: number; // `at` of the cloud copy this device last matched
  dirty: boolean; // local changes not yet pushed
}
function loadMeta(): Meta {
  try {
    const m = JSON.parse(localStorage.getItem(META_KEY) || "null");
    if (m && typeof m === "object") return { uid: m.uid ?? null, at: Number(m.at) || 0, dirty: !!m.dirty };
  } catch {
    /* fall through */
  }
  return { uid: null, at: 0, dirty: false };
}

export type SaveState = "idle" | "saving" | "saved" | "error";
interface Account {
  enabled: boolean;
  phase: "off" | "loading" | "out" | "in";
  user: CloudUser | null;
  save: SaveState;
  savedAt: number | null;
  problem: string | null;
  dialog: boolean;
  coach: "off" | "waiting" | "live" | "error"; // the shared progress page
  setCoachLink: (on: boolean) => void;
  openSignIn: () => void;
  closeSignIn: () => void;
  google: () => Promise<string | null>;
  withEmail: (mode: "in" | "up", email: string, password: string) => Promise<string | null>;
  reset: (email: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}
const Ctx = createContext<Account | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const st = useStore();
  const stRef = useRef(st);
  stRef.current = st;

  const [phase, setPhase] = useState<Account["phase"]>(cloudEnabled ? "loading" : "off");
  const [user, setUser] = useState<CloudUser | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [dialog, setDialog] = useState(false);

  const meta = useRef<Meta>(loadMeta());
  const userRef = useRef<CloudUser | null>(null);
  const ready = useRef(false); // first cloud snapshot handled for the current user
  const latest = useRef<CloudDoc | null>(null);
  const pendingAt = useRef(0);
  const lastJson = useRef(JSON.stringify(pickProgress(st)));
  const timer = useRef<number | undefined>(undefined);

  const writeMeta = (patch: Partial<Meta>) => {
    meta.current = { ...meta.current, ...patch };
    try {
      localStorage.setItem(META_KEY, JSON.stringify(meta.current));
    } catch {
      /* storage blocked */
    }
  };

  // Replace the synced fields locally without counting it as a local edit.
  const applyLocal = useCallback((p: Progress) => {
    const cur = stRef.current;
    lastJson.current = JSON.stringify(pickProgress({ ...cur, ...p }));
    const handleChanged = !!p.handle && p.handle.toLowerCase() !== cur.handle.toLowerCase();
    cur.set(p);
    if (handleChanged) cur.runSync(p.handle);
  }, []);

  // `next` is passed when the caller has just applied it locally (state updates land a render later)
  const push = useCallback(async (next?: Progress) => {
    const u = userRef.current;
    if (!u || !ready.current) return;
    window.clearTimeout(timer.current);
    let prog = next ?? pickProgress(stRef.current);
    const remote = latest.current;
    if (remote && remote.at > meta.current.at) {
      // another device wrote since we last matched: keep its solves too
      const theirs = parseProgress(remote.json);
      if (theirs) {
        prog = mergeProgress(prog, theirs);
        applyLocal(prog);
      }
    }
    const at = Math.max(Date.now(), meta.current.at + 1);
    pendingAt.current = at;
    setSave("saving");
    const sent = JSON.stringify(prog);
    try {
      await pushDoc(u.uid, sent, at);
      if (userRef.current?.uid !== u.uid) return;
      writeMeta({ uid: u.uid, at, dirty: lastJson.current !== sent }); // edited again while saving?
      setSave("saved");
      setSavedAt(at);
      setProblem(null);
      if (meta.current.dirty) timer.current = window.setTimeout(() => push(), 2000);
    } catch {
      setSave("error");
      setProblem("Couldn't save to your account. Changes are kept here and retried.");
      timer.current = window.setTimeout(() => push(), 30_000);
    }
  }, [applyLocal]);

  // First snapshot after signing in: line this device up with the cloud copy.
  const reconcile = useCallback(
    (uid: string, d: CloudDoc | null) => {
      const local = pickProgress(stRef.current);
      const remote = d ? parseProgress(d.json) : null;
      ready.current = true;
      if (!d || !remote) {
        writeMeta({ uid, at: 0, dirty: true });
        push();
        return;
      }
      if (meta.current.uid !== uid) {
        // this device hasn't met this account: the account's copy leads, this device's solves are added
        const merged = mergeProgress(remote, local);
        applyLocal(merged);
        writeMeta({ uid, at: d.at, dirty: false });
        if (JSON.stringify(merged) !== JSON.stringify(remote)) {
          writeMeta({ dirty: true });
          push(merged);
        }
        if (!isEmptyProgress(local) && !isEmptyProgress(remote)) stRef.current.toast("Signed in. Progress from this device was merged into your account.");
        return;
      }
      if (meta.current.dirty) {
        const merged = mergeProgress(local, remote);
        applyLocal(merged);
        push(merged);
        return;
      }
      if (d.at > meta.current.at) {
        applyLocal(remote);
        writeMeta({ at: d.at });
      }
      setSave("saved");
      setSavedAt(d.at);
    },
    [applyLocal, push]
  );

  // auth state
  useEffect(() => {
    if (!cloudEnabled) return;
    let stop: (() => void) | undefined;
    let alive = true;
    watchUser((u) => {
      userRef.current = u;
      ready.current = false;
      latest.current = null;
      setUser(u);
      setPhase(u ? "in" : "out");
      if (!u) setSave("idle");
    })
      .then((s) => (alive ? (stop = s) : s()))
      .catch(() => {
        setPhase("out");
        setProblem("Couldn't load sign-in. Check your connection.");
      });
    return () => {
      alive = false;
      stop?.();
    };
  }, []);

  // live cloud copy for the signed-in user
  useEffect(() => {
    if (!user) return;
    let stop: (() => void) | undefined;
    let alive = true;
    const uid = user.uid;
    watchDoc(
      uid,
      (d) => {
        latest.current = d;
        if (!ready.current) return reconcile(uid, d);
        if (!d || d.at === pendingAt.current || d.at <= meta.current.at || meta.current.dirty) return;
        const remote = parseProgress(d.json);
        if (!remote) return;
        applyLocal(remote);
        writeMeta({ at: d.at });
        setSavedAt(d.at);
      },
      () => {
        setSave("error");
        setProblem("Couldn't read your saved progress. The Firestore rules may not be published yet.");
      }
    )
      .then((s) => (alive ? (stop = s) : s()))
      .catch(() => setSave("error"));
    return () => {
      alive = false;
      stop?.();
    };
  }, [user, reconcile, applyLocal]);

  // local edits: mark dirty and push shortly after
  const json = JSON.stringify(pickProgress(st));
  useEffect(() => {
    if (json === lastJson.current) return;
    lastJson.current = json;
    if (!cloudEnabled) return;
    if (meta.current.uid || userRef.current) writeMeta({ dirty: true });
    if (!userRef.current || !ready.current) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => push(), 2000);
  }, [json, push]);

  // leaving the page: send what's waiting
  useEffect(() => {
    if (!cloudEnabled) return;
    const flush = () => {
      if (document.visibilityState === "hidden" && meta.current.dirty && userRef.current && ready.current) push();
    };
    document.addEventListener("visibilitychange", flush);
    return () => document.removeEventListener("visibilitychange", flush);
  }, [push]);

  // The coach link: rewrite the shared page a few seconds after anything it shows changes.
  const [coach, setCoach] = useState<Account["coach"]>("off");
  const coachId = phase === "in" ? st.coachId : null;
  const uid = user?.uid;
  const report = coachId ? buildReport(st) : "";
  useEffect(() => {
    if (!coachId || !uid) return setCoach("off");
    setCoach((c) => (c === "live" ? c : "waiting"));
    let alive = true;
    const t = window.setTimeout(() => {
      pushShared(coachId, uid, report).then(
        () => alive && setCoach("live"),
        () => alive && setCoach("error")
      );
    }, 1500);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [coachId, uid, report]);
  const setCoachLink = useCallback((on: boolean) => {
    const cur = stRef.current;
    if (on) return cur.set({ coachId: newCoachId() });
    const id = cur.coachId;
    cur.set({ coachId: "" });
    if (id) deleteShared(id).catch(() => cur.toast("The link is off, but its last page couldn't be deleted."));
  }, []);

  const google = useCallback(async () => {
    try {
      await signInGoogle();
      setDialog(false);
      return null;
    } catch (e) {
      return authMessage(e);
    }
  }, []);
  const withEmail = useCallback(async (mode: "in" | "up", email: string, password: string) => {
    try {
      await (mode === "in" ? signInEmail(email, password) : createAccount(email, password));
      setDialog(false);
      return null;
    } catch (e) {
      return authMessage(e) ?? "Sign-in didn't work. Try again.";
    }
  }, []);
  const reset = useCallback(async (email: string) => {
    try {
      await resetPassword(email);
      return null;
    } catch (e) {
      return authMessage(e) ?? "Couldn't send the email. Try again.";
    }
  }, []);
  const signOut = useCallback(async () => {
    if (meta.current.dirty && userRef.current && ready.current) await push();
    writeMeta({ uid: null, at: 0, dirty: false });
    await signOutCloud();
    stRef.current.toast("Signed out. Your progress stays on this device too.");
  }, [push]);

  const value: Account = {
    enabled: cloudEnabled,
    phase,
    user,
    save,
    savedAt,
    problem,
    dialog,
    coach,
    setCoachLink,
    openSignIn: () => setDialog(true),
    closeSignIn: () => setDialog(false),
    google,
    withEmail,
    reset,
    signOut,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAccount outside provider");
  return c;
}
