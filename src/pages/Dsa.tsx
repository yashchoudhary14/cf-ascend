import { Icon } from "../components/Icon";
import { ProblemRow, extraRow } from "../components/ProblemRow";
import { Bar, Ring } from "../components/ui";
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

      <section className="section-block">
        <header>
          <div>
            <h2>Do these</h2>
            <p className="small muted" style={{ marginTop: 4, maxWidth: "70ch" }}>
              Contests don't drill these patterns, and interviews ask for them often.
            </p>
          </div>
          <span className="small faint">
            {count(CORE_IDS)} of {CORE_IDS.length} done
          </span>
        </header>
        <div className="sheet-grid quad-grid pair-grid">
          {CORE.map((p) => (
            <PatternCard key={p.id} p={p} />
          ))}
        </div>
      </section>

      <section className="section-block">
        <header>
          <div>
            <h2>Quick checks</h2>
            <p className="small muted" style={{ marginTop: 4, maxWidth: "70ch" }}>
              CP covers these. Solve the check problems in about 20 minutes each. If one goes badly, do the rest of that pattern.
            </p>
          </div>
          <span className="small faint">
            {count(CHECK_IDS)} of {CHECK_IDS.length} done
          </span>
        </header>
        <div className="sheet-grid quad-grid pair-grid">
          {COVERED.map((p) => (
            <PatternCard key={p.id} p={p} />
          ))}
        </div>
      </section>
    </div>
  );
}

function PatternCard({ p }: { p: Pattern }) {
  const st = useStore();
  const done = p.problems.filter((x) => dsaDone(x, st.status)).length;
  const total = p.problems.length;
  return (
    <a href={href(`dsa/${p.id}`)} className={`sheet-card ${done === total ? "done" : ""}`} style={{ minHeight: 112 }}>
      <span className="t">{p.title}</span>
      <span className="st">
        {total} {p.sheet ? (total === 1 ? "check" : "checks") : "problems"}
      </span>
      <div className="foot">
        <div className="row">
          <span>
            {done}/{total}
          </span>
        </div>
        <Bar value={done} total={total} thin />
      </div>
    </a>
  );
}

const Missing = ({ what, back }: { what: string; back: string }) => (
  <div className="page">
    <div className="panel empty">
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
              {cp && <a href={href(`sheet/${cp.id}`)}>CP sheet: {cp.title}</a>}
            </div>
          )}
        </div>
        <Ring value={done} total={p.problems.length} size={120} />
      </div>
      <DsaRows ids={p.problems} />
      {p.rest.length > 0 && (
        <section className="section-block">
          <header>
            <div>
              <h2>The rest of the pattern</h2>
              <p className="small muted" style={{ marginTop: 4 }}>
                Optional. Only worth it if a check above went badly.
              </p>
            </div>
          </header>
          <DsaRows ids={p.rest} />
        </section>
      )}
    </div>
  );
}

// ---------- CSES, section by section ----------
export function CsesCards() {
  const st = useStore();
  const all = CSES.flatMap((s) => s.problems);
  return (
    <section className="section-block">
      <header>
        <div>
          <h2>CSES problem set</h2>
          <p className="small muted" style={{ marginTop: 4, maxWidth: "70ch" }}>
            The standard set for learning each technique, in CSES order. CSES has no sync, so tick these by hand.
          </p>
        </div>
        <span className="small faint">
          {all.filter((id) => st.status(id) === "solved").length} of {all.length} solved
        </span>
      </header>
      <div className="sheet-grid quad-grid pair-grid">
        {CSES.map((s) => {
          const done = s.problems.filter((id) => st.status(id) === "solved").length;
          return (
            <a key={s.id} href={href(`cses/${s.id}`)} className={`sheet-card ${done === s.problems.length ? "done" : ""}`} style={{ minHeight: 112 }}>
              <span className="t">{s.title}</span>
              <span className="st">{s.problems.length} problems</span>
              <div className="foot">
                <div className="row">
                  <span>
                    {done}/{s.problems.length}
                  </span>
                </div>
                <Bar value={done} total={s.problems.length} thin />
              </div>
            </a>
          );
        })}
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
            <a className="btn primary" style={{ marginTop: 16 }} href={EXTRAS[next].url} target="_blank" rel="noreferrer">
              {done ? "Continue with" : "Start with"} {EXTRAS[next].n}
            </a>
          )}
        </div>
        <Ring value={done} total={s.problems.length} size={120} />
      </div>
      <div className="ptable">
        {s.problems.map((x, k) => (
          <ProblemRow key={x} p={extraRow(x)} n={k + 1} />
        ))}
      </div>
    </div>
  );
}
