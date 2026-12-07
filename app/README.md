# Ergo Companion (mobile app)

The companion app of the Student Ergonomic Companion: a daily check-in, habit tracking with streaks, a break coach with guided stretches, AR posture and desk checks, and an assistant. It is a dependency-free progressive web app (plain HTML, CSS and JavaScript), so it runs from any static server, installs to the home screen and works offline.

Design rationale and evaluation: [`../docs/`](../docs/README.md).

## Run

Serve the **repository root** (the app loads the shared engines from `../shared/`):

```bash
python -m http.server 8000
# open http://localhost:8000/app/
```

On a desktop browser the app is shown inside a phone frame; on a phone it fills the screen. The camera, notifications and the offline cache need **HTTPS or localhost**.

URL options: `?demo=1` seeds a week of sample check-ins and habits, `?lang=en|fr|ar`, `?theme=light|dark`. Deep links: `#/scan/desk`, `#/scan/posture`, `#/routine/<id>`.

## Screens

| Screen | What it does |
|---|---|
| Onboarding | 3 steps: value, privacy, setup (school level, language, text size, voice, contrast) |
| Home | Ergo Score, today's habits, focus-timer status, quick actions, a personalised tip with its reason |
| Check-in | Quick (5) or full (13) questions, one per screen, previous answers pre-filled |
| Results | Ergo Score, interactive body map, 7 risk levels, top 3 changes, read aloud |
| Habits | 7 daily habits, streaks, 7-day grid, tips, Ergo trend, badges |
| Coach | 25/5 or 50/10 focus timer, 5 stretch routines |
| Routine | Animated stretch player with countdown and voice |
| AR check | Posture (live AR), desk setup (scan → questions → report), phone angle |
| Ask Ergo | Rule-based assistant (EN/FR/AR), text or voice |
| Settings | Language, school level, text size, theme, high contrast, colour-blind palette, readable font, reduced motion, voice guidance, vibration, reminders, export or delete data |

## Files

```text
index.html            app shell (skip link, main region, tab bar, live region)
css/styles.css        tokens, themes, accessibility modes, components
js/i18n.js            app strings in English, French and Arabic
js/model.js           on-device check-in rules + counterfactual recommendations
js/assistant.js       "Ask Ergo" intents and answers
js/app.js             router, screens, timers, settings
sw.js                 offline cache (network first)
manifest.webmanifest  install metadata
../shared/            AR desk check, posture, stretches, habits and tips, icons, shared strings
```

## Privacy

Check-ins, habits, reports and settings are stored in `localStorage` on the device; the habits, school level and last desk report are shared with the website on the same browser. Camera frames are processed in the browser and never stored or uploaded. The pose model and fonts are downloaded from public CDNs the first time they are used.
