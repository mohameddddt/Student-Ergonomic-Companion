# 2. User research

We combine a large **quantitative survey**, collected by our team for an earlier project (SomaTrack), with **qualitative methods** run for this HCI project. The survey tells us *what* students do and feel; the qualitative work tells us *why*, and how they would use a companion.

| Method | Participants | Status | Output |
|---|---|---|---|
| Online questionnaire, 2 rounds (Google Forms) | 541 cleaned responses | Done | Habit and symptom prevalence; rules behind the check-in |
| Semi-structured interviews | 5–8 students (novice, expert, school student, assistive-technology user) | **Team to run** (guide below) | Pain points, quotes, persona details |
| Contextual observation | 3–4 study places (dorm, library, home) | **Team to run** | Real setups, photos (with consent) |
| Competitive review | 7 products | Done | Gaps the companion fills |
| Expert review of our previous prototype | SomaTrack website | Done | 20 usability and accessibility issues, see [05](05-heuristic-evaluation.md) |

> Replace "Team to run" with what you actually did: how many people, when, and how. Keep the quotes you collect, because they make the personas and the video much more convincing.

## 2.1 Survey (quantitative)

**Instrument.** Two Google Forms rounds (185 + 356 responses after cleaning) on study load, breaks, posture, workspace, input device, lighting, stress, sleep, hydration, existing conditions and seven self-rated symptoms on a 0–3 scale. Aggregated counts are in [`research/survey-summary.json`](research/survey-summary.json); raw responses stay private. The cleaning rules are documented in the SomaTrack repository.

**Who answered.** University students aged 17–30 (mean 19.3); 78% women, 22% men.

![Symptoms](assets/charts/survey-symptoms.png)

![Habits](assets/charts/survey-habits.png)

### Key findings and what we did with them

| # | Finding (n = 541) | Design consequence |
|---|---|---|
| F1 | **90%** study slouched or lying down; **15%** study mainly in bed | Real-time **posture check** with AR feedback; desk check asks *where* you study and gives bed-friendly fixes |
| F2 | **57%** do not always keep the screen at eye level; **44%** use a laptop trackpad | **AR desk-setup check** measures screen height and distance; top fixes are "books under the laptop" and "separate keyboard" |
| F3 | **80%** have no ergonomic chair; **20%** sit on no chair or a sofa | Fixes cost nothing (rolled towel, footrest from a box); never "buy a chair" |
| F4 | Eye strain is the most common symptom (**62%**) | 20-20-20 **eye-reset routine** and an eye-break habit |
| F5 | **18%** rarely or never take breaks; **14%** stay seated during breaks | **Break timer** that ends in a guided stretch, not just a beep; "a break every hour" habit |
| F6 | **33%** report high stress; **38%** sleep under 6 hours | Sleep habit, breathing tip, assistant points to counselling services |
| F7 | **40%** already have a back, neck or wrist problem | Clear "not a medical tool" message and escalation to professionals |
| F8 | Respondents study in French and Arabic contexts | Full EN/FR/AR localisation, including right-to-left layout |

### Limitations
Self-reported data, a convenience sample from a few universities, women over-represented, and **no middle or high school students**. The school-level tips are based on general guidance (for example, school bags under about 10% of body weight), so the team should interview at least two school students to check them.

## 2.2 Interviews (qualitative): guide

Run 20–30 minute semi-structured interviews (in person or by call), recorded only with consent ([consent form](testing/consent-form.md)). Aim for at least one novice, one expert, one middle or high school student and one person who uses an assistive setting.

1. Walk me through a typical study day. Where do you sit, on what, for how long?
2. Do you feel discomfort during or after studying? Where? Since when?
3. What have you tried to reduce it? What made you stop?
4. How do you know whether your desk is set up well? Has anyone ever checked it?
5. How would you feel about your webcam or phone camera checking your posture? What would make you trust it?
6. Have you used a habit tracker or a break reminder? What did you like or hate?
7. How would you want reminders: notification, sound, vibration, voice, none?
8. Do you use any accessibility setting (larger text, dark mode, screen reader, dictation, colour filters)?
9. *(Show the prototype home page)* What do you think this does? What would you click first?
10. If this companion could fix one thing for you, what would it be?

**Synthesis.** Write each observation on a sticky note (Miro or FigJam), cluster them into an affinity diagram, and name each cluster as a need ("I need advice that fits my dorm room"). Record the top needs below and link each one to a feature.

| Need (from interviews) | Quote | Feature |
|---|---|---|
| *to fill* | *to fill* | *to fill* |

## 2.3 Competitive review

| Product | Strengths | Gaps the companion addresses |
|---|---|---|
| Stretchly / Workrave (break reminders) | Reliable timers | No setup feedback, no guidance on *what* to do in the break, desktop only |
| Upright Go and posture wearables | Real-time posture feedback | Paid hardware, posture only, no workspace advice |
| Phone posture apps (camera) | Engaging AR feedback | Often require an account or upload video, English only, not accessible |
| Habit trackers (Loop, Habitica) | Streaks and motivation | Generic habits, no link to ergonomics or breaks |
| Apple Health / Google Fit "stand" goals | Built-in and passive | Not study-specific, no ergonomic advice |
| Office ergonomics checklists (OSHA, INRS) | Authoritative | Long, office-centric, static, often inaccessible |
| Our previous prototype (SomaTrack) | Risk estimates from a real survey | One-off audit, no daily support, no camera feedback, many accessibility failures ([05](05-heuristic-evaluation.md)) |

**Positioning.** The companion is the only tool that combines (1) an **AR check of the actual study setup** with free fixes, (2) **real-time posture feedback** with no upload, (3) **daily habits, break reminders and guided stretches** in one flow, and (4) **WCAG 2.2 AA accessibility in three languages**, for school as well as university students.
