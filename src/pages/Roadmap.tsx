import { useState } from "react";
import { Icon } from "../components/Icon";
import { SheetRow } from "../components/SheetRow";
import { Medal, useBadges } from "../components/trainer";
import { Bar, rk } from "../components/ui";
import { sheetById } from "../lib/data";
import { PATHS, nextInPath, pathDone } from "../lib/paths";
import { href } from "../lib/router";
import { useStore } from "../lib/store";
import { STAGES, stageFor } from "../lib/trainer";

export function Roadmap() {
  const st = useStore();
  const cur = stageFor(st.rating);
  const badges = useBadges();
  const earned = badges.filter((b) => b.done);
  const rest = badges.filter((b) => !b.done).sort((a, b) => b.v / b.t - a.v / a.t);
  const [open, setOpen] = useState<Set<number>>(() => new Set([cur]));
  const toggle = (i: number) =>
    setOpen((o) => {
      const n = new Set(o);
      if (!n.delete(i)) n.add(i);
      return n;
    });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Roadmap</h1>
          <p className="muted">Six stages from 800 to 2100. Each has a guided path that takes you through its problems in order, one at a time.</p>
        </div>
      </div>

      <ol className="stages">
        {STAGES.map((s, i) => {
          const path = PATHS[i];
          const done = pathDone(path, st.status);
          const total = path.problems.length;
          const started = !!st.paths[path.key];
          const next = nextInPath(path, st.status, st.paths[path.key]?.skipped ?? {});
          const isOpen = open.has(i);
          return (
            <li key={s.from} className={`stage ${i === cur ? "current" : ""}`} style={rk(s.from)}>
              <button className="stage-row" aria-expanded={isOpen} onClick={() => toggle(i)}>
                <span className="stage-r">
                  <b>{s.from}</b>
                  <span>to {s.to}</span>
                </span>
                <span className="stage-t">
                  <span className="t">
                    {s.title}
                    {i === cur && <span className="here">You're here</span>}
                  </span>
                  <span className="g">{s.goal}</span>
                </span>
                <span className="stage-p">
                  <span className="small muted">
                    {done} of {total}
                  </span>
                  <Bar value={done} total={total} />
                </span>
                <span className="unit-chev" aria-hidden="true">
                  <Icon name="chevron" size={16} />
                </span>
              </button>
              {isOpen && (
                <div className="stage-body">
                  <ul className="notes">
                    {s.focus.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  <div className="row-flex">
                    <a className={`btn ${i === cur || started ? "primary" : ""}`} href={href(started && next ? `path/${path.key}/go` : `path/${path.key}`)}>
                      {started && next ? "Continue path" : "Open path"}
                    </a>
                    <span className="small muted">
                      {path.units.length} units{next && started ? `, now on unit ${path.unitOf[next] + 1}` : ""}
                    </span>
                  </div>
                  <div className="index">
                    {[...s.ladders, s.div2, ...s.topics].map((id) => {
                      const sh = sheetById(id);
                      return sh && <SheetRow key={id} sheet={sh} />;
                    })}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <section className="sec">
        <div className="sec-head">
          <h2>Badges</h2>
          <span className="small faint">
            {earned.length} of {badges.length} earned
          </span>
        </div>
        <ul className="medals">
          {[...earned, ...rest].map((b) => (
            <Medal key={b.id} b={b} />
          ))}
        </ul>
      </section>
    </div>
  );
}
