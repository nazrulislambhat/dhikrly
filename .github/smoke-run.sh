#!/usr/bin/env bash
source .github/smoke.sh
down() { adb shell input swipe 160 450 160 220 400; sleep 0.7; }
{
adb shell cmd uimode night yes; sleep 2
adb install -r -g dhikrly.apk; launch; onboard
shot today-dark; down; shot where-card
tap_text "Use my location"; sleep 8; shot after-locate
echo "card after locate: $(find_text 'Are these times' && echo still-there || echo gone)"
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -E "flutter|FATAL|AndroidRuntime" logcat.txt | tail -100 > logcat-short.txt || true
