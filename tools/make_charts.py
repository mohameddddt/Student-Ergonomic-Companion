"""Regenerate the report charts in docs/assets/charts/.

Inputs (all committed):
  docs/research/survey-summary.json                aggregated survey counts (n = 541)
  docs/assets/audits/baseline-somatrack-v1.json    axe-core results, previous prototype
  docs/assets/audits/axe-website.json, axe-app.json  axe-core results, this project

Run from the repository root:  python tools/make_charts.py
"""
from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
OUT = DOCS / "assets" / "charts"
OUT.mkdir(parents=True, exist_ok=True)

BRAND = "#0b6b73"      # companion teal (6.2:1 on white)
BASELINE = "#8a8a90"   # neutral "before" colour, always direct-labelled
INK = "#15202b"
MUTED = "#5b6168"
GRID = "#e5e9eb"

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "font.size": 11,
    "axes.edgecolor": GRID,
    "axes.labelcolor": MUTED,
    "xtick.color": MUTED,
    "ytick.color": INK,
    "axes.spines.top": False,
    "axes.spines.right": False,
})

summary = json.loads((DOCS / "research" / "survey-summary.json").read_text(encoding="utf8"))["summary"]


def hbar(items, title, subtitle, filename):
    items = sorted(items, key=lambda kv: kv[1])
    labels = [k for k, _ in items]
    values = [v for _, v in items]
    fig, ax = plt.subplots(figsize=(8, 0.48 * len(items) + 1.4), dpi=160)
    bars = ax.barh(labels, values, color=BRAND, height=0.62)
    for bar, v in zip(bars, values):
        ax.text(v + 1, bar.get_y() + bar.get_height() / 2, f"{v:.0f}%", va="center", color=INK, fontsize=10.5)
    ax.set_xlim(0, 105)
    ax.xaxis.grid(True, color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)
    ax.spines["left"].set_visible(False)
    ax.tick_params(axis="y", length=0)
    ax.set_xlabel("% of respondents")
    fig.suptitle(title, x=0.01, ha="left", fontsize=14, fontweight="bold", color=INK)
    ax.set_title(subtitle, loc="left", fontsize=10, color=MUTED, pad=10)
    fig.tight_layout()
    fig.savefig(OUT / filename, facecolor="white")
    plt.close(fig)


hbar(
    [
        ("Eye strain", summary["eye_strain_score_moderate_plus_pct"]),
        ("Back pain", summary["back_pain_score_moderate_plus_pct"]),
        ("Overall discomfort", summary["overall_discomfort_score_moderate_plus_pct"]),
        ("Neck strain", summary["neck_strain_score_moderate_plus_pct"]),
        ("Headache", summary["headache_score_moderate_plus_pct"]),
        ("Finger numbness", summary["finger_numbness_score_moderate_plus_pct"]),
        ("Wrist pain", summary["wrist_pain_score_moderate_plus_pct"]),
    ],
    "Most students report study-related discomfort",
    "Share reporting moderate or worse symptoms (score 2–3 on a 0–3 scale), n = 541",
    "survey-symptoms.png",
)

hbar(
    [
        ("Study slouched or lying down", summary["slouched_pct"]),
        ("No ergonomic chair", summary["no_ergonomic_chair_pct"]),
        ("Drink under 1.5 L water/day", summary["water_lt1_5_pct"]),
        ("Screen not always at eye level", summary["screen_not_eye_level_pct"]),
        ("Use a laptop trackpad", summary["trackpad_pct"]),
        ("Already have back/neck/wrist issues", summary["preexisting_pct"]),
        ("Sleep under 6 hours", summary["sleep_lt6_pct"]),
        ("Sit 8+ hours a day", summary["daily_sitting_hours_ge8_pct"]),
        ("High stress", summary["high_stress_pct"]),
    ],
    "Risky study habits are the norm, not the exception",
    "Share of respondents per habit, n = 541",
    "survey-habits.png",
)

# Automated accessibility audit (axe-core 4.10, WCAG 2.2 A/AA rules)
audits = DOCS / "assets" / "audits"
count = lambda res: sum(v["nodes"] for page in res.values() for v in page)  # noqa: E731
base = json.loads((audits / "baseline-somatrack-v1.json").read_text(encoding="utf8"))
web = json.loads((audits / "axe-website.json").read_text(encoding="utf8"))
app = json.loads((audits / "axe-app.json").read_text(encoding="utf8"))
rows = [
    (f"Previous prototype: SomaTrack website\n({len(base)} pages)", count(base), BASELINE),
    (f"Companion website\n({len(web)} pages and states)", count(web), BRAND),
    (f"Companion app\n({len(app)} screens and states)", count(app), BRAND),
]
fig, ax = plt.subplots(figsize=(8, 3.4), dpi=160)
y = range(len(rows))
bars = ax.barh(list(y), [r[1] for r in rows], color=[r[2] for r in rows], height=0.55)
for bar, r in zip(bars, rows):
    ax.text(bar.get_width() + 1, bar.get_y() + bar.get_height() / 2, f"{r[1]}", va="center", fontsize=11, color=INK, fontweight="bold")
ax.set_yticks(list(y), [r[0] for r in rows])
ax.invert_yaxis()
ax.set_xlim(0, max(r[1] for r in rows) * 1.15 + 1)
ax.xaxis.grid(True, color=GRID, linewidth=0.8)
ax.set_axisbelow(True)
ax.spines["left"].set_visible(False)
ax.tick_params(axis="y", length=0)
ax.set_xlabel("Elements failing a WCAG 2.2 A/AA rule (axe-core 4.10)")
fig.suptitle("Automated accessibility issues", x=0.01, ha="left", fontsize=14, fontweight="bold", color=INK)
ax.set_title("Lessons from the previous prototype were designed in from the start", loc="left", fontsize=10, color=MUTED, pad=10)
fig.tight_layout()
fig.savefig(OUT / "axe-audit.png", facecolor="white")
plt.close(fig)

print("charts written to", OUT)
