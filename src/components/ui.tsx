import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PROBLEMS, rankOf, rankVar } from "../lib/data";
import { EXTRAS } from "../lib/extras";
import { useStore } from "../lib/store";
import { Icon } from "./Icon";

export const rk = (rating: number | null | undefined) => ({ "--rk": rankVar(rating) }) as CSSProperties;

// Section headings in sentence case like every other heading. The data keeps its own titles.
const SECTION_TITLES: Record<string, string> = {
  basics: "Beginner basics",
  ladder: "Rating ladders",
  div2: "Div 2 ladders",
  topics: "Topic sheets",
  fresh: "Fresh from contests",
};
export const sectionTitle = (s: { id: string; title: string }) => SECTION_TITLES[s.id] ?? s.title;

export function RatingChip({ r, hidden }: { r: number; hidden?: boolean }) {
  if (hidden) return <span className="rating hidden" title="Rating hidden">····</span>;
  return (
    <span className="rating" style={rk(r)} title={`${rankOf(r).name} level`}>
      {r || "?"}
    </span>
  );
}

/** Sheet names without the data's own separators: "Div 2 · B (bridge)" reads as "Div 2 B". */
export const sheetName = (sh: { id: string; title: string }) => (sh.id === "fresh" ? "Fresh from contests" : sh.title.replace(" (bridge)", "").replace(" · ", " "));

const LEVEL_VAR = { Easy: "var(--rk-pupil)", Medium: "var(--rk-master)", Hard: "var(--rk-gm)" };
/** The colour a solved mark takes: the problem's rank colour, or its level outside Codeforces. */
export const markColor = (id: string) => {
  const p = PROBLEMS[id];
  if (p) return rankVar(p.r);
  const level = EXTRAS[id]?.level;
  return level ? LEVEL_VAR[level] : "var(--ok)";
};

/**
 * Progress as one mark per problem, in order: filled when solved, outlined when tried.
 * `slots` fixes the number of columns, so marks line up between rows.
 */
export function Marks({ ids, slots, onPick, isDone, className = "" }: { ids: string[]; slots?: number; onPick?: (id: string) => void; isDone?: (id: string) => boolean; className?: string }) {
  const st = useStore();
  const state = (id: string) => (isDone?.(id) ? "solved" : st.status(id));
  const done = ids.filter((id) => state(id) === "solved").length;
  return (
    <span
      className={`marks ${onPick ? "pickable" : ""} ${className}`}
      role="img"
      aria-label={`${done} of ${ids.length} solved`}
      style={slots ? { gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` } : undefined}
    >
      {ids.map((id, k) => {
        const s = state(id);
        return (
          <i
            key={id}
            className={s}
            style={s === "solved" ? { background: markColor(id) } : undefined}
            // a shortcut for the mouse; the rows below hold the same problems for the keyboard
            title={onPick ? `${k + 1}. ${PROBLEMS[id]?.n ?? EXTRAS[id]?.n ?? id}` : undefined}
            onClick={onPick ? () => onPick(id) : undefined}
          />
        );
      })}
    </span>
  );
}

/** Scroll a problem's row into view and flag it. */
export const toRow = (id: string) => {
  const row = document.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
  if (!row) return;
  row.scrollIntoView({ block: "center", behavior: "smooth" });
  row.classList.remove("flash");
  void row.offsetWidth; // restart the animation
  row.classList.add("flash");
};

/** The big count at the top of a sheet. */
export function Count({ done, total }: { done: number; total: number }) {
  return (
    <div className="count-big" aria-label={`${done} of ${total} solved`}>
      <b>{done}</b>
      <span>of {total} solved</span>
    </div>
  );
}

/** A modal built on the browser's own dialog: focus stays inside, Escape and a click outside close it. */
export function Dialog({ open, onClose, label, className = "", children }: { open: boolean; onClose: () => void; label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d || !open) return;
    if (!d.open) d.showModal();
    return () => d.close();
  }, [open]);
  if (!open) return null;
  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}

export function Bar({ value, total, thin }: { value: number; total: number; thin?: boolean }) {
  const pct = total ? Math.min(100, (value / total) * 100) : 0;
  return (
    <div className={`bar ${thin ? "thin" : ""}`} role="progressbar" aria-valuenow={value} aria-valuemax={total}>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button className="toggle" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}

export function ago(ms: number) {
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

/** Codeforces connection, one line: who, how fresh, and a sync button. */
export function SyncLine() {
  const st = useStore();
  if (!st.handle)
    return (
      <a className="foot-row" href="#/settings">
        <Icon name="sync" size={16} />
        <span className="grow">Connect Codeforces</span>
      </a>
    );
  const r = st.sync?.user.rating;
  return (
    <div className="foot-row" style={rk(r)}>
      <span className="grow">
        <span className="who">{st.handle}</span>
        <span className="when">{st.syncing ? `Syncing ${st.syncing.toLowerCase()}…` : st.sync ? `Synced ${ago(st.sync.at)}` : "Not synced yet"}</span>
      </span>
      <button
        className={`act ${st.syncing ? "spin" : ""}`}
        onClick={() => st.runSync().then((ok) => ok && st.toast("Synced with Codeforces"))}
        disabled={!!st.syncing}
        title="Sync now"
        aria-label="Sync with Codeforces"
      >
        <Icon name="sync" size={16} />
      </button>
    </div>
  );
}

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          {t.msg}
        </div>
      ))}
    </div>
  );
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function fmtDuration(sec: number, withSeconds = false) {
  sec = Math.max(0, Math.floor(sec));
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (withSeconds) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// ---------- logo: a geometric YC monogram ----------
// Y and C drawn as strokes on a tile that inverts with the theme. The dot in the C's opening is
// Codeforces "accepted" green, the one bit of colour.
export const LOGO_Y = "M6.9 9.5 10.4 14.5 13.9 9.5M10.4 14.5V22.5";
export const LOGO_C = "M25.08 11.62A6.2 6.2 0 1 0 25.08 20.38";

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" role="img" aria-label="YC">
      <rect width="32" height="32" rx="8" fill="var(--ink)" />
      <g fill="none" stroke="var(--ink-text)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={LOGO_Y} />
        <path d={LOGO_C} />
      </g>
      <circle cx="24.4" cy="16" r="1.7" fill="var(--ok)" />
    </svg>
  );
}
