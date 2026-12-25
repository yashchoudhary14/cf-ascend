import { useState } from "react";
import { Icon } from "../components/Icon";
import { ProblemRow, extraRow } from "../components/ProblemRow";
import { Bar, RatingChip, rk } from "../components/ui";
import { PROBLEMS, problemUrl } from "../lib/data";
import { EXTRAS } from "../lib/extras";
import { CHECKPOINTS, PLAN, itemDone, planQueue, shortDate, weekDates, weekIndex, type PlanItem } from "../lib/plan";
import { useStore } from "../lib/store";

export const planRow = (id: string) => (PROBLEMS[id] ? { ...PROBLEMS[id], id } : extraRow(id));
const external = (url?: string) => (url && !url.startsWith("#") ? { target: "_blank", rel: "noreferrer" } : {});

export function Plan() {
  const st = useStore();
  const cur = weekIndex();
  const { queue, behind } = planQueue(st.status);
  const all = PLAN.flatMap((w) => w.problems);
  const next = queue.slice(0, 5);
  const [open, setOpen] = useState<Set<number>>(() => new Set([cur]));
  const toggle = (i: number) =>
    setOpen((o) => {
      const n = new Set(o);
      if (!n.delete(i)) n.add(i);
      return n;
    });

  return (
    <div className="page path-page">
      <header className="path-hero">
        <div className="path-range">
          Week {PLAN[cur].n} of {PLAN.length}, {weekDates(PLAN[cur])}
        </div>
        <h1>Plan</h1>
        <p className="muted">CSES, handbook chapters, ladders, contests and interview DSA in one order, week by week.</p>
        <div className="path-progress">
          <Bar value={all.length - queue.length} total={all.length} />
          <span className="small muted">
            {all.length - queue.length} of {all.length} plan problems solved. {behind ? `${behind} open up to this week.` : "You're up to date."}
          </span>
        </div>
      </header>

      <Targets />

      <section>
        <div className="panel-head">
          <h2>Do these next</h2>
          <span className="small faint">Oldest unfinished first</span>
        </div>
        {next.length ? (
          <div className="ptable">
            {next.map((q) => (
              <ProblemRow key={q.id} p={planRow(q.id)} hint={`Week ${q.week}`} />
            ))}
          </div>
        ) : (
          <div className="panel empty">Every problem in the plan is solved.</div>
        )}
      </section>

      <section>
        <div className="panel-head">
          <h2>Weeks</h2>
          <span className="small faint">CSES and LeetCode solves are ticked by hand. Codeforces ticks itself.</span>
        </div>
        <ol className="units">
          {PLAN.map((w, i) => {
            const must = w.items.filter((x) => !x.stretch);
            const doneItems = must.filter((x) => itemDone(x, st.status, st.learned)).length;
            const isOpen = open.has(i);
            const state = doneItems === must.length ? "done" : i === cur ? "current" : "";
            return (
              <li key={w.n} className={`unit ${state}`}>
                <button className="unit-row" aria-expanded={isOpen} onClick={() => toggle(i)}>
                  <span className="unit-n">{state === "done" ? <Icon name="check" size={14} /> : w.n}</span>
                  <span className="unit-t week-t">
                    <span className="t">{w.title}</span>
                    <span className="k">
                      {weekDates(w)}
                      {i === cur ? ", this week" : ""}
                    </span>
                  </span>
                  <span className="unit-c">
                    {doneItems}/{must.length}
                  </span>
                  <span className="unit-chev" aria-hidden="true">
                    <Icon name="chevron" size={15} />
                  </span>
                </button>
                {isOpen && (
                  <div className="unit-body">
                    <ul className="plan-items">
                      {w.items.map((it) => (
                        <Item key={it.key} it={it} />
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function Targets() {
  const st = useStore();
  const now = Date.now();
  const nextUp = CHECKPOINTS.find((c) => c.by.getTime() >= now);
  return (
    <section>
      <div className="panel-head">
        <h2>Rating targets</h2>
        <span className="small faint">{st.rating !== null ? `You're at ${st.rating}` : "Connect Codeforces in Settings to compare"}</span>
      </div>
      <ol className="targets">
        {CHECKPOINTS.map((c) => {
          const hit = (st.sync?.user.maxRating ?? 0) >= c.rating;
          const days = Math.floor((c.by.getTime() - now) / 86400_000);
          return (
            <li key={c.rating} className={c === nextUp && !hit ? "current" : ""} style={rk(c.rating)}>
              <span className="lv">{c.rating}</span>
              <span className="small">by {shortDate(c.by)}</span>
              <span className="tiny faint">{hit ? "Reached" : days < 0 ? "Date passed" : days === 0 ? "Today" : `${days} ${days === 1 ? "day" : "days"} left${st.rating !== null ? `, +${c.rating - st.rating}` : ""}`}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Item({ it }: { it: PlanItem }) {
  const st = useStore();
  const [show, setShow] = useState(false);
  const done = itemDone(it, st.status, st.learned);
  const solved = it.problems.filter((p) => st.status(p) === "solved").length;
  const link = (
    <a className="pname" href={it.href} {...external(it.href)}>
      {it.title}
    </a>
  );
  const sub = [it.stretch ? "If you have time" : "", it.note ?? ""].filter(Boolean).join(". ");

  if (!it.problems.length) {
    const tick = () =>
      st.set((s) => {
        const learned = { ...s.learned };
        if (learned[it.key] !== undefined) delete learned[it.key];
        else learned[it.key] = Date.now();
        return { learned };
      });
    return (
      <li className={done ? "done" : ""}>
        <button className={`status ${done ? "solved" : ""}`} onClick={tick} aria-pressed={done} aria-label={`${it.title}: ${done ? "done" : "mark as done"}`}>
          <Icon name="check" size={16} />
        </button>
        <div className="plan-item-t">
          {link}
          {sub && <span className="small faint">{sub}</span>}
        </div>
      </li>
    );
  }

  // Ticking the whole set only makes sense for problems with no sync; Codeforces ones tick themselves.
  const byHand = it.problems.filter((p) => EXTRAS[p] && st.status(p) !== "solved");
  const tickAll = () => {
    // dated long ago, so catching up doesn't count as solving them today
    st.set((s) => ({ manual: { ...s.manual, ...Object.fromEntries(byHand.map((p) => [p, 1])) } }));
    st.toast(`Marked ${byHand.length} solved`);
  };
  return (
    <li className={done ? "done" : ""}>
      <span className={`status ${done ? "solved" : ""}`} aria-hidden="true">
        <Icon name="check" size={16} />
      </span>
      <div className="plan-item-t">
        {link}
        {sub && <span className="small faint">{sub}</span>}
      </div>
      <button className="btn sm ghost" aria-expanded={show} onClick={() => setShow((v) => !v)}>
        {solved}/{it.problems.length} {show ? "Hide" : "Show"}
      </button>
      {show && (
        <div className="plan-set">
          <div className="ptable">
            {it.problems.map((id, k) => (
              <ProblemRow key={id} p={planRow(id)} n={k + 1} />
            ))}
          </div>
          {byHand.length > 1 && (
            <button className="btn sm" onClick={tickAll}>
              <Icon name="check" size={14} /> I've already solved {byHand.length === it.problems.length ? "all of these" : `the other ${byHand.length}`}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** Home page strip: where the plan stands and the next problem in it. */
export function PlanStrip() {
  const st = useStore();
  const cur = weekIndex();
  const { queue, behind } = planQueue(st.status);
  const all = PLAN.reduce((a, w) => a + w.problems.length, 0);
  const next = queue[0]?.id;
  const cf = next ? PROBLEMS[next] : undefined;
  return (
    <section className="panel span-12 path-cta">
      <div className="grow">
        <div className="row-flex" style={{ justifyContent: "space-between" }}>
          <h2 style={{ fontSize: 15 }}>
            <a className="stage-link" href="#/plan">
              Plan, week {PLAN[cur].n}: {PLAN[cur].title}
            </a>
          </h2>
          <span className="small faint">{weekDates(PLAN[cur])}</span>
        </div>
        <Bar value={all - queue.length} total={all} thin />
        <span className="small muted">
          {next ? (
            <>
              Next: {cf?.n ?? EXTRAS[next].n} {cf && <RatingChip r={cf.r} hidden={st.settings.hideRatings} />} {cf ? "" : `(${EXTRAS[next].where}). `}
              {behind ? `${behind} open up to this week.` : "You're up to date."}
            </>
          ) : (
            "Every plan problem is solved."
          )}
        </span>
      </div>
      {next && (
        <a className="btn" href={cf ? problemUrl(cf) : EXTRAS[next].url} target="_blank" rel="noreferrer">
          Solve next
        </a>
      )}
      <a className="btn" href="#/plan">
        Open plan
      </a>
    </section>
  );
}
