#!/usr/bin/env python3
"""Writes what a release needs, from assets/whats_new.json.

python3 tool/release_notes.py BUILD APK APK_URL OUT_DIR   (from mobile/)
update.json is what installed apps (lib/services/updater.dart) and the
website's download page (app/api/android-release) read.
"""
import json
import pathlib
import sys

build, apk, url, out = int(sys.argv[1]), pathlib.Path(sys.argv[2]), sys.argv[3], pathlib.Path(sys.argv[4])
notes = json.loads(pathlib.Path("assets/whats_new.json").read_text())
out.mkdir(parents=True, exist_ok=True)
(out / "update.json").write_text(
    json.dumps(
        {"build": build, "version": notes[0]["version"], "size": apk.stat().st_size, "url": url, "notes": notes[:12]},
        ensure_ascii=False,
    )
)
lines = ["Open this page on your Android phone and tap dhikrly.apk.", ""]
for key, title in (("added", "New"), ("improved", "Better"), ("fixed", "Fixed"), ("removed", "Removed")):
    if notes[0].get(key):
        lines += [f"**{title}**", "", *(f"- {x}" for x in notes[0][key]), ""]
(out / "notes.md").write_text("\n".join(lines))
