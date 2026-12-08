# 4. User-centred design process

We followed the ISO 9241-210 user-centred design cycle. Round 0 was the evaluation of our previous prototype (the SomaTrack audit website); rounds 1 and 2 are the companion built for this project.

```text
 1. Understand context  ──►  2. Specify requirements  ──►  3. Design solutions  ──►  4. Evaluate
   survey (541),               personas, journeys,          website (8 pages),        expert heuristic review,
   interviews, competitors,    needs, WCAG 2.2 AA,          app (11 screens),         automated tests and audits,
   review of old prototype     lessons from round 0         shared AR engines         usability tests
          ▲                                                                            │
          └──────────────────────── iterate on findings ◄─────────────────────────────┘
```

| Stage | Round 0: previous prototype | Round 1: companion v1 (this repository) | Round 2: after usability tests |
|---|---|---|---|
| Context | Survey, 541 responses | + competitive review, expert review of round 0 | + interviews, observation *(team)* |
| Requirements | Predict 7 complaints from habits | 4 personas, WCAG 2.2 AA, lessons from round 0 | Needs from the affinity diagram *(team)* |
| Design | One-page audit website | Website + app sharing AR, habit and stretch engines | Changes from sessions *(team)* |
| Evaluation | Model metrics only | Heuristic review, 42 unit checks, end-to-end tests, axe-core on 37 states, contrast script | SUS, task success, SEQ *(team)* |

## 4.1 User journey (Amina, novice)

| Stage | Discover | Check the setup (website) | Daily use (app) | Habit change |
|---|---|---|---|---|
| Doing | A friend shares the link | Runs the 5-minute AR desk check, answers 6 questions, reads the report | Ticks habits, starts the break timer, follows a stretch | Raises the laptop on books, takes hourly breaks |
| Thinking | "Another app that wants my data?" | "Is the camera recording me? Is this right?" | "Is this worth it every day?" | "My neck feels better" |
| Feeling | Sceptical | Curious → reassured by "nothing is recorded" | Motivated if fast | Proud of the streak |
| Pain point to remove | Jargon, sign-up walls | Opaque measurements, no way to correct them | Long forms, nagging | No feedback loop |
| Design response | Plain promise, "no account", "camera stays on your device" | Live AR overlay, correctable answers, ranked free fixes | One-tap habits, auto-ticked habits, 25/5 timer | Streaks, week grid, badges, tips with reasons |

## 4.2 Information architecture

**Website (8 pages)**

```text
Home
 ├─ AR desk-setup check  → 1 Prepare → 2 AR scan → 3 Checklist → 4 Report (print, read aloud)
 ├─ Real-time posture check (camera, calibrate, session stats, alert settings)
 ├─ Guided stretches (5 routines, 11 stretches, filter by body area, modal player)
 ├─ Habits and breaks (today's 7 habits, week grid, focus timer, school level, personalised tips)
 ├─ Help and FAQ
 ├─ Accessibility statement · Privacy (delete all data)
 └─ Global: skip link · language (EN/FR/AR) · accessibility panel (Alt+A) · mobile menu · link to the app
```

**Mobile app (11 screens + 3-step onboarding)**

```text
Onboarding: value · privacy · school level and accessibility setup
Tab bar: Home │ Habits │ Coach │ AR check │ Settings
 Home ──► Check-in (quick 5 / full 13) ──► Results (body map ► detail sheet, top 3 changes)
      ──► Ask Ergo (assistant)
 Habits ──► today's habits · week grid · streak, check-ins, breaks · tips · Ergo trend · badges
 Coach ──► focus timer 25/5 or 50/10 ──► stretch routine player (5 routines)
 AR check ──► Posture (live AR) │ Desk setup (intro → scan → questions → report) │ Phone angle
 Settings ──► language · school level · text size · theme · contrast · colour-blind · readable font
              · motion · voice guidance · vibration · reminders · export / delete data
```

## 4.3 Design system

**Website: the SomaTrack look, made accessible.** The website reuses the visual language of our earlier SomaTrack audit website, which students already knew: an off-white `#fbfbfd` canvas with grey `#f5f5f7` sections, a frosted-glass sticky navigation, near-black pill buttons, a green accent, large semibold IBM Plex Sans Arabic headings, the green "U" mascot (logo and the four "How it works" illustrations), zig-zag steps and a black call-to-action band. We kept the look but not the colours that failed in round 0. SomaTrack's green `#34c759` (2.2:1 on white) and grey `#86868b` (3.6:1) are now used only as fills (scan line, meters, timer ring, current-page dot). Text uses green `#1d7a35` (5.4:1) and grey `#6e6e73` (5.1:1). Dark mode follows SomaTrack's black theme, where `#34c759` passes (9.5:1).

| Element | Choice | Why |
|---|---|---|
| **Website colours** | Ink `#1d1d1f` buttons and text on `#fbfbfd` / `#f5f5f7`; green `#1d7a35` text (dark mode `#34c759`, high contrast `#0b5a24`); `#34c759` only as a fill | Same identity as SomaTrack, with every text pair at 4.5:1 or more |
| **App primary colour** | Teal `#0b6b73` (dark mode `#4fd1d9`, high contrast `#004a50`) | Calm, health-related, 6.2:1 with white, distinct from the green "good" status |
| **Text** | App: `#15202b` on `#f4f7f8`, secondary `#5b6168` (6.3:1). Website: `#1d1d1f`, secondary `#6e6e73` (4.6–5.1:1) | Lessons from round 0, where the grey `#86868b` was only 3.6:1 |
| **Status** | Good `#1f7a36` ✓ · Could improve `#b25000` ⚠ · Fix this `#d70015` ⛔ · Not checked ⊖ | Icon + word + colour, never colour alone (WCAG 1.4.1) |
| **Colour-blind palette** | Okabe-Ito blue / orange / vermillion | Distinguishable with deuteranopia and protanopia |
| **Typography** | Website: IBM Plex Sans Arabic for Latin and Arabic (as in SomaTrack). App: Lexend + IBM Plex Sans Arabic. Both: Atkinson Hyperlegible as the "readable font" | One family covers both scripts; a font designed for low vision |
| **Scale** | rem-based, root size changes with the text-size setting (100–150%) | Everything scales and reflows |
| **Shape** | Rounded cards (20 px), pill buttons, glass navigation, 44–48 px targets | Friendly, thumb-friendly, WCAG 2.5.8 |
| **Icons** | One shared inline SVG line set (`shared/icons.js`), decorative and `aria-hidden` | Consistent, works offline |
| **Images** | SomaTrack mascot illustrations (website), an annotated setup illustration with AR guides in a mock "live scan" window, animated stretch figures, AR overlays, body map, charts | Demonstrative images that teach the target posture |
| **Motion** | Short fades; stretch figures animate but freeze on their key pose with reduced motion | Vestibular safety (WCAG 2.3.3) without losing the instruction |

All contrast ratios are measured by [`tools/contrast_check.py`](../tools/contrast_check.py) (77 pairs, 0 failing).

## 4.4 Key design decisions (and the alternatives we rejected)

| Decision | Alternative considered | Reason |
|---|---|---|
| AR desk check = **camera measures + short checklist**, and every camera result is **editable** | Camera only | A webcam cannot see chairs or feet; estimates can be wrong (Yacine), and some students have no camera (Karim) |
| Ask students to set the screen **upright** during the scan | Estimate the lid angle | The only reliable way to turn the eye angle into a screen-height measure with one camera; explained in Help |
| **On-device** pose model (MediaPipe) | Upload video to a server | Privacy is the first worry (Amina); works without an account |
| Report ranks fixes **worst first**, with **free** solutions | Score only | Actionable (H2, H10), fits a student budget (F3) |
| Tips mix sources **round-robin** and always show their **reason** | Show the top-scored tips | Found in testing: desk tips hid school and habit tips; reasons build trust |
| Habits ticked automatically by timers and routines | Manual only | Less effort, fewer forgotten ticks (H7) |
| Website for the desk and long sessions, app for daily use | Two copies of the same product | Each fits its context of use; shared engines keep them consistent (H4) |
| Rule-based assistant | Generative chatbot | Safe, vetted answers in three languages, works offline |

## 4.5 Prototyping approach

The prototypes are **high-fidelity, working code prototypes** (static HTML/CSS/JavaScript, no build step) rather than static Figma frames, so that usability tests use real interactions: camera, timers, voice and stretches. If the instructor also wants Figma files, import the screenshots from [`assets/screenshots/`](assets/screenshots/) or capture the running pages with the free html.to.design Figma plugin, then annotate them.
