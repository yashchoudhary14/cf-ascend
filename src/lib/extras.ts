// Problems that live outside Codeforces: CSES tasks and LeetCode questions.
// Their ids carry a prefix ("cses:1068", "lc:two-sum"), so they share the store's solves, stars, notes and
// timings with Codeforces problems and can never clash with one. Neither site has an API this app can sync
// from, so they are ticked by hand.
import raw from "../data/lists.json";

export type Level = "Easy" | "Medium" | "Hard";
export interface Extra {
  id: string;
  n: string;
  url: string;
  where: string; // the line under the name
  level?: Level;
  editorial: string;
  video: string;
}
interface Lists {
  cses: { id: string; title: string; problems: [string, string][] }[];
  dsa: Record<string, { slug: string; n: string; d: Level; v?: string; free?: string }[]>;
}
const LISTS = raw as unknown as Lists;

export const EXTRAS: Record<string, Extra> = {};
const youtube = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

export interface CsesSection {
  id: string;
  title: string;
  problems: string[]; // in the order CSES lists them
}
export const CSES: CsesSection[] = LISTS.cses.map((s) => ({
  id: s.id,
  title: s.title,
  problems: s.problems.map(([task, n], k) => {
    const id = `cses:${task}`;
    EXTRAS[id] = {
      id,
      n,
      url: `https://cses.fi/problemset/task/${task}`,
      where: `CSES · ${s.title} ${k + 1}`,
      editorial: `https://www.google.com/search?q=${encodeURIComponent(`CSES "${n}" solution explained`)}`,
      video: youtube(`CSES ${n} solution`),
    };
    return id;
  }),
}));
export const csesById = (id: string) => CSES.find((s) => s.id === id);

/** LeetCode problems by pattern, in list order. */
export const LEETCODE: Record<string, string[]> = {};
for (const [pattern, list] of Object.entries(LISTS.dsa))
  LEETCODE[pattern] = list.map((p) => {
    const id = `lc:${p.slug}`;
    EXTRAS[id] = {
      id,
      n: p.n,
      // a few are locked behind LeetCode's subscription: open the free NeetCode version instead
      url: p.free ? `https://neetcode.io/problems/${p.free}` : `https://leetcode.com/problems/${p.slug}/`,
      where: `${p.free ? "NeetCode, free version" : "LeetCode"} · ${pattern}`,
      level: p.d,
      editorial: `https://neetcode.io/solutions/${p.slug}`,
      video: p.v ? `https://www.youtube.com/watch?v=${p.v}` : youtube(`leetcode ${p.n} solution`),
    };
    return id;
  });
