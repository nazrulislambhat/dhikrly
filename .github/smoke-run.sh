#!/usr/bin/env bash
source .github/smoke.sh
{
adb install -r -g dhikrly.apk; launch; onboard
shot today-top
tap_text "Dhikr"; sleep 3
tap_text "My du"; sleep 3; shot mine-list
tap_text "Start with"; sleep 3; shot flow-1
tap_text "Complete"; sleep 2; shot flow-2
for i in 1 2 3 4 5 6; do find_text "Complete all" && break; tap_text "Skip"; sleep 1; done
shot counted
tap_text "+1"; sleep 1; tap_text "+1"; sleep 1; shot counted-2
tap_text "Complete all"; sleep 2; shot after-all
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime" logcat.txt | tail -200 > logcat-short.txt || true
