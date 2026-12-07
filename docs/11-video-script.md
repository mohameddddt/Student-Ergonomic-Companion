# 11. Video presentation script (max 15 minutes)

**Format:** slides ([`presentation/slides.html`](presentation/slides.html): open in a browser, press F for full screen, use the arrow keys) plus screen recordings of the website and the app.
**Recording tips:** OBS Studio (free) at 1080p. Record the app on a real phone with screen mirroring (scrcpy for Android), or in the desktop browser frame. Record each section separately and join them in an editor (Clipchamp, DaVinci Resolve, CapCut). Add captions, which is an accessibility point in itself.

Replace "Member 1…6" with names. Every element the guidelines require is marked ✅.

| Time | Section (slide) | Speaker | On screen | What to say (summary) |
|---|---|---|---|---|
| 0:00–0:40 | ✅ **Title, project name, team** (1) | Member 1 | Title slide with all names | "We are [group], and this is the Student Ergonomic Companion: a website and a mobile app that help students fix their study posture and habits." |
| 0:40–1:50 | ✅ **Problem and target audience** (2–3) | Member 1 | Survey statistics, audience | 541 students: 90% slouch, 57% screen below eye level, 62% eye strain, 60% back pain. Target: university students first, plus middle and high school students, students with disabilities, and Arabic and French speakers. |
| 1:50–3:00 | ✅ **User research** (4) | Member 2 | Charts, methods table | Survey (2 rounds), interviews (say how many and show 1–2 quotes), competitive review, review of our previous prototype. Findings → features. |
| 3:00–4:20 | ✅ **Personas** (5) | Member 2 | 4 persona cards | Amina (novice), Yacine (expert), Lina (17, low vision and colour blind), Karim (RSI, screen reader). Say which one the team made by hand. |
| 4:20–5:00 | UCD process and information architecture (6) | Member 3 | Process diagram, site and app maps | Round 0 (old prototype) → round 1 → round 2 after testing. 8 web pages, 11 app screens. |
| 5:00–6:20 | ✅ **Heuristics and evaluation** (7) | Member 3 | Round 0 and round 1 tables, axe chart | 20 issues in the old prototype became requirements. 11 issues found and fixed while building. axe: 78 → 0 failing elements. |
| 6:20–7:30 | ✅ **Usability testing** (8) | Member 4 | Test plan, results, SUS chart | Participants, tasks, metrics, SUS, top issues and changes. *Real data only.* |
| 7:30–8:30 | ✅ **Accessibility tools** (9) | Member 4 | Tool list, Lighthouse / WAVE screenshots, contrast table | WCAG 2.2 AA; axe-core, contrast script, Lighthouse, WAVE, NVDA, TalkBack, vision-deficiency emulation. |
| 8:30–11:00 | ✅ **Prototype demo: website** (10) | Member 5 | Live recording | Home → Alt+A panel (150% text, high contrast) → **AR desk check** live on the webcam (eye line, distance gauge) → correct an answer → report with ranked fixes → stretches player with voice → habits and tips → Arabic. |
| 11:00–13:00 | ✅ **Prototype demo: app** (11) | Member 5 | Live recording on a phone | Onboarding with school level and accessibility → quick check-in → body map → tick habits, streak → focus timer → stretch routine → Ask Ergo → settings (colour-blind mode, 150% text, Arabic). |
| 13:00–13:50 | ✅ **Advanced features (AR)** (12) | Member 6 | Live AR | Posture check: calibrate, slouch on purpose → red skeleton, voice and vibration → sit up → green. Desk check overlay. Stress that everything runs on the device. |
| 13:50–14:30 | ✅ **Reflection** (13) | Member 6 | The 3 questions | Most challenging aspect; heuristics we prioritised; key changes from testing. |
| 14:30–14:55 | ✅ **AI tools** (14) | Member 6 | AI usage table | Tools, purposes, how outputs were checked (tests, audits, proofreading). |
| 14:55–15:00 | Thanks (15) | All | Closing slide | "Thank you." |

## Demo checklist (before recording)

- [ ] Site served (`python -m http.server 8000` from the repository root, or the GitHub Pages URL); website at `/website/`, app at `/app/`
- [ ] Browser zoom 100%, notifications muted, bookmarks bar hidden
- [ ] Good, even light from the front for the AR checks; camera and microphone allowed for the site
- [ ] Laptop screen upright for the desk-check scan
- [ ] App: fresh state for onboarding; a second tab with `?demo=1` for the habits history
- [ ] Captions added; total length ≤ 15:00
