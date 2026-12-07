# 6. Usability testing

> **Status:** the protocol, tasks, questionnaires, data templates and analysis script are ready. The sessions themselves must be run by the team with real participants. Section 6.6 stays empty until you fill [`testing/data/`](testing/data/) and run the analysis script. **Do not present results you did not collect.**

## 6.1 Goals

1. Can **novices** check their desk setup on the website and use the app daily without help?
2. Do **experts** trust the camera measurements, and can they correct them?
3. Can **school students** understand the wording and the tips?
4. Can participants who use **assistive settings** (screen reader, keyboard only, zoom, colour filters) complete the core tasks?
5. How satisfied are users overall (SUS), and where do they hesitate or make errors?

## 6.2 Participants

| Group | Target n | Recruiting criterion |
|---|:-:|---|
| Novice | 3–5 | University students with no ergonomics knowledge |
| Expert | 2–3 | Health, sports-science or HCI students, or power users |
| School student | 1–2 | Middle or high school student (with a parent's consent if under 18) |
| Assistive technology | 2–3 | Uses a screen reader, keyboard only, magnification, or has a colour-vision deficiency. If you cannot recruit, simulate with a team member using NVDA or TalkBack **and say so** |

Five participants per round find most usability problems (Nielsen & Landauer). Plan **two rounds**: round 1 → fix → round 2.

## 6.3 Method

- **Type:** moderated, task-based testing with think-aloud, in person (the camera tasks need a real setup). 35–40 minutes per participant.
- **Setup:** the website on the participant's own laptop if possible (their real desk), the app on their own phone. Use the app's `?demo=1` link only for the habits-history task.
- **Roles:** facilitator (reads the script, stays neutral), note-taker (observation sheet, times tasks), optional recorder.
- **Ethics:** informed consent ([consent-form.md](testing/consent-form.md)), anonymous IDs (P1, P2…), recordings deleted after analysis. The camera features record nothing.
- **Materials:** [facilitator script](testing/facilitator-script.md), [observation sheet](testing/observation-sheet.md), [SUS questionnaire](testing/sus-questionnaire.md).

## 6.4 Tasks

| ID | Product | Task given to the participant | Success criterion |
|---|---|---|---|
| W1 | Website | "Find out what this companion does and whether it is a medical tool." | Mentions "not a medical device" (home, Help or report) |
| W2 | Website | "Check your desk setup. Use the camera if you can." | Reaches the report |
| W3 | Website | "Suppose the camera got your screen distance wrong. Correct it before you see the report." | Changes a pre-selected camera answer |
| W4 | Website | "What should you fix first, and how?" | Names the first fix and its solution |
| W5 | Website | "Take the 2-minute stretch break." | Completes or follows the routine |
| W6 | Website | "Make the text bigger and turn on high contrast." | Uses the accessibility panel |
| A1 | App | "Do today's quick check-in." | Reaches the results |
| A2 | App | "Which part of your body is most at risk, and why?" | Opens a body area or reads the list |
| A3 | App | "Tell the app you drank enough water today. How many days in a row have you kept your habits?" | Ticks the habit; reads the streak |
| A4 | App | "Start a 25-minute study timer. Then imagine it rang: do the stretch break." | Timer started; routine opened |
| A5 | App | "Check your posture with the camera." *(or the phone-angle check)* | Calibrates and gets feedback |
| A6 | App | "Switch the app to Arabic (or French) and turn on voice guidance." | Both settings changed |
| A7 | App | "Ask the assistant how to set up your desk." | Reads the answer |

Assistive-technology participants do W2 (without the camera if they prefer), W6, A1, A3 and A6 with their own assistive technology.

## 6.5 Metrics

| Metric | How | Where recorded |
|---|---|---|
| Task success | 1 = success, 0.5 = with a hint, 0 = failed or abandoned | `sessions.csv` → `completed` |
| Time on task | Stopwatch, seconds | `time_s` |
| Errors | Wrong path, wrong input, dead end | `errors` |
| Assists | Hints given by the facilitator | `assists` |
| Single Ease Question (SEQ) | "Overall, how easy was this task?" 1–7 after each task | `seq` |
| SUS | 10 items after each product | `sus.csv` |
| Trust in the camera | "How much do you trust the measurements?" 1–5 after W2 | `notes` |
| Qualitative | Quotes, confusion points, suggestions | `notes` and observation sheet |

Then run:

```bash
python docs/testing/analyze_results.py
```

It writes `docs/testing/data/summary.md` (task table, SUS per product and group, Sauro–Lewis grade) and `docs/assets/charts/usability-sus.png` for the slides.

## 6.6 Results (fill in)

### Round 1

| Product | Task | n | Success | Median time | Mean SEQ | Main issue observed |
|---|---|:-:|:-:|:-:|:-:|---|
| Website | W2 | | | | | |
| App | A1 | | | | | |
| … | | | | | | |

| Product | Mean SUS | Grade |
|---|:-:|:-:|
| Website | | |
| App | | |

### Issues found and changes made

| # | Issue observed (task, participants) | Severity | Change made for round 2 | Round 2 result |
|---|---|:-:|---|---|
| 1 | | | | |
| 2 | | | | |

**Expert vs novice comparison:** *(for example: experts corrected camera values more often; novices relied on the illustration)*

**School students:** *(for example: wording that was unclear, tips they found useful)*

**Assistive-technology findings:** *(for example: how NVDA announced the scan steps; whether the stretch voice was clear)*

## 6.7 Iteration log so far

These changes came from the expert review, automated tests and audits ([05, round 1](05-heuristic-evaluation.md#round-1-companion-v1-this-repository)). Add the changes from your sessions.

| Change | Triggered by |
|---|---|
| Live camera status no longer floods screen readers | Expert review against WCAG 4.1.3 |
| Skip link stays the first Tab stop on the desk-check page | Keyboard test |
| No horizontal scrolling at 150% text on any app screen | Automated reflow test (found 5 screens) |
| French and Arabic desk questions get the right answer | Unit tests of the assistant |
| Tips mix desk, habit, risk and school-level advice | End-to-end test of the habits page |
| Form field borders at ≥ 3:1 | WCAG 1.4.11 review |
| Camera placeholder no longer covers the live video | Visual review of test screenshots |
