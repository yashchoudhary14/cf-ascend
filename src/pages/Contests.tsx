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
          <p className="muted">Rated rounds coming up, and an upsolve list for the ones you've done. Upsolving the next problem after the last one you solved in a round gets you further than anything else here.</p>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Upcoming</h2>
        </div>
        {err && <p className="muted small">Couldn't load contests from Codeforces. Refresh to try again.</p>}
        {!list && !err && <p className="faint small">Loading…</p>}
        {list?.length === 0 && <p className="muted small">No contests scheduled right now.</p>}
        {list?.map((c) => {
          const left = (c.startTimeSeconds ?? 0) - now / 1000;
          return (
            <div className="contest" key={c.id} style={{ gridTemplateColumns: "1fr auto auto" }}>
              <div style={{ minWidth: 0 }}>
                <a href={`https://codeforces.com/contests/${c.id}`} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>
                  {c.name}
                </a>
                <div className="when">
                  {new Date((c.startTimeSeconds ?? 0) * 1000).toLocaleString(undefined, { weekday: "long", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })} ·{" "}
                  {fmtDuration(c.durationSeconds)}
                </div>
              </div>
              <div className="row-flex">
                <a className="btn sm ghost" href={gcalUrl(c)} target="_blank" rel="noreferrer" title="Add to Google Calendar">
                  <Icon name="calendar" size={15} /> Calendar
                </a>
                {c.phase === "BEFORE" && (
                  <a className="btn sm" href={`https://codeforces.com/contestRegistration/${c.id}`} target="_blank" rel="noreferrer">
                    Register
                  </a>
                )}
              </div>
              <div className={`countdown ${left < 86400 ? "soon" : ""}`} style={{ minWidth: 84 }}>
                {c.phase === "CODING" ? "Live now" : fmtDuration(left, left < 86400)}
              </div>
            </div>
          );
        })}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Upsolve your recent rounds</h2>
          <span className="small faint">{history.length ? `${history.length} rated rounds` : ""}</span>
        </div>
        {!st.sync && <p className="muted small">Connect your handle in Settings to get an upsolve list for each round you've taken part in.</p>}
        {st.sync && history.length === 0 && <p className="muted small">No rated contests yet. Your first one will show up here with its upsolve list.</p>}
        {[...history]
          .reverse()
          .slice(0, 8)
          .map((h) => (
            <ContestUpsolve key={h.id} h={h} />
          ))}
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
    <div className="contest" style={{ gridTemplateColumns: "1fr", gap: 10 }}>
      <div className="row-flex" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
        <div style={{ minWidth: 0 }}>
          <span style={{ fontWeight: 600 }}>{h.name}</span>
          <div className="when">
            {new Date(h.t * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} · rank {h.rank} ·{" "}
            <span className={h.d >= 0 ? "delta-up" : "delta-down"}>
              {h.d >= 0 ? "+" : ""}
              {h.d}
            </span>{" "}
            → <span style={{ ...rk(h.r), color: "var(--rk)", fontWeight: 700 }}>{h.r}</span>
          </div>
        </div>
        <button className="btn sm" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? "Hide" : "Upsolve list"}
        </button>
      </div>
      {open && (
        <div>
          {err && <p className="small muted">{err}</p>}
          {!data && !err && <p className="faint small">Loading problems…</p>}
          {data && (
            <div className="picks">
              {data.problems.map((p) => {
                const done = solved(p.index);
                const target = !done && unsolved[0]?.index === p.index;
                return (
                  <div key={p.index} className="pick" style={{ opacity: done ? 0.6 : 1 }}>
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
    </div>
  );
}

