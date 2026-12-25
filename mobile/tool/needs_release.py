#!/usr/bin/env python3
"""Says whether Android has something new to get.

curl -fsSL .../update.json | python3 tool/needs_release.py   (from mobile/)
Prints true when assets/whats_new.json has a later version than the one
already published, or when nothing has been published yet (empty input).
"""
import json
import pathlib
import sys


def number(version):
    return [int(x) for x in version.split(".")]


newest = json.loads(pathlib.Path("assets/whats_new.json").read_text())[0]["version"]
text = sys.stdin.read().strip()
if not text:
    print("true")
else:
    print("true" if number(newest) > number(json.loads(text)["version"]) else "false")
