#!/usr/bin/env bash
source .github/smoke.sh
down() { adb shell input swipe 160 450 160 220 500; sleep 1; }
tab() { adb shell input tap $1 584; sleep 3; }
{
adb install -r -g dhikrly.apk; launch; onboard
tab 212; tap_text "Tasb"; sleep 2
for i in 1 2 3 4 5; do adb shell input tap 160 330; sleep 0.4; done; sleep 1; shot tasbih-5
adb shell am force-stop com.stacknothing.dhikrly; sleep 1; launch; sleep 4
tab 212; tap_text "Tasb"; sleep 2; shot tasbih-after-restart
tab 265; down; down; down; tap_text "Zak"; sleep 3; shot zakat
adb shell input keyevent 4; sleep 2
for i in 1 2 3 4 5 6 7 8; do find_text "Support Dhikrly" && break; down; done
tap_text "Support Dhikrly"; sleep 3; shot support
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime" logcat.txt | tail -200 > logcat-short.txt || true
