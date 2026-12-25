// Jump to anything: pages, sheets, lessons and every problem on the site. Opens with Ctrl K or Cmd K.
import { useEffect, useMemo, useRef, useState } from "react";
import { PROBLEMS, SECTIONS, problemUrl } from "../lib/data";
import { CORE, COVERED } from "../lib/dsa";
import { CSES, EXTRAS } from "../lib/extras";
import { lessons } from "../lib/learn";
import { PATHS } from "../lib/paths";
import { go } from "../lib/router";
import { useStore } from "../lib/store";
import { SNIPPETS } from "../lib/templates";
import { Icon } from "./Icon";
import { Dialog, RatingChip, sheetName } from "./ui";

interface Entry {
  key: string;
  title: string;
  kind: string;
  to?: string; // a page here
  url?: string; // or a problem elsewhere
  id?: string; // problem id
  text: string; // what the query is matched against
}

const PAGES: [string, string, string?][] = [
  ["", "Home"], ["plan", "Plan", "weeks targets"], ["roadmap", "Roadmap", "stages badges"], ["sheets", "Sheets", "ladders topics cses"], ["dsa", "Interview DSA", "leetcode neetcode"],
  ["practice", "Practice", "mock round smart pick random"], ["revise", "Revise", "upsolve starred saved notes"], ["contests", "Contests", "upcoming rounds"], ["insights", "Insights", "analysis topics"],
  ["learn", "Learn", "lessons setup"], ["templates", "Templates", "c++ snippets code"], ["settings", "Settings", "account theme goal friends backup"],
];

function build(): Entry[] {
  const out: Entry[] = [];
  const add = (e: Omit<Entry, "text">, extra = "") => out.push({ ...e, text: `${e.title} ${extra}`.toLowerCase() });
  for (const [to, title, extra] of PAGES) add({ key: `p:${to}`, title, kind: "Page", to }, extra);
  for (const s of SECTIONS) for (const sh of s.sheets) add({ key: `s:${sh.id}`, title: s.id === "ladder" ? `${sh.title} ladder` : sheetName(sh), kind: "Sheet", to: `sheet/${sh.id}` });
  for (const s of CSES) add({ key: `c:${s.id}`, title: `CSES ${s.title}`, kind: "Sheet", to: `cses/${s.id}` });
  for (const p of PATHS) add({ key: `g:${p.key}`, title: p.title, kind: "Path", to: `path/${p.key}` }, `${p.from} ${p.to}`);
  for (const p of [...CORE, ...COVERED]) add({ key: `d:${p.id}`, title: p.title, kind: "Interview DSA", to: `dsa/${p.id}` });
  for (const l of lessons) add({ key: `l:${l.id}`, title: l.title, kind: "Lesson", to: `learn/${l.id}` });
  for (const t of SNIPPETS) add({ key: `t:${t.id}`, title: t.title, kind: "Template", to: `templates/${t.id}` });
  for (const [id, p] of Object.entries(PROBLEMS)) add({ key: id, id, title: p.n, kind: id, url: problemUrl(p) }, id);
  for (const e of Object.values(EXTRAS)) add({ key: e.id, id: e.id, title: e.n, kind: e.id.startsWith("cses") ? "CSES" : "LeetCode", url: e.url });
  return out;
}
let cache: Entry[] | null = null;

function search(q: string): Entry[] {
  const all = (cache ??= build());
  const query = q.trim().toLowerCase();
  if (!query) return all.filter((e) => e.kind === "Page");
  const words = query.split(/\s+/);
  const scored: [number, Entry][] = [];
  for (const e of all) {
    if (!words.every((w) => e.text.includes(w))) continue;
    const t = e.title.toLowerCase();
    const id = e.id?.toLowerCase();
    let s = id === query || t === query ? 0 : t.startsWith(query) ? 1 : ` ${t}`.includes(` ${query}`) ? 2 : id?.startsWith(query) ? 2 : 3;
    if (e.id) s += 0.5; // pages and sheets before single problems
    scored.push([s, e]);
  }
  return scored.sort((a, b) => a[0] - b[0] || a[1].title.length - b[1].title.length).slice(0, 40).map(([, e]) => e);
}

export function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const st = useStore();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const hits = useMemo(() => (open ? search(q) : []), [open, q]);
  useEffect(() => {
    if (open) setQ("");
  }, [open]);
  useEffect(() => setAt(0), [q, open]);
  useEffect(() => {
    listRef.current?.children[at]?.scrollIntoView({ block: "nearest" });
  }, [at]);

  const pick = (e: Entry | undefined) => {
    if (!e) return;
    onClose();
    if (e.url) window.open(e.url, "_blank", "noopener");
    else go(e.to!);
  };

  return (
    <Dialog open={open} onClose={onClose} label="Search" className="palette">
      <div className="palette-in">
        <Icon name="search" size={18} />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={hits[at] ? `palette-${at}` : undefined}
          aria-label="Search pages, sheets and problems"
          placeholder="Search pages and problems"
          value={q}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setAt((a) => Math.min(hits.length - 1, a + 1));
            else if (e.key === "ArrowUp") setAt((a) => Math.max(0, a - 1));
            else if (e.key === "Enter") pick(hits[at]);
            else return;
            e.preventDefault();
          }}
        />
        <button className="act" onClick={onClose} aria-label="Close search">
          <Icon name="x" size={16} />
        </button>
      </div>
      {hits.length ? (
        <ul className="palette-list" id="palette-list" role="listbox" aria-label="Results" ref={listRef}>
          {hits.map((e, i) => {
            const solved = e.id && st.status(e.id) === "solved";
            const p = e.id ? PROBLEMS[e.id] : undefined;
            return (
              <li key={e.key} id={`palette-${i}`} role="option" aria-selected={i === at} onMouseMove={() => i !== at && setAt(i)} onClick={() => pick(e)}>
                <span className="t">{e.title}</span>
                {solved && (
                  <span className="ok" title="Solved">
                    <Icon name="check" size={14} />
                  </span>
                )}
                {p && <RatingChip r={p.r} hidden={st.settings.hideRatings && !solved} />}
                {q.trim() && <span className="k">{e.kind}</span>}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="palette-none">Nothing here matches "{q.trim()}". Try a problem's name or its number, such as 2050C.</p>
      )}
    </Dialog>
  );
}
