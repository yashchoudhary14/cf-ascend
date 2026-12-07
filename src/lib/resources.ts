// Free material to learn each topic before (or while) solving its sheet.
export interface Resource {
  title: string;
  url: string;
  kind: "Article" | "Course" | "Practice" | "Book";
}

const ITMO = (lesson: number) => `https://codeforces.com/edu/course/2/lesson/${lesson}`;

export const RESOURCES: Record<string, Resource[]> = {
  // beginner sheets (800 to 1200)
  impl: [
    { title: "Simulation", url: "https://usaco.guide/bronze/simulation", kind: "Article" },
    { title: "Time complexity", url: "https://usaco.guide/bronze/time-comp", kind: "Article" },
  ],
  brute: [
    { title: "Basic complete search", url: "https://usaco.guide/bronze/intro-complete", kind: "Article" },
    { title: "Complete search with recursion", url: "https://usaco.guide/bronze/complete-rec", kind: "Article" },
  ],
  sorting: [
    { title: "Introduction to sorting", url: "https://usaco.guide/bronze/intro-sorting", kind: "Article" },
    { title: "Introduction to sets and maps", url: "https://usaco.guide/bronze/intro-sets", kind: "Article" },
  ],
  greedy0: [
    { title: "Intro to greedy algorithms", url: "https://usaco.guide/bronze/intro-greedy", kind: "Article" },
    { title: "Ad hoc problems: how to find the pattern", url: "https://usaco.guide/bronze/ad-hoc", kind: "Article" },
  ],
  strbasic: [
    { title: "Introduction to std::string", url: "https://www.learncpp.com/cpp-tutorial/introduction-to-stdstring/", kind: "Article" },
    { title: "std::string reference", url: "https://en.cppreference.com/w/cpp/string/basic_string", kind: "Article" },
  ],
  mathbasic: [
    { title: "GCD and Euclid's algorithm", url: "https://cp-algorithms.com/algebra/euclid-algorithm.html", kind: "Article" },
    { title: "Sieve of Eratosthenes", url: "https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html", kind: "Article" },
    { title: "Competitive Programmer's Handbook", url: "https://cses.fi/book/book.pdf", kind: "Book" },
  ],
  greedy: [
    { title: "Intro to greedy algorithms", url: "https://usaco.guide/bronze/intro-greedy", kind: "Article" },
    { title: "Greedy with sorting", url: "https://usaco.guide/silver/greedy-sorting", kind: "Article" },
    { title: "Custom comparators and sorting", url: "https://usaco.guide/silver/sorting-custom", kind: "Article" },
  ],
  constructive: [
    { title: "Ad hoc problems: how to find the pattern", url: "https://usaco.guide/bronze/ad-hoc", kind: "Article" },
    { title: "Competitive Programmer's Handbook", url: "https://cses.fi/book/book.pdf", kind: "Book" },
  ],
  binsearch: [
    { title: "ITMO Academy: Binary search", url: ITMO(6), kind: "Course" },
    { title: "Binary search on the answer", url: "https://usaco.guide/silver/binary-search", kind: "Article" },
    { title: "Binary search (CP-Algorithms)", url: "https://cp-algorithms.com/num_methods/binary_search.html", kind: "Article" },
  ],
  prefix: [
    { title: "Prefix sums", url: "https://usaco.guide/silver/prefix-sums", kind: "Article" },
    { title: "More prefix sums: 2D and difference arrays", url: "https://usaco.guide/silver/more-prefix-sums", kind: "Article" },
  ],
  twoptr: [
    { title: "ITMO Academy: Two pointers", url: ITMO(9), kind: "Course" },
    { title: "Two pointers", url: "https://usaco.guide/silver/two-pointers", kind: "Article" },
  ],
  bits: [
    { title: "Bitwise operators", url: "https://usaco.guide/silver/intro-bitwise", kind: "Article" },
    { title: "Bit manipulation (CP-Algorithms)", url: "https://cp-algorithms.com/algebra/bit-manipulation.html", kind: "Article" },
  ],
  math: [
    { title: "Binary exponentiation", url: "https://cp-algorithms.com/algebra/binary-exp.html", kind: "Article" },
    { title: "Modular arithmetic", url: "https://usaco.guide/gold/modular", kind: "Article" },
  ],
  numtheory: [
    { title: "Divisibility and primes", url: "https://usaco.guide/gold/divisibility", kind: "Article" },
    { title: "Sieve of Eratosthenes", url: "https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html", kind: "Article" },
    { title: "GCD and Euclid's algorithm", url: "https://cp-algorithms.com/algebra/euclid-algorithm.html", kind: "Article" },
    { title: "Modular inverse", url: "https://cp-algorithms.com/algebra/module-inverse.html", kind: "Article" },
  ],
  combi: [
    { title: "Combinatorics", url: "https://usaco.guide/gold/combo", kind: "Article" },
    { title: "Binomial coefficients", url: "https://cp-algorithms.com/combinatorics/binomial-coefficients.html", kind: "Article" },
  ],
  dp: [
    { title: "Intro to dynamic programming", url: "https://usaco.guide/gold/intro-dp", kind: "Article" },
    { title: "AtCoder Educational DP Contest", url: "https://atcoder.jp/contests/dp", kind: "Practice" },
    { title: "CSES problem set: DP section", url: "https://cses.fi/problemset/", kind: "Practice" },
  ],
  graphs: [
    { title: "Graph traversal", url: "https://usaco.guide/silver/graph-traversal", kind: "Article" },
    { title: "Breadth-first search", url: "https://cp-algorithms.com/graph/breadth-first-search.html", kind: "Article" },
    { title: "Depth-first search", url: "https://cp-algorithms.com/graph/depth-first-search.html", kind: "Article" },
    { title: "Functional graphs", url: "https://usaco.guide/silver/func-graphs", kind: "Article" },
  ],
  trees: [
    { title: "Intro to trees", url: "https://usaco.guide/silver/intro-tree", kind: "Article" },
    { title: "DP on trees", url: "https://usaco.guide/gold/dp-trees", kind: "Article" },
    { title: "LCA with binary lifting", url: "https://cp-algorithms.com/graph/lca_binary_lifting.html", kind: "Article" },
  ],
  dsu: [
    { title: "ITMO Academy: Disjoint sets", url: ITMO(7), kind: "Course" },
    { title: "Disjoint set union", url: "https://usaco.guide/gold/dsu", kind: "Article" },
    { title: "DSU (CP-Algorithms)", url: "https://cp-algorithms.com/data_structures/disjoint_set_union.html", kind: "Article" },
  ],
  shortest: [
    { title: "Shortest paths", url: "https://usaco.guide/gold/shortest-paths", kind: "Article" },
    { title: "Dijkstra", url: "https://cp-algorithms.com/graph/dijkstra.html", kind: "Article" },
    { title: "0-1 BFS", url: "https://cp-algorithms.com/graph/01_bfs.html", kind: "Article" },
  ],
  ds: [
    { title: "ITMO Academy: Segment tree, part 1", url: ITMO(4), kind: "Course" },
    { title: "ITMO Academy: Segment tree, part 2", url: ITMO(5), kind: "Course" },
    { title: "Point update, range query", url: "https://usaco.guide/gold/PURS", kind: "Article" },
    { title: "Fenwick tree", url: "https://cp-algorithms.com/data_structures/fenwick.html", kind: "Article" },
  ],
  strings: [
    { title: "String hashing", url: "https://usaco.guide/gold/hashing", kind: "Article" },
    { title: "Prefix function (KMP)", url: "https://cp-algorithms.com/string/prefix-function.html", kind: "Article" },
    { title: "Z-function", url: "https://cp-algorithms.com/string/z-function.html", kind: "Article" },
  ],
  games: [
    { title: "Sprague-Grundy and Nim", url: "https://cp-algorithms.com/game_theory/sprague-grundy-nim.html", kind: "Article" },
    { title: "Games on graphs", url: "https://cp-algorithms.com/game_theory/games_on_graphs.html", kind: "Article" },
  ],
  interactive: [
    { title: "Interactive problems: guide for participants", url: "https://codeforces.com/blog/entry/45307", kind: "Article" },
  ],
};

export const GENERAL_RESOURCES: Resource[] = [
  { title: "Competitive Programmer's Handbook", url: "https://cses.fi/book/book.pdf", kind: "Book" },
  { title: "CSES problem set", url: "https://cses.fi/problemset/", kind: "Practice" },
  { title: "USACO Guide", url: "https://usaco.guide/", kind: "Course" },
  { title: "CP-Algorithms", url: "https://cp-algorithms.com/", kind: "Article" },
];

// Which tag a topic sheet represents, for linking a weak tag to its sheet.
export const TAG_TO_TOPIC: Record<string, string> = {
  greedy: "greedy",
  "constructive algorithms": "constructive",
  "binary search": "binsearch",
  "two pointers": "twoptr",
  bitmasks: "bits",
  math: "math",
  "number theory": "numtheory",
  combinatorics: "combi",
  probabilities: "combi",
  dp: "dp",
  graphs: "graphs",
  "dfs and similar": "graphs",
  trees: "trees",
  dsu: "dsu",
  "shortest paths": "shortest",
  "data structures": "ds",
  strings: "strings",
  hashing: "strings",
  games: "games",
  interactive: "interactive",
};
