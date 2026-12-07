import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { SyncData } from "../lib/cf";
import { RANKS, rankOf, sheetById } from "../lib/data";
import type { TagRow } from "../lib/recommend";
import { href } from "../lib/router";
import type { Status } from "../lib/store";

// ---------- the climb: fourteen steps, 800 to 2100, each filled by how much of that ladder is solved ----------
const LEVELS = Array.from({ length: 14 }, (_, i) => 800 + i * 100);

export function ClimbMap({ status, level }: { status: (id: string) => Status; level: number }) {
  const cur = Math.max(0, LEVELS.indexOf(level));
  return (
    <ol className="climb" aria-label="Rating ladders from 800 to 2100">
      {LEVELS.map((r, i) => {
        const sh = sheetById(`r${r}`);
        const total = sh?.problems.length ?? 0;
        const done = sh ? sh.problems.filter((id) => status(id) === "solved").length : 0;
        const pct = total ? done / total : 0;
        const isCur = i === cur;
        const style = {
          "--rk": `var(--rk-${rankOf(r).key})`,
          "--h": `${24 + (i * 76) / (LEVELS.length - 1)}%`,
          "--p": pct,
        } as CSSProperties;
        return (
          <li key={r} className={`step${isCur ? " cur" : ""}${pct >= 1 ? " full" : ""}${pct === 0 && i > cur ? " ahead" : ""}`} style={style}>
            <a href={href(`sheet/r${r}`)} aria-label={`${r} ladder, ${done} of ${total} solved${isCur ? ", your level" : ""}`} aria-current={isCur ? "step" : undefined}>
              <span className="step-bar">
                {isCur && <span className="step-you">You</span>}
                <span className="step-col">
                  <span className="step-fill" />
                </span>
              </span>
              <span className="step-r">{r}</span>
              <span className="step-n">
                {done}/{total}
              </span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

// ---------- activity heatmap ----------
export function Heatmap({ days }: { days: Record<string, number> }) {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - 7 * 52 - end.getDay());
  const weeks: { key: string; n: number; date: Date }[][] = [];
  const d = new Date(start);
  while (d <= end) {
    if (d.getDay() === 0) weeks.push([]);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    weeks[weeks.length - 1].push({ key, n: days[key] || 0, date: new Date(d) });
    d.setDate(d.getDate() + 1);
  }
  const level = (n: number) => (n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : 4);
  const fill = ["", "28%", "50%", "75%", "100%"];
  const stats: [number, string][] = [
    [sumSince(days, 7), "this week"],
    [sumSince(days, 30), "in 30 days"],
    [sumSince(days, 365), "this year"],
    [activeDays(days), "active days"],
  ];
  return (
    <div className="heat-wrap">
      {/* totals up top, grid at the bottom: the panel is as tall as its neighbour */}
      <dl className="heat-stats">
        {stats.map(([n, label]) => (
          <div key={label}>
            <dt className="tiny faint">{label}</dt>
            <dd className="num">{n}</dd>
          </div>
        ))}
      </dl>
      <div className="heat" role="img" aria-label="Problems solved per day over the last year" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
        {weeks.map((w, k) => (
          <div className="heat-col" key={k} style={k === 0 ? { justifyContent: "flex-end" } : undefined}>
            {w.map((c) => {
              const l = level(c.n);
              return (
                <span
                  key={c.key}
                  className="heat-cell"
                  title={`${c.n} solved on ${c.date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`}
                  style={l ? { background: `color-mix(in srgb, var(--accent) ${fill[l]}, var(--bg))`, borderColor: "transparent" } : undefined}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="heat-legend">
        Less
        {[0, 1, 2, 3, 4].map((l) => (
          <span
            key={l}
            className="heat-cell"
            style={l ? { background: `color-mix(in srgb, var(--accent) ${fill[l]}, var(--bg))`, borderColor: "transparent" } : undefined}
          />
        ))}
        More
      </div>
    </div>
  );
}

function sumSince(days: Record<string, number>, n: number) {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - n + 1);
  let total = 0;
  for (const [k, v] of Object.entries(days)) if (new Date(k + "T00:00:00") >= from) total += v;
  return total;
}
function activeDays(days: Record<string, number>) {
  const from = new Date();
  from.setDate(from.getDate() - 365);
  return Object.entries(days).filter(([k, v]) => v > 0 && new Date(k + "T00:00:00") >= from).length;
}

// ---------- rating history ----------
function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function RatingChart({ history }: { history: SyncData["history"] }) {
  const [ref, W] = useWidth<HTMLDivElement>(760);
  if (history.length < 2) return <p className="muted small">Your rating graph appears after two rated contests.</p>;
  const H = 260, P = { l: 44, r: 12, t: 12, b: 26 };
  const rs = history.map((h) => h.r);
  const yLo = Math.floor((Math.min(...rs) - 100) / 100) * 100;
  const yHi = Math.ceil((Math.max(...rs) + 100) / 100) * 100;
  const t0 = history[0].t, t1 = history[history.length - 1].t;
  const x = (t: number) => P.l + ((t - t0) / Math.max(1, t1 - t0)) * (W - P.l - P.r);
  const y = (r: number) => P.t + (1 - (r - yLo) / (yHi - yLo)) * (H - P.t - P.b);
  const path = history.map((h, k) => `${k ? "L" : "M"}${x(h.t).toFixed(1)},${y(h.r).toFixed(1)}`).join("");
  const bands = RANKS.map((r, k) => ({ key: r.key, from: Math.max(yLo, r.min), to: Math.min(yHi, RANKS[k + 1]?.min ?? yHi) })).filter(
    (b) => b.to > b.from
  );
  const yTicks: number[] = [];
  for (const v of RANKS.map((r) => r.min)) {
    if (v <= yLo || v >= yHi) continue;
    if (yTicks.length && y(yTicks[yTicks.length - 1]) - y(v) < 16) continue;
    yTicks.push(v);
  }
  const years: number[] = [];
  for (let yr = new Date(t0 * 1000).getFullYear() + 1; yr <= new Date(t1 * 1000).getFullYear(); yr++) years.push(yr);
  // keep year labels at least ~48px apart
  const yearStep = Math.max(1, Math.ceil(years.length / Math.max(1, Math.floor((W - P.l - P.r) / 48))));
  const shownYears = years.filter((_, k) => (years.length - 1 - k) % yearStep === 0);
  // dots only when there is room for them; the latest round always gets one
  const dots = history.length <= 60 ? history : history.slice(-1);
  return (
    <div className="chart-wrap" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Rating history">
        {bands.map((b) => (
          <rect key={b.key} x={P.l} width={W - P.l - P.r} y={y(b.to)} height={y(b.from) - y(b.to)} fill={`var(--rk-${b.key})`} opacity={0.06} />
        ))}
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="var(--line)" />
            <text x={P.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--text-3)">
              {v}
            </text>
          </g>
        ))}
        {shownYears.map((yr) => {
          const t = new Date(yr, 0, 1).getTime() / 1000;
          return (
            <text key={yr} x={x(t)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--text-3)">
              {yr}
            </text>
          );
        })}
        <path d={path} fill="none" stroke="var(--text-2)" strokeWidth={1.5} strokeLinejoin="round" />
        {dots.map((h) => (
          <circle key={h.t} cx={x(h.t)} cy={y(h.r)} r={3} fill={`var(--rk-${rankOf(h.r).key})`} stroke="var(--surface)" strokeWidth={1.5}>
            <title>{`${h.name}\nRank ${h.rank} · ${h.d >= 0 ? "+" : ""}${h.d} → ${h.r}`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

// ---------- you vs the meta, by topic ----------
export function TagBars({ rows, weak }: { rows: TagRow[]; weak: Set<string> }) {
  const scale = Math.max(...rows.map((r) => Math.max(r.yourShare, r.metaShare)), 1);
  return (
    <div className="tagbars">
      {rows.map((r) => (
        <div key={r.tag} className={`tagbar ${weak.has(r.tag) ? "weak" : ""}`}>
          <span className="name">{r.topic ? <a href={href(`sheet/${r.topic}`)}>{r.tag}</a> : r.tag}</span>
          <div className="track" title={`You: ${r.yourShare.toFixed(0)}% of your solves · Contests: ${r.metaShare.toFixed(0)}% of problems`}>
            <span className="you" style={{ width: `${(r.yourShare / scale) * 100}%` }} />
            <span className="meta" style={{ left: `${(r.metaShare / scale) * 100}%` }} />
          </div>
          {/* "34/56%" read like a fraction; spell out both shares */}
          <span className="tiny muted" style={{ textAlign: "right", whiteSpace: "nowrap" }}>
            {r.yourShare.toFixed(0)}% vs {r.metaShare.toFixed(0)}%
          </span>
        </div>
      ))}
    </div>
  );
}
