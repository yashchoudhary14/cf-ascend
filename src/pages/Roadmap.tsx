import type { CSSProperties } from "react";
import { Medal, useBadges } from "../components/trainer";
import { Bar, Glyph, rk } from "../components/ui";
import { PROBLEMS, rankOf, sheetById } from "../lib/data";
import { PATHS, pathDone } from "../lib/paths";
import { href } from "../lib/router";
import { useStore } from "../lib/store";
import { STAGES, mastery, sheetProgress, stageFor } from "../lib/trainer";

export function Roadmap() {
  const st = useStore();
  const cur = stageFor(st.rating);
  const badges = useBadges();
  const earned = badges.filter((b) => b.done).length;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Roadmap</h1>
          <p className="muted">
            What to learn at each step from 1200 to 2100. Open a stage's path to be guided through every one of its problems in order, one at a time.
          </p>
        </div>
      </div>

      <div className="stages">
        {STAGES.map((s, i) => {
          const sheets = [...s.ladders, s.div2, ...s.topics];
          const prog = sheets.map((id) => sheetProgress(id, st.status));
          const path = PATHS[i];
          const pDone = pathDone(path, st.status);
          const started = !!st.paths[path.key];
          const style = { ...rk(s.from), "--rk2": `var(--rk-${rankOf(s.to).key})` } as CSSProperties;
          return (
            <section key={s.from} className={`stage ${i === cur ? "current" : i < cur ? "past" : ""}`} style={style}>
              <div className="stage-band">
                <span className="from">{s.from}</span>
                <span className="dots" />
                <span className="to">{s.to}</span>
              </div>
              <div className="stage-body">
                <div className="row-flex" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h2>
                      <a className="stage-link" href={href(`path/${path.key}`)}>
                        {s.title}
                      </a>
                    </h2>
                    <p className="small muted" style={{ marginTop: 4, fontWeight: 500 }}>
                      {s.goal}
                    </p>
                  </div>
                  {i === cur && <span className="chip">You are here</span>}
                </div>
                <ul>
                  {s.focus.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <div className="path-cta">
                  <div className="grow">
                    <Bar value={pDone} total={path.problems.length} thin />
                    <span className="small faint">
                      Guided path: {pDone} of {path.problems.length} solved, {path.units.length} units
                    </span>
                  </div>
                  <a className={`btn sm ${i === cur || started ? "primary" : ""}`} href={href(`path/${path.key}`)}>
                    {started ? "Continue path" : "Open path"}
                  </a>
                </div>
                <div className="stage-sheets">
                  {sheets.map((id, k) => {
                    const sh = sheetById(id);
                    if (!sh) return null;
                    const p = prog[k];
                    const m = mastery(p.pct);
                    const isLadder = id.startsWith("r");
                    const avg = Math.round(sh.problems.reduce((a, x) => a + PROBLEMS[x].r, 0) / sh.problems.length);
                    return (
                      <a key={id} className="mini-sheet" href={href(`sheet/${id}`)} style={rk(isLadder ? Number(sh.title) : avg)}>
                        {isLadder ? <span className="glyph long">{sh.title}</span> : <Glyph id={id} title={sh.title} />}
                        <div style={{ minWidth: 0 }}>
                          <div className="t">{isLadder ? `${sh.title} ladder` : sh.title.replace(" (bridge)", "")}</div>
                          <div className={`s t${m.tier}`}>
                            {m.label} · {p.done}/{p.total}
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Badges</h2>
          <span className="small faint">
            {earned} of {badges.length} earned
          </span>
        </div>
        <div className="medal-grid">
          {badges.map((b) => (
            <Medal key={b.id} b={b} />
          ))}
        </div>
      </section>
    </div>
  );
}
