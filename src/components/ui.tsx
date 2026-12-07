import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { rankOf, rankVar } from "../lib/data";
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

export function Ring({
  value,
  total,
  size = 112,
  stroke = 6,
  color = "var(--accent)",
  label,
  children,
}: {
  value: number;
  total: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
  children?: ReactNode;
}) {
  const pct = total ? Math.min(1, value / total) : 0;
  const rad = (size - stroke) / 2;
  const c = 2 * Math.PI * rad;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        {pct > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={rad}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${c * pct} ${c}`}
            style={{ transition: "stroke-dasharray .7s cubic-bezier(.2,.8,.2,1)" }}
          />
        )}
      </svg>
      <div className="lbl">
        {children ?? (
          <>
            <span className="num">{Math.round(pct * 100)}%</span>
            <span className="tiny faint">{label ?? `${value}/${total}`}</span>
          </>
        )}
      </div>
    </div>
  );
}

// short labels for the sheet "glyph" bubbles
const GLYPHS: Record<string, string> = {
  greedy: "Gr", constructive: "Con", binsearch: "BS", prefix: "PS", twoptr: "2P", bits: "01", math: "Ma", numtheory: "NT",
  combi: "nCr", dp: "DP", graphs: "BFS", trees: "Tr", dsu: "DSU", shortest: "SP", ds: "Seg", strings: "Str", games: "GT",
  interactive: "?!", d2b: "B", d2c: "C", d2d: "D", d2e: "E", fresh: "New",
  impl: "Sim", brute: "BF", sorting: "Srt", greedy0: "Gr", strbasic: "abc", mathbasic: "+×", d34: "ABC",
};
export function Glyph({ id, title }: { id: string; title?: string }) {
  const g = GLYPHS[id] ?? (title ?? id).slice(0, 2);
  return (
    <span className={`glyph ${g.length > 2 ? "long" : ""}`} aria-hidden="true">
      {g}
    </span>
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

export function SyncPill() {
  const st = useStore();
  if (!st.handle) {
    return (
      <a className="btn sm" href="#/settings">
        <Icon name="sync" size={15} /> Connect Codeforces
      </a>
    );
  }
  const r = st.sync?.user.rating;
  return (
    <div className="sync-pill" style={rk(r)}>
      <div style={{ minWidth: 0 }}>
        <div className="who">{st.handle}</div>
        <div className="when">{st.syncing ? `Syncing ${st.syncing.toLowerCase()}…` : st.sync ? `Synced ${ago(st.sync.at)}` : "Not synced yet"}</div>
      </div>
      <button
        className={`btn sm icon-only ghost ${st.syncing ? "spin" : ""}`}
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
