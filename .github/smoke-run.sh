#!/usr/bin/env bash
source .github/smoke.sh
{
adb install -r -g dhikrly.apk; launch; onboard
tap_text "More"; sleep 3; tap_text "Not now"
for i in 1 2 3 4 5 6 7 8 9; do adb shell input swipe 160 500 160 160 600; sleep 2; shot "settings-$i"; done
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime" logcat.txt | tail -200 > logcat-short.txt || true
