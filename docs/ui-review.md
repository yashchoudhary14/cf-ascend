# UI review: December 2026

A review of the YC trainer with the claude.ai design plugins, and what was done about each finding.

## How it was reviewed

- **Pages:** `#/`, `#/sheets`, `#/sheet/r1400`, `#/practice`, `#/revise`, `#/roadmap`, `#/contests`, `#/insights`, `#/templates`, `#/settings`, synced with the public handle `tourist`.
- **Views:** dark and light, at 1280px and 375px, rendered in a browser (Vite dev server on port 5180).
- **Checks:** screenshots, plus a script run on every page × theme × width that measures the contrast of every text node against its real composited background. The same script lists controls under 24px, unlabelled controls, `h1` count and horizontal overflow. A keyboard-only pass on the sheet page.
- **Not done:** testing with a real screen reader (NVDA, VoiceOver). The accessibility tree and labels were checked, but no screen reader was run.

### Plugins and skills used

| Plugin | Skill | Used for |
|---|---|---|
| UI Design Review (UXKIN) | `ui-review` | Main review: hierarchy, layout, mobile, states, touch |
| UI Design Review (UXKIN) | `ui-polish` | Fix pass and the rendered re-check (keyboard, both themes, both widths) |
| UI Design Review (UXKIN) | `ui-compare` | Dashboard and settings checked against common conventions |
| Design (Anthropic) | `accessibility-review` | WCAG 2.1 AA audit (contrast, targets, focus, structure) |
| Design (Anthropic) | `design-critique` | First impression, hierarchy, whitespace |
| Design (Anthropic) | `ux-copy` | Labels, links, loading and empty states |
| Design (Anthropic) | `design-system` | Token use, consistency, naming |

The UXKIN MCP server (its library of real product screens) needs to be authorised in `/mcp` before it can be used. It wasn't authorised, so `ui-compare` compared with well-known web conventions and opened no real product examples.

### Result

| | Before | After |
|---|---|---|
| Text below WCAG AA contrast, dark, 1280px | 9 to 89 elements per page | 0 on all 10 pages |
| Text below WCAG AA contrast, light, 1280px | 46 on Home (other pages not counted) | 0 on all 10 pages |
| Same, both themes at 375px | not counted | 0 on all 10 pages |
| Controls under 24px (buttons, inputs, toggles) | status circle, toggles, chips | none |
| Pages without an `h1` | Home once synced | none |
| Sideways scroll at 375px | Insights (834px wide) | none |

`npx tsc --noEmit` and `npm run build` both pass.

## Findings

**Severity:** must = breaks accessibility or a main task; should = looks broken, inconsistent or unfinished; nice = polish.

### Accessibility

| # | Finding | Where | Raised by | Severity | Status |
|---|---|---|---|---|---|
| 1 | Secondary text `--text-3` (#70717b) was 3.5–3.8:1 on every dark surface. It carries every timestamp, count and caption. | all pages, dark | accessibility-review, ui-review | must | **Fixed.** Now #8a8b95: 5.0:1 on panels, 4.6:1 on hover rows. |
| 2 | Light `--text-3` (#85868e) was 3.3–3.6:1. | all pages, light | accessibility-review | must | **Fixed.** Now #6b6c74 (4.7–5.2:1). `--text-2` went to #4f5058 to keep three clear text levels. |
| 3 | Rank colours used as text fell below 4.5:1. Light: master 3.7, pupil and `--ok` 4.1, specialist 4.2, newbie 4.2, IM 4.4, attempt 4.0. Dark: IGM and LGM 4.2, expert 4.46 on tinted glyphs. | rating chips, staircase labels, glyphs, hero rank | accessibility-review | must | **Fixed.** Same hues, adjusted lightness; all now ≥ 4.6:1 on every surface. |
| 4 | Dimming by opacity pushed text under 4.5:1: finished Roadmap stages (0.7), solved rows in contest upsolve lists (0.6). | Roadmap, Contests | accessibility-review | must | **Fixed.** These rows now step back by colour (`--text-3` / `--text-2`) instead of opacity. |
| 5 | White check on the green solved circle was 2.5:1 in dark (WCAG 1.4.11 asks 3:1). | every problem list | accessibility-review | must | **Fixed.** New token `--on-ok`: dark ink in dark (7.2:1), white in light (5.1:1). |
| 6 | Mobile tab-bar badge was white on red at 3.2:1. Red is also outside the two meaning colours. | tab bar, 375px | accessibility-review, design-system | must | **Fixed.** Neutral ink badge (15:1), same as the ink primary. |
| 7 | The mark-solved circle, the main action in every list, was a 20×20 target. | sheet, revise, practice lists | accessibility-review, ui-review | must | **Fixed.** The circle still looks 20px; its tap area is now 40px. |
| 8 | Settings toggles were 34×20 targets. | Settings | accessibility-review | must | **Fixed.** Tap area is now 46×44. |
| 9 | Small targets: filter chips 22px, "Show topics" 19px, panel links ("More picks", "All") 20px, topic links in charts 16px. | sheet, practice, home, insights | accessibility-review, ui-review | should | **Fixed.** Chips 26px; links get padding that adds to the tap area without moving the layout. |
| 10 | Home had no `h1` once synced, so the page outline started at `h2`. | Home | accessibility-review | must | **Fixed.** Added a visually hidden "Home" `h1`. |
| 11 | Input focus swapped the outline for an 8% tint, which is barely visible. | all inputs | accessibility-review | must | **Fixed.** Focused inputs now get a `--text-2` border plus a 16% ring. |
| 12 | Light theme, toggle off: a white thumb on a near-white track (1.2:1), so the control had no visible shape. | Settings, light | accessibility-review | must | **Fixed.** In light, the off track is drawn at 3:1. |
| 13 | No skip link: keyboard users tab through 13 rail stops before reaching page content. | all pages | ui-polish (keyboard pass) | should | **Fixed.** "Skip to content" appears on the first Tab and moves focus into `main`. It's a button, because the URL hash is the router. |
| 14 | The tags toggle changed its label ("Tags hidden" / "Tags shown") while also using `aria-pressed`, so a screen reader announced "Tags hidden, not pressed". | sheet toolbar | ux-copy, accessibility-review | should | **Fixed.** The label is always "Show tags"; the pressed state says whether they're on. Tags are still hidden by default. |
| 15 | The count inside the selected status filter was 4.2:1. | sheet toolbar | accessibility-review | nice | **Fixed.** |

### Layout and mobile

| # | Finding | Where | Raised by | Severity | Status |
|---|---|---|---|---|---|
| 16 | Contests at 375px: the name was squeezed into a ~60px column, so long names broke one word per line. | Contests | ui-review | must | **Fixed.** On phones the name has its own line, with Calendar, Register and the countdown under it. |
| 17 | Insights at 375px: the page scrolled sideways (834px wide) because ~28 rating buckets in the "Ratings you've solved" chart wouldn't shrink. | Insights | ui-review | must | **Fixed.** Buckets shrink. On phones only every 400 gets a label and the counts above the bars are hidden. |
| 18 | Home "Next up" at 375px: name and reason were squeezed to ~130px, and the reason ran to 5 lines. | Home | ui-review, design-critique | should | **Fixed.** The name uses the full row (208px); the rating and reason share the line under it, clamped to 2 lines. |
| 19 | The keyboard-shortcuts button was still shown on touch layouts, but its panel is hidden below 860px, so tapping it did nothing. | sheet toolbar, mobile | ui-review (dead ends) | should | **Fixed.** Hidden below 860px. |
| 20 | The 120px progress ring crowded the sheet title and tip at 375px, pushing "Time it" to its own row. | sheet header | design-critique | should | **Fixed.** 84px on phones. |
| 21 | The sheet toolbar mixed control heights of 30, 34, 36 and 40px. | sheet toolbar | design-system, ui-polish | should | **Fixed.** Inputs, selects, buttons and the status filter are all 34px (the `.btn` height). |
| 22 | Light theme: the active nav item was `--surface-2` on `--bg`, a 1% difference, so the current page didn't read. | rail, light | design-critique, ui-review | should | **Fixed.** The light nav uses `--surface-3` for hover and the current page. |
| 23 | Light theme: select chevrons disappeared because `.input`'s light rule used the `background` shorthand. | every select, light | ui-review | should | **Fixed.** Now `background-color`. |
| 24 | Settings sat on a different left edge from every other page (a narrower page, centred). | Settings | design-system | should | **Fixed.** Same page frame as other pages, with its content capped at 820px. |
| 25 | Activity panel: the heatmap filled half the panel, leaving 174px blank beside Upcoming contests. | Home | design-critique | should | **Fixed.** The four totals moved into a stat row at the top; contest names are single-line with the full name on hover; Home lists 3 contests. The gap is now 44px, between the totals and the grid. |
| 26 | The "Fresh from contests" glyph was centred against a 4-line title, out of line with the cards next to it. | Home, Sheets | ui-polish | nice | **Fixed.** Glyphs align to the top. |
| 27 | Four Div 2 sheets in a 3-column grid left one card alone on a row. | Sheets | ui-polish | nice | **Fixed.** 4 columns on desktop. |
| 28 | Practice: the "Skip solved" checkbox row was 44px tall and sat above the inputs' line. | Practice | ui-polish | nice | **Fixed.** 34px, on the same line. |
| 29 | A solved mock-round problem used the teal accent, while everywhere else accepted is `--ok` green. | Practice | design-system | should | **Fixed.** |
| 30 | Reset progress sat between Export and Import. Most settings pages keep destructive actions apart. | Settings | ui-compare | nice | **Fixed.** Pushed to the end of the row. |

### Copy

| # | Finding | Where | Raised by | Severity | Status |
|---|---|---|---|---|---|
| 31 | Section headings were Title Case ("Rating Ladder", "Topic Sheets") while every other heading is sentence case. | Sheets, sheet breadcrumb | ux-copy, design-system | should | **Fixed** in the UI (`sectionTitle()` in `ui.tsx`). The data files are untouched. |
| 32 | "34/56%" reads as a fraction (34 of 56). | Home and Insights topic bars | ux-copy | should | **Fixed.** Now "34% vs 56%". |
| 33 | The panel link "All" didn't say all of what. | Home, Upcoming contests | ux-copy | nice | **Fixed.** "All contests". |
| 34 | "Free forever. No locks." "No locks" is jargon. | rail footer | ux-copy | nice | **Fixed.** "Free forever. Every sheet open." (matches the Sheets page). |
| 35 | The mock round Start buttons were disabled while the problemset loaded, with no reason shown. | Practice | ui-review (states), ux-copy | should | **Fixed.** The note under the presets says it's loading. |
| 36 | The sort select was labelled just "Sort". | sheet toolbar | accessibility-review | nice | **Fixed.** "Sort problems". |

### Skipped, with reasons

| # | Finding | Raised by | Why it was skipped |
|---|---|---|---|
| 37 | Hairline borders (`--line-2`) are 1.3–1.5:1 against surfaces. WCAG 1.4.11 asks 3:1 for a boundary that is needed to identify a control. | accessibility-review | Hairline borders are a fixed part of this design system. Every input has a label or placeholder, inputs sit on a different fill from the panel, and focus is now strong. If strict 1.4.11 matters, raise only input borders. |
| 38 | The green dot on "Live now" and on countdowns under a day uses `--ok` for something other than accepted. | design-system | Green for live is a near-universal convention, and the dot always has text beside it. |
| 39 | Topic deltas on Insights are green and red. | design-system | The +/- sign carries the meaning; colour only backs it up. |
| 40 | Reset progress uses `window.confirm` with OK and Cancel, where `ux-copy` wants buttons named for the action. | ux-copy | Needs a custom dialog. The message already names the consequence ("can't be undone"). A good follow-up. |
| 41 | Problem-name links in rows are 17px tall. | accessibility-review | Text links are exempt from the target-size rule (2.5.8), and the names are spaced away from other targets. |
| 42 | Pages use many inline `style={{}}` values instead of classes or tokens. | design-system | A broad refactor with no visible change. Out of scope here. |
| 43 | Four ink primaries in Practice (three "Start round", one "Pick 6 problems"). | design-critique | Each card is a separate choice of equal weight. Demoting some would suggest a default that doesn't exist. |
| 44 | At 375px the status filter scrolls sideways and "Saved" starts half off-screen. | ui-review | It's a deliberate scroll container and every option can be reached. |
| 45 | On a phone, the hero and staircase fill the first screen, so the day's first action (problem of the day, Next up) starts below the fold. Progress dashboards usually show the next action in the first screen. | ui-compare | The staircase hero is a required design element. One option is a shorter staircase on phones. Left for the owner to decide. |
| 46 | Upcoming contests include unrated and Kotlin rounds. | ui-review | That's how contests are filtered, not a UI issue. |

## Files changed

- `src/styles.css`: tokens (contrast, `--on-ok`), focus, control heights, tap areas, light-theme fixes, mobile layouts, stat row, skip link.
- `src/App.tsx`: skip link, focusable `main`, rail copy.
- `src/components/ui.tsx`: `sectionTitle()`.
- `src/components/charts.tsx`: heatmap stat row, topic-bar value copy.
- `src/pages/*.tsx`: Dashboard, Contests, Insights, Practice, Settings, SheetView, Sheets. Class hooks for the fixes above, copy, the hidden `h1`, the loading note.

Unchanged by design: problem data (`src/data/*`, `scripts/build-data.mjs`), the `ascend:v1` storage key, `firebase-config.ts` (still `null`), tags hidden by default, and the ladders.
