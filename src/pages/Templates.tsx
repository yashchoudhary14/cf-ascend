import { useState } from "react";
import { Icon } from "../components/Icon";
import { sheetById } from "../lib/data";
import { href } from "../lib/router";
import { useStore } from "../lib/store";
import { SNIPPETS, type Snippet } from "../lib/templates";

const GROUPS: Snippet["group"][] = ["Basics", "Math", "Data structures", "Graphs", "Strings"];

export function Templates() {
  const st = useStore();
  const [group, setGroup] = useState<Snippet["group"] | "all">("all");
  const list = SNIPPETS.filter((s) => group === "all" || s.group === group);

  const copy = async (s: Snippet) => {
    try {
      await navigator.clipboard.writeText(s.code);
      st.toast(`Copied ${s.title}`);
    } catch {
      st.toast("Couldn't copy. Select the code and copy it by hand.");
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>C++ templates</h1>
          <p className="muted">
            Short, tested snippets for what comes up from 1200 to 2100. Each one compiles with C++17 and was checked on small cases. Know how they work before you lean on them.
          </p>
        </div>
        <div className="seg" role="group" aria-label="Filter templates">
          <button aria-pressed={group === "all"} onClick={() => setGroup("all")}>
            All
          </button>
          {GROUPS.map((g) => (
            <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="snips">
        {list.map((s) => {
          const sh = s.sheet ? sheetById(s.sheet) : null;
          return (
            <section key={s.id} className="panel snip">
              <div className="row-flex" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
                <div style={{ minWidth: 0 }}>
                  <h2>{s.title}</h2>
                  <span className="tiny faint">
                    {s.group}
                  </span>
                </div>
                <button className="btn sm" onClick={() => copy(s)}>
                  <Icon name="copy" size={15} /> Copy
                </button>
              </div>
              <p className="use">{s.use}</p>
              <pre>
                <code>{s.code}</code>
              </pre>
              {sh && (
                <a className="small" style={{ fontWeight: 500, color: "var(--accent)" }} href={href(`sheet/${sh.id}`)}>
                  Practise it: {sh.title} sheet
                </a>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
