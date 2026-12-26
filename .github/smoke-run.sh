#!/usr/bin/env bash
source .github/smoke.sh
down() { adb shell input swipe 160 450 160 220 500; sleep 1; }
tab() { adb shell input tap $1 584; sleep 3; }
scroll_to() { for i in 1 2 3 4 5 6 7 8 9 10; do find_text "$1" && { tap_text "$1"; return; }; down; done; echo "never found '$1'"; }
{
adb install -r -g dhikrly.apk; launch; onboard
tab 160; scroll_to "Offline"; sleep 2; shot downloads
tap_text "Juzʾ 1,"; sleep 4; shot started
echo "== to background"; adb shell input keyevent 3; sleep 20
adb shell cmd statusbar expand-notifications; sleep 2; shot notification-20s
adb shell cmd statusbar collapse; sleep 100
adb shell cmd statusbar expand-notifications; sleep 2; shot notification-2min
adb shell cmd statusbar collapse; sleep 60
echo "process after 3 min in background: $(alive)"
adb shell dumpsys activity services com.stacknothing.dhikrly | grep -iE "DownloadService|isForeground" | head -5
adb shell monkey -p com.stacknothing.dhikrly -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 4; shot back-in-app
echo "== airplane mode"
adb shell cmd connectivity airplane-mode enable; adb shell svc wifi disable; adb shell svc data disable; sleep 5
adb shell ping -c 1 -W 2 8.8.8.8 >/dev/null 2>&1 && echo "STILL ONLINE" || echo "offline confirmed"
adb shell am force-stop com.stacknothing.dhikrly; sleep 1; launch
shot today-offline
tab 107; shot prayer-offline
tab 212; shot dhikr-offline
tab 160; sleep 2; scroll_to "Al-Baq"; sleep 5; shot baqarah-offline
tap_text "Play from here"; sleep 8; shot playing-offline
adb shell dumpsys media_session | grep -iE "state=PlaybackState \{state=[0-9]" | head -3
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime|DownloadService|ForegroundService" logcat.txt | tail -300 > logcat-short.txt || true
