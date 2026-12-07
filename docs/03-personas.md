# 3. Personas

Four personas cover the user types in [01](01-problem-and-audience.md): a **novice**, an **expert**, a **high school student with low vision and colour blindness**, and a **student with RSI who uses a screen reader**. Each is a composite of the survey's most common habit and symptom profiles ([02](02-user-research.md)). The quotes are illustrative until the team replaces them with real interview quotes.

> **How they were made.** The survey was filtered for the dominant profiles (slouched + no ergonomic chair + trackpad; bed study + high stress; existing wrist problems), and goals and frustrations were written around them with an AI assistant. Every number was checked against [`research/survey-summary.json`](research/survey-summary.json).
>
> **Team action:** the guidelines recommend creating at least one persona yourselves. After the interviews, rewrite Persona 1 (Amina) by hand from your notes, replace the illustrative quotes, and say so in the video.

---

## Persona 1: Amina, the novice
*"I only notice my neck when I close my laptop at midnight."*

| | |
|---|---|
| **Age / study** | 19, 2nd-year biology, lives in a university dorm |
| **Setup** | Laptop flat on a low desk, wooden chair; in exam weeks, in bed. Trackpad only. |
| **Habits** | Sits about 8 h a day, longest stretch 3 h, breaks "when I remember", sleeps 5–6 h |
| **Symptoms** | Neck stiffness, eye strain in the evening, occasional headaches |
| **Tech** | Android phone all day; never kept a health app for more than a week |
| **Languages** | Arabic and French |

**Goals:** feel less tired after revision days; small changes that cost nothing; done in a minute.
**Frustrations:** long forms, medical jargon, "buy an ergonomic chair", apps that want an account.
**Behaviour:** taps the first big button, skims, gives up if a screen looks like homework.

**Design response:** a 5-minute **AR desk check** that tells her the top fix ("stack books under your laptop"); quick check-in; habits she can tick in one tap; free, ranked fixes; no account.

**Scenario:** On Sunday Amina opens the website on her laptop and runs the desk check. The AR overlay shows her eye line well above the top of her screen, and the report puts "Raise your screen" first. She stacks two books under the laptop. During the week the app's break timer ends each 25-minute block with a 2-minute stretch, and her habit streak reaches 4 days.

---

## Persona 2: Yacine, the expert
*"Show me what you measured, then I'll trust the advice."*

| | |
|---|---|
| **Age / study** | 23, Master's in AI, teaching assistant |
| **Setup** | External monitor, mechanical keyboard, mouse, office chair; studies 10 h a day |
| **Habits** | Long coding sessions (4–5 h), high stress before deadlines |
| **Symptoms** | Lower-back pain, wrist pain on the right hand |
| **Tech** | Power user: keyboard shortcuts, dark mode, reads documentation |

**Goals:** understand *why* a recommendation is made; correct the tool when it is wrong; keep his data.
**Frustrations:** black-box scores, wizards he cannot skip, hover-only help, mouse-only interfaces.

**Design response:** the desk report shows each **measured value** (for example "≈ 62 cm") and its source (camera or self-reported), and every camera result can be **corrected** before the report; tips state their reason ("From your desk check"); full keyboard support, Alt+A panel, dark theme, JSON export in the app.

---

## Persona 3: Lina, high school student with low vision and colour blindness
*"If it's grey on white or red versus green, it doesn't exist for me."*

| | |
|---|---|
| **Age / study** | 17, final year of high school (baccalaureate) |
| **Condition** | Moderate low vision (uses 150–200% zoom) and deuteranopia (red-green colour blindness) |
| **Setup** | Family laptop on the kitchen table; phone with large text and dark mode |
| **Habits** | Long revision evenings, heavy school bag |
| **Symptoms** | Severe eye strain; headaches from leaning close to the screen |

**Goals:** read results without zooming in and out; know what is good or bad without relying on colour; advice that fits a teenager, not an office worker.
**Frustrations:** light grey text; red/green status badges; layouts that scroll sideways when enlarged; text inside images.

**Design response:** text ≥ 4.5:1 everywhere (measured); every status shown as **icon + word + colour**; text up to 150% with reflow (tested on every page and screen); high contrast and an Okabe-Ito colour-blind palette; school-level tips (school bag, short homework blocks); read-aloud reports.

---

## Persona 4: Karim, RSI and screen-reader user
*"Every keystroke hurts by the end of the day. I'd rather listen."*

| | |
|---|---|
| **Age / study** | 25, PhD student in literature |
| **Condition** | Repetitive strain injury in both wrists; uses NVDA on the laptop and TalkBack on the phone to rest his eyes and hands |
| **Symptoms** | Wrist pain, finger numbness, neck strain |

**Goals:** use the tools without precise pointing or typing; get reminders that do not need him to look at the screen; follow stretches by ear.
**Frustrations:** small targets, unlabeled custom controls, live regions that chatter every second, timers that only beep.

**Design response:** every control labelled; step changes and results announced once (camera status is written to the live region only when it changes); the stretch player and break alerts speak each step; large targets (≥ 44 px); the desk check works without the camera (questions only); assistant answers by voice.

---

## Persona → feature matrix

| Feature | Amina | Yacine | Lina | Karim |
|---|:-:|:-:|:-:|:-:|
| AR desk-setup check | ● | ● | ● | |
| Desk check without camera (questions) | | | | ● |
| Correctable measurements and reasons for tips | | ● | | |
| Real-time posture check | ● | ● | | |
| Guided stretches with voice | ● | | ● | ● |
| Habit tracking and break timer | ● | ● | ● | ● |
| School-level tips | | | ● | |
| Icon + word statuses, colour-blind palette, 150% text | | | ● | |
| Full keyboard and screen-reader support | | ● | | ● |
| Arabic / French / English | ● | | ● | |
