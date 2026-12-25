import { Icon } from "../components/Icon";
import { ProblemRow, extraRow } from "../components/ProblemRow";
import { IndexRow } from "../components/SheetRow";
import { Count, Marks, sheetName, toRow } from "../components/ui";
import { sheetById } from "../lib/data";
import { CHECK_IDS, CORE, CORE_IDS, COVERED, dsaDone, patternById, twinOf, type Pattern } from "../lib/dsa";
import { CSES, EXTRAS, csesById } from "../lib/extras";
import { href } from "../lib/router";
import { useStore } from "../lib/store";

export function Dsa({ id }: { id?: string }) {
  const st = useStore();
  if (id) return <PatternView id={id} />;
  const count = (ids: string[]) => ids.filter((p) => dsaDone(p, st.status)).length;
  const next = CORE_IDS.find((p) => !dsaDone(p, st.status)) ?? CHECK_IDS.find((p) => !dsaDone(p, st.status));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Interview DSA</h1>
          <p className="muted">
            The NeetCode 150, with the parts your CP sheets already train taken out. That leaves {CORE_IDS.length} problems to do and {CHECK_IDS.length} quick checks.
          </p>
        </div>
        <div className="learn-progress">
          <span className="small faint">
            {count(CORE_IDS) + count(CHECK_IDS)} of {CORE_IDS.length + CHECK_IDS.length} done
          </span>
          {next && (
            <a className="btn primary" href={EXTRAS[next].url} target="_blank" rel="noreferrer">
              {count(CORE_IDS) ? "Continue with" : "Start with"} {EXTRAS[next].n}
            </a>
          )}
        </div>
      </div>

      <section className="sec">
        <div className="sec-head">
          <div>
            <h2>Do these</h2>
            <p className="small muted">
              Contests don't drill these patterns, and interviews ask for them often.
            </p>
          </div>
          <span className="small faint">
            {count(CORE_IDS)} of {CORE_IDS.length} done
          </span>
        </div>
        <div className="index short">
          {CORE.map((p) => (
            <PatternRow key={p.id} p={p} />
          ))}
        </div>
      </section>

      <section className="sec">
        <div className="sec-head">
          <div>
            <h2>Quick checks</h2>
            <p className="small muted">
              CP covers these. Solve the check problems in about 20 minutes each. If one goes badly, do the rest of that pattern.
            </p>
          </div>
          <span className="small faint">
            {count(CHECK_IDS)} of {CHECK_IDS.length} done
          </span>
        </div>
        <div className="index short">
          {COVERED.map((p) => (
            <PatternRow key={p.id} p={p} />
          ))}
        </div>
      </section>
    </div>
  );
}

/** A pattern counts a LeetCode problem as done when its CSES twin is solved, so its marks do too. */
function PatternRow({ p }: { p: Pattern }) {
  const st = useStore();
  return <IndexRow to={`dsa/${p.id}`} title={p.title} ids={p.problems} slots={16} isDone={(id) => dsaDone(id, st.status)} />;
}

const Missing = ({ what, back }: { what: string; back: string }) => (
  <div className="page">
    <div className="empty">
      This {what} doesn't exist.
      <a className="btn" href={href(back)}>
        Go back
      </a>
    </div>
  </div>
);

function DsaRows({ ids }: { ids: string[] }) {
  const st = useStore();
  return (
    <div className="ptable">
      {ids.map((id, k) => {
        const twin = twinOf(id);
        const hint = !twin ? undefined : st.status(twin) === "solved" ? `Covered: you solved CSES ${EXTRAS[twin].n}` : `Same idea as CSES ${EXTRAS[twin].n}`;
        return <ProblemRow key={id} p={extraRow(id)} n={k + 1} hint={hint} />;
      })}
    </div>
  );
}

function PatternView({ id }: { id: string }) {
  const st = useStore();
  const p = patternById(id);
  if (!p) return <Missing what="pattern" back="dsa" />;
  const done = p.problems.filter((x) => dsaDone(x, st.status)).length;
  const cp = p.sheet ? sheetById(p.sheet) : undefined;
  return (
    <div className="page">
      <div className="crumbs">
        <a href={href("dsa")}>Interview DSA</a>
        <Icon name="chevron" size={14} />
        <span>{p.sheet ? "Quick checks" : "Do these"}</span>
      </div>
      <div className="sheet-hero">
        <div style={{ minWidth: 0 }}>
          <h1>{p.title}</h1>
          <p className="muted" style={{ marginTop: 10, maxWidth: "66ch" }}>
            {p.why}
          </p>
          {(p.resources.length > 0 || cp) && (
            <div className="unit-res" style={{ marginTop: 14 }}>
              {p.resources.map((r) => (
                <a key={r.url} href={r.url} target="_blank" rel="noreferrer">
                  {r.title}
                  <Icon name="external" size={13} />
                </a>
              ))}
              {cp && <a href={href(`sheet/${cp.id}`)}>CP sheet: {sheetName(cp)}</a>}
            </div>
          )}
        </div>
        <Count done={done} total={p.problems.length} />
      </div>
      <Marks ids={p.problems} className="big" onPick={toRow} isDone={(x) => dsaDone(x, st.status)} />
      <DsaRows ids={p.problems} />
      {p.rest.length > 0 && (
        <section className="sec">
        <div className="sec-head">
            <div>
              <h2>The rest of the pattern</h2>
              <p className="small muted">
                Optional. Only worth it if a check above went badly.
              </p>
            </div>
          </div>
          <DsaRows ids={p.rest} />
        </section>
      )}
    </div>
  );
}

// ---------- CSES, section by section ----------
export function CsesIndex() {
  const st = useStore();
  const all = CSES.flatMap((s) => s.problems);
  return (
    <section className="sec">
      <div className="sec-head">
        <div>
          <h2>CSES problem set</h2>
          <p className="small muted">The standard set for learning each technique, in CSES order. CSES has no sync, so tick these by hand.</p>
        </div>
        <span className="small faint">
          {all.filter((id) => st.status(id) === "solved").length} of {all.length} solved
        </span>
      </div>
      <div className="index">
        {CSES.map((s) => (
          <IndexRow key={s.id} to={`cses/${s.id}`} title={s.title} sub="" ids={s.problems} />
        ))}
      </div>
    </section>
  );
}

export function CsesView({ id }: { id: string }) {
  const st = useStore();
  const s = csesById(id);
  if (!s) return <Missing what="section" back="sheets" />;
  const done = s.problems.filter((x) => st.status(x) === "solved").length;
  const next = s.problems.find((x) => st.status(x) !== "solved");
  return (
    <div className="page">
      <div className="crumbs">
        <a href={href("sheets")}>Sheets</a>
        <Icon name="chevron" size={14} />
        <span>CSES problem set</span>
      </div>
      <div className="sheet-hero">
        <div style={{ minWidth: 0 }}>
          <h1>{s.title}</h1>
          <p className="muted" style={{ marginTop: 10, maxWidth: "66ch" }}>
            In CSES order. Tick each one when CSES accepts it.
          </p>
          {next && (
            <a className="btn primary lg" style={{ marginTop: 18 }} href={EXTRAS[next].url} target="_blank" rel="noreferrer">
              {done ? "Continue with" : "Start with"} {EXTRAS[next].n}
            </a>
          )}
        </div>
        <Count done={done} total={s.problems.length} />
      </div>
      <Marks ids={s.problems} className="big" onPick={toRow} />
      <div className="ptable">
        {s.problems.map((x, k) => (
          <ProblemRow key={x} p={extraRow(x)} n={k + 1} next={x === next} />
        ))}
      </div>
    </div>
  );
}
