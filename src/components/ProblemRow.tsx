import { useState } from "react";
import { CONTESTS, editorialUrl, problemUrl, shortContest, videoUrl, type Problem } from "../lib/data";
import { useStore } from "../lib/store";
import { Icon } from "./Icon";
import { RatingChip } from "./ui";

export type RowProblem = Problem & { id: string; cname?: string };

const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${n}`);

export function ProblemRow({ p, n }: { p: RowProblem; n?: number }) {
  const st = useStore();
  const status = st.status(p.id);
  const syncedSolved = st.sync?.solved[p.id] !== undefined;
  const [showTags, setShowTags] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [draft, setDraft] = useState(st.notes[p.id] ?? "");
  const [pop, setPop] = useState(false);
  const starred = !!st.starred[p.id];
  const friends = st.friendSolved(p.id);
  const cname = p.cname ?? CONTESTS[p.c]?.n;
  const year = CONTESTS[p.c] ? new Date(CONTESTS[p.c].t * 1000).getFullYear() : null;
  const tagsHidden = st.settings.hideTags && !showTags;

  const onStatus = () => {
    if (syncedSolved) {
      st.toast("Solved on Codeforces, so it stays checked");
      return;
    }
    if (status !== "solved") {
      setPop(true);
      setTimeout(() => setPop(false), 400);
    }
    st.toggleManual(p.id);
  };

  return (
    <div className={`prow ${status}`}>
      <button
        className={`status ${status} ${pop ? "pop" : ""}`}
        onClick={onStatus}
        aria-label={status === "solved" ? "Mark as not solved" : "Mark as solved"}
        title={status === "solved" ? (syncedSolved ? "Accepted on Codeforces" : "Marked solved") : status === "attempted" ? "Attempted, not accepted yet" : "Mark as solved"}
      >
        <Icon name="check" size={14} />
      </button>
      <span className="idx">{n ?? ""}</span>
      <div style={{ minWidth: 0 }}>
        <a className="pname" href={problemUrl(p)} target="_blank" rel="noreferrer">
          {p.n}
        </a>
        <div className="pmeta">
          <span title={cname}>
            {p.c}
            {p.i}
            {cname ? ` · ${shortContest(cname)}` : ""}
            {year ? ` · ${year}` : ""}
          </span>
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
      <RatingChip r={p.r} hidden={st.settings.hideRatings && status !== "solved"} />
      <div className="acts">
        <a className="act" href={editorialUrl(p.c, cname)} target="_blank" rel="noreferrer" title="Find the editorial" aria-label="Editorial">
          <Icon name="book" size={17} />
        </a>
        <a className="act" href={videoUrl(p.c, p.i, p.n)} target="_blank" rel="noreferrer" title="Video solutions on YouTube" aria-label="Video solutions">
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
