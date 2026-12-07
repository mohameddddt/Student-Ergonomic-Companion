# 8. Advanced and emerging features

Each feature answers a specific need from the research ([02](02-user-research.md)) and the personas ([03](03-personas.md)). The camera features share one engine, [`shared/pose.js`](../shared/pose.js), which uses **MediaPipe Pose Landmarker** (Google, "lite" model, about 6 MB, downloaded once) running in the browser with WebGL or WebAssembly. **No video frame ever leaves the device, and nothing is recorded.**

## 8.1 AR desk-setup check (website and app)

**Need:** 57% of students do not keep the screen at eye level and 80% have no ergonomic chair (F2, F3), but nobody ever checks their setup. Amina needs one concrete fix; Yacine wants to see the measurements.

**How it works** ([`shared/deskcheck.js`](../shared/deskcheck.js))
1. **Prepare.** The student sits as usual, with the laptop where it normally is (or a phone stood where the screen is), and sets the screen upright for the measurement.
2. **AR scan (about 3 seconds of steady frames).** From the face and shoulder landmarks, the engine estimates:
   - **Viewing distance:** the pixel distance between the eyes compared with the average adult interpupillary distance (6.3 cm), using a pinhole-camera model. The camera's horizontal field of view comes from its diagonal field of view and the frame shape (a phone held upright sees a narrower width than a laptop webcam). Ideal: 48–90 cm.
   - **Screen height:** the angle between the eyes and the camera axis. The camera sits at the top of the screen, so eyes far above the axis mean the student looks down at a low screen.
   - **Shoulder level:** the angle of the shoulder line (> 6° → "you lean to one side").
   - **Screen straight ahead:** horizontal offset of the face.
   - **Lighting:** brightness of the face box compared with the background (dark room, or a window behind the student).
   The median of the samples is used, so a single bad frame cannot change the result.
3. **AR overlay** drawn over the mirrored video: a dashed "top of screen" line at the camera axis, the student's **eye level** coloured by result, the gap between them, the **shoulder line**, and a **distance gauge** with the ideal zone and a marker ("≈ 62 cm").
4. **Checklist** for what a webcam cannot see: back support, study place (desk, sofa, bed), feet, elbows and keyboard height, keyboard and mouse, glare. Camera answers are **pre-selected and editable**.
5. **Report:** a desk score (good = 1, could improve = ½, fix this = 0, averaged over answered items), the **top fixes ranked worst first with free solutions**, and every check with its source (camera or self-reported). It can be printed or read aloud and is saved on the device, where it drives the personalised tips.

**Accuracy and honesty:** the values are estimates (distance typically within about 20%), and the interface says so. Students can correct any result, and the whole check works **without a camera** (questions only).
**Testing:** the pure measurement functions are unit-tested with synthetic landmarks (60 cm is measured as 60 cm; 10° shoulder tilt as 10°) in [`tools/test_shared.mjs`](../tools/test_shared.mjs). The camera pipeline runs end to end in a headless browser with a fake camera. Measurements on a real face must be checked by the team during usability sessions.

## 8.2 Real-time posture check (website and app)

**Need:** 90% of students study slouched and do not notice it while it happens (F1).

[`shared/posture.js`](../shared/posture.js) tracks the nose, ears and shoulders 20–30 times a second. After the student **calibrates** on their own upright posture, it compares three measures with that calibration: head height above the shoulder line, shoulder tilt, and face size (distance to the screen).
- Head < 80% of the calibrated height → **"Head forward / slouching"**
- Shoulder tilt > 7° away from calibration → **"Shoulders uneven"**
- Face > 130% of the calibrated size → **"Too close to the screen"**

States are smoothed and confirmed after 1.2 s to avoid flicker. The AR skeleton and a dashed "ideal shoulder level" line turn green or red. Feedback is multimodal: banner, optional sound, optional voice, and vibration on phones, limited to one alert every 6 seconds. The website also counts the share of session time in good posture and the number of alerts. If the model cannot load (offline), a static alignment guide is shown instead. The app adds a **phone-angle "text neck" check** that uses the gyroscope and no camera.

## 8.3 Guided stretching visuals

**Need:** 14% stay seated during breaks (F5), and a beep alone does not tell anyone what to do.

[`shared/stretches.js`](../shared/stretches.js) defines 11 stretches and 5 routines (2-minute desk break, neck and shoulders, wrists and hands, eye reset, get moving). Each stretch has an **animated SVG figure** (seated at a desk, a hand for wrist stretches, an eye for eye breaks) animated with CSS ([`shared/figures.css`](../shared/figures.css)). A player shows the step, the instructions, a countdown, a progress bar and previous / pause / next controls, and can **read each step aloud** so students can look away from the screen. With reduced motion on, figures **freeze on their key pose** instead of disappearing, so the instruction is still visible. Finishing a routine ticks the matching habit automatically.

## 8.4 Habit tracking, break reminders and personalised tips

- **Seven habits** ([`shared/habits.js`](../shared/habits.js)): screen at eye level, a break every hour, a stretch routine, 20-20-20 eye breaks, studying at a desk, 1.5 L of water, 7+ hours of sleep. They are ticked in one tap, or automatically by timers, routines and check-in answers. Students see per-habit streaks, a "good day" streak (4 or more habits) and a 7-day grid. The website and the app share the same record on a device.
- **Break reminders:** 25/5 or 50/10 focus timer → sound, toast, voice, notification (if allowed) and vibration → a 2-minute stretch break.
- **Personalised tips** explain **why** they were chosen: problems from the desk check (worst first), habits missed on most tracked days, the check-in's top risk, and the student's school level, picked **round-robin** so no single source crowds out the others, then rotated general tips.

## 8.5 Adaptive interface for different students

- **School level** (middle school, high school, university), chosen at onboarding or on the Habits page, changes the tips (school bag, short homework blocks, library chairs).
- **Accessibility profile** set up at onboarding (language, text size, voice, contrast) and applied everywhere.
- **Quick (5) or full (13) check-in**; previous answers carry over.

## 8.6 Voice and "Ask Ergo" assistant

- **Read aloud** for desk reports, check-in results, tips and every stretch step (speech synthesis in EN/FR/AR).
- **Ask Ergo** is a rule-based assistant with vetted answers in three languages (16 intents, including desk setup, habits and school bags). Students can type or speak. It deliberately avoids a generative model, so answers are safe, consistent and work offline; any mention of severe pain or numbness is routed to "see a health professional".

## 8.7 Progressive web app

The app installs to the home screen, works offline (a service worker caches the app and the shared engines), and sends break notifications when allowed.

## Ideas for future work

- A 360° / WebXR view of an ideal desk the student can walk around in.
- Side-view posture analysis with a phone stand (true neck-flexion angle).
- A per-camera calibration step (hold a credit card at a known distance) to improve distance estimates.
- Sharing anonymised progress with a school health service.
