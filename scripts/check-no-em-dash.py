#!/usr/bin/env python3
"""Fail if an em dash slipped back into the site."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NEEDLES = ("\u2014", "&mdash;", "&#8212;", "&#x2014;", "&#X2014;")
EXTS = {".html", ".css", ".js", ".xml", ".md", ".txt"}
bad = []
for path in ROOT.rglob("*"):
    if not path.is_file() or path.suffix not in EXTS:
        continue
    if any(part in {".git", "node_modules"} for part in path.parts):
        continue
    text = path.read_text(encoding="utf-8")
    for needle in NEEDLES:
        if needle in text:
            bad.append(f"{path.relative_to(ROOT)} contains {needle!r}")
            break
if bad:
    print("\n".join(bad))
    sys.exit(1)
print("No em dashes.")
