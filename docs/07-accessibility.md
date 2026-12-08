# 7. Accessibility and inclusive design

**Target:** WCAG 2.2 level AA for the website and the app, organised around the four POUR principles (Perceivable, Operable, Understandable, Robust).

## 7.1 Tools and guidelines used

| Tool / guideline | Used for | Status |
|---|---|---|
| **WCAG 2.2 AA** (W3C) | Checklist below | Applied |
| **axe-core 4.10** (Deque) via a headless browser ([`tools/browser/audit.mjs`](../tools/browser/audit.mjs)) | Automated audit of 17 website pages and states and 20 app screens and states, including dark mode, Arabic, high contrast and open dialogs | Done: 0 failing elements |
| **Contrast script** ([`tools/contrast_check.py`](../tools/contrast_check.py), WCAG luminance formula) | Every text/background pair and UI component in light, dark, colour-blind and high-contrast themes | Done: 77 pairs, 0 failing |
| **End-to-end tests** ([`tools/browser/`](../tools/browser/)) | Skip link is the first Tab stop, Alt+A, Escape, focus management, reflow at 150% text on every page and screen, right-to-left | Done: all pass |
| **i18n checker** ([`tools/check_i18n.py`](../tools/check_i18n.py)) | Every string exists in English, French and Arabic (WCAG 3.1 language of parts, understandable content) | Done |
| **Okabe-Ito palette** | Colour-blind safe status colours (optional mode) | Applied |
| **Lighthouse** (Chrome DevTools → Lighthouse → Accessibility) | Score per page, for the video | **Team: run and screenshot** |
| **WAVE** browser extension (WebAIM) | Visual overlay of structure and landmarks | **Team: run and screenshot** |
| **NVDA** (Windows, free) + Chrome | Screen-reader walkthrough of the website | **Team: run, checklist 7.4** |
| **TalkBack** (Android) / VoiceOver (iOS) | Screen-reader walkthrough of the app | **Team: run, checklist 7.4** |
| **Chrome DevTools → Rendering → Emulate vision deficiencies** | Deuteranopia, protanopia and achromatopsia views | **Team: screenshot for the video** |
| Stark or "A11y – Color Contrast Checker" Figma plugins | Only if you also produce Figma frames | Optional |

## 7.2 WCAG 2.2 AA checklist (key criteria)

| SC | Criterion | How the companion meets it |
|---|---|---|
| 1.1.1 | Non-text content | Illustrations have text alternatives; decorative icons and stretch figures are `aria-hidden` (the step text is always shown); score rings and charts have labels listing their values |
| 1.2 | Time-based media | No video or audio content; the camera feed is the user's own image |
| 1.3.1 | Info and relationships | Landmarks (`header`, `nav`, `main`, `footer`), heading hierarchy, `fieldset`/`legend` for every question, table headers on the habit grid |
| 1.3.2 | Meaningful sequence | DOM order = visual order, including right-to-left |
| 1.3.4 | Orientation | Works in portrait and landscape |
| 1.4.1 | Use of colour | Every status = icon + word + colour; habit cells have hidden "done / not done" text |
| 1.4.3 | Contrast (minimum) | All text ≥ 4.5:1 (table 7.3) |
| 1.4.4 | Resize text | Text size up to 150% in both products; browser zoom to 200% |
| 1.4.10 | Reflow | No horizontal scrolling at 390 px with 150% text on all 8 pages and 9 app screens (tested) |
| 1.4.11 | Non-text contrast | Control borders, switches, radio dots and focus rings ≥ 3:1 |
| 1.4.12 | Text spacing | Readable-font mode adds letter, word and line spacing without breaking layouts |
| 1.4.13 | Content on hover or focus | No hover-only content anywhere |
| 2.1.1 | Keyboard | Everything works with the keyboard; body-map regions are focusable buttons |
| 2.1.2 | No keyboard trap | Native `<dialog>` for the panel and the stretch player; Escape closes them and focus returns |
| 2.1.4 | Character key shortcuts | Only a modified shortcut (Alt+A) |
| 2.2.1 / 2.2.2 | Timing adjustable / pause | Timers and stretch routines can be paused, skipped or reset; no task has a time limit |
| 2.3.1 / 2.3.3 | Flashes / animation | No flashing; reduced motion (OS setting or toggle) freezes stretch figures on their key pose |
| 2.4.1 | Bypass blocks | "Skip to main content" link on every page and in the app |
| 2.4.2 | Page titled | Each page and language has its own title |
| 2.4.3 | Focus order | Logical; focus moves to the new heading on step or screen change, never on first load |
| 2.4.7 / 2.4.11 | Focus visible / not obscured | 3 px outline (4 px + yellow halo in high contrast); sticky bars never cover focus |
| 2.5.3 | Label in name | Visible text is part of every accessible name |
| 2.5.8 | Target size | App targets ≥ 44–48 px; website buttons ≥ 40 px |
| 3.1.1 / 3.1.2 | Language of page / parts | `lang` and `dir` follow the chosen language; language names marked with their own `lang` |
| 3.2.3 / 3.2.4 | Consistent navigation / identification | Shared header and footer; same statuses and labels in both products |
| 3.3.1 / 3.3.3 | Error identification / suggestion | Errors in `role="alert"`; camera errors explain what to do instead |
| 3.3.2 | Labels or instructions | Every question has a visible legend; the desk check starts with instructions |
| 3.3.4 | Error prevention | Camera answers are reviewed before the report; confirmation before deleting data |
| 3.3.7 | Redundant entry | Back keeps answers; the app pre-fills the last check-in |
| 4.1.2 | Name, role, value | Native controls first; toggles use `aria-pressed`, switches `role="switch"` + `aria-checked`, menus `aria-expanded` |
| 4.1.3 | Status messages | One polite live region per page; camera status written only when it changes; toasts use `role="status"` |

## 7.3 Measured colour contrast

Output of `python tools/contrast_check.py` (excerpt):

| Pair | Ratio |
|---|:-:|
| Previous prototype: grey text on white `#86868b` | **3.62** ✗ |
| Previous prototype: white on green button `#34c759` | **2.22** ✗ |
| Secondary text on white `#5b6168` | 6.26 ✓ |
| White on primary button `#0b6b73` | 6.24 ✓ |
| Brand text on tinted tag `#0b6b73` / `#e0f2f3` | 5.40 ✓ |
| Status chips (good / could improve / fix this) | 4.52 – 4.71 ✓ |
| Dark mode secondary text `#aab2b8` / `#161b1e` | 8.08 ✓ |
| Dark mode brand text `#4fd1d9` / `#161b1e` | 9.47 ✓ |
| Website secondary text `#6e6e73` on white / grey `#f5f5f7` | 5.07 / 4.66 ✓ |
| Website green text `#1d7a35` on white / green tint | 5.40 / 4.87 ✓ |
| Website pill button: white on `#1d1d1f` | 16.83 ✓ |
| Website dark mode green `#34c759` on black | 9.46 ✓ |
| Colour-blind chips (light / dark) | 4.86 – 10.97 ✓ |
| High-contrast brand text | 10.02 – 13.30 ✓ (AAA) |
| Control borders (non-text) | 6.26 ✓ |

## 7.4 Manual test checklists (team to run and record)

**Keyboard only (website, and the app on a desktop).** Put the mouse away.
- [ ] First Tab shows "Skip to main content"; Enter jumps to the content
- [ ] Desk check without the camera: answer every question with arrow keys, submit, reach the report
- [ ] Open the accessibility panel with Alt+A, change settings, close with Escape; focus returns
- [ ] Open a stretch routine, pause it with Enter, close with Escape
- [ ] App: tick a habit with Space, open a body-map region with Enter, close with Escape

**NVDA + Chrome (website).** Insert+Space toggles browse/focus mode; H moves by heading, D by landmark.
- [ ] Landmarks announced: banner, navigation, main, contentinfo
- [ ] Desk-check questions announced as radio groups with their legend
- [ ] Step changes announce "Step 3 of 4: Checklist"
- [ ] During the live scan, the status is announced once per change, not continuously
- [ ] The report score and grade are read; "Read aloud" works alongside NVDA

**TalkBack (Android app).** Swipe to move, double-tap to activate.
- [ ] Each tab announced with its "selected" state; screen changes announced
- [ ] Habits announced as toggle buttons ("pressed / not pressed")
- [ ] Switches in Settings announced as "switch, on/off"
- [ ] Timer and posture messages are not too chatty

**Zoom, colour and motion.**
- [ ] Browser zoom 200%: nothing cut off, no horizontal scrolling
- [ ] Windows contrast themes (forced colours): content still visible
- [ ] DevTools "Emulate vision deficiency: deuteranopia": statuses still clear (icons + words)
- [ ] OS "reduce motion" on: stretch figures freeze on their key pose; no other animation

Record what you find, and fix what you can before the video.

| Date | Tool | Page / screen | Issue | Fixed? |
|---|---|---|---|:-:|
| | | | | |

## 7.5 Designing for people with disabilities

| Impairment | Barrier for this user | What the companion does |
|---|---|---|
| **Blind / screen-reader users** | Camera-only features, silent results, chatty live updates | Desk check fully usable without the camera; labelled controls; results announced once; stretch steps and alerts spoken |
| **Low vision** | Small, low-contrast text; layouts that break when enlarged | AA contrast; 150% text with reflow; high contrast; Atkinson Hyperlegible; large targets; read-aloud report |
| **Colour-vision deficiency** | Red/green statuses | Icon + word on every status; Okabe-Ito palette |
| **Motor impairments / RSI** | Typing, precise pointing, time pressure | Choices instead of typing; large targets; full keyboard support; pausable timers; voice questions to the assistant |
| **Dyslexia / cognitive load** | Jargon, dense pages | Plain language; one task per step; short tips with a reason; readable-font spacing; Help page |
| **Vestibular disorders** | Animation | Reduced motion respected; figures freeze on the key pose |
| **Deaf / hard of hearing** | Audio-only alerts | Every alert is also visual (toast, banner) and, on phones, a vibration |
| **Younger students** | Adult wording and advice | Plain words; school-level tips |
| **Language barriers** | English-only tools | English, French and Arabic, full right-to-left layout |

## 7.6 Known limitations

- The camera features need a camera, good light and a recent browser, plus an internet connection the first time (to download the pose model). They give estimates and do not replace a professional assessment.
- The desk-height estimate assumes the screen is upright during the scan; students can correct the answer if it looks wrong.
- Reading aloud uses the device's voices; an Arabic voice may need to be installed.
- Speech recognition for the assistant needs a browser with the Web Speech API (Chrome, Edge, Safari).
- Automated tools catch only part of the WCAG problems. The manual checklists above must be completed, ideally with assistive-technology users.
