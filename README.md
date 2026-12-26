# YC · CP and DSA trainer

A free trainer for climbing from 800 to 2100 on Codeforces and getting ready for coding interviews: a setup guide and lessons for beginners, ladders, guided paths, live Codeforces sync, a solve timer, mock rounds and C++ templates. Nothing is locked.

## What's inside

- **Learn**: a setup guide (C++ on Windows, macOS or Linux, VS Code, your first submission) and short lessons on contest C++ and how to train.
- **Plan**: 29 weeks from 30 November 2026 to 20 June 2027, with rating targets. Each week lists its CSES tasks, Competitive Programmer's Handbook chapters, ladder problems, contests and DSA. "Do these next" starts with the oldest unfinished problem. Contests tick themselves from your Codeforces and CodeChef history, reading ticks once its week's problems are done, and Codeforces problems 150 or more below your rating drop out.
- **Interview DSA**: the NeetCode 150 without the repeats. 64 problems on patterns contests don't drill, 22 quick checks on patterns the CP sheets cover, and the rest optional. LeetCode's paid problems open in NeetCode's free version.
- **CSES problem set**: eight sections in CSES order.
- **Beginner basics**: real Div 3 and Div 4 A to C problems, and six starter topic sheets (implementation, brute force, sorting, greedy, strings, math) from 800 to 1200.
- **Rating ladder**: 30 problems at each rating from 800 to 2100.
- **Div 2 ladders**: real B, C, D and E problems from recent Div 2 and Div 1 + 2 rounds.
- **18 topic sheets**, each with free resources to learn the topic first.
- **Fresh From Contests**: problems from the last six months, rebuilt every month by a GitHub Action.
- **Codeforces sync**: accepted submissions tick problems off everywhere. Attempted problems are flagged too.
- **Dashboard**: rank progress, streak, activity heatmap, rating graph, and your topic mix compared with recent contests.
- **Practice**: smart picks from all of Codeforces, plus timed mock rounds that detect your accepted submissions.
- **Contests**: upcoming rounds with countdowns and calendar links, and an upsolve list for each round you've done.
- **Revise**: an upsolve queue of problems you tried and didn't get, spaced repetition for starred problems, and notes on every problem.
- **Quick search**: Ctrl K (or ⌘K) finds any page, sheet or problem.
- **Trainer**: problem of the day, a daily goal, a solve timer that stops itself when Codeforces sees your accept, "how did it feel" ratings, a performance rating for each mock round, and an estimate of when you'll hit your target rating.
- **Roadmap** from 800 to 2100 with mastery per sheet, and 26 badges.
- **Guided paths**: each roadmap stage as one ordered run of problems in short units (a topic, mixed practice, a real-round checkpoint), served one problem at a time.
- **C++ templates**: 13 short, tested snippets (DSU, Fenwick, segment tree, Dijkstra, LCA, hashing and more).
- **Sign-in and cloud sync** (optional): Google or email sign-in keeps progress in step across devices.
- **CodeChef**: add a handle in Settings to bring in your rating and rated contests.
- **Share with your coach**: copy a text summary of your progress, or keep a read-only link to it up to date.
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
npm run data:lists   # refresh the CSES sections and the DSA list
```

Progress is stored in the browser's localStorage, and in Firestore too when sign-in is on. The plan's weeks are in `src/lib/plan.ts` and the DSA split is in `src/lib/dsa.ts`. CSES and LeetCode have no API the site can sync from, so those problems are ticked by hand. CodeChef has no public API either, so its profile is read through a community service, [codechef-api.vercel.app](https://github.com/deepaksuthar40128/Codechef-API); if that is down, the last copy is kept and contests can be ticked by hand. Data comes from the public Codeforces API, CSES and the NeetCode 150 list. Not affiliated with any of them.

## Turn on sign-in and sync

The app works without this. To let people sign in and keep their progress across devices, connect a free Firebase project (the Spark plan is enough):

1. Go to [console.firebase.google.com](https://console.firebase.google.com), create a project, and add a **Web app** (no hosting needed).
2. **Build > Authentication > Get started**, then under **Sign-in method** enable **Google** and **Email/Password**.
3. In **Authentication > Settings > Authorized domains**, add the domain the site is served from (for GitHub Pages, `<your-username>.github.io`). `localhost` is there already.
4. **Build > Firestore Database > Create database** (production mode, any region). Open its **Rules** tab, paste in [`firestore.rules`](firestore.rules) from this repo, and publish.
5. In **Project settings > General > Your apps**, copy the web app's config object into [`src/firebase-config.ts`](src/firebase-config.ts) in place of `null`, then commit and push.

The config isn't secret: Firebase web configs are meant to be public. The rules are what keep each person's progress private.

When `firestore.rules` changes, publish it again in the console: a push to GitHub doesn't do that. The live coach link needs the `shared` rules.

Each person's progress is one Firestore document (`users/{uid}`). Codeforces data isn't stored: each device re-fetches it from the handle. A live coach link adds one document at `shared/{random id}`, which anyone with the address can read and only its owner can change; switching the link off deletes it.
