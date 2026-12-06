import { ProblemRow, type RowProblem } from "../components/ProblemRow";
import { PROBLEMS } from "../lib/data";
import { href } from "../lib/router";
import { useStore } from "../lib/store";

export function problemFromId(id: string): RowProblem {
  const p = PROBLEMS[id];
  if (p) return { ...p, id };
  const m = id.match(/^(\d+)([A-Z]\d*)$/i);
  return { id, c: m ? +m[1] : 0, i: m ? m[2] : "", n: `Problem ${id}`, r: 0, tg: [], s: 0 };
}

const inDays = (t: number) => {
  const d = Math.ceil((t - Date.now()) / 86400_000);
  return d <= 0 ? "due" : d === 1 ? "tomorrow" : `in ${d} days`;
};

export function Revise() {
  const st = useStore();
  const entries = Object.entries(st.starred).sort((a, b) => a[1] - b[1]);
  const due = entries.filter(([, t]) => t <= Date.now());
  const later = entries.filter(([, t]) => t > Date.now());
  const noted = Object.keys(st.notes);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Revise</h1>
          <p className="muted">
            Star a problem to come back to it. Re-solve it from scratch when it's due; each time you mark it revised, the next review moves further out (3, 7, 14, 30, then 60 days).
          </p>
        </div>
      </div>

      <section className="section-block">
        <header>
          <h2>Due now</h2>
          <span className="small faint">{due.length} problems</span>
        </header>
        {due.length === 0 ? (
          <div className="panel empty">
            {entries.length ? "Nothing due today. Next one is " + inDays(later[0][1]) + "." : "No saved problems yet. Use the star on any problem you want to re-solve later."}
            {!entries.length && (
              <a className="btn" href={href("sheets")}>
                Open the sheets
              </a>
            )}
          </div>
        ) : (
          <div className="ptable">
            {due.map(([id]) => (
              <div key={id}>
                <ProblemRow p={problemFromId(id)} />
                <div className="row-flex" style={{ padding: "0 14px 12px 66px", justifyContent: "space-between" }}>
                  <span className="small faint">Revised {st.revCount[id] || 0} times</span>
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
            <span className="small faint">{later.length} problems</span>
          </header>
          <div className="ptable">
            {later.map(([id, t]) => (
              <div key={id}>
                <ProblemRow p={problemFromId(id)} />
                <div className="small faint" style={{ padding: "0 14px 12px 66px" }}>
                  Due {inDays(t)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {noted.length > 0 && (
        <section className="section-block">
          <header>
            <h2>Your notes</h2>
            <span className="small faint">{noted.length} notes</span>
          </header>
          <div className="ptable">
            {noted.map((id) => (
              <div key={id}>
                <ProblemRow p={problemFromId(id)} />
                <p className="small muted" style={{ padding: "0 14px 14px 66px", whiteSpace: "pre-wrap" }}>
                  {st.notes[id]}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
