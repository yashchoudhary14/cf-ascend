import { useState } from "react";
import { ProblemRow, extraRow, type RowProblem } from "../components/ProblemRow";
import { PROBLEMS } from "../lib/data";
import { EXTRAS } from "../lib/extras";
import { href } from "../lib/router";
import { useStore } from "../lib/store";
import { upsolveQueue } from "../lib/trainer";

export function problemFromId(id: string, extra?: { n?: string; r?: number }): RowProblem {
  const p = PROBLEMS[id];
  if (p) return { ...p, id };
  if (EXTRAS[id]) return extraRow(id);
  const m = id.match(/^(\d+)([A-Z]\d*)$/i);
  return { id, c: m ? +m[1] : 0, i: m ? m[2] : "", n: extra?.n ?? `Problem ${id}`, r: extra?.r ?? 0, tg: [], s: 0 };
}

const inDays = (t: number) => {
  const d = Math.ceil((t - Date.now()) / 86400_000);
  return d <= 0 ? "due" : d === 1 ? "tomorrow" : `in ${d} days`;
};
const agoDays = (unix: number) => {
  const d = Math.floor((Date.now() / 1000 - unix) / 86400);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};

export function Revise() {
  const st = useStore();
  const [allUp, setAllUp] = useState(false);
  const entries = Object.entries(st.starred).sort((a, b) => a[1] - b[1]);
  const due = entries.filter(([, t]) => t <= Date.now());
  const later = entries.filter(([, t]) => t > Date.now());
  const noted = Object.keys(st.notes);
  const ups = upsolveQueue(st.sync);
  const shownUps = allUp ? ups : ups.slice(0, 8);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Revise and upsolve</h1>
          <p className="muted">
            Problems you tried and didn't get, and problems you saved to re-solve. Each time you mark one revised, the next review moves further out: 3, 7, 14, 30, then 60 days.
          </p>
        </div>
      </div>

      <section className="section-block">
        <header>
          <div>
            <h2>Upsolve</h2>
            <p className="small muted" style={{ marginTop: 4 }}>
              Tried on Codeforces, never accepted. Most recent first.
            </p>
          </div>
          <span className="small faint">
            {ups.length} problems
          </span>
        </header>
        {!st.sync ? (
          <div className="panel empty">
            Connect your Codeforces handle and every problem you tried but didn't solve lands here.
            <a className="btn" href={href("settings")}>
              Connect in Settings
            </a>
          </div>
        ) : ups.length === 0 ? (
          <div className="panel empty">Nothing to upsolve. Every problem you've tried is accepted.</div>
        ) : (
          <div className="ptable">
            {shownUps.map((u) => (
              <div className="pwrap" key={u.id}>
                <ProblemRow p={problemFromId(u.id, u)} />
                {u.t > 0 && <div className="prow-foot">Last tried {agoDays(u.t)}</div>}
              </div>
            ))}
            {ups.length > shownUps.length && (
              <button className="btn ghost" onClick={() => setAllUp(true)}>
                Show all {ups.length}
              </button>
            )}
          </div>
        )}
      </section>

      <section className="section-block">
        <header>
          <h2>Due now</h2>
          <span className="small faint">
            {due.length} problems
          </span>
        </header>
        {due.length === 0 ? (
          <div className="panel empty">
            {entries.length ? "Nothing due today. Next one is " + inDays(later[0][1]) + "." : "No saved problems yet. Use the star on any problem you want to re-solve later, or rate a solve as Hard."}
            {!entries.length && (
              <a className="btn" href={href("sheets")}>
                Open the sheets
              </a>
            )}
          </div>
        ) : (
          <div className="ptable">
            {due.map(([id]) => (
              <div className="pwrap" key={id}>
                <ProblemRow p={problemFromId(id, st.sync?.tried?.[id])} />
                <div className="prow-foot">
                  <span>Revised {st.revCount[id] || 0} times</span>
                  <button
                    className="btn sm primary"
                    onClick={() => {
                      st.markRevised(id);
                      st.toast("Marked revised. It'll come back later.");
                    }}
                  >
                    Mark revised
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {later.length > 0 && (
        <section className="section-block">
          <header>
            <h2>Coming up</h2>
            <span className="small faint">
              {later.length} problems
            </span>
          </header>
          <div className="ptable">
            {later.map(([id, t]) => (
              <div className="pwrap" key={id}>
                <ProblemRow p={problemFromId(id, st.sync?.tried?.[id])} />
                <div className="prow-foot">Due {inDays(t)}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {noted.length > 0 && (
        <section className="section-block">
          <header>
            <h2>Your notes</h2>
            <span className="small faint">
              {noted.length} notes
            </span>
          </header>
          <div className="ptable">
            {noted.map((id) => (
              <div className="pwrap" key={id}>
                <ProblemRow p={problemFromId(id, st.sync?.tried?.[id])} />
                <p className="prow-foot note">{st.notes[id]}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
