#!/usr/bin/env bash
source .github/smoke.sh
{
adb install -r -g dhikrly.apk; launch; onboard
for i in 1 2 3 4; do adb shell input swipe 160 500 160 160 600; sleep 2; done; shot today-list
tap_text "More"; sleep 3
for i in 1 2 3 4 5 6 7 8 9 10; do find_text "More reminders" && break; adb shell input swipe 160 450 160 250 500; sleep 1; done; tap_text "More reminders"; sleep 3; shot reminders-top
for i in 1 2 3 4; do adb shell input swipe 160 500 160 160 600; sleep 2; shot "reminders-$i"; done
tap_text "Tahajjud"; sleep 2; shot after-tahajjud
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime" logcat.txt | tail -200 > logcat-short.txt || true
