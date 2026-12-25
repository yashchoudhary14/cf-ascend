import { useMemo, useState } from "react";
import { Icon } from "../components/Icon";
import { Bar, Glyph, rk, sectionTitle } from "../components/ui";
import { PROBLEMS, SECTIONS, type Sheet } from "../lib/data";
import { href } from "../lib/router";
import { CsesCards } from "./Dsa";
import { useStore } from "../lib/store";
import { mastery } from "../lib/trainer";

export function Sheets() {
  const st = useStore();
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();

  const sections = useMemo(
    () =>
      SECTIONS.map((s) => ({
        ...s,
        sheets: s.sheets.filter(
          (sh) =>
            !query ||
            sh.title.toLowerCase().includes(query) ||
            sh.subtitle.toLowerCase().includes(query) ||
            sh.problems.some((id) => PROBLEMS[id].n.toLowerCase().includes(query))
        ),
      })).filter((s) => s.sheets.length),
    [query]
  );

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>All sheets</h1>
          <p className="muted">Every sheet is open. Solved problems count everywhere they appear.</p>
        </div>
        <div className="search" style={{ width: 320, maxWidth: "100%" }}>
          <Icon name="search" size={16} />
          <input className="input" placeholder="Search sheets or problem names" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search sheets" />
        </div>
      </div>

      {sections.length === 0 && <div className="panel empty">No sheet or problem matches "{q}".</div>}

      {sections.map((s) => {
        const ids = new Set(s.sheets.flatMap((sh) => sh.problems));
        const done = [...ids].filter((id) => st.status(id) === "solved").length;
        return (
          <section key={s.id} className="section-block">
            <header>
              <div>
                <h2>{sectionTitle(s)}</h2>
                <p className="small muted" style={{ marginTop: 4, maxWidth: "70ch" }}>
                  {s.blurb}
                </p>
              </div>
              <span className="small faint">
                {done} of {ids.size} solved
              </span>
            </header>
            <div className={`sheet-grid ${s.id === "ladder" ? "ladder-grid" : s.id === "div2" || s.id === "basics" ? "quad-grid" : ""}`}>
              {s.sheets.map((sh) => (
                <SheetCard key={sh.id} sheet={sh} ladder={s.id === "ladder"} />
              ))}
            </div>
          </section>
        );
      })}
      {!query && <CsesCards />}
    </div>
  );
}

function SheetCard({ sheet, ladder }: { sheet: Sheet; ladder: boolean }) {
  const st = useStore();
  const done = sheet.problems.filter((id) => st.status(id) === "solved").length;
  const tried = sheet.problems.filter((id) => st.status(id) === "attempted").length;
  const total = sheet.problems.length;
  const avg = Math.round(sheet.problems.reduce((a, id) => a + PROBLEMS[id].r, 0) / total);
  const m = mastery(done / total);
  if (ladder) {
    return (
      <a href={href(`sheet/${sheet.id}`)} className={`sheet-card ladder-card ${done === total ? "done" : ""}`} style={rk(Number(sheet.title))}>
        <span className="lv">{sheet.title}</span>
        <span className="st">{total} problems</span>
        <div className="foot">
          <div className="row">
            <span>{done}/{total}</span>
            <span>{Math.round((done / total) * 100)}%</span>
          </div>
          <Bar value={done} total={total} thin />
        </div>
      </a>
    );
  }
  return (
    <a href={href(`sheet/${sheet.id}`)} className={`sheet-card ${done === total ? "done" : ""}`} style={rk(avg)}>
      <div className="top">
        <Glyph id={sheet.id} title={sheet.title} />
        <div style={{ minWidth: 0 }}>
          <div className="t">{sheet.title.replace(" (bridge)", "")}</div>
          <div className="st">avg rating {avg}</div>
        </div>
      </div>
      <span className="st">{sheet.subtitle}</span>
      <div className="foot">
        <div className="row">
          <span>
            {done}/{total}
            {tried ? ` · ${tried} tried` : ""}
          </span>
          <span className={`mastery t${m.tier}`}>{m.label}</span>
        </div>
        <Bar value={done} total={total} />
      </div>
    </a>
  );
}
