#!/usr/bin/env bash
source .github/smoke.sh
down() { adb shell input swipe 160 450 160 220 500; sleep 1; }
tab() { adb shell input tap $1 584; sleep 3; }
{
adb install -r -g dhikrly.apk; launch; onboard
tab 160; shot quran-tab
tap_text "Settings"; sleep 3; shot quran-settings
down; down; shot quran-settings-2
adb shell input keyevent 4; sleep 2
tab 265; down; shot more-tools
down; shot more-tools-2
tap_text "Insights"; sleep 3; shot insights
adb shell input keyevent 4; sleep 2
tap_text "The sunnahs of Friday"; sleep 3; shot jumuah
adb shell input keyevent 4; sleep 2
tab 212; down; down; down; shot adhkar-count
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime" logcat.txt | tail -200 > logcat-short.txt || true
