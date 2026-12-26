#!/usr/bin/env bash
source .github/smoke.sh
down() { adb shell input swipe 160 450 160 220 400; sleep 0.7; }
tab() { adb shell input tap $1 584; sleep 2; }
{
adb install -r -g dhikrly.apk; launch; onboard
down; down; shot today-tiles
tab 160; adb shell input keyevent 4; sleep 2; shot back-from-quran
echo "after back from Qur'an tab: $(alive) $(adb shell dumpsys window | grep mCurrentFocus)"
tab 265; down; down; down; down; down; down; shot more-low
adb shell settings put system font_scale 1.3; sleep 2
adb shell am force-stop com.stacknothing.dhikrly; launch
down; down; shot today-tiles-big
tab 160; sleep 1; for i in 1 2; do down; done; shot quran-big
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -E "flutter|FATAL|AndroidRuntime" logcat.txt | tail -100 > logcat-short.txt || true
