# Student Ergonomic Companion: HCI project documentation

**Course:** Human-Computer Interaction, 4th year, Intelligent Systems Engineering Department, ENSIA, 2026/2027
**Project:** Student Ergonomic Companion, a website and companion mobile app that help students monitor and improve their study posture and daily ergonomic habits.
**Team (4–6 members, same lab instructor):** Member 1 · Member 2 · Member 3 · Member 4 · Member 5 · Member 6 *(fill in)*
**Deadlines:** group and idea, Saturday 5 December 2026 · video presentation (max 15 minutes), Sunday 3 January 2027

## Deliverables

| Deliverable | Where |
|---|---|
| Website prototype (8 pages) | [`../website/`](../website/) |
| Mobile app prototype (11 screens + onboarding) | [`../app/`](../app/) (installable PWA) |
| Shared AR, habit and stretch engines | [`../shared/`](../shared/) |
| UCD documentation | `01`–`10` below |
| Video script and slides | [11-video-script.md](11-video-script.md), [presentation/slides.html](presentation/slides.html) |
| Usability-testing kit | [testing/](testing/) |
| Evidence (screenshots, audits, charts) | [assets/](assets/) |
| Tests and audit tools | [`../tools/`](../tools/) |

## Documents

1. [Problem and target audience](01-problem-and-audience.md)
2. [User research](02-user-research.md): survey of 541 students, interview guide, competitive review
3. [Personas](03-personas.md): novice, expert, high school student with low vision and colour blindness, student with RSI using a screen reader
4. [UCD process](04-design-process.md): journey, information architecture, design system, decisions
5. [Heuristic evaluation](05-heuristic-evaluation.md): previous prototype (20 issues) and companion v1 (11 issues found and fixed); axe-core 78 → 0
6. [Usability testing](06-usability-testing.md): protocol, 13 tasks, metrics, results template
7. [Accessibility](07-accessibility.md): WCAG 2.2 AA checklist, tools, measured contrast, disabilities
8. [Advanced features](08-advanced-features.md): AR desk-setup check, real-time posture, guided stretching visuals, habits, tips, voice, assistant
9. [Use of AI tools](09-ai-usage.md)
10. [Reflection](10-reflection.md)
11. [Video script](11-video-script.md)

## Checklist from the project guidelines

| N° | Element | Status | Evidence |
|---|---|:-:|---|
| 1 | 4–6 students per group | ☐ team | Fill in names above and on slide 1 |
| 2 | Website: colour, shape, fonts, images, **min 3 pages** | ✅ | 8 pages: Home, Desk check, Posture, Stretches, Habits, Help, Accessibility, Privacy ([screenshots](assets/screenshots/website/)) |
| 3 | App: colour, shape, fonts, images, **min 3 screens** | ✅ | 11 screens + onboarding ([screenshots](assets/screenshots/app/)) |
| 4 | Usability testing | ◐ | Protocol, tasks, consent, SUS and analysis script ready; **team runs the sessions** ([06](06-usability-testing.md)) |
| 5 | Accessibility tools | ✅ / ◐ | axe-core (0 failing on 37 states), contrast script, reflow and keyboard tests done; Lighthouse, WAVE, NVDA, TalkBack to screenshot ([07](07-accessibility.md)) |
| 6 | People with disabilities | ✅ | 2 disability personas; screen reader, low vision, colour blindness, motor/RSI, dyslexia and vestibular features ([07 §7.5](07-accessibility.md#75-designing-for-people-with-disabilities)) |
| 7 | Additional features (VR/AR) | ✅ | AR desk-setup check, AR posture check, guided stretching visuals, voice, assistant, PWA ([08](08-advanced-features.md)) |
| 8 | Video: organisation + results | ◐ | Script with timings and slides ready; **team records** ([11](11-video-script.md)) |

## What the team still has to do

These cannot be done for you, and each document marks them clearly. Do not present invented results.

- [ ] Add member names, group and instructor (this file, slide 1, consent form).
- [ ] Run 2–5 **interviews** (include a middle or high school student) and add quotes to [02](02-user-research.md) and [03](03-personas.md); rewrite one persona by hand.
- [ ] Each member fills in the heuristic **rating sheet** on their own ([05](05-heuristic-evaluation.md#evaluator-rating-sheet)).
- [ ] Run **usability sessions** (novices, experts, a school student, at least one assistive-technology user), fill in `testing/data/*.csv`, run `python docs/testing/analyze_results.py`, then complete [06 §6.6](06-usability-testing.md#66-results-fill-in) and slide 8.
- [ ] Test the **AR desk check and posture check on real faces** (laptop webcam and phone) in good and poor light, and note how accurate the distance looks with a tape measure.
- [ ] Run Lighthouse, WAVE, NVDA and TalkBack and take screenshots ([07 §7.4](07-accessibility.md#74-manual-test-checklists-team-to-run-and-record)).
- [ ] Native speakers proofread the French and Arabic interface text.
- [ ] Complete the AI-usage table with any other tools you used ([09](09-ai-usage.md)).
- [ ] Finalise the reflection in your own words ([10](10-reflection.md)).
- [ ] Record and edit the video (≤ 15 minutes) following [11](11-video-script.md).
