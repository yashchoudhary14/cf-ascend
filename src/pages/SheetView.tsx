import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../components/Icon";
import { ProblemRow } from "../components/ProblemRow";
import { Ring } from "../components/ui";
import { CONTESTS, PROBLEMS, sheetById } from "../lib/data";
import { RESOURCES } from "../lib/resources";
import { href } from "../lib/router";
import { useStore, type Status } from "../lib/store";

type Filter = "all" | Status | "starred";
type Sort = "order" | "rating" | "newest" | "popular";

const TIPS: Record<string, string> = {
  ladder: "Give each problem 30–45 minutes of real effort before opening the editorial. If you read it, re-solve from scratch the next day.",
  div2: "These are real contest slots. Time yourself: a Div 2 C should take under 40 minutes once you're ready for it.",
  topics: "Read one of the resources first if the topic is new, then go top to bottom. Ratings rise as you go.",
  fresh: "These are from the last six months, so they reflect what setters are writing right now.",
};

export function SheetView({ id }: { id: string }) {
  const st = useStore();
  const sheet = sheetById(id);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("order");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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

  return (
    <div className="page">
      <div className="crumbs">
        <a href={href("sheets")}>Sheets</a>
        <Icon name="chevron" size={14} />
        <span>{sheet.section.title}</span>
      </div>

      <div className="sheet-hero">
        <div>
          <h1 style={isLadder ? { fontSize: 44, fontVariationSettings: '"wdth" 125', color: `var(--rk-${rankKey(Number(sheet.title))})` } : undefined}>
            {isLadder ? `${sheet.title} ladder` : sheet.title}
          </h1>
          <p className="muted" style={{ marginTop: 8, maxWidth: "68ch" }}>
            {sheet.subtitle}. {TIPS[sheet.section.id]}
          </p>
          {nextOpen && (
            <div className="row-flex" style={{ marginTop: 16 }}>
              <a className="btn primary" href={`https://codeforces.com/problemset/problem/${PROBLEMS[nextOpen].c}/${PROBLEMS[nextOpen].i}`} target="_blank" rel="noreferrer">
                {counts.solved === 0 ? "Start with" : "Continue with"} {PROBLEMS[nextOpen].n}
              </a>
            </div>
          )}
        </div>
        <Ring value={counts.solved} total={total} />
      </div>

      {resources && (
        <section className="panel" style={{ padding: 16 }}>
          <div className="learn">
            <span className="small" style={{ fontWeight: 600, marginRight: 4 }}>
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
          <input ref={searchRef} className="input" placeholder="Search this sheet  ( / )" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search problems" />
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
        <select className="input" style={{ height: 36, width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
          <option value="order">Sheet order</option>
          <option value="rating">Rating, low to high</option>
          <option value="newest">Newest first</option>
          <option value="popular">Most solved</option>
        </select>
        <button
          className={`btn sm ${st.settings.hideTags ? "" : "ghost"}`}
          onClick={() => st.setSettings({ hideTags: !st.settings.hideTags })}
          title="Hide topic tags so they don't spoil the approach"
          aria-pressed={st.settings.hideTags}
        >
          <Icon name={st.settings.hideTags ? "eyeoff" : "eye"} size={15} />
          {st.settings.hideTags ? "Tags hidden" : "Hide tags"}
        </button>
      </div>

      {!st.settings.hideTags && topTags.length > 1 && (
        <div className="row-flex" aria-label="Filter by tag">
          {topTags.map(([t, n]) => (
            <button key={t} className={`chip ${tag === t ? "on" : ""}`} onClick={() => setTag(tag === t ? null : t)} aria-pressed={tag === t}>
              {t} <span className="faint" style={{ marginLeft: 5 }}>{n}</span>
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
          {rows.map((p) => (
            <ProblemRow key={p.id} p={p} n={p.n0} />
          ))}
        </div>
      )}
    </div>
  );
}

function rankKey(r: number) {
  return r >= 2100 ? "master" : r >= 1900 ? "cm" : r >= 1600 ? "expert" : r >= 1400 ? "specialist" : r >= 1200 ? "pupil" : "newbie";
}
