import { useMemo, useState } from "react";
import { Icon } from "../components/Icon";
import { IndexRow, SheetRow } from "../components/SheetRow";
import { sectionTitle } from "../components/ui";
import { PROBLEMS, SECTIONS } from "../lib/data";
import { useStore } from "../lib/store";
import { CsesIndex } from "./Dsa";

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
          <h1>Sheets</h1>
          <p className="muted">Each mark is one problem. A solve counts in every sheet it appears in.</p>
        </div>
        <div className="search wide">
          <Icon name="search" size={16} />
          <input className="input" placeholder="Search sheets or problem names" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search sheets" />
        </div>
      </div>

      {sections.length === 0 && <div className="empty">No sheet or problem matches "{q}".</div>}

      {sections.map((s) => {
        const ids = new Set(s.sheets.flatMap((sh) => sh.problems));
        const done = [...ids].filter((id) => st.status(id) === "solved").length;
        const ladder = s.id === "ladder";
        return (
          <section key={s.id} className="sec">
            <div className="sec-head">
              <div>
                <h2>{sectionTitle(s)}</h2>
                <p className="small muted">{s.blurb}</p>
              </div>
              <span className="small faint">
                {done} of {ids.size} solved
              </span>
            </div>
            <div className={`index ${ladder ? "ladders" : ""}`}>
              {s.sheets.map((sh) =>
                ladder ? <IndexRow key={sh.id} to={`sheet/${sh.id}`} title={sh.title} ids={sh.problems} slots={30} lead={Number(sh.title)} /> : <SheetRow key={sh.id} sheet={sh} title={s.sheets.length === 1 ? sh.title : undefined} />
              )}
            </div>
          </section>
        );
      })}
      {!query && <CsesIndex />}
    </div>
  );
}
