import type { ReactNode } from "react";
import { PROBLEMS } from "../lib/data";
import { href } from "../lib/router";
import { useStore } from "../lib/store";
import { Marks, rk, sheetName } from "./ui";

export const SLOTS = 50; // the longest sheet; every row uses the same grid so one mark is one problem everywhere

/** One line of an index: name, rating range, a mark per problem, and the count. */
export function IndexRow({ to, title, sub, ids, slots = SLOTS, lead, isDone }: { to: string; title: string; sub?: ReactNode; ids: string[]; slots?: number; lead?: number; isDone?: (id: string) => boolean }) {
  const st = useStore();
  const done = ids.filter((id) => (isDone ? isDone(id) : st.status(id) === "solved")).length;
  return (
    <a className={`irow ${lead ? "lead" : ""}`} href={href(to)} style={lead ? rk(lead) : undefined}>
      <span className="irow-t">{title}</span>
      {sub !== undefined && <span className="irow-s">{sub}</span>}
      <Marks ids={ids} slots={slots} isDone={isDone} />
      <span className={`irow-n ${done === ids.length ? "done" : ""}`}>
        {done}
        <span className="of">/{ids.length}</span>
      </span>
    </a>
  );
}

const range = (ids: string[]) => {
  const rs = ids.map((id) => PROBLEMS[id].r);
  const lo = Math.min(...rs), hi = Math.max(...rs);
  return lo === hi ? `${lo}` : `${lo} to ${hi}`;
};

export function SheetRow({ sheet, title }: { sheet: { id: string; title: string; problems: string[] }; title?: string }) {
  return <IndexRow to={`sheet/${sheet.id}`} title={title ?? (/^r\d/.test(sheet.id) ? `${sheet.title} ladder` : sheetName(sheet))} sub={range(sheet.problems)} ids={sheet.problems} />;
}
