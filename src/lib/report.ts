// A plain-text summary of your progress for whoever plans your practice (a coach, a study partner, an AI
// assistant). It holds solves, plan progress and what's next, and never your name, email or notes.
import { ALL_SHEETS, PROBLEMS, problemUrl } from "./data";
import { CHECK_IDS, CORE_IDS, dsaDone } from "./dsa";
import { CSES, EXTRAS } from "./extras";
import { CHECKPOINTS, PLAN, itemDone, planQueue, shortDate, weekDates, weekIndex } from "./plan";
import type { Status } from "./store";
import type { SyncData } from "./cf";
import { recentUpsolves, todayKey } from "./trainer";

export interface ReportInput {
  handle: string;
  sync: SyncData | null;
  manual: Record<string, number>;
  learned: Record<string, number>;
  starred: Record<string, number>;
  status: (id: string) => Status;
}
export const NEXT_COUNT = 12;

const nameOf = (id: string) => EXTRAS[id]?.n ?? PROBLEMS[id]?.n ?? id;
const site = (id: string) => (id.startsWith("cses:") ? "CSES" : id.startsWith("lc:") ? "LeetCode" : `CF ${id}${PROBLEMS[id] ? `, ${PROBLEMS[id].r}` : ""}`);
const link = (id: string) => EXTRAS[id]?.url ?? (PROBLEMS[id] ? problemUrl(PROBLEMS[id]) : "");
const label = (id: string) => `${nameOf(id)} (${site(id)})`;

export function buildReport(s: ReportInput, now = new Date()): string {
  const { status } = s;
  const solved = (ids: string[]) => ids.filter((id) => status(id) === "solved").length;
  const out: string[] = [`YC progress, ${todayKey(now)}`];

  const u = s.sync?.user;
  out.push(u ? `Codeforces: ${u.handle}, rating ${u.rating ?? "none yet"}${u.maxRating ? `, max ${u.maxRating}` : ""}. Synced ${todayKey(new Date(s.sync!.at))}.` : `Codeforces: ${s.handle || "no handle connected"}, not synced.`);
  const cp = CHECKPOINTS.find((c) => c.by >= now);
  if (cp) out.push(`Next target: ${cp.rating} by ${shortDate(cp.by)}.`);

  const cur = weekIndex(now);
  const { queue, behind } = planQueue(status, now);
  out.push("", `PLAN: now in week ${PLAN[cur].n} (${weekDates(PLAN[cur])}), ${PLAN[cur].title}. ${behind} problems open up to this week.`);
  PLAN.slice(0, cur + 1).forEach((w) => {
    const other = w.items.filter((i) => !i.problems.length);
    const left = other.filter((i) => !itemDone(i, status, s.learned)).map((i) => i.title);
    out.push(`Week ${w.n}: ${solved(w.problems)}/${w.problems.length} problems${other.length ? `, ${other.length - left.length}/${other.length} reading and contests` : ""}${left.length ? ` (open: ${left.join("; ")})` : ""}`);
  });

  out.push("", `NEXT ${NEXT_COUNT} IN PLAN ORDER`);
  queue.slice(0, NEXT_COUNT).forEach((q, k) => out.push(`${k + 1}. ${label(q.id)}, week ${q.week}${status(q.id) === "attempted" ? ", tried" : ""}: ${link(q.id)}`));
  if (!queue.length) out.push("Every plan problem is solved.");

  const since = now.getTime() - 7 * 86400_000;
  const recent = new Map<string, number>();
  if (s.sync) for (const [id, t] of Object.entries(s.sync.solved)) if (t * 1000 >= since) recent.set(id, t * 1000);
  for (const [id, t] of Object.entries(s.manual)) if (t >= since && !recent.has(id)) recent.set(id, t);
  out.push("", `SOLVED IN THE LAST 7 DAYS: ${recent.size}`);
  [...recent].sort((a, b) => b[1] - a[1]).slice(0, 60).forEach(([id, t]) => out.push(`${todayKey(new Date(t))} ${label(id)}`));

  out.push("", "CSES (ticked by hand)");
  for (const c of CSES) {
    const open = c.problems.map((id, k) => (status(id) === "solved" ? 0 : k + 1)).filter(Boolean);
    const done = c.problems.length - open.length;
    if (done) out.push(`${c.title}: ${done}/${c.problems.length}${open.length ? `, first open is number ${open[0]}` : ""}`);
  }
  if (!CSES.some((c) => solved(c.problems))) out.push("Nothing ticked yet.");

  out.push("", "CODEFORCES SHEETS STARTED");
  for (const sh of ALL_SHEETS) {
    const d = solved(sh.problems);
    if (d) out.push(`${sh.section.id === "ladder" ? `${sh.title} ladder` : sh.title}: ${d}/${sh.problems.length}`);
  }

  if (!ALL_SHEETS.some((sh) => solved(sh.problems))) out.push("None yet.");

  const dsa = (ids: string[]) => ids.filter((id) => dsaDone(id, status)).length;
  out.push("", `DSA: ${dsa(CORE_IDS)}/${CORE_IDS.length} core, ${dsa(CHECK_IDS)}/${CHECK_IDS.length} checks (ticked by hand)`);

  const ups = recentUpsolves(s.sync).slice(0, 15);
  if (ups.length) out.push("", "TRIED IN THE LAST 30 DAYS, NOT ACCEPTED", ...ups.map((x) => `${x.n} (CF ${x.id}${x.r ? `, ${x.r}` : ""})`));
  const due = Object.entries(s.starred).filter(([, t]) => t <= now.getTime()).map(([id]) => label(id));
  if (due.length) out.push("", "DUE FOR REVISION", ...due.slice(0, 15));
  return out.join("\n");
}
