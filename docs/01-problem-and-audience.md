# 1. Problem and target audience

## The problem

University students spend long hours studying in bed, on uncomfortable chairs, or in front of screens that sit too low. These habits build up into back pain, neck strain and headaches until the discomfort becomes frequent. Students rarely link a stiff neck or tired eyes to a specific part of their setup, and no tool gives them clear feedback on how to improve their posture and workspace.

Our survey of **541 university students** (see [02-user-research.md](02-user-research.md)) shows how common this is:

| Finding | Share of students |
|---|---|
| Study slouched or lying down | **90%** |
| Study without an ergonomic chair | **80%** |
| Screen not always at eye level | **57%** |
| Moderate or worse **eye strain** | **62%** |
| Moderate or worse **back pain** | **60%** |
| Moderate or worse **neck strain** | **53%** |
| Already have a back, neck or wrist problem | **40%** |
| Rarely or never take breaks | **18%** |

Existing ergonomics advice is written for office workers. It is long and generic, and it rarely fits a student who studies in bed with a phone or on a plastic library chair. Break-reminder apps count minutes but never look at the setup, and posture wearables cost money.

**Problem statement.** *Students do not get clear, personal feedback on their study posture and workspace, so harmful habits go unnoticed until discomfort becomes frequent.*

## Our answer: Student Ergonomic Companion

A **website** and a **companion mobile app** that help students monitor and improve their study posture and daily ergonomic habits.

| | Website | Mobile app |
|---|---|---|
| Main job | Check and fix the **study setup** at the desk where the laptop is | **Daily companion**: habits, reminders, check-ins and quick checks |
| Key features | AR desk-setup check with the webcam, real-time posture check, guided stretching visuals, habits, break timer, personalised tips | Daily check-in with body map, habit tracking with streaks, break coach with guided stretches, AR posture and desk checks, phone-angle "text neck" check, assistant |
| When | First contact; long study sessions on a laptop | Between classes; during revision on the phone |

Both products share the same stretches, habits, desk-check rules, tips, visual language and accessibility settings. On the same device they also share the student's habits, school level and last desk report.

## Target users

**Primary:** university students who study several hours a day on a laptop, tablet or phone. In our sample, students sit 6.2 hours a day on average and 31% sit 8 hours or more.

**Secondary:**
- **Middle and high school students** doing homework and exam revision (for example, the baccalaureate year). The tips adapt to their school level (school bag, short homework blocks) and the wording stays plain.
- **Students with disabilities** that affect how they use screens: low vision, colour-vision deficiency, dyslexia, motor impairments or repetitive-strain injuries, and screen-reader users.
- **Arabic- and French-speaking students** (the project targets Algerian schools and universities), including right-to-left readers.

**Out of scope:** diagnosis or treatment. The companion gives general ergonomic guidance, says so on every report, and directs students in pain to a health professional.

## User types we design for

| Type | Description | What they need |
|---|---|---|
| **Novice** | Has never thought about ergonomics, low patience for long forms | Plain language, fast paths (quick check-in, 5-minute desk check), free fixes |
| **Expert** | Knows the basics (sports-science, health or tech-savvy students) | Measurements, reasons behind every tip, data export, keyboard shortcuts |
| **Younger student** | Middle or high school, shorter attention span | Simple words, short steps, school-specific advice |
| **Assistive-technology user** | Screen reader, keyboard only, voice, magnification or high contrast | WCAG 2.2 AA, voice output, adjustable text and colours, non-camera alternatives |

These map to the personas in [03-personas.md](03-personas.md).
