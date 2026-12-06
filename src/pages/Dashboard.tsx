import { useEffect, useMemo, useState } from "react";
import { ClimbTrack, Heatmap, RatingChart, TagBars } from "../components/charts";
import { Icon } from "../components/Icon";
import { Bar, RatingChip, fmtDuration, rk, useNow } from "../components/ui";
import { fetchContests, type CFContest } from "../lib/cf";
import { ALL_PROBLEM_IDS, PROBLEMS, SECTIONS, nextRank, problemUrl, rankOf, sheetById } from "../lib/data";
import { nextUp, practiceLevel, streak, tagReport, weakTags } from "../lib/recommend";
import { href } from "../lib/router";
import { useStore } from "../lib/store";

export function Dashboard() {
  const st = useStore();
  const sync = st.sync;
  const rating = st.rating;
  const level = practiceLevel(rating);
  const picks = useMemo(() => nextUp(st.status, sync, rating), [st.status, sync, rating]);
  const solvedHere = ALL_PROBLEM_IDS.filter((id) => st.status(id) === "solved").length;
  const strk = streak(sync?.acDays);
  const report = useMemo(() => tagReport(sync, level), [sync, level]);
  const weak = useMemo(() => new Set(weakTags(sync, level, 3).map((w) => w.tag)), [sync, level]);

  return (
    <div className="page">
      <Hero />

      <div className="stats">
        <div className="stat">
          <span className="num">
            {solvedHere}
            <span className="faint" style={{ fontSize: 16 }}> / {ALL_PROBLEM_IDS.length}</span>
          </span>
          <span className="lbl">Sheet problems solved</span>
        </div>
        <div className="stat">
          <span className="num">{sync ? Object.keys(sync.solved).length : "–"}</span>
          <span className="lbl">Solved on Codeforces</span>
        </div>
        <div className="stat">
          <span className="num">
            {sync ? strk.current : "–"}
            {sync && strk.current > 0 && <Icon name="flame" size={20} className="inline-flame" />}
          </span>
          <span className="lbl">{sync ? `Day streak · best ${strk.best}` : "Day streak"}</span>
        </div>
        <div className="stat" style={rk(level)}>
          <span className="num" style={{ color: "var(--rk)" }}>{level}</span>
          <span className="lbl">Your practice rating</span>
        </div>
      </div>

      <div className="grid-3-1">
        <section className="panel">
          <div className="panel-head">
            <h2>Next up</h2>
            <a className="link" href={href("practice")}>More picks</a>
          </div>
          {picks.length === 0 ? (
            <div className="empty">You've cleared everything near your level. Try the Practice page for fresh picks.</div>
          ) : (
            <div className="picks">
              {picks.map((pk) => {
                const p = PROBLEMS[pk.id];
                return (
                  <div className="pick" key={pk.id}>
                    <RatingChip r={p.r} hidden={st.settings.hideRatings} />
                    <div style={{ minWidth: 0 }}>
                      <a className="pick-name" href={problemUrl(p)} target="_blank" rel="noreferrer">
                        {p.n}
                      </a>
                      <span className="pick-why">
                        {pk.reason} · <a href={href(`sheet/${pk.sheet}`)}>{sheetById(pk.sheet)?.title} sheet</a>
                      </span>
                    </div>
                    <a className="btn sm" href={problemUrl(p)} target="_blank" rel="noreferrer">
                      Solve
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        <UpcomingContests />
      </div>

      <LadderStrip />

      <div className="grid-2">
        <section className="panel">
          <div className="panel-head">
            <h2>Activity</h2>
            <span className="small faint">New problems solved per day</span>
          </div>
          {sync ? <Heatmap days={sync.acDays} /> : <p className="muted small">Connect your handle to see your last year of solving.</p>}
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2>Topics vs. contests</h2>
            <a className="link" href={href("insights")}>How this works</a>
          </div>
          {sync ? (
            <>
              <div className="legend-row" style={{ marginBottom: 12 }}>
                <span><i />Share of your solves</span>
                <span><i className="m" />Share of contest problems near {level}</span>
              </div>
              <TagBars rows={report.slice(0, 10)} weak={weak} />
            </>
          ) : (
            <p className="muted small">Once synced, this compares the topics you solve with the topics that show up in recent contests at your level.</p>
          )}
        </section>
      </div>

      {sync && sync.history.length > 1 && (
        <section className="panel">
          <div className="panel-head">
            <h2>Rating</h2>
            <span className="small faint">{sync.history.length} rated contests</span>
          </div>
          <RatingChart history={sync.history} />
        </section>
      )}
    </div>
  );
}

function Hero() {
  const st = useStore();
  const [handle, setHandle] = useState(st.handle);
  const sync = st.sync;

  if (!sync) {
    return (
      <section className="panel climb">
        <div className="connect">
          <div>
            <h1>Climb from 1200 to 2100, free.</h1>
            <p className="muted" style={{ marginTop: 10, maxWidth: "52ch" }}>
              {SECTIONS.reduce((a, s) => a + s.sheets.length, 0)} sheets and {ALL_PROBLEM_IDS.length} problems chosen from what recent Codeforces rounds actually ask.
              Connect your handle and solved problems tick themselves off everywhere.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!handle.trim()) return;
              st.set({ handle: handle.trim() });
              st.runSync(handle.trim()).then((ok) => ok && st.toast("Synced with Codeforces"));
            }}
            style={{ flexDirection: "column", gap: 10 }}
          >
            <label htmlFor="handle" className="small muted">
              Codeforces handle
            </label>
            <div className="row-flex" style={{ flexWrap: "nowrap" }}>
              <input id="handle" className="input" style={{ flex: 1 }} placeholder="e.g. tourist" value={handle} onChange={(e) => setHandle(e.target.value)} autoComplete="off" spellCheck={false} />
              <button className={`btn primary ${st.syncing ? "spin" : ""}`} disabled={!!st.syncing}>
                <Icon name="sync" size={16} />
                {st.syncing ? "Syncing" : "Sync"}
              </button>
            </div>
            {st.syncError ? <span className="error">{st.syncError}</span> : <span className="tiny faint">Uses the public Codeforces API. Progress is saved in this browser.</span>}
          </form>
        </div>
      </section>
    );
  }

  const u = sync.user;
  const rating = u.rating ?? 0;
  const goal = st.settings.goal && st.settings.goal > rating ? st.settings.goal : nextRank(rating)?.min ?? rating;
  const goalRank = rankOf(goal);
  return (
    <section className="panel climb" style={rk(rating)}>
      <div className="climb-top">
        <div className="climb-who">
          {u.titlePhoto && <img className="avatar" src={u.titlePhoto} alt="" />}
          <div>
            <div className="climb-rank">{u.rating != null ? rankOf(rating).name : "Unrated"}</div>
            <a className="muted small" href={`https://codeforces.com/profile/${u.handle}`} target="_blank" rel="noreferrer">
              {u.handle}
            </a>
          </div>
        </div>
        <div className="climb-goal">
          {goal > rating ? (
            <>
              <div className="num">+{goal - rating}</div>
              <div className="small muted">to {goalRank.name} ({goal})</div>
            </>
          ) : (
            <div className="small muted">Set a new goal in Settings</div>
          )}
        </div>
      </div>
      <div className="row-flex" style={{ alignItems: "baseline", gap: 14, marginTop: 10 }}>
        <span className="climb-rating">{u.rating ?? "—"}</span>
        {u.maxRating && <span className="small faint">max {u.maxRating}</span>}
      </div>
      {u.rating != null && <ClimbTrack rating={rating} max={u.maxRating} goal={goal} />}
    </section>
  );
}

function UpcomingContests() {
  const [list, setList] = useState<CFContest[] | null>(null);
  const [err, setErr] = useState(false);
  const now = useNow(1000);
  useEffect(() => {
    fetchContests()
      .then((l) => setList(l.filter((c) => c.phase === "BEFORE").sort((a, b) => (a.startTimeSeconds ?? 0) - (b.startTimeSeconds ?? 0))))
      .catch(() => setErr(true));
  }, []);
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Upcoming contests</h2>
        <a className="link" href={href("contests")}>All</a>
      </div>
      {err && <p className="muted small">Couldn't load contests from Codeforces. Refresh to try again.</p>}
      {!list && !err && <p className="faint small">Loading…</p>}
      {list?.length === 0 && <p className="muted small">No contests scheduled yet.</p>}
      {list?.slice(0, 4).map((c) => {
        const left = (c.startTimeSeconds ?? 0) - now / 1000;
        return (
          <div className="contest" key={c.id}>
            <div style={{ minWidth: 0 }}>
              <a href={`https://codeforces.com/contests/${c.id}`} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>
                {c.name}
              </a>
              <div className="when">
                {new Date((c.startTimeSeconds ?? 0) * 1000).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
            <div className={`countdown ${left < 86400 ? "soon" : ""}`}>{fmtDuration(left, left < 86400)}</div>
          </div>
        );
      })}
    </section>
  );
}

function LadderStrip() {
  const st = useStore();
  const ladder = SECTIONS.find((s) => s.id === "ladder")!;
  const div2 = SECTIONS.find((s) => s.id === "div2")!;
  return (
    <section className="section-block">
      <header>
        <h2>Your ladders</h2>
        <a className="small muted" href={href("sheets")}>
          All sheets
        </a>
      </header>
      <div className="sheet-grid ladder-grid">
        {ladder.sheets.map((sh) => {
          const done = sh.problems.filter((id) => st.status(id) === "solved").length;
          const r = Number(sh.title);
          return (
            <a key={sh.id} href={href(`sheet/${sh.id}`)} className={`sheet-card ladder-card ${done === sh.problems.length ? "done" : ""}`} style={{ ...rk(r), minHeight: 112 }}>
              <span className="t">{sh.title}</span>
              <div className="foot">
                <div className="row">
                  <span>{done}/{sh.problems.length}</span>
                  <span>{Math.round((done / sh.problems.length) * 100)}%</span>
                </div>
                <Bar value={done} total={sh.problems.length} thin />
              </div>
            </a>
          );
        })}
      </div>
      <div className="sheet-grid">
        {div2.sheets.map((sh) => {
          const done = sh.problems.filter((id) => st.status(id) === "solved").length;
          return (
            <a key={sh.id} href={href(`sheet/${sh.id}`)} className="sheet-card" style={{ minHeight: 104 }}>
              <span className="t">{sh.title}</span>
              <span className="st">{sh.subtitle}</span>
              <div className="foot">
                <Bar value={done} total={sh.problems.length} thin />
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}
