import { useEffect, useState } from "react";
import { Code } from "../components/Code";
import { Icon } from "../components/Icon";
import { sheetName } from "../components/ui";
import { sheetById } from "../lib/data";
import { href } from "../lib/router";
import { useStore } from "../lib/store";
import { SNIPPETS, type Snippet } from "../lib/templates";

const GROUPS: Snippet["group"][] = ["Basics", "Math", "Data structures", "Graphs", "Strings"];
const ORDERED = GROUPS.flatMap((g) => SNIPPETS.filter((s) => s.group === g));

export function Templates({ id }: { id?: string }) {
  const st = useStore();
  const [here, setHere] = useState(ORDERED[0].id);

  const jump = (to: string, smooth = true) => document.getElementById(`t-${to}`)?.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
  // #/templates/<id> opens at that template (after the router has scrolled to the top)
  useEffect(() => {
    if (!id) return;
    const t = setTimeout(() => jump(id, false), 0);
    return () => clearTimeout(t);
  }, [id]);

  // the index follows the scroll
  useEffect(() => {
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          const k = e.target.id.slice(2);
          if (e.isIntersecting) seen.add(k);
          else seen.delete(k);
        }
        const first = ORDERED.find((s) => seen.has(s.id));
        if (first) setHere(first.id);
      },
      { rootMargin: "-10% 0px -55% 0px" }
    );
    document.querySelectorAll(".snip").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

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
          <h1>Templates</h1>
          <p className="muted">Short C++17 snippets for what comes up from 1200 to 2100, each compiled and checked on small cases. Know how they work before you lean on them.</p>
        </div>
      </div>

      <div className="with-index">
        <nav className="side-index" aria-label="Templates">
          {GROUPS.map((g) => (
            <div key={g}>
              <h2>{g}</h2>
              {ORDERED.filter((s) => s.group === g).map((s) => (
                <button key={s.id} aria-current={here === s.id ? "true" : undefined} onClick={() => jump(s.id)}>
                  {s.title}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="snips">
          {ORDERED.map((s) => {
            const sh = s.sheet ? sheetById(s.sheet) : null;
            return (
              <section key={s.id} className="snip" id={`t-${s.id}`}>
                <div className="snip-head">
                  <div>
                    <h3>{s.title}</h3>
                    <p className="small muted">{s.use}</p>
                  </div>
                  <button className="btn" onClick={() => copy(s)} aria-label={`Copy ${s.title}`}>
                    <Icon name="copy" size={15} /> Copy
                  </button>
                </div>
                <pre tabIndex={0}>
                  <Code code={s.code} />
                </pre>
                {sh && (
                  <a className="textlink" href={href(`sheet/${sh.id}`)}>
                    Practise it in {sheetName(sh)}
                  </a>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
