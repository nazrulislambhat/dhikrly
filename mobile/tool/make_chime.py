#!/usr/bin/env python3
"""Writes android_overlay/res/raw/adhan_chime.ogg: the website's prayer chime
(lib/sounds.ts playAzanChime), D5 E5 G5 A5 sine notes 0.18 s apart, each rising
in 20 ms to 0.2 and fading over 0.55 s. Needs ffmpeg.

  python3 tool/make_chime.py   (from mobile/)
"""
import math
import pathlib
import struct
import subprocess
import tempfile
import wave

RATE = 44100
NOTES = [587.33, 659.25, 783.99, 880.0]
LENGTH = 0.18 * 3 + 0.55 + 0.1
samples = [0.0] * int(RATE * LENGTH)
for i, f in enumerate(NOTES):
    start = 0.18 * i
    for n in range(int(RATE * 0.65)):
        t = n / RATE
        if t < 0.02:
            g = 0.2 * t / 0.02
        else:
            g = 0.2 * (0.0001 / 0.2) ** ((t - 0.02) / 0.53) if t < 0.55 else 0.0
        freq = f * (0.998 ** (min(t, 0.55) / 0.55))
        idx = int((start + t) * RATE)
        if idx < len(samples):
            samples[idx] += g * math.sin(2 * math.pi * freq * t)

out = pathlib.Path("android_overlay/res/raw/adhan_chime.ogg")
with tempfile.TemporaryDirectory() as tmp:
    wav = pathlib.Path(tmp) / "chime.wav"
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s * 1.8)) * 32767)) for s in samples))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-c:a", "libvorbis", "-q:a", "5", str(out)], check=True)
print(f"Wrote {out}")
