import { useEffect, useMemo, useState } from "react";
import { ClimbMap, Heatmap, RatingChart, TagBars } from "../components/charts";
import { Icon } from "../components/Icon";
import { Medal, useBadges } from "../components/trainer";
import { Bar, Glyph, RatingChip, Ring, fmtDuration, rk, useNow } from "../components/ui";
import { fetchContests, type CFContest } from "../lib/cf";
import { ALL_PROBLEM_IDS, CONTESTS, PROBLEMS, SECTIONS, nextRank, problemUrl, rankOf, sheetById, shortContest } from "../lib/data";
import { nextUp, practiceLevel, streak, tagReport, weakTags } from "../lib/recommend";
import { PATHS, nextInPath, pathByKey, pathDone } from "../lib/paths";
import { href } from "../lib/router";
import { useStore } from "../lib/store";
import { PlanStrip } from "./Plan";
import { problemOfDay, ratingEta, solvedToday, stageFor } from "../lib/trainer";

export function Dashboard() {
  const st = useStore();
  const sync = st.sync;
  const rating = st.rating;
  const level = practiceLevel(rating);
  const picks = useMemo(() => nextUp(st.status, sync, rating), [st.status, sync, rating]);
  const report = useMemo(() => tagReport(sync, level), [sync, level]);
  const weak = useMemo(() => new Set(weakTags(sync, level, 3).map((w) => w.tag)), [sync, level]);

  return (
    <div className="page">
      <div className="bento">
        <Hero />
        <PlanStrip />
        <PathStrip />
        <Today />

        <section className="panel span-8">
          <div className="panel-head">
            <h2>Next up</h2>
            <a className="link" href={href("practice")}>
              More picks
            </a>
          </div>
          {picks.length === 0 ? (
            <div className="empty">You've cleared everything near your level. The Practice page has fresh picks from all of Codeforces.</div>
          ) : (
            <div className="picks">
              {picks.map((pk) => {
                const p = PROBLEMS[pk.id];
                return (
                  <div className="pick up" key={pk.id}>
                    <RatingChip r={p.r} hidden={st.settings.hideRatings} />
                    <div className="pick-text" style={{ minWidth: 0 }}>
                      <a className="pick-name" href={problemUrl(p)} target="_blank" rel="noreferrer">
                        {p.n}
                      </a>
                      <span className="pick-why">
                        {pk.reason} · <a href={href(`sheet/${pk.sheet}`)}>{sheetById(pk.sheet)?.title}</a>
                      </span>
                    </div>
                    <div className="row-flex pick-acts" style={{ flexWrap: "nowrap" }}>
                      <button
                        className={`act ${st.timer?.id === pk.id ? "live" : ""}`}
                        onClick={() => st.startTimer(pk.id, p.n, problemUrl(p))}
                        aria-label={`Start a timer for ${p.n}`}
                        title="Start the solve timer"
                      >
                        <Icon name="timer" size={18} />
                      </button>
                      <a className="btn sm" href={problemUrl(p)} target="_blank" rel="noreferrer">
                        Solve
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        <section className="panel span-7 activity">
          <div className="panel-head">
            <h2>Activity</h2>
            <span className="small faint">
              New problems solved per day
            </span>
          </div>
          {sync ? <Heatmap days={sync.acDays} /> : <p className="muted small">Connect your handle to see your last year of solving.</p>}
        </section>
        <UpcomingContests />

        <SlotStrip />

        <section className={`panel ${sync && sync.history.length > 1 ? "span-5" : "span-12"}`}>
          <div className="panel-head">
            <h2>Topics vs contests</h2>
            <a className="link" href={href("insights")}>
              How this works
            </a>
          </div>
          {sync ? (
            <>
              <div className="legend-row" style={{ marginBottom: 14 }}>
                <span>
                  <i />
                  Your solves
                </span>
                <span>
                  <i className="m" />
                  Contests near {level}
                </span>
              </div>
              <TagBars rows={report.slice(0, 8)} weak={weak} />
            </>
          ) : (
            <p className="muted small">Once synced, this compares the topics you solve with the topics that show up in recent contests at your level.</p>
          )}
        </section>

        {sync && sync.history.length > 1 && (
          <section className="panel span-7">
            <div className="panel-head">
              <h2>Rating</h2>
              <span className="small faint">
                {sync.history.length} rated contests
              </span>
            </div>
            <RatingChart history={sync.history} />
          </section>
        )}

        <Trophies />
      </div>
    </div>
  );
}

function Hero() {
  const st = useStore();
  const [handle, setHandle] = useState(st.handle);
  const sync = st.sync;
  const level = practiceLevel(st.rating);

  if (!sync) {
    return (
      <section className="hero span-12">
        <h1>Climb from 800 to 2100. Every problem free.</h1>
        <p className="muted" style={{ marginTop: 10, maxWidth: "54ch" }}>
          {SECTIONS.reduce((a, s) => a + s.sheets.length, 0)} sheets and {ALL_PROBLEM_IDS.length} problems picked from what recent rounds actually ask. Connect your Codeforces handle and
          solves tick themselves off.
        </p>
        <form
          className="connect-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!handle.trim()) return;
            st.set({ handle: handle.trim() });
            st.runSync(handle.trim()).then((ok) => ok && st.toast("Synced with Codeforces"));
          }}
        >
          <input className="input" aria-label="Codeforces handle" placeholder="Your Codeforces handle" value={handle} onChange={(e) => setHandle(e.target.value)} autoComplete="off" spellCheck={false} />
          <button className={`btn primary ${st.syncing ? "spin" : ""}`} disabled={!!st.syncing}>
            <Icon name="sync" size={16} />
            {st.syncing ? "Syncing" : "Connect"}
          </button>
        </form>
        <p className="small"><a className="textlink" href={href("learn")}>New to competitive programming? Start with the setup guide</a></p>
        {st.syncError && <p className="error" style={{ marginTop: 8 }}>{st.syncError}</p>}
        <ClimbMap status={st.status} level={level} />
      </section>
    );
  }

  const u = sync.user;
  const rating = u.rating ?? 0;
  const goal = st.settings.goal && st.settings.goal > rating ? st.settings.goal : nextRank(rating)?.min ?? rating;
  const eta = ratingEta(sync.history, rating, goal);
  return (
    <section className="hero span-12" style={rk(rating)}>
      <h1 className="sr-only">Home</h1>
      <div className="hero-top">
        <div>
          <div className="who">
            {u.titlePhoto && <img className="avatar" src={u.titlePhoto} alt="" />}
            <div>
              <div className="who-rank">{u.rating != null ? rankOf(rating).name : "Unrated"}</div>
              <a className="who-handle" href={`https://codeforces.com/profile/${u.handle}`} target="_blank" rel="noreferrer">
                {u.handle}
              </a>
            </div>
          </div>
          <div className="big-row">
            <span className="big-rating">{u.rating ?? "–"}</span>
            {u.maxRating && u.maxRating > rating && (
              <span className="small faint">
                max {u.maxRating}
              </span>
            )}
          </div>
        </div>
        <div className="goal-box">
          {goal > rating ? (
            <>
              <div className="num">+{goal - rating}</div>
              <div className="small">
                to {rankOf(goal).name} ({goal})
              </div>
              <div className="eta">
                {eta.kind === "eta"
                  ? `At your recent +${eta.avg} a round, about ${eta.rounds} more ${eta.rounds === 1 ? "round" : "rounds"}${eta.months >= 1 ? ` (${Math.round(eta.months)} ${Math.round(eta.months) === 1 ? "month" : "months"})` : ""}.`
                  : eta.kind === "flat"
                    ? `Your last ${eta.n} rounds averaged ${eta.avg >= 0 ? "+" : ""}${eta.avg}. The ${level} ladder is where the next jump comes from.`
                    : "Take a few rated rounds and an estimate of when you'll get there shows up here."}
              </div>
            </>
          ) : (
            <a className="small muted" href={href("settings")}>
              Set a new goal in Settings
            </a>
          )}
        </div>
      </div>
      <ClimbMap status={st.status} level={level} />
    </section>
  );
}

// The guided path you're on, or the one for your level if you haven't started one.
function PathStrip() {
  const st = useStore();
  const active = st.activePath ? pathByKey(st.activePath) : undefined;
  const path = active ?? PATHS[stageFor(st.rating)];
  const done = pathDone(path, st.status);
  const next = nextInPath(path, st.status, st.paths[path.key]?.skipped ?? {});
  const after = !next && path.next ? pathByKey(path.next) : undefined;
  return (
    <section className="panel span-12 path-cta">
      <div className="grow">
        <div className="row-flex" style={{ justifyContent: "space-between" }}>
          <h2 style={{ fontSize: 15 }}>
            {active ? "Your path" : "Guided path"}: {path.title}
          </h2>
          <span className="small faint">
            {path.from} to {path.to}
          </span>
        </div>
        <Bar value={done} total={path.problems.length} thin />
        <span className="small muted">
          {!next
            ? `All ${path.problems.length} problems solved.`
            : active
              ? `${done} of ${path.problems.length} solved. Next: ${PROBLEMS[next].n}, unit ${path.unitOf[next] + 1} of ${path.units.length}.`
              : `Every problem for this range in order, ${path.units.length} short units. ${done ? `You've already solved ${done}.` : ""}`}
        </span>
      </div>
      {next ? (
        <a className={`btn ${active ? "primary" : ""}`} href={href(active ? `path/${path.key}/go` : `path/${path.key}`)}>
          {active ? "Continue" : "Open path"}
        </a>
      ) : after ? (
        <a className="btn primary" href={href(`path/${after.key}`)}>
          Next path
        </a>
      ) : null}
    </section>
  );
}

function Today() {
  const st = useStore();
  const goal = Math.max(1, st.settings.dailyGoal || 2);
  const today = solvedToday(st.sync, st.manual).size;
  const strk = streak(st.sync?.acDays);
  const potd = problemOfDay(st.status, st.solvedAt, st.rating, st.handle);
  const p = potd ? PROBLEMS[potd] : null;
  const potdDone = potd ? st.status(potd) === "solved" : false;
  const met = today >= goal;
  return (
    <section className="panel today span-4">
      <div className="panel-head" style={{ marginBottom: 0 }}>
        <h2>Today</h2>
        {strk.current > 0 && (
          <span className="flame" title={`Best streak: ${strk.best} days`}>
            <Icon name="flame" size={15} />
            {strk.current}-day streak
          </span>
        )}
      </div>
      <div className="today-top">
        <Ring value={today} total={goal} size={92} stroke={5} color="var(--ok)">
          <span className="num" style={{ fontSize: 22 }}>
            {today}/{goal}
          </span>
          <span className="tiny faint">solved</span>
        </Ring>
        <div className="today-stats">
          <span className="big">{met ? "Goal done" : `${goal - today} to go`}</span>
          <span className="small muted">
            {met ? "Anything more is a bonus. Upsolve something you got stuck on." : `Your daily goal is ${goal}. `}
            {!met && <a href={href("settings")} style={{ textDecoration: "underline", textUnderlineOffset: 2 }}>Change it</a>}
          </span>
        </div>
      </div>
      {p && potd && (
        <div className={`potd ${potdDone ? "done" : ""}`}>
          <span className="potd-label">
            Problem of the day
          </span>
          <a className="potd-name" href={problemUrl(p)} target="_blank" rel="noreferrer">
            {p.n}
          </a>
          <div className="row-flex">
            <RatingChip r={p.r} hidden={st.settings.hideRatings && !potdDone} />
            <span className="tiny faint">
              {potd} · {CONTESTS[p.c] ? shortContest(CONTESTS[p.c].n) : ""}
            </span>
          </div>
          {potdDone ? (
            <span className="small" style={{ fontWeight: 500, color: "var(--ok)" }}>
              Solved. A new one comes tomorrow.
            </span>
          ) : (
            <div className="row-flex">
              <button className="btn sm primary" onClick={() => st.startTimer(potd, p.n, problemUrl(p))} disabled={st.timer?.id === potd}>
                <Icon name="timer" size={15} />
                {st.timer?.id === potd ? "Timing" : "Start timer"}
              </button>
              <a className="btn sm" href={problemUrl(p)} target="_blank" rel="noreferrer">
                Open
              </a>
            </div>
          )}
        </div>
      )}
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
    <section className="panel span-5">
      <div className="panel-head">
        <h2>Upcoming contests</h2>
        <a className="link" href={href("contests")}>
          All contests
        </a>
      </div>
      {err && <p className="muted small">Couldn't load contests from Codeforces. Refresh to try again.</p>}
      {!list && !err && <p className="faint small">Loading…</p>}
      {list?.length === 0 && <p className="muted small">No contests scheduled yet.</p>}
      {list?.slice(0, 3).map((c) => {
        const left = (c.startTimeSeconds ?? 0) - now / 1000;
        return (
          <div className="contest compact" key={c.id}>
            <div style={{ minWidth: 0 }}>
              <a className="contest-name" href={`https://codeforces.com/contests/${c.id}`} target="_blank" rel="noreferrer" title={c.name}>
                {shortContest(c.name)}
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

function SlotStrip() {
  const st = useStore();
  const div2 = SECTIONS.find((s) => s.id === "div2")!;
  const fresh = sheetById("fresh");
  const sheets = [...div2.sheets, ...(fresh ? [fresh] : [])];
  return (
    <section className="section-block span-12">
      <header>
        <div>
          <h2>Real contest slots</h2>
          <p className="small muted" style={{ marginTop: 4 }}>
            Div 2 problems by position, plus the newest rounds. Pair these with your ladder level.
          </p>
        </div>
        <a className="small muted link" href={href("sheets")}>
          All sheets
        </a>
      </header>
      <div className="sheet-grid slot-grid">
        {sheets.map((sh) => {
          const done = sh.problems.filter((id) => st.status(id) === "solved").length;
          const avg = Math.round(sh.problems.reduce((a, id) => a + PROBLEMS[id].r, 0) / sh.problems.length);
          return (
            <a key={sh.id} href={href(`sheet/${sh.id}`)} className="sheet-card" style={{ ...rk(avg), minHeight: 128 }}>
              <div className="top">
                <Glyph id={sh.id} title={sh.title} />
                <div style={{ minWidth: 0 }}>
                  <div className="t">{sh.id === "fresh" ? "Fresh from contests" : sh.title.replace(" (bridge)", "")}</div>
                  <div className="st">{sh.subtitle}</div>
                </div>
              </div>
              <div className="foot">
                <div className="row">
                  <span>
                    {done}/{sh.problems.length}
                  </span>
                  <span>{Math.round((done / sh.problems.length) * 100)}%</span>
                </div>
                <Bar value={done} total={sh.problems.length} thin />
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}

function Trophies() {
  const badges = useBadges();
  const earned = badges.filter((b) => b.done);
  const next = badges
    .filter((b) => !b.done)
    .sort((a, b) => b.v / b.t - a.v / a.t)
    .slice(0, Math.max(3, 7 - Math.min(earned.length, 4)));
  const show = [...earned.slice(-4), ...next].slice(0, 7);
  return (
    <section className="panel span-12">
      <div className="panel-head">
        <h2>Badges</h2>
        <a className="link" href={href("roadmap")}>
          {earned.length} of {badges.length} earned · see all
        </a>
      </div>
      <div className="medals">
        {show.map((b) => (
          <Medal key={b.id} b={b} showHow={!b.done} />
        ))}
      </div>
    </section>
  );
}
