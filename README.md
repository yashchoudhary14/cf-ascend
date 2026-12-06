# YC · Codeforces ladder

A free Codeforces practice sheet for climbing from about 1100 to 2100, with live Codeforces sync.

## What's inside

- **Rating ladder**: 30 problems at each rating from 1200 to 2100.
- **Div 2 ladders**: real B, C, D and E problems from recent Div 2 and Div 1 + 2 rounds.
- **18 topic sheets**, each with free resources to learn the topic first.
- **Fresh From Contests**: problems from the last six months, rebuilt every month by a GitHub Action.
- **Codeforces sync**: accepted submissions tick problems off everywhere. Attempted problems are flagged too.
- **Dashboard**: rank progress, streak, activity heatmap, rating graph, and your topic mix compared with recent contests.
- **Practice**: smart picks from all of Codeforces, plus timed mock rounds that detect your accepted submissions.
- **Contests**: upcoming rounds with countdowns and calendar links, and an upsolve list for each round you've done.
- **Revise**: spaced repetition for starred problems, and notes on every problem.
- Editorial and YouTube video-solution links on every problem, spoiler-free mode (hide tags, hide ratings), friends' solves, backup export and import, light and dark themes.

## How problems are chosen

`scripts/build-data.mjs` pulls the full problemset from the Codeforces API and:

1. keeps Div 2/3/4, Educational and Div 1 + 2 rounds (no April Fools, Kotlin Heroes or unrated rounds);
2. scores each problem by its solve-count percentile among problems of the same rating and year, with a boost for recent rounds;
3. fills each rating level greedily so its topic mix matches the last three years of contests at that rating;
4. allows at most one problem per round per level, and steers other sheets away from ladder problems.

The Insights page in the app shows the analysis behind it.

## Develop

```
npm install
npm run dev
npm run data         # rebuild every sheet (changes the ladders)
npm run data:fresh   # refresh only the Fresh sheet and the analysis
```

Progress is stored in the browser's localStorage. Data comes from the public Codeforces API. Not affiliated with Codeforces.
