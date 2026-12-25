import { useEffect, useMemo, useState } from "react";
import { ClimbMap, Heatmap, RatingChart, TagBars } from "../components/charts";
import { Icon } from "../components/Icon";
import { SheetRow } from "../components/SheetRow";
import { Medal, useBadges } from "../components/trainer";
import { Bar, RatingChip, fmtDuration, rk, useNow } from "../components/ui";
import { fetchContests, type CFContest } from "../lib/cf";
import { ALL_PROBLEM_IDS, CONTESTS, PROBLEMS, SECTIONS, nextRank, problemUrl, rankOf, sheetById, shortContest } from "../lib/data";
import { EXTRAS } from "../lib/extras";
import { PATHS, nextInPath, pathByKey, pathDone } from "../lib/paths";
import { PLAN, planQueue, weekDates, weekIndex } from "../lib/plan";
import { nextUp, practiceLevel, streak, tagReport, weakTags } from "../lib/recommend";
import { href } from "../lib/router";
import { useStore } from "../lib/store";
import { problemOfDay, ratingEta, solvedToday, stageFor } from "../lib/trainer";

export function Dashboard() {
  const st = useStore();
  const sync = st.sync;
  const level = practiceLevel(st.rating);
  const report = useMemo(() => tagReport(sync, level), [sync, level]);
  const weak = useMemo(() => new Set(weakTags(sync, level, 3).map((w) => w.tag)), [sync, level]);
  const rated = !!sync && sync.history.length > 1;
  const div2 = SECTIONS.find((s) => s.id === "div2")!;
  const fresh = sheetById("fresh");

  return (
    <div className="page home">
      <Hero />

      <div className="split">
        <NextUp />
        <Today />
      </div>

      <div className={rated ? "split" : ""}>
        {rated && (
          <section className="sec">
            <div className="sec-head">
              <h2>Rating</h2>
              <span className="small faint">{sync.history.length} rated rounds</span>
            </div>
            <RatingChart history={sync.history} />
          </section>
        )}
        <UpcomingContests />
      </div>

      {sync && (
        <section className="sec">
          <div className="sec-head">
            <h2>Activity</h2>
            <span className="small faint">New problems solved per day</span>
          </div>
          <Heatmap days={sync.acDays} />
        </section>
      )}

      <section className="sec">
        <div className="sec-head">
          <div>
            <h2>Real contest slots</h2>
            <p className="small muted">Div 2 problems by position, plus the newest rounds. Pair these with your ladder.</p>
          </div>
          <a className="link" href={href("sheets")}>
            All sheets
          </a>
        </div>
        <div className="index">
          {[...div2.sheets, ...(fresh ? [fresh] : [])].map((sh) => (
            <SheetRow key={sh.id} sheet={sh} />
          ))}
        </div>
      </section>

      {sync && (
        <section className="sec">
          <div className="sec-head">
            <div>
              <h2>Your topics against real rounds</h2>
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
            <a className="link" href={href("insights")}>
              More in Insights
            </a>
          </div>
          <div className="two-col">
            <TagBars rows={report.slice(0, 5)} weak={weak} />
            <TagBars rows={report.slice(5, 10)} weak={weak} scaleTo={report} />
          </div>
        </section>
      )}

      <Badges />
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
      <section className="hero">
        <h1>Climb from 800 to 2100, one problem at a time.</h1>
        <p className="lede">
          {SECTIONS.reduce((a, s) => a + s.sheets.length, 0)} free sheets and {ALL_PROBLEM_IDS.length.toLocaleString()} problems, picked from what recent rounds actually ask. Connect your Codeforces handle and your solves tick
          themselves off.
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
          <input className="input lg" aria-label="Codeforces handle" placeholder="Your Codeforces handle" value={handle} onChange={(e) => setHandle(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
          <button className="btn primary lg" disabled={!!st.syncing}>
            {st.syncing ? `Reading ${st.syncing.toLowerCase()}…` : "Connect"}
          </button>
        </form>
        {st.syncError && (
          <p className="error" role="alert">
            {st.syncError}
          </p>
        )}
        <p className="small muted">
          New to competitive programming?{" "}
          <a className="textlink" href={href("learn")}>
            Start with the setup guide
          </a>
        </p>
        <ClimbMap status={st.status} level={null} />
      </section>
    );
  }

  const u = sync.user;
  const rating = u.rating ?? 0;
  const goal = st.settings.goal && st.settings.goal > rating ? st.settings.goal : nextRank(rating)?.min ?? rating;
  const eta = ratingEta(sync.history, rating, goal);
  const months = eta.kind === "eta" ? Math.round(eta.months) : 0;
  return (
    <section className="hero" style={rk(rating)}>
      <h1 className="sr-only">Home</h1>
      <div className="hero-top">
        <div className="hero-now">
          <span className="big-rating">{u.rating ?? "–"}</span>
          <div className="hero-who">
            <a href={`https://codeforces.com/profile/${u.handle}`} target="_blank" rel="noreferrer" className="who-handle">
              {u.handle}
            </a>
            <span className="who-rank">{u.rating != null ? rankOf(rating).name : "Unrated"}</span>
            {u.maxRating && u.maxRating > rating ? <span className="faint">Best {u.maxRating}</span> : null}
          </div>
        </div>
        <div className="goal-box">
          {goal > rating ? (
            <>
              <div>
                <b>{goal - rating}</b> to {rankOf(goal).name} at <span style={{ ...rk(goal), color: "var(--rk)" }}>{goal}</span>
              </div>
              <div className="eta">
                {eta.kind === "eta"
                  ? `At your recent +${eta.avg} a round, that's about ${eta.rounds} more ${eta.rounds === 1 ? "round" : "rounds"}${months >= 1 ? `, or ${months} ${months === 1 ? "month" : "months"}` : ""}.`
                  : eta.kind === "flat"
                    ? `Your last ${eta.n} rounds averaged ${eta.avg >= 0 ? "+" : ""}${eta.avg}. The ${level} ladder is where the next jump comes from.`
                    : "Take a few rated rounds and an estimate of when you'll get there shows up here."}
              </div>
            </>
          ) : (
            <a className="textlink" href={href("settings")}>
              Set a new goal in Settings
            </a>
          )}
        </div>
      </div>
      <ClimbMap status={st.status} level={level} />
    </section>
  );
}

interface Step {
  id: string;
  from: string; // which list it comes from
  to: string; // where that list lives
  why?: string;
}

/** One queue instead of four boxes: the plan, the guided path, today's problem, then picks for weak spots. */
function useQueue(): Step[] {
  const st = useStore();
  return useMemo(() => {
    const out: Step[] = [];
    const add = (s: Step | null) => s && !out.some((x) => x.id === s.id) && out.push(s);
    const plan = planQueue(st.status).queue[0];
    if (plan) add({ id: plan.id, from: `Plan, week ${plan.week}`, to: "plan" });
    const path = st.activePath ? pathByKey(st.activePath) : undefined;
    const step = path && nextInPath(path, st.status, st.paths[path.key]?.skipped ?? {});
    if (path && step) add({ id: step, from: `${path.title}, unit ${path.unitOf[step] + 1}`, to: `path/${path.key}` });
    const potd = problemOfDay(st.status, st.solvedAt, st.rating, st.handle);
    if (potd && st.status(potd) !== "solved") add({ id: potd, from: "Problem of the day", to: "practice" });
    for (const p of nextUp(st.status, st.sync, st.rating)) {
      const sh = sheetById(p.sheet);
      add({ id: p.id, from: sh?.section.id === "ladder" ? `${sh.title} ladder` : sh?.title.replace(" · ", " ") ?? "", to: `sheet/${p.sheet}`, why: p.reason });
    }
    return out.slice(0, 6);
  }, [st.status, st.solvedAt, st.activePath, st.paths, st.sync, st.rating, st.handle]);
}

function NextUp() {
  const st = useStore();
  const [first, ...rest] = useQueue();
  const info = (id: string) => {
    const p = PROBLEMS[id];
    const e = EXTRAS[id];
    return p
      ? { n: p.n, url: problemUrl(p), r: p.r, where: `${p.c}${p.i}${CONTESTS[p.c] ? `, ${shortContest(CONTESTS[p.c].n)}` : ""}` }
      : { n: e.n, url: e.url, r: 0, where: e.where.replace(" · ", ", ") };
  };
  if (!first)
    return (
      <section className="sec">
        <div className="sec-head">
          <h2>Next up</h2>
        </div>
        <div className="empty">
          You've cleared everything near your level.
          <a className="btn" href={href("practice")}>
            Pick from all of Codeforces
          </a>
        </div>
      </section>
    );
  const f = info(first.id);
  const timing = st.timer?.id === first.id;
  return (
    <section className="sec">
      <div className="sec-head">
        <h2>Next up</h2>
        <a className="link" href={href("practice")}>
          Pick something else
        </a>
      </div>
      <div className="lead-problem">
        <a className="src" href={href(first.to)}>
          {first.from}
        </a>
        <a className="lead-name" href={f.url} target="_blank" rel="noreferrer">
          {f.n}
        </a>
        <div className="lead-meta">
          {f.r > 0 && <RatingChip r={f.r} hidden={st.settings.hideRatings} />}
          <span>{f.where}</span>
        </div>
        <div className="row-flex">
          <a className="btn primary lg" href={f.url} target="_blank" rel="noreferrer" onClick={() => !st.timer && st.startTimer(first.id, f.n, f.url)}>
            Open and start timer
          </a>
          <a className="btn lg" href={f.url} target="_blank" rel="noreferrer">
            Just open
          </a>
          {timing && <span className="small faint">Timing now</span>}
        </div>
      </div>
      <ol className="queue">
        {rest.map((s) => {
          const x = info(s.id);
          return (
            <li key={s.id}>
              <span className="q-r">{x.r ? <RatingChip r={x.r} hidden={st.settings.hideRatings} /> : null}</span>
              <span className="q-t">
                <a className="pname" href={x.url} target="_blank" rel="noreferrer">
                  {x.n}
                </a>
                <span className="q-why">{s.why ?? x.where}</span>
              </span>
              <a className="src" href={href(s.to)}>
                {s.from}
              </a>
              <button className={`act ${st.timer?.id === s.id ? "live" : ""}`} onClick={() => st.startTimer(s.id, x.n, x.url)} aria-label={`Start a timer for ${x.n}`} title="Start the solve timer">
                <Icon name="timer" size={17} />
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Today's goal, then where the plan and the path stand. */
function Today() {
  const st = useStore();
  const goal = Math.max(1, st.settings.dailyGoal || 2);
  const today = solvedToday(st.sync, st.manual).size;
  const strk = streak(st.sync?.acDays);
  const shown = Math.max(goal, Math.min(today, 12));

  const cur = weekIndex();
  const week = PLAN[cur];
  const { behind } = planQueue(st.status);
  const weekDone = week.problems.filter((id) => st.status(id) === "solved").length;

  const active = st.activePath ? pathByKey(st.activePath) : undefined;
  const path = active ?? PATHS[stageFor(st.rating)];
  const done = pathDone(path, st.status);
  const next = nextInPath(path, st.status, st.paths[path.key]?.skipped ?? {});
  const after = !next && path.next ? pathByKey(path.next) : undefined;
  const to = !next && after ? `path/${after.key}` : active && next ? `path/${path.key}/go` : `path/${path.key}`;

  return (
    <aside className="sec today" aria-label="Progress">
      <div>
        <div className="sec-head">
          <h2>Today</h2>
          {strk.current > 0 && (
            <span className="small muted" title={`Best streak: ${strk.best} days`}>
              {strk.current} {strk.current === 1 ? "day" : "days"} in a row
            </span>
          )}
        </div>
        <div className="goal-marks" role="img" aria-label={`${today} solved today, goal ${goal}`}>
          {Array.from({ length: shown }, (_, i) => (
            <i key={i} className={i < today ? "solved" : ""} />
          ))}
        </div>
        <p className="small muted">
          {today >= goal ? `${today} solved, past your goal of ${goal}.` : today ? `${today} solved, ${goal - today} to go.` : `Nothing solved yet. Your goal is ${goal}.`}{" "}
          <a className="textlink" href={href("settings")}>
            Change goal
          </a>
        </p>
      </div>

      <a className="track-row" href={href("plan")}>
        <span className="k">
          Plan, week {week.n} <span>{weekDates(week)}</span>
        </span>
        <span className="t">{week.title}</span>
        {week.problems.length > 0 && <Bar value={weekDone} total={week.problems.length} />}
        <span className="s">
          {week.problems.length > 0 && `${weekDone} of ${week.problems.length} this week. `}
          {behind > 0 && `${behind} open from earlier weeks.`}
        </span>
      </a>

      <a className="track-row" href={href(to)}>
        <span className="k">
          {active ? "Your path" : "Guided path"}{" "}
          <span>
            {path.from} to {path.to}
          </span>
        </span>
        <span className="t">{path.title}</span>
        <Bar value={done} total={path.problems.length} />
        <span className="s">
          {next ? `${done} of ${path.problems.length} solved${active ? `, unit ${path.unitOf[next] + 1} of ${path.units.length}` : ""}.` : after ? `All solved. Next: ${after.title}.` : "All solved."}
        </span>
      </a>
    </aside>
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
    <section className="sec">
      <div className="sec-head">
        <h2>Upcoming rounds</h2>
        <a className="link" href={href("contests")}>
          All contests
        </a>
      </div>
      {err && <p className="muted small">Couldn't load contests from Codeforces. Refresh to try again.</p>}
      {!list && !err && <div className="skeleton" aria-label="Loading contests" style={{ height: 190 }} />}
      {list?.length === 0 && <p className="muted small">No contests scheduled yet.</p>}
      <ul className="rounds">
        {list?.slice(0, 4).map((c) => {
          const start = new Date((c.startTimeSeconds ?? 0) * 1000);
          const left = (c.startTimeSeconds ?? 0) - now / 1000;
          return (
            <li key={c.id}>
              <span className="r-t">
                <a className="pname" href={`https://codeforces.com/contests/${c.id}`} target="_blank" rel="noreferrer" title={c.name}>
                  {shortContest(c.name)}
                </a>
                <span className="when">{start.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
              </span>
              <span className={`countdown ${left < 86400 ? "soon" : ""}`}>{fmtDuration(left, left < 86400)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Badges() {
  const badges = useBadges();
  const earned = badges.filter((b) => b.done);
  const close = badges
    .filter((b) => !b.done)
    .sort((a, b) => b.v / b.t - a.v / a.t)
    .slice(0, 3);
  if (!close.length) return null;
  return (
    <section className="sec">
      <div className="sec-head">
        <h2>Closest badges</h2>
        <a className="link" href={href("roadmap")}>
          {earned.length} of {badges.length} earned
        </a>
      </div>
      <ul className="medals">
        {close.map((b) => (
          <Medal key={b.id} b={b} />
        ))}
      </ul>
    </section>
  );
}
