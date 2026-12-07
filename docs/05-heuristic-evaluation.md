# 5. Heuristic evaluation

- **Heuristics:** Nielsen's 10 usability heuristics (H1–H10), plus WCAG 2.2 AA for accessibility issues.
- **Severity scale (Nielsen):** 0 not a problem · 1 cosmetic · 2 minor · 3 major · 4 catastrophe.
- **Evaluators:** an expert review done with an AI assistant ([09](09-ai-usage.md)), backed by automated tests and audits. **Team action:** 3–5 team members evaluate the companion independently with the [rating sheet](#evaluator-rating-sheet), then merge the results, as Nielsen recommends.

## Round 0: our previous prototype (SomaTrack website)

We started by evaluating our earlier student-ergonomics prototype, a one-page audit website, on desktop and a 390 px phone, in English and Arabic. Its problems became design requirements for the companion.

| # | Heuristic | Issue in the previous prototype | Sev. | Requirement for the companion |
|---|---|---|:-:|---|
| 1 | H1 Visibility of system status | A 3-step flow with no indication of progress | 3 | Step indicator with `aria-current="step"` (desk check), progress bars (check-in, scan) |
| 2 | H1 | On phones every navigation link was hidden, with no menu | 4 | Mobile menu with `aria-expanded`; app tab bar |
| 3 | H2 Match with the real world | Jargon ("deterministic analysis… ergonomic baseline models") | 2 | Plain wording in three languages; fixes say *what to do* |
| 4 | H3 User control and freedom | **Back** erased everything the user had typed | 3 | Back keeps answers in every flow; restart only on request |
| 5 | H4 Consistency and standards | A chevron suggested rows were clickable but they were not | 2 | Only interactive elements look interactive |
| 6 | H4 | The language button cycled through languages without showing them | 2 | Native language selector naming each language in its own script |
| 7 | H5 Error prevention | Nothing prevented losing work | 2 | Review before report; confirm before deleting data |
| 8 | H6 Recognition rather than recall | Help hidden in hover-only tooltips | 3 | No hover-only content; help is visible text and a Help page |
| 9 | H6 | No guidance on what to enter | 2 | Every question offers visible choices |
| 10 | H7 Flexibility and efficiency | Typing was the only input | 2 | Camera *or* questions; quick or full check-in; voice; shortcuts |
| 11 | H8 Minimalist design | Scrollbar hidden globally | 2 | Native scrolling |
| 12 | H9 Error recovery | Errors not announced to screen readers | 3 | `role="alert"` errors; camera errors explain the way out |
| 13 | H10 Help and documentation | No help or FAQ | 3 | Help and FAQ page, onboarding, assistant |
| 14 | WCAG 1.4.3 | Text and buttons at 2.2–3.6:1 contrast | 3 | All text ≥ 4.5:1, measured by script |
| 15 | WCAG 1.3.1 / 4.1.2 | 16 form fields with no programmatic label | 4 | Every control labelled; fieldsets and legends for choices |
| 16 | WCAG 1.1.1 | Meaningless alt text; icon names read aloud | 2 | Decorative icons `aria-hidden`; real alternatives for images |
| 17 | WCAG 2.4.1 / 2.4.7 | No skip link, weak focus | 3 | Skip link, 3 px focus outline, focus moved on step change |
| 18 | WCAG 1.4.1 | Severity shown mostly by colour | 2 | Icon + word + colour |
| 19 | Inclusive design | No text size, contrast or motion settings | 2 | Accessibility panel (Alt+A) and app settings |
| 20 | WCAG 4.1.2 | Icon-only buttons with no name | 3 | Every icon button has an accessible name |

axe-core found **78 failing elements on 5 pages** of the previous prototype ([raw results](assets/audits/baseline-somatrack-v1.json)).

## Round 1: companion v1 (this repository)

Each issue below was found while building and evaluating the companion, then fixed. Sources: expert review (R), automated end-to-end tests (T), unit tests (U), axe-core or contrast script (A), visual review of screenshots (V).

| # | Heuristic / criterion | Issue found | Found by | Sev. | Fix |
|---|---|---|:-:|:-:|---|
| 1 | WCAG 4.1.3, H8 | The live camera status was rewritten every frame inside an `aria-live` region, so screen readers would talk non-stop | R | 3 | Status written only when the message changes; changing score moved to an `aria-hidden` badge |
| 2 | WCAG 2.4.3 | The desk check moved focus to its first step on page load, so the first Tab skipped the skip link | R, T | 3 | Focus moves only when the user changes step |
| 3 | WCAG 1.4.10 Reflow | At 150% text the app scrolled sideways on 5 screens: badge grid, focus timer, settings fieldsets, body-map legend, assistant composer and chips | T | 3 | Auto-fill grids, fluid timer, `min-inline-size: 0` on fieldsets, wrapping legend and chips |
| 4 | H2, H7 | French "Comment…" and Arabic "كيف…" questions about the desk got the *score* answer (generic words were keywords) | U | 2 | Generic words removed from intents; tests in three languages |
| 5 | H10, personalisation | With a weak desk report, all tips came from the desk check and hid school-level and habit tips | T, U | 2 | Round-robin selection with a cap per source |
| 6 | WCAG 1.4.11 | Language selector and text-field borders at 1.5:1 | A | 2 | Borders use the secondary text colour (≥ 3:1) |
| 7 | H4 | One translation key used for two different buttons ("Reset" timer and "Clear my habit history") | R | 2 | Separate keys; an i18n checker now runs in CI |
| 8 | H8 | Header crowded (logo, 7 links, language, panel) at 1280 px | V | 1 | Two-line brand name, shorter labels, menu below 1152 px |
| 9 | H8 | Home card text ran together ("Today's habitsOpen my habits") | V | 1 | Block layout for the card text |
| 10 | H2 | Routine durations shown as "1.2 min" | V | 1 | Seconds below 90 s ("70 s"), minutes above |
| 11 | H1, H8 | The "Waiting for the camera…" placeholder (and empty status banners) stayed on top of the live video, because CSS `display` rules overrode the `hidden` attribute | V | 2 | Global `[hidden] { display: none !important }` in both style sheets |

**Automated confirmation (axe-core 4.10, WCAG 2.2 A/AA rules):** **0 failing elements** on 17 website pages and states (including the accessibility panel, live scan, checklist, report, stretch player, Arabic, dark mode, high contrast and the mobile menu) and on 20 app screens and states ([website](assets/audits/axe-website.json), [app](assets/audits/axe-app.json)).

![axe audit](assets/charts/axe-audit.png)

> Automated tools find only part of the problems. The manual checks (keyboard, screen reader, zoom, colour filters) are in [07](07-accessibility.md), and real users come in [06](06-usability-testing.md).

## How each heuristic is applied

| Heuristic | Website | App |
|---|---|---|
| H1 Visibility of system status | Step indicator; scan progress bar; live AR overlay and measurements; timer ring | Question progress; timer ring and countdown; "Stretch 2 of 6"; announced screen changes |
| H2 Match with the real world | "About an arm's length", "stack books under your laptop", annotated illustration | Everyday questions, body map, stretch animations |
| H3 User control and freedom | Back keeps answers; correct any camera result; pause and skip stretches; delete all data | Back on every question; skip onboarding; pause and reset timers; untick habits |
| H4 Consistency and standards | Same header, footer and panel on every page | Same statuses, colours, stretches and tips as the website; platform tab bar |
| H5 Error prevention | Camera results pre-selected but editable; confirm before clearing data | Bounded steppers; confirm before deleting data |
| H6 Recognition rather than recall | All answers are visible choices; tips show their reason | Previous answers pre-selected; habit list always visible |
| H7 Flexibility and efficiency | Camera or questions; Alt+A; routines or single stretches | Quick or full check-in; deep links from Home; voice guidance; auto-ticked habits |
| H8 Aesthetic and minimalist design | One task per step; top 5 fixes first, details after | One question per screen; one tip on Home; three in Habits |
| H9 Help users recover from errors | Camera errors explain the way out ("use the checklist instead"); `role="alert"` | "Camera unavailable… use the Phone angle mode"; offline guide mode |
| H10 Help and documentation | Help and FAQ, keyboard shortcuts, accessibility statement | Onboarding, tips, "Ask Ergo" assistant |

## Evaluator rating sheet

Copy for each evaluator. Evaluate on your own, then merge.

| # | Page / screen | Heuristic (H1–H10) | Problem description | Severity 0–4 | Suggested fix |
|---|---|---|---|:-:|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
