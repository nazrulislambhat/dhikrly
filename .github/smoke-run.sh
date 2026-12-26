#!/usr/bin/env bash
source .github/smoke.sh
down() { adb shell input swipe 160 450 160 220 500; sleep 1; }
{
adb install -r -g dhikrly.apk; launch; onboard
tap_text "Qur"; sleep 3; shot quran-tab
tap_text "Settings"; sleep 3; shot quran-settings
down; shot quran-settings-2
adb shell input keyevent 4; sleep 2
tap_text "More"; sleep 3; shot more-tools
down; down; shot more-tools-2
tap_text "Insights"; sleep 3; shot insights
adb shell input keyevent 4; sleep 2
tap_text "Jumu"; sleep 3; shot jumuah
adb shell input keyevent 4; sleep 2
tap_text "Dhikr"; sleep 3; down; down; shot adhkar-count
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime" logcat.txt | tail -200 > logcat-short.txt || true
