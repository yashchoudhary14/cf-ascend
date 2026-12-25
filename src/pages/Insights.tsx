import { useState } from "react";
import { TagBars } from "../components/charts";
import { rk } from "../components/ui";
import { ANALYSIS, DATA, PROBLEMS, SECTIONS, rankVar } from "../lib/data";
import { cap, practiceLevel, tagReport, weakTags } from "../lib/recommend";
import { fmtMin, useStore } from "../lib/store";

const KIND_LABEL: Record<string, string> = { div2: "Div 2", edu: "Educational", div3: "Div 3", div12: "Div 1 + 2" };
const LO = 700, HI = 3100;
const x = (v: number) => `${((v - LO) / (HI - LO)) * 100}%`;

export function Insights() {
  const st = useStore();
  const [kind, setKind] = useState("div2");
  const [band, setBand] = useState(1);
  const level = practiceLevel(st.rating);
  const tb = ANALYSIS.tagTrends[band];
  const ladderCount = SECTIONS.find((s) => s.id === "ladder")!.sheets.reduce((a, s) => a + s.problems.length, 0);
  const updated = new Date(DATA.generatedAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Insights</h1>
          <p className="muted">
            What contests ask now. The sheets are built from {ANALYSIS.analyzedProblems.toLocaleString()} rated problems across {ANALYSIS.analyzedContests} rounds from the last two years, as of {updated}.
          </p>
        </div>
      </div>

      <section className="sec">
        <div className="sec-head">
          <div>
            <h2>How hard each slot is</h2>
            <p className="small muted">The bar covers the middle half of ratings for that slot. The tick is the median.</p>
          </div>
          <div className="seg" role="group" aria-label="Division">
            {Object.keys(KIND_LABEL).map((k) => (
              <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>
        </div>
        <table className="idx-table">
          <thead>
            <tr>
              <th style={{ width: 60 }}>Slot</th>
              <th style={{ width: 140 }}>Typical rating</th>
              <th className="scale">
                {[800, 1200, 1600, 2000, 2400, 2800].map((v) => (
                  <span key={v} style={{ left: x(v) }}>
                    {v}
                  </span>
                ))}
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(ANALYSIS.indexStats[kind] ?? {}).map(([L, q]) => (
              <tr key={L}>
                <td className="num">{L}</td>
                <td style={{ ...rk(q.med), color: "var(--rk)", fontWeight: 500 }}>
                  {q.p25 === q.p75 ? q.med : `${q.p25} to ${q.p75}`}
                </td>
                <td>
                  <div className="range">
                    <span className="rail-line" />
                    <span className="iqr" style={{ left: x(q.p25 - 50), width: `calc(${x(q.p75 + 50)} - ${x(q.p25 - 50)})`, background: rankVar(q.med) }} />
                    <span className="med" style={{ left: `calc(${x(q.med)} - 1px)` }} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small muted" style={{ marginTop: 16 }}>
          If you're rated 1100 to 1200, the big step is the Div 2 C slot (around 1400). That's where the Div 2 C ladder and the 1300–1500 ladders aim.
        </p>
      </section>

      <section className="sec">
        <div className="sec-head">
          <div>
            <h2>Which topics come up, then and now</h2>
            <div className="legend-row">
              <span>
                <i className="d" />
                Last 2 years ({tb.nNow} problems)
              </span>
              <span>
                <i className="d then" />6 to 9 years ago ({tb.nThen})
              </span>
            </div>
          </div>
          <div className="seg" role="group" aria-label="Rating band">
            {ANALYSIS.tagTrends.map((b, k) => (
              <button key={b.lo} aria-pressed={band === k} onClick={() => setBand(k)}>
                {b.lo} to {b.hi}
              </button>
            ))}
          </div>
        </div>
        {tb.tags.map((t) => {
          const d = t.now - t.then;
          const scale = Math.max(...tb.tags.map((z) => Math.max(z.now, z.then)));
          return (
            <div key={t.tag} className="trend">
              <span>{cap(t.tag)}</span>
              <div className="dumb" title={`${t.then.toFixed(0)}% then, ${t.now.toFixed(0)}% now`}>
                <span className="link" style={{ left: `${(Math.min(t.now, t.then) / scale) * 100}%`, width: `${(Math.abs(d) / scale) * 100}%` }} />
                <span className="then" style={{ left: `${(t.then / scale) * 100}%` }} />
                <span className="now" style={{ left: `${(t.now / scale) * 100}%` }} />
              </div>
              <span className="trend-n">{t.now.toFixed(0)}%</span>
              <span className="trend-d">
                {d >= 0.5 ? `up ${d.toFixed(0)}` : d <= -0.5 ? `down ${Math.abs(d).toFixed(0)}` : "same"}
              </span>
            </div>
          );
        })}
      </section>

      {st.sync && (
        <section className="sec">
          <div className="sec-head">
            <div>
              <h2>Your topics against the {level} band</h2>
              <div className="legend-row">
                <span>
                  <i />
                  Share of your solves
                </span>
                <span>
                  <i className="m" />
                  Share of contest problems near {level}
                </span>
              </div>
            </div>
          </div>
          <TagBars rows={tagReport(st.sync, level)} weak={new Set(weakTags(st.sync, level, 3).map((w) => w.tag))} />
          <RatingSpread dist={st.sync.ratingDist} />
        </section>
      )}

      <Pace times={st.solveTimes} feel={st.feel} />

      <section className="sec">
        <div className="sec-head">
          <h2>How problems were chosen</h2>
        </div>
        <div className="prose">
          <ol>
            <li>
              <strong>Recent rounds only.</strong> Problems come from Div 2, Div 3, Div 4, Educational and Div 1 + 2 rounds, mostly from the last four years. April Fools, Kotlin Heroes and unrated rounds are left out.
            </li>
            <li>
              <strong>Quality from the crowd.</strong> Each problem is ranked by how many people solved it compared with others of the same rating from the same year. Well-loved problems get solved more. Newer problems get a boost so the sheet stays close to the current style.
            </li>
            <li>
              <strong>Topic mix that matches contests.</strong> For each rating, the picker fills in the topics that are under-covered compared with how often they appear in the last three years of rounds at that rating. Greedy, math and constructive come up most, and binary search and bitmasks have roughly doubled since 2018.
            </li>
            <li>
              <strong>Variety.</strong> At most one problem per round in each ladder level, and the topic and Div 2 sheets steer away from problems already in the ladder. That's {ladderCount} ladder problems and {Object.keys(DATA.problems).length} distinct problems overall.
            </li>
            <li>
              <strong>Kept fresh.</strong> The "Fresh from contests" sheet is rebuilt every month from the newest rounds. Everything else stays put, so your progress keeps its meaning.
            </li>
          </ol>
          <p>
            Hand-picked exception: the prefix sums sheet. Codeforces has no tag for it, so those 16 are well-known classics, each checked against the API.
          </p>
        </div>
      </section>
    </div>
  );
}

function RatingSpread({ dist }: { dist: Record<string, number> }) {
  const keys = Object.keys(dist).map(Number).sort((a, b) => a - b);
  if (!keys.length) return null;
  const max = Math.max(...Object.values(dist));
  return (
    // minWidth 0 lets 25+ buckets shrink to fit a phone instead of pushing the page sideways;
    // on phones only every 400 gets a label and the counts above the bars are hidden.
    <div className="spread" style={{ marginTop: 36 }}>
      <h3 style={{ marginBottom: 12 }}>Ratings of the problems you've solved</h3>
      <div className="spread-bars" style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 140 }}>
        {keys.map((k) => (
          <div key={k} title={`${dist[k]} solved at ${k}`} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, height: "100%", justifyContent: "flex-end" }}>
            <span className="tiny faint spread-n">{dist[k]}</span>
            <span style={{ width: "100%", maxWidth: 28, height: `${(dist[k] / max) * 80}%`, minHeight: 2, background: rankVar(k), borderRadius: 2 }} />
          </div>
        ))}
      </div>
      <div className="spread-x" style={{ display: "flex", gap: 4, marginTop: 6 }}>
        {keys.map((k) => (
          <span key={k} className={`tiny faint ${k % 400 ? "minor" : ""}`} style={{ flex: 1, minWidth: 0, textAlign: "center", fontSize: 10.5, whiteSpace: "nowrap" }}>
            {k}
          </span>
        ))}
      </div>
    </div>
  );
}

function Pace({ times, feel }: { times: Record<string, number>; feel: Record<string, 1 | 2 | 3> }) {
  const rows = new Map<number, { n: number; sum: number; hard: number }>();
  for (const [id, sec] of Object.entries(times)) {
    const r = PROBLEMS[id]?.r;
    if (!r) continue;
    const band = Math.floor(r / 100) * 100;
    const x = rows.get(band) ?? { n: 0, sum: 0, hard: 0 };
    x.n++;
    x.sum += sec;
    if (feel[id] === 3) x.hard++;
    rows.set(band, x);
  }
  const list = [...rows.entries()].sort((a, b) => a[0] - b[0]);
  const max = Math.max(1, ...list.map(([, x]) => x.sum / x.n));
  return (
    <section className="sec">
      <div className="sec-head">
        <h2>Your pace</h2>
        <span className="small faint">
          From the solve timer, sheet problems only
        </span>
      </div>
      {list.length === 0 ? (
        <p className="muted small">
          Start the timer on a problem (the clock button on any row) and your average time per rating shows up here. In a real round a Div 2 C gets about 40 minutes.
        </p>
      ) : (
        <div className="tagbars">
          {list.map(([band, x]) => (
            <div key={band} className="tagbar">
              <span className="name" style={{ color: rankVar(band) }}>
                {band}
              </span>
              <div className="track" title={`${x.n} timed, ${x.hard} felt hard`}>
                <span className="you" style={{ width: `${((x.sum / x.n) / max) * 100}%`, background: rankVar(band) }} />
              </div>
              <span className="tiny muted" style={{ textAlign: "right" }}>
                {fmtMin(x.sum / x.n)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
