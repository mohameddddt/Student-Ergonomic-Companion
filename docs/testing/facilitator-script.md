# Facilitator script (about 40 minutes)

Read the parts in quotes aloud. Stay neutral: help only if the participant is stuck for more than 2 minutes or asks to stop, and record any hint as an assist.

## Before the session (5 min)

- Website open on the home page in a fresh private window, ideally on the participant's own laptop at their usual desk; app open on their phone (fresh state).
- Good front lighting; camera permission ready to grant.
- Stopwatch, observation sheet, consent form and two SUS questionnaires ready.
- If recording: test the recorder (screen and audio only).

## Introduction (3 min)

"Thank you for helping us. We are testing the Student Ergonomic Companion, a website and an app that help students improve their study posture and habits. We are testing the design, **not you**. There are no wrong answers, and if something is hard, that is our fault, not yours.

Please think aloud: tell us what you are looking at, what you expect and what surprises you. The camera features record nothing, and you can stop at any time. Is it OK if we take notes [and record the screen]?"

→ Sign the consent form, then ask the background questions:

1. Age, school or field of study, year.
2. Where and for how long do you usually study on a screen?
3. Do you use any accessibility setting (large text, dark mode, screen reader, dictation, colour filters)?
4. Have you used a posture, break or habit app before?

Write the group on the sheet: **novice / expert / school / assistive**.

## Tasks: website (15 min)

Read one task at a time. Start the stopwatch when you finish reading and stop it when the participant says "done" or gives up. After each task ask: "On a scale from 1 to 7, how easy was that?" (SEQ).

- **W1** "Imagine a friend sent you this link. Find out what it does and whether it is a medical tool."
- **W2** "Check your desk setup. Use the camera if you can." *(If there is no camera, or they refuse: use the questions.)*
- **W3** "Suppose the camera got your screen distance wrong. Correct it before you see the report." *(Without the camera: "change one of your answers before the report".)*
- **W4** "What should you fix first, and how?"
  → After W4, ask: "From 1 to 5, how much do you trust the camera's measurements? Why?"
- **W5** "Take the 2-minute stretch break."
- **W6** "Make the text bigger and turn on high contrast."

→ Give the **SUS questionnaire for the website**.

## Tasks: app (15 min)

- **A1** "Do today's quick check-in."
- **A2** "Which part of your body is most at risk, and why?"
- **A3** "Tell the app you drank enough water today. How many days in a row have you kept up your habits?" *(Use the `?demo=1` link for the second part if needed.)*
- **A4** "Start a 25-minute study timer. Then imagine it rang: do the stretch break."
- **A5** "Check your posture with the camera." *(Or the phone-angle check.)*
- **A6** "Switch the app to Arabic (or French) and turn on voice guidance."
- **A7** "Ask the assistant how to set up your desk."

→ Give the **SUS questionnaire for the app**.

## Debrief (3 min)

1. "What did you like most?"
2. "What was the most confusing or annoying moment?"
3. "Would you use it while studying? Which part: website, app, or both?"
4. "If you could change one thing, what would it be?"

"Thank you! Your answers stay anonymous."

## After the session

Copy the observation sheet into `docs/testing/data/sessions.csv` (one row per task) and the questionnaire answers into `docs/testing/data/sus.csv`, then run `python docs/testing/analyze_results.py`.
