import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../components/Icon";
import { ProblemRow } from "../components/ProblemRow";
import { Glyph, Ring, rk, sectionTitle } from "../components/ui";
import { CONTESTS, PROBLEMS, editorialUrl, problemUrl, sheetById } from "../lib/data";
import { RESOURCES } from "../lib/resources";
import { href } from "../lib/router";
import { useStore, type Status } from "../lib/store";
import { mastery } from "../lib/trainer";

type Filter = "all" | Status | "starred";
type Sort = "order" | "rating" | "newest" | "popular";

const TIPS: Record<string, string> = {
  ladder: "Give each problem 30 to 45 minutes of real effort before opening the editorial. If you read it, re-solve from scratch the next day.",
  div2: "These are real contest slots. Time yourself: a Div 2 C should take under 40 minutes once you're ready for it.",
  topics: "Read one of the resources first if the topic is new, then go top to bottom. Ratings rise as you go.",
  fresh: "These are from the last six months, so they reflect what setters are writing right now.",
};

const KEYS: [string, string][] = [
  ["j / k", "Next / previous problem"],
  ["o", "Open on Codeforces"],
  ["x", "Mark solved"],
  ["t", "Start or cancel the timer"],
  ["s", "Save for revision"],
  ["e", "Find the editorial"],
  ["/", "Search"],
  ["?", "Show or hide this list"],
];

export function SheetView({ id }: { id: string }) {
  const st = useStore();
  const sheet = sheetById(id);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("order");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [cursor, setCursor] = useState(-1);
  const [showKeys, setShowKeys] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => {
    if (!sheet) return [];
    let list = sheet.problems.map((pid, k) => ({ ...PROBLEMS[pid], id: pid, n0: k + 1 }));
    const query = q.trim().toLowerCase();
    if (query) list = list.filter((p) => p.n.toLowerCase().includes(query) || `${p.c}${p.i}`.toLowerCase().includes(query));
    if (tag) list = list.filter((p) => p.tg.includes(tag));
    if (filter === "starred") list = list.filter((p) => st.starred[p.id]);
    else if (filter !== "all") list = list.filter((p) => st.status(p.id) === filter);
    if (sort === "rating") list = [...list].sort((a, b) => a.r - b.r || a.n0 - b.n0);
    if (sort === "newest") list = [...list].sort((a, b) => (CONTESTS[b.c]?.t ?? 0) - (CONTESTS[a.c]?.t ?? 0));
    if (sort === "popular") list = [...list].sort((a, b) => b.s - a.s);
    return list;
  }, [sheet, q, tag, filter, sort, st]);

  // keyboard: work through a sheet without the mouse
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const curRef = useRef(cursor);
  curRef.current = cursor;
  const stRef = useRef(st);
  stRef.current = st;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tagName = (document.activeElement?.tagName ?? "").toUpperCase();
      if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT" || e.metaKey || e.ctrlKey || e.altKey) return;
      const list = rowsRef.current;
      const s = stRef.current;
      const cur = list[curRef.current];
      const k = e.key;
      if (k === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (k === "?") setShowKeys((v) => !v);
      else if (k === "Escape") setShowKeys(false);
      else if (k === "j") setCursor((c) => Math.min(list.length - 1, c + 1));
      else if (k === "k") setCursor((c) => Math.max(0, c - 1));
      else if (!cur) return;
      else if (k === "o" || k === "Enter") window.open(problemUrl(cur), "_blank", "noopener");
      else if (k === "e") window.open(editorialUrl(cur.c, CONTESTS[cur.c]?.n), "_blank", "noopener");
      else if (k === "s") {
        s.toggleStar(cur.id);
        s.toast(s.starred[cur.id] ? "Removed from revision" : "Added to revision, due in 3 days");
      } else if (k === "t") {
        if (s.timer?.id === cur.id) s.stopTimer(false);
        else s.startTimer(cur.id, cur.n, problemUrl(cur));
      } else if (k === "x") {
        if (s.sync?.solved[cur.id] !== undefined) s.toast("Accepted on Codeforces, so it stays checked");
        else s.toggleManual(cur.id);
      } else return;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => setCursor(-1), [id, filter, q, tag, sort]);

  if (!sheet) {
    return (
      <div className="page">
        <div className="panel empty">
          This sheet doesn't exist.
          <a className="btn" href={href("sheets")}>
            Back to all sheets
          </a>
        </div>
      </div>
    );
  }

  const counts = { solved: 0, attempted: 0, todo: 0 };
  for (const pid of sheet.problems) counts[st.status(pid)]++;
  const starredN = sheet.problems.filter((pid) => st.starred[pid]).length;
  const total = sheet.problems.length;
  const tagCounts = new Map<string, number>();
  for (const pid of sheet.problems) for (const t of PROBLEMS[pid].tg) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
  const topTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const resources = RESOURCES[sheet.id];
  const nextOpen = sheet.problems.find((pid) => st.status(pid) !== "solved");
  const isLadder = sheet.section.id === "ladder";
  const avg = Math.round(sheet.problems.reduce((a, pid) => a + PROBLEMS[pid].r, 0) / total);
  const m = mastery(counts.solved / total);

  return (
    <div className="page">
      <div className="crumbs">
        <a href={href("sheets")}>Sheets</a>
        <Icon name="chevron" size={14} />
        <span>{sectionTitle(sheet.section)}</span>
      </div>

      <div className="sheet-hero" style={rk(isLadder ? Number(sheet.title) : avg)}>
        <div style={{ minWidth: 0 }}>
          <div className="row-flex" style={{ gap: 14, flexWrap: "nowrap" }}>
            {!isLadder && <Glyph id={sheet.id} title={sheet.title} />}
            <h1 className={isLadder ? "lv" : undefined}>{isLadder ? `${sheet.title} ladder` : sheet.title}</h1>
          </div>
          <p className="muted" style={{ marginTop: 10, maxWidth: "66ch" }}>
            {sheet.subtitle}. {TIPS[sheet.section.id]}
          </p>
          <div className="row-flex" style={{ marginTop: 16 }}>
            {nextOpen && (
              <>
                <a className="btn primary" href={problemUrl(PROBLEMS[nextOpen])} target="_blank" rel="noreferrer">
                  {counts.solved === 0 ? "Start with" : "Continue with"} {PROBLEMS[nextOpen].n}
                </a>
                <button className="btn" onClick={() => st.startTimer(nextOpen, PROBLEMS[nextOpen].n, problemUrl(PROBLEMS[nextOpen]))} disabled={st.timer?.id === nextOpen}>
                  <Icon name="timer" size={16} /> {st.timer?.id === nextOpen ? "Timing" : "Time it"}
                </button>
              </>
            )}
            <span className="chip">{m.label}</span>
          </div>
        </div>
        <Ring value={counts.solved} total={total} size={120} color={isLadder ? "var(--rk)" : "var(--accent)"} />
      </div>

      {resources && (
        <section className="panel" style={{ padding: 16 }}>
          <div className="learn">
            <span className="small" style={{ fontWeight: 500, marginRight: 4 }}>
              Learn it first
            </span>
            {resources.map((r) => (
              <a key={r.url} href={r.url} target="_blank" rel="noreferrer">
                {r.title}
                <span className="kind">{r.kind}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="toolbar">
        <div className="search">
          <Icon name="search" size={16} />
          <input ref={searchRef} className="input" placeholder="Search this sheet" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search problems" />
        </div>
        <div className="seg" role="group" aria-label="Filter by status">
          {(
            [
              ["all", "All", total],
              ["todo", "To do", counts.todo],
              ["attempted", "Tried", counts.attempted],
              ["solved", "Solved", counts.solved],
              ["starred", "Saved", starredN],
            ] as [Filter, string, number][]
          ).map(([k, label, n]) => (
            <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {label}
              <span className="n">{n}</span>
            </button>
          ))}
        </div>
        <span className="spacer" />
        <select className="input" style={{ width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort problems">
          <option value="order">Sheet order</option>
          <option value="rating">Rating, low to high</option>
          <option value="newest">Newest first</option>
          <option value="popular">Most solved</option>
        </select>
        {/* one fixed label; the pressed state says whether tags are on */}
        <button
          className="btn"
          onClick={() => st.setSettings({ hideTags: !st.settings.hideTags })}
          title="Topic tags give away the approach"
          aria-pressed={!st.settings.hideTags}
        >
          <Icon name={st.settings.hideTags ? "eyeoff" : "eye"} size={15} />
          Show tags
        </button>
        <button className="btn ghost icon-only kb-btn" onClick={() => setShowKeys((v) => !v)} title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts" aria-expanded={showKeys}>
          <Icon name="keyboard" size={17} />
        </button>
      </div>

      {!st.settings.hideTags && topTags.length > 1 && (
        <div className="row-flex" aria-label="Filter by tag">
          {topTags.map(([t, n]) => (
            <button key={t} className={`chip ${tag === t ? "on" : ""}`} onClick={() => setTag(tag === t ? null : t)} aria-pressed={tag === t}>
              {t} <span style={{ opacity: 0.6 }}>{n}</span>
            </button>
          ))}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="panel empty">
          {filter === "starred" ? "Nothing saved from this sheet yet. Use the star on a problem to add it to your revision list." : "No problems match these filters."}
        </div>
      ) : (
        <div className="ptable">
          {rows.map((p, k) => (
            <ProblemRow key={p.id} p={p} n={p.n0} active={k === cursor} />
          ))}
        </div>
      )}

      {showKeys && (
        <div className="keys-pop" role="dialog" aria-label="Keyboard shortcuts">
          <div className="row-flex" style={{ justifyContent: "space-between" }}>
            <h3>Keyboard shortcuts</h3>
            <button className="btn sm ghost icon-only" onClick={() => setShowKeys(false)} aria-label="Close">
              <Icon name="x" size={15} />
            </button>
          </div>
          <dl>
            {KEYS.map(([k, d]) => (
              <div key={k} style={{ display: "contents" }}>
                <dt>
                  {k.split(" / ").map((x, i) => (
                    <span key={x}>
                      {i > 0 && " "}
                      <span className="kbd">{x}</span>
                    </span>
                  ))}
                </dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
