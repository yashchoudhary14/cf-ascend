// Builds src/data/lists.json: the CSES sections and the interview DSA list the site links to.
//
//   node scripts/build-lists.mjs
//
// Sources: the public CSES problem set page, and the NeetCode 150 list (names and difficulty from LeetCode).
// Behind a proxy, run it with NODE_USE_ENV_PROXY=1.
import { writeFileSync } from "node:fs";

const CSES_SECTIONS = {
  intro: "Introductory Problems",
  sort: "Sorting and Searching",
  dp: "Dynamic Programming",
  graph: "Graph Algorithms",
  range: "Range Queries",
  tree: "Tree Algorithms",
  math: "Mathematics",
  string: "String Algorithms",
};

// Problems LeetCode puts behind a subscription, and the free NeetCode version of each.
const FREE_VERSION = {
  "encode-and-decode-strings": "string-encode-and-decode",
  "walls-and-gates": "islands-and-treasure",
  "meeting-rooms": "meeting-schedule",
  "meeting-rooms-ii": "meeting-schedule-ii",
  "graph-valid-tree": "valid-tree",
  "number-of-connected-components-in-an-undirected-graph": "count-connected-components",
  "alien-dictionary": "foreign-dictionary",
};

const unescape = (s) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

async function get(url, init) {
  const r = await fetch(url, init);
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  return r;
}

const page = await (await get("https://cses.fi/problemset/")).text();
const bySection = new Map();
for (const [, title, list] of page.matchAll(/<h2>(.*?)<\/h2>\s*<ul class="task-list">([\s\S]*?)<\/ul>/g))
  bySection.set(unescape(title), [...list.matchAll(/<a href="\/problemset\/task\/(\d+)\/?">(.*?)<\/a>/g)].map((m) => [m[1], unescape(m[2])]));

const cses = Object.entries(CSES_SECTIONS).map(([id, title]) => {
  const problems = bySection.get(title);
  if (!problems?.length) throw new Error(`CSES section not found: ${title}`);
  return { id, title, problems };
});

const all = await (await get("https://raw.githubusercontent.com/neetcode-gh/leetcode/main/.problemSiteData.json")).json();
const picks = all.filter((p) => p.neetcode150).map((p) => ({ slug: p.link.replace(/\/$/, ""), pattern: p.pattern, video: p.video }));
if (picks.length !== 150) throw new Error(`Expected 150 problems, got ${picks.length}`);

const info = new Map();
for (let i = 0; i < picks.length; i += 50) {
  const part = picks.slice(i, i + 50);
  const query = `{${part.map((p, k) => `q${k}:question(titleSlug:"${p.slug}"){title difficulty isPaidOnly}`).join(" ")}}`;
  const { data } = await (await get("https://leetcode.com/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query }) })).json();
  part.forEach((p, k) => {
    if (!data[`q${k}`]) throw new Error(`LeetCode has no problem called ${p.slug}`);
    info.set(p.slug, data[`q${k}`]);
  });
}

const dsa = {};
for (const p of picks) {
  const q = info.get(p.slug);
  if (q.isPaidOnly && !FREE_VERSION[p.slug]) throw new Error(`${p.slug} needs a free version`);
  (dsa[p.pattern] ??= []).push({ slug: p.slug, n: q.title, d: q.difficulty, v: p.video, ...(q.isPaidOnly ? { free: FREE_VERSION[p.slug] } : {}) });
}

writeFileSync(new URL("../src/data/lists.json", import.meta.url), JSON.stringify({ cses, dsa }));
console.log(cses.map((s) => `${s.title} ${s.problems.length}`).join(", "));
console.log(Object.entries(dsa).map(([k, v]) => `${k} ${v.length}`).join(", "));
