"""Check that every interface string exists in English, French and Arabic.

Run from the repository root:  python tools/check_i18n.py
Exits with status 1 if a key is missing, so it can run in CI.

Checks:
  - shared/content.js: the three languages have the same keys;
  - website: every data-i18n key in the HTML and every t('key') in the
    website scripts has a French and an Arabic string, and every key used
    only by scripts has an English string;
  - app: the three languages of app/js/i18n.js have the same keys, and every
    t('key') used by the app exists (in the app or the shared content).
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
KEY_RE = re.compile(r"""^\s*['"]([\w.\-]+)['"]\s*:""", re.M)
PAIR_RE = re.compile(r"""['"]([a-zA-Z][\w.\-]*)['"]\s*:""")


def dicts(path: Path, names=("en", "fr", "ar")) -> dict[str, set[str]]:
    """Return the keys of each `var <lang> = { ... };` object in a JS file."""
    src = path.read_text(encoding="utf8")
    out = {}
    for name in names:
        m = re.search(r"var %s = \{(.*?)\n  \};" % name, src, re.S)
        out[name] = set(PAIR_RE.findall(m.group(1))) if m else set()
    return out


def used_keys(paths) -> set[str]:
    keys = set()
    for p in paths:
        # Only complete keys: t('a.b') or t('a.b', vars). Keys built at runtime
        # ('dk.' + id) are covered by the shared-content check.
        keys |= set(re.findall(r"""\bt\(\s*'([a-zA-Z][\w.]*\w)'\s*[,)]""", p.read_text(encoding="utf8")))
    return keys


def main() -> int:
    problems: list[str] = []

    shared = dicts(ROOT / "shared" / "content.js")
    for lang in ("fr", "ar"):
        for k in sorted(shared["en"] - shared[lang]):
            problems.append(f"shared/content.js: '{k}' missing in {lang}")
        for k in sorted(shared[lang] - shared["en"]):
            problems.append(f"shared/content.js: '{k}' only in {lang}")
    shared_all = shared["en"]

    # ---------------------------------------------------------------- website
    web = dicts(ROOT / "website" / "js" / "strings.js")
    static: set[str] = set()
    for html in (ROOT / "website").glob("*.html"):
        src = html.read_text(encoding="utf8")
        static |= set(re.findall(r'data-i18n(?:-html)?="([^"]+)"', src))
        for attr in re.findall(r'data-i18n-attr="([^"]+)"', src):
            static |= {pair.split(":")[1].strip() for pair in attr.split(";")}
        static |= set(re.findall(r'data-title="([^"]+)"', src))
    scripts = list((ROOT / "website" / "js").rglob("*.js"))
    dynamic = used_keys(scripts)
    for k in sorted(static | dynamic):
        if k in shared_all:
            continue
        for lang in ("fr", "ar"):
            if k not in web[lang]:
                problems.append(f"website: '{k}' missing in {lang}")
    for k in sorted(dynamic - static - shared_all):
        if k not in web["en"]:
            problems.append(f"website: '{k}' used by a script but missing in en")

    # -------------------------------------------------------------------- app
    app = dicts(ROOT / "app" / "js" / "i18n.js")
    for lang in ("fr", "ar"):
        for k in sorted(app["en"] - app[lang]):
            problems.append(f"app/js/i18n.js: '{k}' missing in {lang}")
        for k in sorted(app[lang] - app["en"]):
            problems.append(f"app/js/i18n.js: '{k}' only in {lang}")
    app_used = used_keys((ROOT / "app" / "js").glob("*.js"))
    for k in sorted(app_used - app["en"] - shared_all):
        problems.append(f"app: '{k}' used but not defined")

    print(f"shared keys: {len(shared_all)} · website keys: static {len(static)}, dynamic {len(dynamic)} · app keys: {len(app['en'])}")
    if problems:
        print("\n".join(problems))
        print(f"\n{len(problems)} problem(s).")
        return 1
    print("All strings are available in English, French and Arabic.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
