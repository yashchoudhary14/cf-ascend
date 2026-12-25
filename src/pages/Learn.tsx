// The Learn section: a setup guide and short lessons for people new to competitive programming.
import { Code } from "../components/Code";
import { Icon } from "../components/Icon";
import { groups, lessons, type Block } from "../lib/learn";
import { href } from "../lib/router";
import { useStore } from "../lib/store";

const lessonHref = (id: string) => href(`learn/${id}`);

function LessonBlock({ block, copy }: { block: Block; copy: (code: string) => void }) {
  switch (block.kind) {
    case "paragraph":
      return <p>{block.text}</p>;
    case "heading":
      return <h2>{block.text}</h2>;
    case "tip":
      return <aside className="learn-tip">{block.text}</aside>;
    case "list":
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case "links":
      return (
        <div className="unit-res learn-links">
          {block.items.map(([label, url]) =>
            url.startsWith("#") ? (
              <a key={url} href={url}>
                {label}
              </a>
            ) : (
              <a key={url} href={url} target="_blank" rel="noreferrer">
                {label}
                <Icon name="external" size={13} />
              </a>
            )
          )}
        </div>
      );
    case "table":
      return (
        <div className="learn-table">
          <table>
            <thead>
              <tr>
                {block.header.map((cell) => (
                  <th key={cell} scope="col">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "code":
      return (
        <div className="learn-code">
          <div className="learn-code-head">
            <span className="tiny faint">{block.lang}</span>
            <button className="btn sm ghost" onClick={() => copy(block.code)}>
              <Icon name="copy" size={14} /> Copy
            </button>
          </div>
          <pre tabIndex={0}>
            {block.lang.startsWith("C++") ? <Code code={block.code} /> : <code>{block.code}</code>}
          </pre>
        </div>
      );
  }
}

export function Learn({ id }: { id?: string }) {
  const st = useStore();
  const done = (key: string) => st.learned[key] !== undefined;

  if (!id) {
    const finished = lessons.filter((l) => done(l.id)).length;
    const next = lessons.find((l) => !done(l.id));
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Learn</h1>
            <p className="muted">New to competitive programming? Start here. Set up C++, make your first submission, then learn how to practise.</p>
          </div>
          <div className="learn-progress">
            <span className="small faint">
              {finished} of {lessons.length} done
            </span>
            {next && (
              <a className="btn primary" href={lessonHref(next.id)}>
                {finished ? "Continue" : "Start with lesson 1"}
              </a>
            )}
          </div>
        </div>

        {groups.map((group) => {
          const items = lessons.filter((l) => l.group === group);
          return (
            <section key={group} className="sec">
              <div className="sec-head">
                <h2>{group}</h2>
                <span className="small faint">
                  {items.filter((l) => done(l.id)).length} of {items.length} done
                </span>
              </div>
              <ol className="units learn-list">
                {items.map((l) => {
                  const n = lessons.indexOf(l) + 1;
                  const isDone = done(l.id);
                  return (
                    <li key={l.id} className={isDone ? "done" : ""}>
                      <a className="learn-row" href={lessonHref(l.id)}>
                        <span className="unit-n" aria-hidden="true">
                          {isDone ? <Icon name="check" size={14} /> : n}
                        </span>
                        <span className="learn-row-t">
                          <span className="t">{l.title}</span>
                          <span className="small muted">{l.summary}</span>
                        </span>
                        <span className="unit-c">
                          {isDone && <span className="sr-only">Done. </span>}
                          {l.minutes} min
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    );
  }

  const index = lessons.findIndex((l) => l.id === id);
  if (index < 0)
    return (
      <div className="page">
        <div className="empty">
          That lesson doesn't exist.{" "}
          <a className="textlink" href={href("learn")}>
            See all lessons
          </a>
        </div>
      </div>
    );
  const lesson = lessons[index];
  const next = lessons[index + 1];
  const isDone = done(id);
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      st.toast("Copied");
    } catch {
      st.toast("Couldn't copy. Select the code and copy it by hand.");
    }
  };
  const toggle = () =>
    st.set((s) => {
      const learned = { ...s.learned };
      if (learned[id] !== undefined) delete learned[id];
      else learned[id] = Date.now();
      return { learned };
    });

  return (
    <article className="page learn-article">
      <div className="crumbs">
        <a href={href("learn")}>Learn</a>
        <Icon name="chevron" size={14} />
        <span>{lesson.group}</span>
      </div>
      <header className="learn-head">
        <h1>{lesson.title}</h1>
        <p className="muted">{lesson.summary}</p>
        <span className="small faint">
          Lesson {index + 1} of {lessons.length}, {lesson.minutes} min read
        </span>
      </header>
      <div className="learn-body">
        {lesson.body.map((block, i) => (
          <LessonBlock key={i} block={block} copy={copy} />
        ))}
      </div>
      <footer className="learn-foot">
        <button className={`btn lg${isDone ? " is-done" : ""}`} aria-pressed={isDone} onClick={toggle}>
          <Icon name="check" size={15} />
          {isDone ? "Done" : "Mark as done"}
        </button>
        {next ? (
          <a className="btn primary lg" href={lessonHref(next.id)}>
            Next: {next.title}
          </a>
        ) : (
          <a className="btn primary" href={href("roadmap")}>
            Pick a guided path
          </a>
        )}
        <a className="textlink small" href={href("learn")}>
          All lessons
        </a>
      </footer>
    </article>
  );
}
