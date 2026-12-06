import { useEffect, useRef, useState } from "react";
import type { SyncData } from "../lib/cf";
import { RANKS, rankOf } from "../lib/data";
import type { TagRow } from "../lib/recommend";
import { href } from "../lib/router";

// ---------- the climb: where you are on the rank ladder ----------
export function ClimbTrack({ rating, max, goal }: { rating: number; max?: number; goal: number }) {
  const [ref, width] = useWidth<HTMLDivElement>(900);
  const lo = 800;
  const hi = Math.max(2400, Math.ceil((Math.max(rating, goal, max ?? 0) + 200) / 100) * 100);
  const pos = (v: number) => `${((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo)) * 100}%`;
  const near = (a: number, b: number) => (Math.abs(a - b) / (hi - lo)) * width < 76;
  const bands = RANKS.map((r, k) => ({
    key: r.key,
    from: Math.max(lo, r.min),
    to: Math.min(hi, RANKS[k + 1]?.min ?? hi),
  })).filter((b) => b.to > b.from);
  const cur = rankOf(rating);
  const curIdx = RANKS.indexOf(cur);
  const ticks: number[] = [];
  for (const r of RANKS) {
    if (r.min <= lo || r.min >= hi) continue;
    if (ticks.length && ((r.min - ticks[ticks.length - 1]) / (hi - lo)) * width < 40) continue; // avoid overlapping labels
    ticks.push(r.min);
  }
  return (
    <div className="climb-track" ref={ref} aria-label={`Rating ${rating} on the rank scale`}>
      <div className="climb-bands">
        {bands.map((b) => (
          <span
            key={b.key}
            className={RANKS.findIndex((r) => r.key === b.key) <= curIdx ? "reached" : ""}
            style={{ width: `${((b.to - b.from) / (hi - lo)) * 100}%`, background: `var(--rk-${b.key})` }}
            title={RANKS.find((r) => r.key === b.key)?.name}
          />
        ))}
      </div>
      <div className="climb-ticks">
        {ticks.map((t) => (
          <span key={t} style={{ left: pos(t) }}>
            {t}
          </span>
        ))}
      </div>
      {max && max > rating + 10 && (
        <div className="climb-marker max" style={{ left: pos(max) }} title={`Max rating ${max}`}>
          {/* drop the label when it would collide with the current or goal marker */}
          <b style={{ visibility: near(max, rating) || (goal > rating && near(max, goal)) ? "hidden" : undefined }}>max {max}</b>
          <i />
        </div>
      )}
      {goal > rating && (
        <div className="climb-marker goal" style={{ left: pos(goal) }}>
          <b>{goal}</b>
          <i />
        </div>
      )}
      <div className="climb-marker" style={{ left: pos(rating) }}>
        <b>{rating}</b>
        <i />
      </div>
    </div>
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
  return (
    <div>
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
        <span style={{ marginRight: "auto" }}>
          {sumSince(days, 7)} this week · {sumSince(days, 30)} in 30 days · {sumSince(days, 365)} this year · {activeDays(days)} active days
        </span>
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
  return (
    <div className="chart-wrap" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Rating history">
        {bands.map((b) => (
          <rect key={b.key} x={P.l} width={W - P.l - P.r} y={y(b.to)} height={y(b.from) - y(b.to)} fill={`var(--rk-${b.key})`} opacity={0.13} />
        ))}
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="var(--line)" />
            <text x={P.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--text-3)">
              {v}
            </text>
          </g>
        ))}
        {years.map((yr) => {
          const t = new Date(yr, 0, 1).getTime() / 1000;
          return (
            <text key={yr} x={x(t)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--text-3)">
              {yr}
            </text>
          );
        })}
        <path d={path} fill="none" stroke="var(--text)" strokeWidth={2} strokeLinejoin="round" />
        {history.map((h) => (
          <circle key={h.t} cx={x(h.t)} cy={y(h.r)} r={3.2} fill={`var(--rk-${rankOf(h.r).key})`} stroke="var(--surface)" strokeWidth={1.5}>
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
          <span className="tiny muted" style={{ textAlign: "right" }}>
            {r.yourShare.toFixed(0)}/{r.metaShare.toFixed(0)}%
          </span>
        </div>
      ))}
    </div>
  );
}
