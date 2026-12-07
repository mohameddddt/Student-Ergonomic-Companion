"""WCAG 2.2 contrast check for every colour pair used by the companion.

Run from the repository root:  python tools/contrast_check.py
Exits with status 1 if any pair falls below its required ratio, so it can be
used as a CI check. Text needs 4.5:1 (AA normal text); large text and
non-text UI parts (icons, borders, switches, focus rings) need 3:1.

The "baseline" rows are the colours of our previous prototype (the SomaTrack
audit website, evaluated in docs/05-heuristic-evaluation.md). They are
expected to fail and are kept for the before/after comparison.
"""
from __future__ import annotations

import sys


def _channel(c: float) -> float:
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return 0.2126 * _channel(r) + 0.7152 * _channel(g) + 0.0722 * _channel(b)


def ratio(fg: str, bg: str) -> float:
    hi, lo = sorted((luminance(fg), luminance(bg)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


# (where, foreground, background, required ratio)
PAIRS = [
    # ---- baseline: previous prototype (expected to fail)
    ("baseline: secondary text on white", "#86868b", "#ffffff", 4.5),
    ("baseline: white text on green button", "#ffffff", "#34c759", 4.5),
    ("baseline: green text on white", "#34c759", "#ffffff", 4.5),
    ("baseline: orange severity text", "#ff9500", "#ffffff", 4.5),
    ("baseline: red severity text", "#ff3b30", "#ffffff", 4.5),
    # ---- light theme (website + app share these tokens)
    ("light: text on white", "#15202b", "#ffffff", 4.5),
    ("light: text on page background", "#15202b", "#f4f7f8", 4.5),
    ("light: muted text on white", "#5b6168", "#ffffff", 4.5),
    ("light: muted text on page background", "#5b6168", "#f4f7f8", 4.5),
    ("light: muted text on surface-2 (steps, chips)", "#5b6168", "#e7eef0", 4.5),
    ("light: muted text on hero tint", "#5b6168", "#e0f2f3", 4.5),
    ("light: brand text on white", "#0b6b73", "#ffffff", 4.5),
    ("light: brand text on page background", "#0b6b73", "#f4f7f8", 4.5),
    ("light: brand text on brand-soft (tags, active nav)", "#0b6b73", "#e0f2f3", 4.5),
    ("light: white on brand button", "#ffffff", "#0b6b73", 4.5),
    ("light: white on brand hover", "#ffffff", "#085a61", 4.5),
    ("light: status good chip", "#1f7a36", "#e3f4e7", 4.5),
    ("light: status warn chip", "#b25000", "#fff1e0", 4.5),
    ("light: status bad chip", "#d70015", "#ffe5e7", 4.5),
    ("light: very-high severity chip (app)", "#8e0010", "#ffd6da", 4.5),
    ("light: warm accent icon (non-text)", "#b25000", "#fff1e0", 3.0),
    ("light: control borders, switches (non-text)", "#5b6168", "#ffffff", 3.0),
    ("light: focus ring on white (non-text)", "#0b6b73", "#ffffff", 3.0),
    # ---- dark theme
    ("dark: text on surface", "#eef2f4", "#161b1e", 4.5),
    ("dark: text on page background", "#eef2f4", "#0b0f11", 4.5),
    ("dark: muted text on surface", "#aab2b8", "#161b1e", 4.5),
    ("dark: muted text on surface-2", "#aab2b8", "#232a2e", 4.5),
    ("dark: muted text on hero tint", "#aab2b8", "#10292b", 4.5),
    ("dark: brand text on surface", "#4fd1d9", "#161b1e", 4.5),
    ("dark: brand text on brand-soft", "#4fd1d9", "#10292b", 4.5),
    ("dark: text on brand button", "#00292c", "#4fd1d9", 4.5),
    ("dark: status good chip", "#30d158", "#0f2e18", 4.5),
    ("dark: status warn chip", "#ff9f0a", "#3a2600", 4.5),
    ("dark: status bad chip (web)", "#ff6961", "#3d1210", 4.5),
    ("dark: control borders (non-text)", "#aab2b8", "#161b1e", 3.0),
    # ---- colour-blind palette (Okabe-Ito based)
    ("cvd light: good chip", "#0060a8", "#e1efff", 4.5),
    ("cvd light: warn chip", "#9a5b00", "#fff3d6", 4.5),
    ("cvd light: bad chip", "#b33c00", "#ffe4d6", 4.5),
    ("cvd dark (web): good chip", "#56b4e9", "#0b2233", 4.5),
    ("cvd dark (web): warn chip", "#f0e442", "#2e2a00", 4.5),
    ("cvd dark (web): bad chip", "#e69f00", "#33240a", 4.5),
    # ---- high contrast
    ("high contrast light: brand text on white", "#004a50", "#ffffff", 7.0),
    ("high contrast dark: brand text on surface", "#7ff3f9", "#161b1e", 7.0),
    ("high contrast dark: focus ring (non-text)", "#ffd400", "#161b1e", 3.0),
    # ---- camera banners (white text on the opaque banner colours)
    ("camera: status on 'good' banner", "#ffffff", "#145a28", 4.5),
    ("camera: status on 'bad' banner", "#ffffff", "#961414", 4.5),
]


def main() -> int:
    failures = 0
    print(f"{'Pair':52} {'FG':8} {'BG':8} {'Ratio':>6}  Need   Result")
    for name, fg, bg, need in PAIRS:
        r = ratio(fg, bg)
        ok = r >= need
        expected_fail = name.startswith("baseline")
        if not ok and not expected_fail:
            failures += 1
        status = "PASS" if ok else ("FAIL (baseline)" if expected_fail else "FAIL")
        print(f"{name:52} {fg:8} {bg:8} {r:6.2f}  {need:>3}:1 {status}")
    print(f"\n{failures} failing pair(s) in the companion's themes.")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
