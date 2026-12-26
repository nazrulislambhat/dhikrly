#!/usr/bin/env bash
source .github/smoke.sh
{
adb install -r -g dhikrly.apk; launch; onboard
shot today-top
for i in 1 2 3; do adb shell input swipe 160 450 160 200 500; sleep 2; shot "today-$i"; done
tap_text "Prayer"; sleep 3; shot prayer-tab
tap_text "More"; sleep 3; shot more-top
adb shell input swipe 160 450 160 200 500; sleep 2; shot more-tools
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime" logcat.txt | tail -200 > logcat-short.txt || true
