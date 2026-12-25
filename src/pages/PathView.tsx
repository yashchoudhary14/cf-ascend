import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../components/Icon";
import { ProblemRow } from "../components/ProblemRow";
import { Bar, Count, Marks, RatingChip, markColor, rk } from "../components/ui";
import { CONTESTS, PROBLEMS, editorialUrl, problemUrl, shortContest, videoUrl } from "../lib/data";
import { nextInPath, pathByKey, pathDone, pathHours, type Path } from "../lib/paths";
import { go, href } from "../lib/router";
import { useStore } from "../lib/store";

const KIND: Record<string, string> = { topic: "Topic", mixed: "Mixed", contest: "Checkpoint" };

export function PathView({ pathKey, mode, problem }: { pathKey: string; mode?: string; problem?: string }) {
  const path = pathByKey(pathKey);
  if (!path)
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Path not found</h1>
            <p>
              Pick a path from the <a href={href("roadmap")}>roadmap</a>.
            </p>
          </div>
        </div>
      </div>
    );
  return mode === "go" ? <Player path={path} problem={problem} /> : <Overview path={path} />;
}

function usePathState(path: Path) {
  const st = useStore();
  const ps = st.paths[path.key];
  const skipped = ps?.skipped ?? {};
  const start = () =>
    st.set((s) => ({
      paths: { ...s.paths, [path.key]: { startedAt: s.paths[path.key]?.startedAt ?? Date.now(), skipped: s.paths[path.key]?.skipped ?? {} } },
      activePath: path.key,
    }));
  const setSkip = (id: string, on: boolean) =>
    st.set((s) => {
      const cur = s.paths[path.key] ?? { startedAt: Date.now(), skipped: {} };
      const sk = { ...cur.skipped };
      if (on) sk[id] = Date.now();
      else delete sk[id];
      return { paths: { ...s.paths, [path.key]: { ...cur, skipped: sk } } };
    });
  return { st, started: !!ps, skipped, start, setSkip };
}

// ---------- overview ----------
function Overview({ path }: { path: Path }) {
  const { st, started, skipped, start } = usePathState(path);
  const done = pathDone(path, st.status);
  const total = path.problems.length;
  const next = nextInPath(path, st.status, skipped);
  const nextUnit = next ? path.unitOf[next] : -1;
  const [open, setOpen] = useState<Set<number>>(() => new Set(nextUnit >= 0 ? [nextUnit] : []));
  const nextPath = path.next ? pathByKey(path.next) : null;
  const toggle = (i: number) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  const jump = (i: number) => {
    setOpen((o) => new Set(o).add(i));
    requestAnimationFrame(() => document.getElementById(`unit-${i}`)?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  const begin = () => {
    start();
    go(`path/${path.key}/go`);
  };

  return (
    <div className="page">
      <div className="crumbs">
        <a href={href("roadmap")}>Roadmap</a>
        <Icon name="chevron" size={14} />
        <span>Path</span>
      </div>

      <div className="sheet-hero" style={rk(path.from)}>
        <div style={{ minWidth: 0 }}>
          <h1>{path.title}</h1>
          <p className="lede">
            From <span style={{ ...rk(path.from), color: "var(--rk)", fontWeight: 600 }}>{path.from}</span> to <span style={{ ...rk(path.to), color: "var(--rk)", fontWeight: 600 }}>{path.to}</span>. {path.goal} {path.units.length} units,
            about {pathHours(path)} hours of practice.
          </p>
          <div className="row-flex" style={{ marginTop: 18 }}>
            {next ? (
              <button className="btn primary lg" onClick={begin}>
                {started ? "Continue with" : "Start with"} {PROBLEMS[next].n}
              </button>
            ) : (
              <span className="path-complete">
                <Icon name="check" size={16} /> Path complete
              </span>
            )}
            {!next && nextPath && (
              <a className="btn primary lg" href={href(`path/${nextPath.key}`)}>
                Next path: {nextPath.title}
              </a>
            )}
          </div>
        </div>
        <Count done={done} total={total} />
      </div>

      <div className="unit-marks">
        {path.units.map((u, i) => (
          <button key={i} onClick={() => jump(i)} title={`Unit ${i + 1}: ${u.title}`} aria-label={`Go to unit ${i + 1}, ${u.title}`} style={{ flexGrow: u.problems.length }}>
            <Marks ids={u.problems} slots={u.problems.length} />
          </button>
        ))}
      </div>

      <section className="sec">
        <div className="sec-head">
          <h2>What this path trains</h2>
        </div>
        <ul className="notes">
          {path.focus.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        {path.from < 1200 && (
          <p className="small muted" style={{ marginTop: 12 }}>
            New to competitive programming? Set up C++ and read the first lessons in{" "}
            <a className="textlink" href={href("learn")}>
              Learn
            </a>{" "}
            before you start.
          </p>
        )}
      </section>

      <section className="sec">
        <div className="sec-head">
          <div>
            <h2>Units</h2>
            <p className="small muted">Do them in order. Mixed practice follows each topic, with a checkpoint after every two.</p>
          </div>
        </div>
        <ol className="units">
          {path.units.map((u, i) => {
            const d = u.problems.filter((id) => st.status(id) === "solved").length;
            const isOpen = open.has(i);
            const state = d === u.problems.length ? "done" : i === nextUnit ? "current" : "";
            return (
              <li key={i} id={`unit-${i}`} className={`unit ${state}`}>
                <button className="unit-row" aria-expanded={isOpen} onClick={() => toggle(i)}>
                  <span className="unit-n">{state === "done" ? <Icon name="check" size={14} /> : i + 1}</span>
                  <span className="unit-t">
                    <span className="t">{u.title}</span>
                    <span className="k">{KIND[u.kind]}</span>
                  </span>
                  <span className="unit-c">
                    {d}/{u.problems.length}
                  </span>
                  <span className="unit-chev" aria-hidden="true">
                    <Icon name="chevron" size={15} />
                  </span>
                </button>
                {isOpen && (
                  <div className="unit-body">
                    <p className="small muted">{u.note}</p>
                    {u.resources.length > 0 && (
                      <div className="unit-res">
                        {u.resources.map((r) => (
                          <a key={r.url} href={r.url} target="_blank" rel="noreferrer">
                            {r.title}
                            <Icon name="external" size={13} />
                          </a>
                        ))}
                      </div>
                    )}
                    <div className="ptable">
                      {u.problems.map((id, k) => (
                        <ProblemRow key={id} p={{ ...PROBLEMS[id], id }} n={k + 1} next={id === next} />
                      ))}
                    </div>
                    {d < u.problems.length && (
                      <div>
                        <button
                          className="btn sm"
                          onClick={() => {
                            start();
                            const first = u.problems.find((id) => st.status(id) !== "solved");
                            go(`path/${path.key}/go${first ? `/${first}` : ""}`);
                          }}
                        >
                          Practise this unit
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

// ---------- the guided player: one problem at a time ----------
function Player({ path, problem }: { path: Path; problem?: string }) {
  const { st, started, skipped, start, setSkip } = usePathState(path);
  const total = path.problems.length;
  const done = pathDone(path, st.status);
  const auto = nextInPath(path, st.status, skipped);
  const valid = !!problem && path.unitOf[problem] !== undefined;
  // with no problem in the address, stay on the one we opened with, so solving it shows its solved state
  const [pinned] = useState(() => (valid ? null : auto));
  const id = valid ? problem! : problem === "done" && auto === null ? null : pinned ?? auto;
  useEffect(() => {
    if (!problem && pinned) history.replaceState(null, "", `#/path/${path.key}/go/${pinned}`);
  }, [problem, pinned, path.key]);

  // opening the player counts as starting the path
  useEffect(() => {
    if (!started || st.activePath !== path.key) start();
  }, [path.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // a fresh accept on the problem in front of you
  const status = id ? st.status(id) : "todo";
  const prev = useRef({ id, status });
  const [justSolved, setJustSolved] = useState(false);
  useEffect(() => {
    if (prev.current.id === id && prev.current.status !== "solved" && status === "solved") setJustSolved(true);
    if (prev.current.id !== id) setJustSolved(false);
    prev.current = { id, status };
  }, [id, status]);

  const idx = id ? path.problems.indexOf(id) : -1;
  const show = (pid: string | null) => go(`path/${path.key}/go${pid ? `/${pid}` : ""}`);
  const goNext = () => show(nextInPath(path, st.status, { ...skipped, ...(id ? { [id]: 1 } : {}) }, idx) ?? "done");
  const browse = (d: number) => idx >= 0 && show(path.problems[(idx + d + total) % total]);

  const stRef = useRef({ st, id, goNext, browse });
  stRef.current = { st, id, goNext, browse };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.metaKey || e.ctrlKey || e.altKey) return;
      const { st: s, id: cur, goNext: nx, browse: br } = stRef.current;
      if (!cur) return;
      const p = PROBLEMS[cur];
      const k = e.key;
      if (k === "j" || k === "ArrowRight") br(1);
      else if (k === "k" || k === "ArrowLeft") br(-1);
      else if (k === "n") nx();
      else if (k === "o" || k === "Enter") window.open(problemUrl(p), "_blank", "noopener");
      else if (k === "e") window.open(editorialUrl(p.c, CONTESTS[p.c]?.n), "_blank", "noopener");
      else if (k === "t") {
        if (s.timer?.id === cur) s.stopTimer(false);
        else s.startTimer(cur, p.n, problemUrl(p));
      } else if (k === "x") {
        if (s.sync?.solved[cur] !== undefined) s.toast("Accepted on Codeforces, so it stays checked");
        else s.toggleManual(cur);
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const head = (
    <div className="player-top">
      <a className="crumbs" href={href(`path/${path.key}`)}>
        <Icon name="chevron" size={14} className="flip" />
        {path.title}
      </a>
      <div className="player-overall">
        <Bar value={done} total={total} thin />
        <span className="tiny faint">
          {done} of {total} solved
        </span>
      </div>
    </div>
  );

  if (!id) {
    const nextPath = path.next ? pathByKey(path.next) : null;
    return (
      <div className="page player">
        {head}
        <section className="pcard done-card">
          <span className="path-complete">
            <Icon name="check" size={18} /> Path complete
          </span>
          <h1>You solved all {total} problems.</h1>
          <p className="muted">That's the whole {path.from} to {path.to} path. Rated rounds are where it shows up now.</p>
          <div className="row-flex">
            {nextPath && (
              <a className="btn primary" href={href(`path/${nextPath.key}`)}>
                Next path: {nextPath.title}
              </a>
            )}
            <a className="btn" href={href("contests")}>
              Upcoming contests
            </a>
          </div>
        </section>
      </div>
    );
  }

  const p = PROBLEMS[id];
  const u = path.units[path.unitOf[id]];
  const ui = path.unitOf[id];
  const posInUnit = u.problems.indexOf(id);
  const solved = status === "solved";
  const synced = st.sync?.solved[id] !== undefined;
  const timing = st.timer?.id === id;
  const isSkipped = !!skipped[id];
  const cname = CONTESTS[p.c]?.n;
  const url = problemUrl(p);

  return (
    <div className="page player">
      {head}

      <section className="unit-head">
        <div className="tiny faint">
          Unit {ui + 1} of {path.units.length}, {KIND[u.kind].toLowerCase()}
        </div>
        <h2>{u.title}</h2>
        <p className="small muted">{u.note}</p>
        {u.kind === "topic" && u.resources.length > 0 && posInUnit === 0 && (
          <div className="unit-res">
            {u.resources.map((r) => (
              <a key={r.url} href={r.url} target="_blank" rel="noreferrer">
                {r.title}
                <Icon name="external" size={13} />
              </a>
            ))}
          </div>
        )}
        <div className="unit-dots" role="list" aria-label="Problems in this unit">
          {u.problems.map((pid, k) => {
            const s = st.status(pid);
            return (
              <button
                key={pid}
                role="listitem"
                className={`udot ${s} ${pid === id ? "cur" : ""} ${skipped[pid] && s !== "solved" ? "skipped" : ""}`}
                onClick={() => show(pid)}
                aria-label={`Problem ${k + 1}: ${PROBLEMS[pid].n}, ${s === "solved" ? "solved" : skipped[pid] ? "skipped" : s === "attempted" ? "tried" : "not solved"}`}
                aria-current={pid === id ? "step" : undefined}
                style={s === "solved" ? { background: markColor(pid) } : undefined}
              />
            );
          })}
        </div>
      </section>

      <section className={`pcard ${solved ? "solved" : ""}`} style={rk(p.r)}>
        <div className="tiny faint">
          Problem {posInUnit + 1} of {u.problems.length}
          {isSkipped && !solved ? ", skipped earlier" : ""}
        </div>
        <h1>
          <a className="pcard-name" href={url} target="_blank" rel="noreferrer">
            {p.n}
          </a>
        </h1>
        <div className="row-flex pcard-meta">
          <RatingChip r={p.r} hidden={st.settings.hideRatings && !solved} />
          <span className="small faint">
            {p.c}
            {p.i}
            {cname ? `, ${shortContest(cname)}` : ""}
          </span>
          {p.s > 0 && <span className="small faint">{p.s.toLocaleString()} solvers</span>}
        </div>
        <Topics tags={p.tg} hidden={st.settings.hideTags} key={id} />

        {solved ? (
          <div className="pcard-state ok">
            <Icon name="check" size={16} />
            {synced ? "Accepted on Codeforces." : "Marked solved."}
            {justSolved ? " Nice work." : ""}
            {st.solveTimes[id] !== undefined && <span className="faint"> Took {Math.max(1, Math.round(st.solveTimes[id] / 60))} min.</span>}
          </div>
        ) : st.status(id) === "attempted" ? (
          <div className="pcard-state warn">Tried on Codeforces, not accepted yet.</div>
        ) : null}

        <div className="row-flex pcard-acts">
          {solved ? (
            <>
              <button className="btn primary lg" onClick={goNext} autoFocus={justSolved}>
                Next problem
              </button>
              <a className="btn lg" href={url} target="_blank" rel="noreferrer">
                Open again
              </a>
            </>
          ) : (
            <>
              <a className="btn primary lg" href={url} target="_blank" rel="noreferrer" onClick={() => !st.timer && st.startTimer(id, p.n, url)}>
                Open and start timer
              </a>
              <button className={`btn lg ${timing ? "live" : ""}`} onClick={() => (timing ? st.stopTimer(false) : st.startTimer(id, p.n, url))}>
                <Icon name="timer" size={15} />
                {timing ? "Cancel timer" : "Timer only"}
              </button>
              <button className="btn lg" onClick={() => st.toggleManual(id)}>
                <Icon name="check" size={15} />
                Mark solved
              </button>
              <button
                className="btn lg ghost"
                onClick={() => {
                  setSkip(id, true);
                  goNext();
                }}
              >
                Skip for now
              </button>
            </>
          )}
        </div>

        {!solved && st.handle && (
          <p className="tiny faint">
            Solved it on Codeforces?{" "}
            <button className="textlink tiny" onClick={() => st.runSync()} disabled={!!st.syncing}>
              {st.syncing ? "Checking…" : "Check now"}
            </button>
            . With the timer running, it checks every minute on its own.
          </p>
        )}
        {!solved && !st.handle && (
          <p className="tiny faint">
            <a href={href("settings")} className="textlink tiny">
              Connect your Codeforces handle
            </a>{" "}
            and accepted problems tick off here by themselves.
          </p>
        )}

        <div className="pcard-links">
          <a href={editorialUrl(p.c, cname)} target="_blank" rel="noreferrer">
            Editorial
          </a>
          <a href={videoUrl(p.c, p.i, p.n)} target="_blank" rel="noreferrer">
            Video solutions
          </a>
          {isSkipped && !solved && (
            <button className="textlink" onClick={() => setSkip(id, false)}>
              Unskip
            </button>
          )}
        </div>
      </section>

      <nav className="player-nav" aria-label="Browse the path">
        <button className="btn sm ghost" onClick={() => browse(-1)}>
          <Icon name="chevron" size={15} className="flip" />
          Previous
        </button>
        <span className="tiny faint">
          {idx + 1} / {total}
        </span>
        <button className="btn sm ghost" onClick={() => browse(1)}>
          Next
          <Icon name="chevron" size={15} />
        </button>
      </nav>
      <p className="player-keys tiny faint">
        <span className="kbd">o</span> open <span className="kbd">t</span> timer <span className="kbd">x</span> solved <span className="kbd">n</span> next unsolved{" "}
        <span className="kbd">j</span> <span className="kbd">k</span> browse <span className="kbd">e</span> editorial
      </p>
    </div>
  );
}

function Topics({ tags, hidden }: { tags: string[]; hidden: boolean }) {
  const [show, setShow] = useState(!hidden);
  const list = useMemo(() => tags.slice(0, 6), [tags]);
  if (!list.length) return null;
  return show ? (
    <div className="row-flex">
      {list.map((t) => (
        <span key={t} className="chip">
          {t}
        </span>
      ))}
    </div>
  ) : (
    <button className="reveal" onClick={() => setShow(true)} style={{ alignSelf: "flex-start" }}>
      Show topics
    </button>
  );
}
