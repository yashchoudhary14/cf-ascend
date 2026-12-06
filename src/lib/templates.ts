export interface Snippet {
  id: string;
  title: string;
  group: "Basics" | "Math" | "Data structures" | "Graphs" | "Strings";
  use: string;
  sheet?: string; // topic sheet to practise it on
  code: string;
}

export const SNIPPETS: Snippet[] = [
  {
    id: "starter",
    title: "Starter",
    group: "Basics",
    use: "Fast input and a test-case loop. Start every problem from this.",
    code: `#include <bits/stdc++.h>
using namespace std;
using ll = long long;

void solve() {
    int n;
    cin >> n;
    vector<ll> a(n);
    for (auto &x : a) cin >> x;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t = 1;
    cin >> t;
    while (t--) solve();
}`,
  },
  {
    id: "binsearch",
    title: "Binary search on the answer",
    group: "Basics",
    use: "Smallest x where ok(x) turns true, when ok is false … false, true … true.",
    sheet: "binsearch",
    code: `// ok(hi) must be true
ll lo = 0, hi = 2e18;
while (lo < hi) {
    ll mid = lo + (hi - lo) / 2;
    if (ok(mid)) hi = mid;
    else lo = mid + 1;
}
// lo is the smallest x with ok(x)`,
  },
  {
    id: "compress",
    title: "Coordinate compression",
    group: "Basics",
    use: "Map big values to 0 … k−1 while keeping their order, before a Fenwick tree or an array index.",
    code: `vector<ll> vals(a.begin(), a.end());
sort(vals.begin(), vals.end());
vals.erase(unique(vals.begin(), vals.end()), vals.end());
for (auto &x : a) x = lower_bound(vals.begin(), vals.end(), x) - vals.begin();`,
  },
  {
    id: "modular",
    title: "Modular power, inverse and nCr",
    group: "Math",
    use: "Counting answers \"modulo 1e9+7\". Call initFact() once in main.",
    sheet: "combi",
    code: `const ll MOD = 1'000'000'007;

ll power(ll b, ll e) {
    ll r = 1;
    b %= MOD;
    if (b < 0) b += MOD;
    while (e > 0) {
        if (e & 1) r = r * b % MOD;
        b = b * b % MOD;
        e >>= 1;
    }
    return r;
}
ll inv(ll a) { return power(a, MOD - 2); } // MOD must be prime

const int MAXN = 200'005;
ll fact[MAXN], ifact[MAXN];
void initFact() {
    fact[0] = 1;
    for (int i = 1; i < MAXN; i++) fact[i] = fact[i - 1] * i % MOD;
    ifact[MAXN - 1] = inv(fact[MAXN - 1]);
    for (int i = MAXN - 1; i > 0; i--) ifact[i - 1] = ifact[i] * i % MOD;
}
ll nCr(int n, int r) {
    if (r < 0 || r > n) return 0;
    return fact[n] * ifact[r] % MOD * ifact[n - r] % MOD;
}`,
  },
  {
    id: "sieve",
    title: "Sieve with smallest prime factor",
    group: "Math",
    use: "Factorise any number up to 10^6 in O(log x) after one sieve.",
    sheet: "numtheory",
    code: `const int MAXV = 1'000'001;
int spf[MAXV];

void sieve() {
    for (int i = 2; i < MAXV; i++) {
        if (spf[i]) continue;
        for (int j = i; j < MAXV; j += i)
            if (!spf[j]) spf[j] = i;
    }
}

// {prime, exponent} pairs of x
vector<pair<int, int>> factorize(int x) {
    vector<pair<int, int>> f;
    while (x > 1) {
        int p = spf[x], c = 0;
        while (x % p == 0) x /= p, c++;
        f.push_back({p, c});
    }
    return f;
}`,
  },
  {
    id: "dsu",
    title: "Disjoint set union",
    group: "Data structures",
    use: "Merge groups and ask whether two items are in the same group, almost in O(1).",
    sheet: "dsu",
    code: `struct DSU {
    vector<int> p, sz;
    DSU(int n) : p(n), sz(n, 1) { iota(p.begin(), p.end(), 0); }
    int find(int x) {
        while (x != p[x]) x = p[x] = p[p[x]];
        return x;
    }
    bool unite(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        p[b] = a;
        sz[a] += sz[b];
        return true;
    }
    bool same(int a, int b) { return find(a) == find(b); }
    int size(int x) { return sz[find(x)]; }
};`,
  },
  {
    id: "fenwick",
    title: "Fenwick tree",
    group: "Data structures",
    use: "Point add and prefix sum in O(log n). Counting inversions, order statistics.",
    sheet: "ds",
    code: `struct Fenwick {
    int n;
    vector<ll> t;
    Fenwick(int n) : n(n), t(n + 1, 0) {}
    void add(int i, ll v) { // 0-indexed
        for (i++; i <= n; i += i & -i) t[i] += v;
    }
    ll sum(int i) { // sum of [0, i)
        ll s = 0;
        for (; i > 0; i -= i & -i) s += t[i];
        return s;
    }
    ll sum(int l, int r) { return sum(r) - sum(l); } // [l, r)
};`,
  },
  {
    id: "segtree",
    title: "Segment tree",
    group: "Data structures",
    use: "Point update and range query for any associative operation: min, max, sum, gcd.",
    sheet: "ds",
    code: `template <class T, class F>
struct SegTree {
    int n;
    T id;
    F op;
    vector<T> t;
    SegTree(int n, T id, F op) : n(n), id(id), op(op), t(2 * n, id) {}
    void set(int i, T v) {
        for (t[i += n] = v; i > 1; i >>= 1) t[i >> 1] = op(t[i & ~1], t[i | 1]);
    }
    T query(int l, int r) { // [l, r)
        T resl = id, resr = id;
        for (l += n, r += n; l < r; l >>= 1, r >>= 1) {
            if (l & 1) resl = op(resl, t[l++]);
            if (r & 1) resr = op(t[--r], resr);
        }
        return op(resl, resr);
    }
};

// SegTree st(n, LLONG_MIN, [](ll a, ll b) { return max(a, b); });`,
  },
  {
    id: "sparse",
    title: "Sparse table",
    group: "Data structures",
    use: "Range minimum on a static array in O(1) per query.",
    sheet: "ds",
    code: `struct Sparse {
    vector<vector<int>> t;
    Sparse(const vector<int> &a) {
        int n = a.size(), K = __lg(max(n, 1)) + 1;
        t.assign(K, a);
        for (int k = 1; k < K; k++)
            for (int i = 0; i + (1 << k) <= n; i++)
                t[k][i] = min(t[k - 1][i], t[k - 1][i + (1 << (k - 1))]);
    }
    int query(int l, int r) { // min of [l, r), needs l < r
        int k = __lg(r - l);
        return min(t[k][l], t[k][r - (1 << k)]);
    }
};`,
  },
  {
    id: "bfs",
    title: "BFS distances",
    group: "Graphs",
    use: "Shortest paths when every edge has the same length.",
    sheet: "graphs",
    code: `vector<int> bfs(int src, const vector<vector<int>> &adj) {
    vector<int> d(adj.size(), -1);
    queue<int> q;
    d[src] = 0;
    q.push(src);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u])
            if (d[v] == -1) {
                d[v] = d[u] + 1;
                q.push(v);
            }
    }
    return d;
}`,
  },
  {
    id: "dijkstra",
    title: "Dijkstra",
    group: "Graphs",
    use: "Shortest paths with non-negative edge weights. adj[u] holds {v, w}.",
    sheet: "shortest",
    code: `vector<ll> dijkstra(int src, const vector<vector<pair<int, ll>>> &adj) {
    vector<ll> d(adj.size(), LLONG_MAX);
    priority_queue<pair<ll, int>, vector<pair<ll, int>>, greater<>> pq;
    d[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [du, u] = pq.top();
        pq.pop();
        if (du != d[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (d[u] + w < d[v]) {
                d[v] = d[u] + w;
                pq.push({d[v], v});
            }
        }
    }
    return d;
}`,
  },
  {
    id: "lca",
    title: "LCA with binary lifting",
    group: "Graphs",
    use: "Lowest common ancestor, k-th ancestor and tree distances in O(log n).",
    sheet: "trees",
    code: `struct LCA {
    int n, LOG;
    vector<vector<int>> up;
    vector<int> depth;
    LCA(const vector<vector<int>> &adj, int root = 0) : n(adj.size()), LOG(1), depth(adj.size(), 0) {
        while ((1 << LOG) < n) LOG++;
        up.assign(LOG, vector<int>(n, root));
        // iterative DFS, so deep trees don't overflow the stack
        vector<int> st = {root}, seen(n, 0);
        seen[root] = 1;
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (int v : adj[u])
                if (!seen[v]) {
                    seen[v] = 1;
                    depth[v] = depth[u] + 1;
                    up[0][v] = u;
                    st.push_back(v);
                }
        }
        for (int k = 1; k < LOG; k++)
            for (int v = 0; v < n; v++) up[k][v] = up[k - 1][up[k - 1][v]];
    }
    int lift(int v, int d) { // d-th ancestor of v
        for (int k = 0; k < LOG; k++)
            if (d >> k & 1) v = up[k][v];
        return v;
    }
    int lca(int a, int b) {
        if (depth[a] < depth[b]) swap(a, b);
        a = lift(a, depth[a] - depth[b]);
        if (a == b) return a;
        for (int k = LOG - 1; k >= 0; k--)
            if (up[k][a] != up[k][b]) a = up[k][a], b = up[k][b];
        return up[0][a];
    }
    int dist(int a, int b) { return depth[a] + depth[b] - 2 * depth[lca(a, b)]; }
};`,
  },
  {
    id: "hash",
    title: "String hashing",
    group: "Strings",
    use: "Compare any two substrings in O(1). Modulus 2^61 − 1 with a random base, so anti-hash tests don't break it.",
    sheet: "strings",
    code: `struct Hash {
    static const uint64_t M = (1ULL << 61) - 1;
    static uint64_t mul(uint64_t a, uint64_t b) {
        __uint128_t c = (__uint128_t)a * b;
        uint64_t r = (uint64_t)(c & M) + (uint64_t)(c >> 61);
        return r >= M ? r - M : r;
    }
    vector<uint64_t> h, p;
    Hash(const string &s, uint64_t base) : h(s.size() + 1, 0), p(s.size() + 1, 1) {
        for (size_t i = 0; i < s.size(); i++) {
            h[i + 1] = (mul(h[i], base) + (unsigned char)s[i]) % M;
            p[i + 1] = mul(p[i], base);
        }
    }
    uint64_t get(int l, int r) { // hash of s[l, r)
        uint64_t x = h[r] + M - mul(h[l], p[r - l]);
        return x >= M ? x - M : x;
    }
};

// mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
// uint64_t base = rng() % (Hash::M - 256) + 256;`,
  },
];
