#!/usr/bin/env bash
source .github/smoke.sh
down() { adb shell input swipe 160 450 160 220 500; sleep 1; }
tab() { adb shell input tap $1 584; sleep 3; }
scroll_to() { for i in 1 2 3 4 5 6 7 8 9 10; do find_text "$1" && { tap_text "$1"; return; }; down; done; echo "never found '$1'"; }
{
adb install -r -g dhikrly.apk; launch; onboard
tab 160; scroll_to "Offline"; sleep 2
tap_text "Download the whole Qur"; sleep 2; shot confirm
tap_text "Download the whole Qur"; sleep 8; shot started
echo "== leave the app and turn the screen off"
adb shell input keyevent 3; sleep 3; adb shell input keyevent 26; sleep 120
adb shell input keyevent 26; sleep 2; adb shell input swipe 160 500 160 100 300; sleep 2
adb shell cmd statusbar expand-notifications; sleep 2; shot notification-after-2min
adb shell dumpsys activity services com.stacknothing.dhikrly | grep -iE "DownloadService|isForeground" | head -5
adb shell cmd statusbar collapse; sleep 1
adb shell monkey -p com.stacknothing.dhikrly -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 4; shot back-in-app
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime|DownloadService|ForegroundService" logcat.txt | tail -300 > logcat-short.txt || true
