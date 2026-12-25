import { useEffect, useMemo, type CSSProperties } from "react";
import { BADGES, computeBadgeCtx, type Badge } from "../lib/trainer";
import { EXTRAS } from "../lib/extras";
import { useStore } from "../lib/store";
import { Icon } from "./Icon";
import { fmtDuration, useNow } from "./ui";

/** Floating clock while a problem is being timed. */
export function TimerDock() {
  const st = useStore();
  const now = useNow(1000);
  const t = st.timer;
  if (!t) return null;
  const sec = (now - t.start) / 1000;
  return (
    <div className="timer-dock" role="status" aria-label={`Timing ${t.name}`}>
      <span className="clock">{fmtDuration(sec, true).replace(/^0:/, "")}</span>
      <a className="nm" href={t.url} target="_blank" rel="noreferrer" title="Open the problem">
        {t.name}
        <small>{st.handle && !EXTRAS[t.id] ? "Stops on its own when Codeforces accepts it" : "Press Solved when you get AC"}</small>
      </a>
      <button
        className="btn sm primary"
        onClick={() => {
          st.stopTimer(true);
          if (st.status(t.id) !== "solved") st.toggleManual(t.id);
          st.toast(`Solved in ${fmtDuration(sec)}. Nice.`);
        }}
      >
        <Icon name="check" size={15} /> Solved
      </button>
      <button className="btn sm ghost icon-only" onClick={() => st.stopTimer(false)} aria-label="Cancel the timer" title="Cancel the timer">
        <Icon name="x" size={16} />
      </button>
    </div>
  );
}

export function useBadges() {
  const st = useStore();
  return useMemo(() => {
    const c = computeBadgeCtx({
      status: st.status,
      sync: st.sync,
      mockHistory: st.mockHistory,
      revCount: st.revCount,
      notes: st.notes,
      solveTimes: st.solveTimes,
      rating: st.rating,
    });
    return BADGES.map((b) => {
      const [v, t] = b.check(c);
      return { ...b, v, t, done: v >= t };
    });
  }, [st.status, st.sync, st.mockHistory, st.revCount, st.notes, st.solveTimes, st.rating]);
}
export type BadgeState = Badge & { v: number; t: number; done: boolean };

/** Records newly earned badges and announces them. The first pass after connecting is silent. */
export function BadgeWatcher() {
  const st = useStore();
  const badges = useBadges();
  const ready = !st.syncing && (!!st.sync || !st.handle);
  useEffect(() => {
    if (!ready) return;
    const fresh = badges.filter((b) => b.done && !st.badges[b.id]);
    if (!fresh.length && st.badgesSeeded) return;
    const now = Date.now();
    st.set((s) => ({ badges: { ...s.badges, ...Object.fromEntries(fresh.map((b) => [b.id, now])) }, badgesSeeded: true }));
    if (!st.badgesSeeded) return;
    st.toast(fresh.length === 1 ? `Badge earned: ${fresh[0].title}` : `${fresh.length} badges earned`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [badges, ready]);
  return null;
}

export function Medal({ b }: { b: BadgeState }) {
  return (
    <li className={`medal ${b.done ? "earned" : ""}`} style={{ "--rk": `var(--rk-${b.hue})` } as CSSProperties}>
      <Icon name={b.icon} size={18} />
      <span className="medal-body">
        <span className="medal-title">
          {b.title}
          {b.done && <span className="sr-only">, earned</span>}
        </span>
        <span className="medal-how">{b.how}</span>
      </span>
      {!b.done && b.t > 1 && (
        <span className="medal-n">
          {Math.min(b.v, b.t)}/{b.t}
        </span>
      )}
    </li>
  );
}
