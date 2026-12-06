import { useEffect, useId, useState, type CSSProperties } from "react";
import { rankOf, rankVar } from "../lib/data";
import { useStore } from "../lib/store";
import { Icon } from "./Icon";

export const rk = (rating: number | null | undefined) => ({ "--rk": rankVar(rating) }) as CSSProperties;

export function RatingChip({ r, hidden }: { r: number; hidden?: boolean }) {
  if (hidden) return <span className="rating hidden" title="Rating hidden">····</span>;
  return (
    <span className="rating" style={rk(r)} title={`${rankOf(r).name} level`}>
      {r || "?"}
    </span>
  );
}

export function Ring({ value, total, size = 112, label }: { value: number; total: number; size?: number; label?: string }) {
  const pct = total ? value / total : 0;
  const stroke = 9;
  const rad = (size - stroke) / 2;
  const c = 2 * Math.PI * rad;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rad}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          style={{ transition: "stroke-dasharray .6s ease" }}
        />
      </svg>
      <div className="lbl">
        <span className="num">{Math.round(pct * 100)}%</span>
        <span className="tiny muted">{label ?? `${value}/${total}`}</span>
      </div>
    </div>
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

export function BrandMark({ size = 30 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  const Y = "M14.5 13.5 22.5 24.5 37 8.5M22.5 24.5V32";
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="YC">
      <defs>
        <linearGradient id={`yc${id}`} x1="10" y1="40" x2="38" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5fd36b" />
          <stop offset=".38" stopColor="#2fd4c5" />
          <stop offset=".7" stopColor="#8095ff" />
          <stop offset="1" stopColor="#c98bff" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="46" height="46" rx="13" fill="#141a30" />
      <path d="M33.4 13.6A14 14 0 1 0 33.4 34.4" fill="none" stroke={`url(#yc${id})`} strokeWidth="5.5" strokeLinecap="round" />
      {/* knockout so the Y reads as passing over the C */}
      <path d={Y} fill="none" stroke="#141a30" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d={Y} fill="none" stroke="#f1f3fb" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
