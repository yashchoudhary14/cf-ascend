import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../components/Icon";
import { ProblemRow, type RowProblem } from "../components/ProblemRow";
import { RatingChip, fmtDuration, rk, useNow } from "../components/ui";
import { fetchContests, fetchProblemset, fetchRecentAC, type CFContest, type CFProblem } from "../lib/cf";
import { ALL_PROBLEM_IDS } from "../lib/data";
import { cap, practiceLevel, weakTags } from "../lib/recommend";
import { useStore, type MockProblem } from "../lib/store";
import { performance } from "../lib/trainer";

interface Universe {
  list: (CFProblem & { id: string; s: number; t: number; cname: string })[];
}

const OK_CONTEST = (name: string) =>
  !/April Fools|Kotlin|Unrated|Testing Round|Q#|Microsoft/i.test(name) && /Div\.?\s*[234]|Educational|Global Round|Div\.\s*1\s*\+/i.test(name);

function useUniverse() {
  const [u, setU] = useState<Universe | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => {
    setErr(null);
    Promise.all([fetchProblemset(), fetchContests()])
      .then(([ps, cs]) => {
        const cmap = new Map<number, CFContest>(cs.map((c) => [c.id, c]));
        const list: Universe["list"] = [];
        for (const p of ps.problems) {
          const c = cmap.get(p.contestId);
          if (!c || !p.rating || p.tags.includes("*special") || c.phase !== "FINISHED" || !OK_CONTEST(c.name)) continue;
          list.push({ ...p, id: `${p.contestId}${p.index}`, s: ps.stats.get(`${p.contestId}${p.index}`) ?? 0, t: c.startTimeSeconds ?? 0, cname: c.name });
        }
        setU({ list });
      })
      .catch((e) => setErr(e.message || "Couldn't load the problemset."));
  }, []);
  useEffect(load, [load]);
  return { u, err, retry: load };
}

const ALL_TAGS = [
  "greedy", "math", "constructive algorithms", "dp", "binary search", "data structures", "number theory", "bitmasks",
  "two pointers", "combinatorics", "sortings", "strings", "graphs", "dfs and similar", "trees", "dsu", "shortest paths",
  "games", "interactive", "hashing", "probabilities", "geometry", "divide and conquer",
];

function weightedSample<T extends { s: number }>(arr: T[], k: number): T[] {
  const pool = [...arr];
  const out: T[] = [];
  while (out.length < k && pool.length) {
    const w = pool.map((p) => Math.sqrt(p.s + 50));
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < pool.length - 1 && (x -= w[i]) > 0) i++;
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

export function Practice() {
  const st = useStore();
  const { u, err, retry } = useUniverse();
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Practice</h1>
          <p className="muted">
            Run a timed mock round that checks your submissions live and estimates the rating you performed at, or pull problems from all of Codeforces.
          </p>
        </div>
      </div>
      {st.mock && !st.mock.endedAt ? <MockRunning /> : <MockSetup u={u} />}
      <SmartPick u={u} err={err} retry={retry} />
      {st.mockHistory.length > 0 && <MockHistory />}
    </div>
  );
}

function SmartPick({ u, err, retry }: { u: Universe | null; err: string | null; retry: () => void }) {
  const st = useStore();
  const level = practiceLevel(st.rating);
  const [lo, setLo] = useState(Math.max(800, level - 100));
  const [hi, setHi] = useState(level + 200);
  const [tag, setTag] = useState<string>("");
  const [since, setSince] = useState(2021);
  const [hideSolved, setHideSolved] = useState(true);
  const [picks, setPicks] = useState<RowProblem[]>([]);
  const weak = weakTags(st.sync, level, 3);

  const pool = useMemo(() => {
    if (!u) return [];
    const from = new Date(since, 0, 1).getTime() / 1000;
    return u.list.filter(
      (p) => p.rating! >= lo && p.rating! <= hi && p.t >= from && (!tag || p.tags.includes(tag)) && (!hideSolved || st.status(p.id) !== "solved")
    );
  }, [u, lo, hi, tag, since, hideSolved, st]);

  const roll = () => {
    setPicks(
      weightedSample(pool, 6).map((p) => ({ id: p.id, c: p.contestId, i: p.index, n: p.name, r: p.rating!, tg: p.tags.filter((t) => !t.startsWith("*")), s: p.s, cname: p.cname }))
    );
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Smart pick</h2>
        <span className="small faint">{u ? `${pool.length.toLocaleString()} problems match` : ""}</span>
      </div>
      <div className="fields">
        <div className="field">
          <label htmlFor="lo">Rating from</label>
          <input id="lo" className="input" type="number" step={100} min={800} max={3500} value={lo} onChange={(e) => setLo(+e.target.value)} style={{ width: 110 }} />
        </div>
        <div className="field">
          <label htmlFor="hi">to</label>
          <input id="hi" className="input" type="number" step={100} min={800} max={3500} value={hi} onChange={(e) => setHi(+e.target.value)} style={{ width: 110 }} />
        </div>
        <div className="field">
          <label htmlFor="tag">Topic</label>
          <select id="tag" className="input" value={tag} onChange={(e) => setTag(e.target.value)}>
            <option value="">Any topic</option>
            {ALL_TAGS.map((t) => (
              <option key={t} value={t}>
                {cap(t)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="since">From contests in</label>
          <select id="since" className="input" value={since} onChange={(e) => setSince(+e.target.value)}>
            {[2016, 2018, 2020, 2021, 2022, 2023, 2024, 2025].map((y) => (
              <option key={y} value={y}>
                {y} or later
              </option>
            ))}
          </select>
        </div>
        <label className="row-flex small check">
          <input type="checkbox" checked={hideSolved} onChange={(e) => setHideSolved(e.target.checked)} /> Skip solved
        </label>
        <button className="btn primary" onClick={roll} disabled={!u || pool.length === 0}>
          <Icon name="dice" size={16} />
          {picks.length ? "Pick again" : "Pick 6 problems"}
        </button>
      </div>
      {weak.length > 0 && (
        <div className="row-flex" style={{ marginTop: 14 }}>
          <span className="small muted">Your weak spots:</span>
          {weak.map((w) => (
            <button key={w.tag} className={`chip ${tag === w.tag ? "on" : ""}`} onClick={() => setTag(tag === w.tag ? "" : w.tag)}>
              {w.tag}
            </button>
          ))}
        </div>
      )}
      {err && (
        <p className="error" style={{ marginTop: 14 }}>
          {err}{" "}
          <button className="btn sm" onClick={retry}>
            Retry
          </button>
        </p>
      )}
      {!u && !err && <p className="faint small" style={{ marginTop: 14 }}>Loading the Codeforces problemset…</p>}
      {picks.length > 0 && (
        <div className="ptable" style={{ marginTop: 18 }}>
          {picks.map((p) => (
            <ProblemRow key={p.id} p={p} />
          ))}
        </div>
      )}
    </section>
  );
}

const PRESETS = (level: number) => {
  const at = [-200, -100, 0, 100, 200].map((d) => Math.max(800, level + d)); // nothing on Codeforces is rated below 800
  return [
    { id: "div4", title: "Div 4, A to D", ratings: [800, 900, 1100, 1300], minutes: 120, note: "The shape of a Div 4 round. A good first mock." },
    { id: "a-d", title: "Div 2, A to D", ratings: [800, 1100, 1400, 1900], minutes: 120, note: "The shape of a typical Div 2 round." },
    { id: "b-e", title: "Div 2, B to E", ratings: [1100, 1400, 1900, 2200], minutes: 135, note: "Skips the warm-up. For when A is automatic." },
    { id: "level", title: "At my level", ratings: at, minutes: 120, note: `Five problems from ${at[0]} to ${at[4]}.` },
  ];
};

function MockSetup({ u }: { u: Universe | null }) {
  const st = useStore();
  const level = practiceLevel(st.rating);
  const sheetSet = useMemo(() => new Set(ALL_PROBLEM_IDS), []);
  const start = (ratings: number[], minutes: number) => {
    if (!u) return;
    const used = new Set<string>();
    const recent = u.list.filter((p) => p.t > Date.now() / 1000 - 6 * 365 * 86400);
    const problems: MockProblem[] = [];
    for (const r of ratings) {
      const cands = recent.filter((p) => p.rating === r && !used.has(p.id) && !sheetSet.has(p.id) && st.status(p.id) === "todo");
      const [p] = weightedSample(cands, 1);
      if (!p) continue;
      used.add(p.id);
      problems.push({ id: p.id, c: p.contestId, i: p.index, n: p.name, r: p.rating! });
    }
    st.set({ mock: { startedAt: Date.now(), durationMin: minutes, problems } });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Mock round</h2>
        <span className="small faint">{st.handle ? "Accepted submissions are detected automatically" : "Connect a handle to auto-detect solves"}</span>
      </div>
      <div className="mock-grid">
        {PRESETS(level).map((p) => (
          <div key={p.id} className="mock-card">
            <h3>{p.title}</h3>
            <p className="small muted">{p.note}</p>
            <div className="row-flex">
              {p.ratings.map((r, k) => (
                <RatingChip key={k} r={r} />
              ))}
            </div>
            <div className="row-flex" style={{ marginTop: "auto", justifyContent: "space-between" }}>
              <span className="small faint">{fmtDuration(p.minutes * 60)}</span>
              <button className="btn sm primary" disabled={!u} onClick={() => start(p.ratings, p.minutes)}>
                <Icon name="timer" size={15} />
                Start round
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="tiny faint" style={{ marginTop: 12 }}>
        {u
          ? "Problems come from rounds of the last six years, skipping anything in your sheets or already attempted, so the round stays unspoiled."
          : "Loading the Codeforces problemset. Rounds can start once it's in."}
      </p>
    </section>
  );
}

function MockRunning() {
  const st = useStore();
  const mock = st.mock!;
  const now = useNow(1000);
  const endAt = mock.startedAt + mock.durationMin * 60_000;
  const left = (endAt - now) / 1000;
  const [checking, setChecking] = useState(false);
  const mockRef = useRef(mock);
  mockRef.current = mock;

  const check = useCallback(async () => {
    if (!st.handle) return;
    setChecking(true);
    try {
      const acs = await fetchRecentAC(st.handle, 50);
      const m = mockRef.current;
      let changed = false;
      const problems = m.problems.map((p) => {
        if (p.solvedAt) return p;
        const hit = acs.find((a) => a.id === p.id && a.t * 1000 >= m.startedAt);
        if (hit) {
          changed = true;
          return { ...p, solvedAt: hit.t * 1000 };
        }
        return p;
      });
      if (changed) {
        st.set({ mock: { ...m, problems } });
        st.toast("Accepted! Nice.");
      }
    } catch {
      /* try again next tick */
    } finally {
      setChecking(false);
    }
  }, [st]);

  useEffect(() => {
    if (!st.handle) return;
    const t = setInterval(check, 60_000);
    return () => clearInterval(t);
  }, [check, st.handle]);

  const finish = () => {
    const m = mockRef.current;
    const solved = m.problems.filter((p) => p.solvedAt).length;
    const avg = Math.round(m.problems.reduce((a, p) => a + p.r, 0) / Math.max(1, m.problems.length));
    const perf = performance(m.problems.map((p) => p.r), solved)?.value;
    st.set((s) => ({
      mock: { ...m, endedAt: Date.now() },
      mockHistory: [{ at: Date.now(), solved, total: m.problems.length, durationMin: m.durationMin, avgRating: avg, perf }, ...s.mockHistory].slice(0, 30),
    }));
  };

  useEffect(() => {
    if (left <= 0) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left <= 0]);

  const letters = "ABCDEFGH";
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Mock round in progress</h2>
        <div className="row-flex">
          {st.handle && (
            <button className={`btn sm ${checking ? "spin" : ""}`} onClick={check} disabled={checking}>
              <Icon name="sync" size={15} /> Check submissions
            </button>
          )}
          <button className="btn sm" onClick={finish}>
            End round
          </button>
        </div>
      </div>
      <div className="mock-clock" style={{ color: left < 600 ? "var(--danger)" : "var(--text)" }}>
        {fmtDuration(left, true)}
      </div>
      <p className="small muted" style={{ margin: "6px 0 18px" }}>
        {mock.problems.filter((p) => p.solvedAt).length} of {mock.problems.length} solved · ratings stay hidden until the round ends
      </p>
      <div className="mock-grid">
        {mock.problems.map((p, k) => (
          <div key={p.id} className={`mock-card ${p.solvedAt ? "solved" : ""}`}>
            <div className="row-flex" style={{ justifyContent: "space-between" }}>
              <span className="mock-letter">{letters[k]}</span>
              {p.solvedAt ? (
                <span className="small solved-at">
                  Solved at {fmtDuration((p.solvedAt - mock.startedAt) / 1000, true)}
                </span>
              ) : (
                !st.handle && (
                  <button
                    className="btn sm ghost"
                    onClick={() => st.set({ mock: { ...mock, problems: mock.problems.map((x) => (x.id === p.id ? { ...x, solvedAt: Date.now() } : x)) } })}
                  >
                    Mark solved
                  </button>
                )
              )}
            </div>
            <a href={`https://codeforces.com/problemset/problem/${p.c}/${p.i}`} target="_blank" rel="noreferrer">
              {p.n}
            </a>
            <a className="btn sm" style={{ marginTop: "auto" }} href={`https://codeforces.com/problemset/problem/${p.c}/${p.i}`} target="_blank" rel="noreferrer">
              <Icon name="external" size={14} /> Open problem
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}

function MockHistory() {
  const st = useStore();
  const last = st.mock?.endedAt ? st.mock : null;
  const solvedN = last ? last.problems.filter((p) => p.solvedAt).length : 0;
  const perf = last ? performance(last.problems.map((p) => p.r), solvedN) : null;
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>{last ? "Last round" : "Past rounds"}</h2>
        {last && (
          <button className="btn sm ghost" onClick={() => st.set({ mock: null })}>
            Clear last round
          </button>
        )}
      </div>
      {last && perf && (
        <div className="perf" style={{ ...rk(perf.value), marginBottom: 18 }}>
          <div>
            <div className="small muted">
              Performance
            </div>
            <div className="num">
              {perf.bound === "at least" ? "≥ " : perf.bound === "at most" ? "≤ " : ""}
              {perf.value}
            </div>
          </div>
          <p className="small muted" style={{ maxWidth: "52ch" }}>
            {solvedN} of {last.problems.length} solved. That's how a contestant rated about {perf.value} would usually do on this set, using the same model Codeforces uses for problem ratings.
            {st.rating ? (perf.value >= st.rating ? " Above your rating. Good sign." : " Below your rating this time. Upsolve the first one you missed.") : ""}
          </p>
        </div>
      )}
      {last && (
        <div className="ptable" style={{ marginBottom: 16 }}>
          {last.problems.map((p) => (
            <ProblemRow key={p.id} p={{ ...p, tg: [], s: 0 }} />
          ))}
        </div>
      )}
      {last && st.mockHistory.length > 0 && <h3 style={{ margin: "8px 0 12px" }}>Past rounds</h3>}
      <div className="picks">
        {st.mockHistory.map((h) => (
          <div key={h.at} className="pick" style={{ gridTemplateColumns: "1fr auto auto" }}>
            <span>{new Date(h.at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
            <span className="small muted">
              avg {h.avgRating} · {fmtDuration(h.durationMin * 60)}
              {h.perf ? (
                <>
                  {" "}· performed at <b style={{ ...rk(h.perf), color: "var(--rk)" }}>{h.perf}</b>
                </>
              ) : null}
            </span>
            <span className="num">
              {h.solved}/{h.total}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
