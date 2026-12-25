import { useEffect, useState } from "react";
import { Icon } from "../components/Icon";
import { RatingChip, fmtDuration, rk, useNow } from "../components/ui";
import { fetchContests, fetchProblemset, type CFContest } from "../lib/cf";
import { useStore } from "../lib/store";

const gcalDate = (unix: number) => new Date(unix * 1000).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const gcalUrl = (c: CFContest) => {
  const s = c.startTimeSeconds ?? 0;
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: c.name,
    dates: `${gcalDate(s)}/${gcalDate(s + c.durationSeconds)}`,
    details: `https://codeforces.com/contests/${c.id}`,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
};

export function Contests() {
  const st = useStore();
  const [list, setList] = useState<CFContest[] | null>(null);
  const [err, setErr] = useState(false);
  const now = useNow(1000);
  useEffect(() => {
    fetchContests()
      .then((l) => setList(l.filter((c) => c.phase === "BEFORE" || c.phase === "CODING").sort((a, b) => (a.startTimeSeconds ?? 0) - (b.startTimeSeconds ?? 0))))
      .catch(() => setErr(true));
  }, []);
  const history = st.sync?.history ?? [];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Contests</h1>
          <p className="muted">Rounds coming up, and an upsolve list for the ones you've done. After each round, solve the first problem you missed.</p>
        </div>
      </div>

      <section className="sec">
        <div className="sec-head">
          <h2>Upcoming</h2>
        </div>
        {err && <p className="muted small">Couldn't load contests from Codeforces. Refresh to try again.</p>}
        {!list && !err && <div className="skeleton" aria-label="Loading contests" style={{ height: 260 }} />}
        {list?.length === 0 && <p className="muted small">No contests scheduled right now.</p>}
        <ul className="rounds full">
          {list?.map((c) => {
            const start = new Date((c.startTimeSeconds ?? 0) * 1000);
            const left = (c.startTimeSeconds ?? 0) - now / 1000;
            return (
              <li key={c.id}>
                <span className="date" aria-hidden="true">
                  <b>{start.getDate()}</b>
                  {start.toLocaleDateString(undefined, { month: "short" })}
                </span>
                <span className="r-t">
                  <a href={`https://codeforces.com/contests/${c.id}`} target="_blank" rel="noreferrer" className="pname">
                    {c.name}
                  </a>
                  <span className="when">
                    {start.toLocaleString(undefined, { weekday: "long", hour: "2-digit", minute: "2-digit" })}, {fmtDuration(c.durationSeconds)}
                  </span>
                </span>
                <span className={`countdown ${left < 86400 ? "soon" : ""}`}>{c.phase === "CODING" ? "Live now" : fmtDuration(left, left < 86400)}</span>
                <span className="r-a">
                  <a className="btn ghost" href={gcalUrl(c)} target="_blank" rel="noreferrer" title="Add to Google Calendar">
                    <Icon name="calendar" size={15} /> Calendar
                  </a>
                  {c.phase === "BEFORE" && (
                    <a className="btn" href={`https://codeforces.com/contestRegistration/${c.id}`} target="_blank" rel="noreferrer">
                      Register
                    </a>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="sec">
        <div className="sec-head">
          <h2>Your recent rounds</h2>
          <span className="small faint">{history.length ? `${history.length} rated` : ""}</span>
        </div>
        {!st.sync && <p className="muted small">Connect your handle in Settings to get an upsolve list for each round you've taken part in.</p>}
        {st.sync && history.length === 0 && <p className="muted small">No rated contests yet. Your first one will show up here with its upsolve list.</p>}
        <ul className="past">
          {[...history]
            .reverse()
            .slice(0, 8)
            .map((h) => (
              <ContestUpsolve key={h.id} h={h} />
            ))}
        </ul>
      </section>
    </div>
  );
}

interface Standings {
  problems: { index: string; name: string; rating?: number; tags: string[] }[];
}

function ContestUpsolve({ h }: { h: { id: number; name: string; rank: number; d: number; r: number; t: number } }) {
  const st = useStore();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Standings | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!open || data) return;
    // contest.standings returns the full standings (megabytes), so read the
    // round's problems from the (cached) problemset instead.
    fetchProblemset()
      .then(({ problems }) => {
        const list = problems.filter((p) => p.contestId === h.id).sort((a, b) => a.index.localeCompare(b.index, "en", { numeric: true }));
        if (list.length === 0) setErr("This round's problems aren't in the Codeforces problemset yet. Check back after it's added.");
        else setData({ problems: list });
      })
      .catch((e) => setErr(e.message));
  }, [open, data, h.id]);

  const solved = (idx: string) => st.status(`${h.id}${idx}`) === "solved";
  const unsolved = data?.problems.filter((p) => !solved(p.index)) ?? [];
  return (
    <li>
      <div className="past-row">
        <span className="r-t">
          <span className="pname">{h.name}</span>
          <span className="when">
            {new Date(h.t * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}, rank {h.rank.toLocaleString()}
          </span>
        </span>
        <span className={`past-d ${h.d >= 0 ? "delta-up" : "delta-down"}`}>
          {h.d >= 0 ? "+" : "−"}
          {Math.abs(h.d)}
        </span>
        <span className="past-r" style={rk(h.r)}>
          {h.r}
        </span>
        <button className="btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? "Hide" : "Upsolve"}
        </button>
      </div>
      {open && (
        <div className="past-body">
          {err && <p className="small muted">{err}</p>}
          {!data && !err && <p className="faint small">Loading problems…</p>}
          {data && (
            <div className="picks">
              {data.problems.map((p) => {
                const done = solved(p.index);
                const target = !done && unsolved[0]?.index === p.index;
                return (
                  <div key={p.index} className={`pick ${done ? "done" : ""}`}>
                    <span className="num" style={{ width: 28 }}>{p.index}</span>
                    <div style={{ minWidth: 0 }}>
                      <a className="pick-name" href={`https://codeforces.com/contest/${h.id}/problem/${p.index}`} target="_blank" rel="noreferrer">
                        {p.name}
                      </a>
                      <span className="pick-why">{done ? "Solved" : target ? "Upsolve this one next" : p.rating && p.rating > (st.rating ?? 0) + 500 ? "Come back later" : "Not solved yet"}</span>
                    </div>
                    {p.rating ? <RatingChip r={p.rating} hidden={st.settings.hideRatings && !done} /> : <span className="tiny faint">unrated</span>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

