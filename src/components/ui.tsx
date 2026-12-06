import { useEffect, useState, type CSSProperties } from "react";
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

// ---------- logo: a YC monogram ----------
// C = a rating gauge made of the seven Codeforces rank colours, climbing from grey to red.
// Y = a small binary tree whose top node reaches into the gap at the top of the gauge.
// Given a rating, only the ranks you've reached light up and the tip node shows your next rank.
const LOGO_RANKS = ["#a7adc2", "#5fd36b", "#2fd4c5", "#8095ff", "#c98bff", "#ffb347", "#ff4d6a"];
const LOGO_TILE = "#121729";
const lp = (r: number, a: number) => [+(24 + r * Math.cos((a * Math.PI) / 180)).toFixed(2), +(24 + r * Math.sin((a * Math.PI) / 180)).toFixed(2)];
const LOGO_ARCS = (() => {
  const r = 14.5, start = 50, end = 300, gap = 5, seg = (end - start) / LOGO_RANKS.length;
  return LOGO_RANKS.map((color, i) => {
    const a0 = start + i * seg + (i ? gap / 2 : 0);
    const a1 = start + (i + 1) * seg - (i < LOGO_RANKS.length - 1 ? gap / 2 : 0);
    const [x0, y0] = lp(r, a0), [x1, y1] = lp(r, a1);
    return { color, d: `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}` };
  });
})();
const LOGO_START = lp(14.5, 50), LOGO_END = lp(14.5, 300), LOGO_TIP = lp(10.2, -38);
const rankSlot = (rating: number) => (rating >= 2400 ? 6 : rating >= 2100 ? 5 : rating >= 1900 ? 4 : rating >= 1600 ? 3 : rating >= 1400 ? 2 : rating >= 1200 ? 1 : 0);

export function BrandMark({ size = 36, rating }: { size?: number; rating?: number | null }) {
  const reached = rating == null ? 6 : rankSlot(rating);
  const tip = rating == null ? LOGO_RANKS[6] : LOGO_RANKS[Math.min(6, reached + 1)];
  const label = rating == null ? "YC" : `YC logo: ${reached + 1} of 7 ranks reached`;
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={label}>
      <title>{label}</title>
      <rect x="1" y="1" width="46" height="46" rx="13" fill={LOGO_TILE} stroke="#2c3556" strokeWidth="1" />
      <g className="logo-ring">
        {LOGO_ARCS.map((a, i) => (
          // grouped so a dimmed segment and its round end cap fade as one shape
          <g key={i} opacity={i <= reached ? 1 : 0.32} style={{ animationDelay: `${i * 70}ms` }}>
            <path d={a.d} stroke={a.color} strokeWidth="4.6" fill="none" />
            {i === 0 && <circle cx={LOGO_START[0]} cy={LOGO_START[1]} r="2.3" fill={a.color} />}
            {i === LOGO_ARCS.length - 1 && <circle cx={LOGO_END[0]} cy={LOGO_END[1]} r="2.3" fill={a.color} />}
          </g>
        ))}
      </g>
      <path d={`M24 33.2L24 25L18.4 17.2M24 25L${LOGO_TIP[0]} ${LOGO_TIP[1]}`} stroke="#eef1fb" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="24" cy="33.2" r="2.7" fill="#eef1fb" />
      <circle cx="18.4" cy="17.2" r="2.7" fill="#eef1fb" />
      <circle className="logo-tip" cx={LOGO_TIP[0]} cy={LOGO_TIP[1]} r="3.1" fill={tip} stroke={LOGO_TILE} strokeWidth="1.2" />
    </svg>
  );
}
