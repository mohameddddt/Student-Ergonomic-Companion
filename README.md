# Student Ergonomic Companion

A website and companion mobile app that help university students (and middle and high school students) monitor and improve their study posture and daily ergonomic habits. Built for the Human-Computer Interaction course at ENSIA (2026/2027) with a user-centred design process, Nielsen's heuristics and WCAG 2.2 AA accessibility.

- **AR desk-setup check:** the webcam (or a phone stood where the screen is) estimates screen distance and height, shoulder level and lighting, draws augmented-reality guides over the video, and a short checklist covers the rest. The report ranks free fixes, worst first.
- **Real-time posture check:** an AR skeleton, calibrated on your own upright posture, warns you when you slouch, lean in or tilt.
- **Guided stretching visuals:** 5 routines and 11 animated stretches with countdowns and voice guidance.
- **Habit tracking, break reminders and personalised tips:** 7 daily habits with streaks, a focus timer that ends in a stretch break, and tips that explain why they were chosen.
- **Inclusive:** English, French and Arabic (right to left); text up to 150%, dark mode, high contrast, colour-blind palette, readable font, reduced motion; full keyboard and screen-reader support; every camera feature has a no-camera alternative.
- **Private:** no account, no backend; everything stays on the device, and camera frames are never recorded or uploaded.

> General ergonomic guidance only. Not a medical device.

## Repository layout

```text
.
├── website/      Website: 8 pages (home, desk check, posture, stretches, habits, help, accessibility, privacy)
├── app/          Mobile app: installable PWA (home, check-in, results, habits, coach, AR check, assistant, settings)
├── shared/       Engines used by both: AR desk check, posture, stretches, habits and tips, icons, strings
├── docs/         HCI documentation, testing kit, slides, screenshots, audits, charts
├── tools/        Unit tests, browser tests, accessibility audit, contrast and i18n checks, charts
└── index.html    Redirects to the website
```

## Run locally

No build step and no dependencies. From the repository root:

```bash
python -m http.server 8000
```

- Website: <http://localhost:8000/website/>
- App: <http://localhost:8000/app/> (shown in a phone frame on desktop; add `?demo=1` for a week of sample data)

The camera features need **HTTPS or localhost** and download the MediaPipe pose model (about 6 MB) the first time. To try the app on a phone on the same Wi-Fi, deploy it (below) or use Chrome's USB port forwarding (`chrome://inspect` → Port forwarding).

## Deploy

The repository is a static site. The included workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) runs the checks and publishes the whole repository to GitHub Pages on every push to `main`. Enable it once under **Settings → Pages → Source: GitHub Actions**. Any other static host (Netlify, Render static site, Vercel) works with the repository root as the publish directory.

## Tests and checks

| Command | What it checks |
|---|---|
| `node tools/test_shared.mjs` | 42 unit checks: desk-check measurements and scoring, habits and tips, stretches, check-in model, assistant |
| `python tools/check_i18n.py` | Every interface string exists in English, French and Arabic |
| `python tools/contrast_check.py` | 77 colour pairs meet WCAG 2.2 AA (light, dark, colour-blind, high contrast) |
| `node tools/browser/cdp.mjs tools/browser/test_web.mjs` | Website end to end (keyboard, panel, AR desk check with a fake camera, player, habits, Arabic, mobile, 150% reflow) and screenshots |
| `node tools/browser/cdp.mjs tools/browser/test_app.mjs` | App end to end (onboarding, check-in, habits, coach, routines, AR checks, assistant, settings, 150% reflow, Arabic) and screenshots |
| `node tools/browser/cdp.mjs tools/browser/audit.mjs` | axe-core WCAG 2.2 A/AA audit of 17 website and 20 app pages and states |
| `python tools/make_charts.py` | Survey and audit charts for the documentation |

The browser scripts drive Microsoft Edge in headless mode (set `BROWSER=/path/to/chrome` for another Chromium browser) against `BASE_URL` (default `http://127.0.0.1:8000`), with a fake camera so the AR pipeline runs end to end. They need Node 22+.

## HCI documentation

Start with [`docs/README.md`](docs/README.md): problem and audience, user research, personas, design process, heuristic evaluation, usability testing, accessibility, advanced features, use of AI, reflection, video script and slides, plus the checklist from the project guidelines and what the team still has to do.

## Credits

- Pose estimation: [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) (Google), loaded from jsDelivr.
- Fonts: IBM Plex Sans Arabic, Lexend (app) and Atkinson Hyperlegible (Google Fonts).
- Website visual design, logo and mascot illustrations: our earlier SomaTrack audit website.
- Survey data and check-in rules: our earlier SomaTrack project (541 students).
