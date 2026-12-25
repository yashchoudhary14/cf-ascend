import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { SyncData } from "../lib/cf";
import { RANKS, rankOf, sheetById } from "../lib/data";
import { cap, type TagRow } from "../lib/recommend";
import { href } from "../lib/router";
import type { Status } from "../lib/store";

// ---------- the climb: fourteen ladders from 800 to 2100, one mark per problem ----------
const LEVELS = Array.from({ length: 14 }, (_, i) => 800 + i * 100);
let climbed = false; // the marks light up in order once per visit, not every time Home opens

export function ClimbMap({ status, level }: { status: (id: string) => Status; level: number | null }) {
  const cur = level === null ? -1 : Math.max(0, LEVELS.indexOf(level)); // null: no rating to place you by
  const [rise] = useState(() => !climbed);
  useEffect(() => {
    const t = setTimeout(() => (climbed = true), 1200);
    return () => clearTimeout(t);
  }, []);
  return (
    <ol className={`climb ${rise ? "rise" : ""}`} aria-label="Rating ladders from 800 to 2100">
      {LEVELS.map((r, i) => {
        const ids = sheetById(`r${r}`)?.problems ?? [];
        const done = ids.filter((id) => status(id) === "solved").length;
        const isCur = i === cur;
        return (
          <li key={r} className={isCur ? "cur" : ""} style={{ "--rk": `var(--rk-${rankOf(r).key})`, "--i": i } as CSSProperties}>
            <a href={href(`sheet/r${r}`)} aria-label={`${r} ladder, ${done} of ${ids.length} solved${isCur ? ", your level" : ""}`} aria-current={isCur ? "step" : undefined}>
              {isCur && <span className="climb-you">You</span>}
              <span className="climb-marks" aria-hidden="true">
                {ids.map((id) => (
                  <i key={id} className={status(id)} />
                ))}
              </span>
              <span className="climb-base" aria-hidden="true" />
              <span className="climb-r">{r}</span>
              <span className="climb-n">
                {done}/{ids.length}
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
  // month names over the first week that starts in them
  const months = weeks.map((w, k) => {
    const m = w[0].date.getMonth();
    return k > 0 && k < weeks.length - 1 && weeks[k - 1][0].date.getMonth() !== m ? w[0].date.toLocaleDateString(undefined, { month: "short" }) : "";
  });
  return (
    <div className="heat-wrap">
      <dl className="heat-stats">
        {stats.map(([n, label]) => (
          <div key={label}>
            <dt className="tiny faint">{label}</dt>
            <dd className="num">{n}</dd>
          </div>
        ))}
      </dl>
      <div className="heat-months" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
        {months.map((m, k) => (
          <span key={k}>{m}</span>
        ))}
      </div>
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
                  style={l ? { background: `color-mix(in srgb, var(--accent) ${fill[l]}, var(--bg))` } : undefined}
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
            style={l ? { background: `color-mix(in srgb, var(--accent) ${fill[l]}, var(--bg))` } : undefined}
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

export interface Target {
  rating: number;
  t: number; // unix seconds
  hit?: boolean;
}

/** Rating over time. With `targets`, the axis runs on to the last one and the way there is dashed. */
export function RatingChart({ history, targets = [], height = 260 }: { history: SyncData["history"]; targets?: Target[]; height?: number }) {
  const [ref, W] = useWidth<HTMLDivElement>(760);
  if (history.length < 2 && !targets.length) return <p className="muted small">Your rating graph appears after two rated contests.</p>;
  const H = height, P = { l: 40, r: targets.length ? 30 : 44, t: 22, b: 26 };
  const now = Date.now() / 1000;
  const last = history[history.length - 1];
  const rs = [...history.map((h) => h.r), ...targets.map((t) => t.rating)];
  const yLo = Math.floor((Math.min(...rs) - 60) / 100) * 100;
  const yHi = Math.ceil((Math.max(...rs) + 60) / 100) * 100;
  const t0 = history[0]?.t ?? now, t1 = targets.length ? targets[targets.length - 1].t : last.t;
  const x = (t: number) => P.l + ((t - t0) / Math.max(1, t1 - t0)) * (W - P.l - P.r);
  const y = (r: number) => P.t + (1 - (r - yLo) / (yHi - yLo)) * (H - P.t - P.b);
  const line = (pts: [number, number][]) => pts.map(([a, b], k) => `${k ? "L" : "M"}${x(a).toFixed(1)},${y(b).toFixed(1)}`).join("");
  // a rule at every rank you have reached or could reach on this chart, in that rank's colour
  const rules = RANKS.filter((r) => r.min > yLo && r.min < yHi).filter((r, k, all) => k === 0 || y(all[k - 1].min) - y(r.min) >= 14);
  const ticks: { t: number; label: string }[] = [];
  const spanMonths = (t1 - t0) / (30.4 * 86400);
  const step = Math.max(1, Math.ceil(spanMonths / Math.max(2, Math.floor((W - P.l - P.r) / 64))));
  const byYear = step > 6;
  const d = new Date(t0 * 1000);
  for (let m = new Date(d.getFullYear(), byYear ? 12 : d.getMonth() + 1, 1); m.getTime() / 1000 <= t1; m = new Date(m.getFullYear(), m.getMonth() + (byYear ? 12 * Math.ceil(step / 12) : step), 1))
    ticks.push({ t: m.getTime() / 1000, label: byYear ? `${m.getFullYear()}` : m.toLocaleDateString(undefined, { month: "short" }) });
  // dots only when there is room for them; the latest round always gets one
  const dots = history.length <= 40 ? history : history.slice(-1);
  const ahead = targets.filter((t) => !t.hit && t.t > (last?.t ?? 0));
  const summary = targets.length ? `Rating history, now ${last?.r ?? "unrated"}, with targets ${targets.map((t) => t.rating).join(", ")}` : `Rating history, now ${last.r}`;
  return (
    <div className="chart-wrap" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={summary}>
        {rules.map((r) => (
          <g key={r.key}>
            <line x1={P.l} x2={W - P.r} y1={y(r.min)} y2={y(r.min)} stroke={`var(--rk-${r.key})`} opacity={0.35} />
            <text x={P.l - 8} y={y(r.min) + 4} textAnchor="end" className="ax" style={{ fill: `var(--rk-${r.key})` }}>
              {r.min}
            </text>
          </g>
        ))}
        {ticks.map((k) => (
          <text key={k.t} x={x(k.t)} y={H - 5} textAnchor="middle" className="ax">
            {k.label}
          </text>
        ))}
        {targets.length > 0 && now > t0 && now < t1 && (
          <g>
            <line x1={x(now)} x2={x(now)} y1={P.t - 6} y2={H - P.b} stroke="var(--line-2)" />
            <text x={x(now)} y={P.t - 11} textAnchor="middle" className="ax">
              Today
            </text>
          </g>
        )}
        {ahead.length > 0 && <path d={line([...(last ? [[last.t, last.r] as [number, number]] : []), ...ahead.map((t) => [t.t, t.rating] as [number, number])])} fill="none" stroke="var(--text-3)" strokeWidth={1.5} strokeDasharray="3 5" />}
        {history.length > 1 && <path d={line(history.map((h) => [h.t, h.r]))} fill="none" stroke="var(--text)" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />}
        {dots.map((h) => (
          <circle key={h.t} cx={x(h.t)} cy={y(h.r)} r={h === last ? 4 : 2.75} fill={`var(--rk-${rankOf(h.r).key})`} stroke="var(--bg)" strokeWidth={1.5}>
            <title>{`${h.name}\nRank ${h.rank}, ${h.d >= 0 ? "+" : ""}${h.d}, now ${h.r}`}</title>
          </circle>
        ))}
        {last && (
          <text x={x(last.t) + (targets.length ? 0 : 9)} y={y(last.r) + (targets.length ? 20 : 4)} textAnchor={targets.length ? "middle" : "start"} className="ax strong">
            {last.r}
          </text>
        )}
        {targets.map((t) => (
          <g key={t.rating}>
            <circle cx={x(t.t)} cy={y(t.rating)} r={5} fill={t.hit ? `var(--rk-${rankOf(t.rating).key})` : "var(--bg)"} stroke={`var(--rk-${rankOf(t.rating).key})`} strokeWidth={1.75} />
            <text x={x(t.t)} y={y(t.rating) - 12} textAnchor="middle" className="ax strong" style={{ fill: `var(--rk-${rankOf(t.rating).key})` }}>
              {t.rating}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// ---------- you vs the meta, by topic ----------
// `scaleTo`: draw to the scale of a longer list, for a table split in two
export function TagBars({ rows, weak, scaleTo = rows }: { rows: TagRow[]; weak: Set<string>; scaleTo?: TagRow[] }) {
  const scale = Math.max(...scaleTo.map((r) => Math.max(r.yourShare, r.metaShare)), 1);
  return (
    <div className="tagbars">
      {rows.map((r) => (
        <div key={r.tag} className={`tagbar ${weak.has(r.tag) ? "weak" : ""}`}>
          <span className="name">{r.topic ? <a href={href(`sheet/${r.topic}`)}>{cap(r.tag)}</a> : cap(r.tag)}</span>
          <div className="track" title={`You: ${r.yourShare.toFixed(0)}% of your solves, contests: ${r.metaShare.toFixed(0)}% of problems`}>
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
