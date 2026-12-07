# 10. Reflection

> Draft answers based on the work recorded in this repository. Rewrite them in your own words after the usability sessions: the jury wants *your* reflection.

## What was the most challenging aspect?

**Turning one front camera into trustworthy desk measurements.** A webcam sees the student from the front only. It cannot see the chair or the feet, and it does not know how far away the student is. We estimate distance from the space between the eyes and screen height from the angle between the eyes and the camera, which only works if the screen is upright. We made the limits part of the design: an instruction to set the screen upright, a checklist for what the camera cannot see, and the rule that every measurement can be corrected before the report.

**Making live camera feedback accessible.** A posture banner that updates 30 times a second is useless, even harmful, for a screen-reader user. We write status messages only when they change, keep the changing score out of the live region, and give everyone a camera-free path (questions only, phone-angle check, stretches and habits).

**Three languages and large text without breaking layouts.** Arabic needs a right-to-left layout, and 150% text broke five app screens the first time we tested it. An automated reflow test now checks every page and screen.

*(Add the challenges from testing, team organisation, recruiting school students and assistive-technology users, etc.)*

## Which heuristics and guidelines did we prioritise, and how?

| Priority | How it was applied |
|---|---|
| **H1 Visibility of system status** | Step indicator and scan progress, live AR overlay with measured values, timer rings, "Stretch 2 of 6", announced screen changes |
| **H3 User control and freedom** | Every camera result is editable; Back keeps answers; pause or skip stretches; untick habits; delete all data |
| **H6 Recognition rather than recall** | Visible choices instead of typing; habits always listed; tips state their reason |
| **H10 Help and documentation** | Annotated ideal-setup illustration, Help and FAQ, onboarding, assistant |
| **WCAG 2.2 AA (POUR)** | Contrast tokens (41 pairs measured), labels and fieldsets, keyboard access, reflow at 150%, reduced motion, quiet live regions; axe-core: 0 failing elements on 37 pages and states |

## Key changes made from feedback and testing

1. **Camera status no longer floods screen readers** (expert review against WCAG 4.1.3).
2. **No horizontal scrolling at 150% text**: five app screens fixed (automated reflow test).
3. **Tips mix desk, habit, risk and school-level advice** instead of being all from the desk check (end-to-end test).
4. **French and Arabic desk questions to the assistant get the right answer** (unit tests).
5. **Skip link stays the first Tab stop** on the desk-check page (keyboard test).
6. **Form-field borders raised to 3:1** (WCAG 1.4.11 review).
7. *(Add the top 3 changes from your usability sessions here. The guidelines put this question in bold.)*

## What we would do next

- Run a second testing round with more school students and assistive-technology users.
- Calibrate distance per camera (a card held at a known distance) and add a side-view posture mode.
- A WebXR / 360° ideal-desk scene for the Help page.
- Proofread and validate the French and Arabic SUS translations.
