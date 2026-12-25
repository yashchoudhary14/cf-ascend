import { useEffect, useRef, useState } from "react";
import { CONTESTS, editorialUrl, problemUrl, shortContest, videoUrl, type Problem } from "../lib/data";
import { EXTRAS, type Level } from "../lib/extras";
import { fmtMin, useStore, type Feel } from "../lib/store";
import { Icon } from "./Icon";
import { RatingChip, rk } from "./ui";

export type RowProblem = Problem & { id: string; cname?: string };

const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${n}`);
const LEVEL_RANK: Record<Level, number> = { Easy: 1200, Medium: 2100, Hard: 2400 }; // green, amber, red
/** A CSES or LeetCode problem in the shape the row expects. */
export const extraRow = (id: string): RowProblem => ({ id, c: 0, i: "", n: EXTRAS[id]?.n ?? id, r: 0, tg: [], s: 0 });

const FEEL: Record<Feel, string> = { 1: "Easy", 2: "Fine", 3: "Hard" };

export function ProblemRow({ p, n, active, next, hint }: { p: RowProblem; n?: number; active?: boolean; next?: boolean; hint?: string }) {
  const st = useStore();
  const ext = EXTRAS[p.id]; // set for CSES and LeetCode problems
  const status = st.status(p.id);
  const syncedSolved = st.sync?.solved[p.id] !== undefined;
  const [showTags, setShowTags] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [draft, setDraft] = useState(st.notes[p.id] ?? "");
  const [tools, setTools] = useState(false); // phones: the row's tools stay folded until asked for
  const [pop, setPop] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const starred = !!st.starred[p.id];
  const friends = st.friendSolved(p.id);
  const cname = p.cname ?? CONTESTS[p.c]?.n;
  const year = CONTESTS[p.c] ? new Date(CONTESTS[p.c].t * 1000).getFullYear() : null;
  const tagsHidden = st.settings.hideTags && !showTags;
  const timing = st.timer?.id === p.id;
  const time = st.solveTimes[p.id];
  const feel = st.feel[p.id];
  const at = st.solvedAt(p.id);
  const askFeel = status === "solved" && !feel && (time !== undefined || (at !== null && Date.now() - at < 3 * 86400_000));
  const url = ext?.url ?? problemUrl(p);

  useEffect(() => {
    if (active) rowRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [active]);

  const celebrate = () => {
    setPop(true);
    setTimeout(() => setPop(false), 320);
  };
  const onStatus = () => {
    if (syncedSolved) {
      st.toast("Accepted on Codeforces, so it stays checked");
      return;
    }
    if (status !== "solved") celebrate();
    st.toggleManual(p.id);
  };
  // celebrate a fresh accept that arrives from a sync too (not a first sync full of old solves)
  const prev = useRef(status);
  useEffect(() => {
    if (prev.current !== "solved" && status === "solved" && at !== null && Date.now() - at < 3600_000) celebrate();
    prev.current = status;
  }, [status, at]);

  return (
    <div className={`prow ${status} ${active ? "kb" : ""} ${next ? "next" : ""} ${tools ? "open" : ""}`} ref={rowRef} data-id={p.id}>
      <button
        className={`status ${status} ${pop ? "pop" : ""}`}
        onClick={onStatus}
        aria-label={status === "solved" ? "Mark as not solved" : "Mark as solved"}
        title={status === "solved" ? (syncedSolved ? "Accepted on Codeforces" : "Marked solved") : status === "attempted" ? "Tried, not accepted yet" : "Mark as solved"}
      >
        <Icon name="check" size={16} />
      </button>
      <span className="idx">{n ?? ""}</span>
      <div className="pbody" style={{ minWidth: 0 }}>
        <a className="pname" href={url} target="_blank" rel="noreferrer">
          {p.n}
        </a>
        <div className="pmeta">
          {ext ? (
            <span>{ext.where.replace(" · ", ", ")}</span>
          ) : (
            <>
              <span>
                {p.c}
                {p.i}
              </span>
              {cname && (
                <span title={cname}>
                  {shortContest(cname)}
                  {year ? `, ${year}` : ""}
                </span>
              )}
            </>
          )}
          {hint && <span className="hint">{hint}</span>}
          {time !== undefined && (
            <span className="time" title="Time from starting the timer to accepted">
              <Icon name="timer" size={13} />
              {fmtMin(time)}
            </span>
          )}
          {feel && <span className={`felt ${feel === 3 ? "hard" : ""}`}>{FEEL[feel]}</span>}
          {askFeel && (
            <span className="feel">
              How was it?
              {([1, 2, 3] as Feel[]).map((f) => (
                <button
                  key={f}
                  onClick={() => {
                    st.setFeel(p.id, f);
                    if (f === 3 && !starred) st.toast("Saved for revision in 3 days");
                  }}
                >
                  {FEEL[f]}
                </button>
              ))}
            </span>
          )}
          {p.tg.length > 0 &&
            (tagsHidden ? (
              <button className="reveal" onClick={() => setShowTags(true)}>
                Show topics
              </button>
            ) : (
              <span className="tags">
                {p.tg.map((t) => (
                  <span key={t} className="chip">
                    {t}
                  </span>
                ))}
              </span>
            ))}
        </div>
      </div>
      <div className="row-flex prow-extra" style={{ justifyContent: "flex-end", flexWrap: "nowrap" }}>
        {friends.length > 0 && (
          <span className="friends" title={`Solved by ${friends.join(", ")}`}>
            {friends.slice(0, 3).map((f) => (
              <span key={f}>{f.slice(0, 2).toUpperCase()}</span>
            ))}
          </span>
        )}
        {p.s > 0 && (
          <span className="solvers" title={`${p.s.toLocaleString()} people solved this`}>
            {compact(p.s)}
          </span>
        )}
      </div>
      {!ext ? (
        <RatingChip r={p.r} hidden={st.settings.hideRatings && status !== "solved"} />
      ) : ext.level ? (
        <span className="rating" style={rk(LEVEL_RANK[ext.level])}>
          {ext.level}
        </span>
      ) : (
        <span />
      )}
      {/* while folded, the button shows what's switched on inside: saved, or has a note */}
      <button
        className={`act fold ${tools ? "" : starred ? "on" : st.notes[p.id] ? "has" : ""}`}
        onClick={() => setTools((v) => !v)}
        aria-expanded={tools}
        aria-label={`Timer, editorial, notes and more for ${p.n}${starred ? ", saved for revision" : ""}${st.notes[p.id] ? ", has a note" : ""}`}
      >
        <Icon name={tools ? "more" : starred ? "star" : st.notes[p.id] ? "note" : "more"} size={tools || (!starred && !st.notes[p.id]) ? 19 : 17} fill={!tools && starred} />
      </button>
      <div className="acts">
        <button
          className={`act ${timing ? "live" : ""}`}
          onClick={() => (timing ? st.stopTimer(false) : st.startTimer(p.id, p.n, url))}
          title={timing ? "Cancel the timer" : "Start the solve timer"}
          aria-label={timing ? "Cancel the timer" : "Start the solve timer"}
          aria-pressed={timing}
        >
          <Icon name="timer" size={17} />
        </button>
        <a className="act" href={ext?.editorial ?? editorialUrl(p.c, cname)} target="_blank" rel="noreferrer" title={ext ? "Find an explanation" : "Find the editorial"} aria-label="Editorial">
          <Icon name="book" size={17} />
        </a>
        <a className="act" href={ext?.video ?? videoUrl(p.c, p.i, p.n)} target="_blank" rel="noreferrer" title="Video solutions on YouTube" aria-label="Video solutions">
          <Icon name="play" size={16} />
        </a>
        <button
          className={`act ${starred ? "on" : ""}`}
          onClick={() => {
            st.toggleStar(p.id);
            st.toast(starred ? "Removed from revision" : "Added to revision, due in 3 days");
          }}
          title={starred ? "Remove from revision" : "Save for revision"}
          aria-label={starred ? "Remove from revision" : "Save for revision"}
          aria-pressed={starred}
        >
          <Icon name="star" size={17} fill={starred} />
        </button>
        <button
          className={`act ${st.notes[p.id] ? "has" : ""}`}
          onClick={() => setNoteOpen((v) => !v)}
          title={st.notes[p.id] ? "Edit note" : "Add a note"}
          aria-label="Note"
          aria-expanded={noteOpen}
        >
          <Icon name="note" size={17} />
        </button>
      </div>
      {noteOpen && (
        <div className="note-box">
          <textarea
            className="input"
            rows={3}
            autoFocus
            placeholder="Key idea, the bug that got you, what to remember next time"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="row">
            <button className="btn sm ghost" onClick={() => setNoteOpen(false)}>
              Cancel
            </button>
            <button
              className="btn sm primary"
              onClick={() => {
                st.setNote(p.id, draft);
                setNoteOpen(false);
                st.toast(draft.trim() ? "Note saved" : "Note deleted");
              }}
            >
              Save note
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
