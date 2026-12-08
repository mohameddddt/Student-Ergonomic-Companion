# 9. Use of AI tools

The guidelines ask us to state which AI tools we used, what for, and how we checked their output. **Review and complete this page:** add any other tools the team used (for example ChatGPT or Gemini for brainstorming, image generators, translation tools) and remove anything you did not use.

| Tool | Purpose | How the output was checked and adapted |
|---|---|---|
| **Claude Code** (Anthropic, Claude Opus model, in VS Code) | Expert heuristic review of our previous prototype; designing and coding the website, the app and the shared AR, habit and stretch engines; drafting EN/FR/AR interface text; drafting the personas, this documentation, the video script and the slides; writing the test, audit, contrast and chart scripts | Nothing was taken on trust. 42 unit checks, two end-to-end browser test suites (website and app), an axe-core audit of 37 pages and states, a contrast script (77 pairs) and an i18n checker were run, and the bugs they found were fixed (see [05, round 1](05-heuristic-evaluation.md#round-1-companion-v1-this-repository)). Survey figures were taken from the aggregated data. **Team to do:** native speakers proofread the French and Arabic; team members repeat the heuristic evaluation on their own; one persona is rewritten by hand from interviews |
| **MediaPipe Pose Landmarker** (Google, machine-learning model) | *Inside the product:* on-device pose estimation for the AR desk check and the posture check | Measurement functions unit-tested with synthetic landmarks; thresholds relative to the user's own calibration; **team to test** on real faces in different lighting |
| **axe-core** (Deque, rule-based, not generative AI) | Automated WCAG audit | Combined with manual keyboard, screen-reader and zoom checks |
| *Add:* … | | |

## Principles we followed

1. **AI drafts, humans decide.** AI-generated personas and text are drafts; the team checks them against the survey and the interviews, and makes at least one persona by hand.
2. **No invented data.** Usability-test results, interview quotes and team names stay as placeholders until the team collects them. The AI did not invent participants or scores.
3. **Verify, don't trust.** Every accessibility and contrast claim is backed by a tool whose output is saved in [`assets/audits/`](assets/audits/) or reproducible with [`tools/`](../tools/).
4. **Safety in the product.** The in-app assistant uses vetted rules instead of a generative model, so it cannot give unsafe medical advice; camera features never upload video.
