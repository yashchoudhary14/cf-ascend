import { Fragment, useState, type CSSProperties } from "react";
import { Icon } from "../components/Icon";
import { ProblemRow, extraRow } from "../components/ProblemRow";
import { RatingChart } from "../components/charts";
import { rk } from "../components/ui";
import { PROBLEMS } from "../lib/data";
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

  const weekState = PLAN.map((w, i) => {
    const must = w.items.filter((x) => !x.stretch);
    const done = must.filter((x) => itemDone(x, st.status, st.learned)).length;
    return { done, total: must.length, state: done === must.length ? "done" : i === cur ? "current" : "" };
  });
  const jump = (i: number) => {
    setOpen((o) => new Set(o).add(i));
    requestAnimationFrame(() => document.getElementById(`week-${PLAN[i].n}`)?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Plan</h1>
          <p className="muted">
            Week {PLAN[cur].n} of {PLAN.length}: {PLAN[cur].title}. {all.length - queue.length} of {all.length} plan problems solved
            {behind ? `, ${behind} open from earlier weeks.` : ", and nothing left over from earlier weeks."}
          </p>
        </div>
      </header>

      <Targets />

      <section className="sec">
        <div className="sec-head">
          <h2>Do these next</h2>
          <span className="small faint">Oldest unfinished first</span>
        </div>
        {next.length ? (
          <div className="ptable">
            {next.map((q, k) => (
              <ProblemRow key={q.id} p={planRow(q.id)} hint={`Week ${q.week}`} next={k === 0} />
            ))}
          </div>
        ) : (
          <div className="empty">Every problem in the plan is solved.</div>
        )}
      </section>

      <section className="sec">
        <div className="sec-head">
          <div>
            <h2>Weeks</h2>
            <p className="small muted">Codeforces solves tick themselves. Tick CSES, LeetCode and reading by hand.</p>
          </div>
        </div>
        <div className="weekbar">
          {PLAN.map((w, i) => (
            <button
              key={w.n}
              className={weekState[i].state}
              style={{ "--p": weekState[i].done / weekState[i].total } as CSSProperties}
              onClick={() => jump(i)}
              title={`Week ${w.n}: ${w.title}`}
              aria-label={`Go to week ${w.n}, ${w.title}, ${weekState[i].done} of ${weekState[i].total} done`}
            />
          ))}
        </div>
        <ol className="units">
          {PLAN.map((w, i) => {
            const isOpen = open.has(i);
            const { state, done, total } = weekState[i];
            const month = w.start.toLocaleDateString("en-GB", { month: "long" });
            const newMonth = i === 0 || PLAN[i - 1].start.getMonth() !== w.start.getMonth();
            return (
              <Fragment key={w.n}>
                {newMonth && (
                  <li className="month">
                    <h3>{month}</h3>
                  </li>
                )}
                <li className={`unit ${state}`} id={`week-${w.n}`}>
                  <button className="unit-row" aria-expanded={isOpen} onClick={() => toggle(i)}>
                    <span className="unit-n">{state === "done" ? <Icon name="check" size={15} /> : w.n}</span>
                    <span className="unit-t week-t">
                      <span className="t">{w.title}</span>
                      <span className="k">
                        {weekDates(w)}
                        {i === cur ? ", this week" : ""}
                      </span>
                    </span>
                    <span className="unit-c">
                      {done}/{total}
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
              </Fragment>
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
  const best = st.sync?.user.maxRating ?? 0;
  // the last few months are what the next target follows from; years of history would squash it
  const since = Date.now() / 1000 - 240 * 86400;
  const history = (st.sync?.history ?? []).filter((h) => h.t >= since);
  return (
    <section className="sec">
      <div className="sec-head">
        <h2>Rating targets</h2>
        {st.rating === null ? (
          <a className="link" href="#/settings">
            Connect Codeforces to compare
          </a>
        ) : (
          <span className="small faint">You're at {st.rating}</span>
        )}
      </div>
      {st.sync && <RatingChart height={280} history={history} targets={CHECKPOINTS.map((c) => ({ rating: c.rating, t: c.by.getTime() / 1000, hit: best >= c.rating }))} />}
      <ol className="targets">
        {CHECKPOINTS.map((c) => {
          const hit = best >= c.rating;
          const days = Math.floor((c.by.getTime() - now) / 86400_000);
          return (
            <li key={c.rating} className={c === nextUp && !hit ? "current" : ""} style={rk(c.rating)}>
              <span className="lv">{c.rating}</span>
              <span className="small">by {shortDate(c.by)}</span>
              <span className="tiny faint">{hit ? "Reached" : days < 0 ? "Date passed" : days === 0 ? "Today" : `${days} ${days === 1 ? "day" : "days"} left${st.rating !== null && c.rating > st.rating ? `, ${c.rating - st.rating} to gain` : ""}`}</span>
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
