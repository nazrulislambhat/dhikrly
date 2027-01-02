#!/usr/bin/env bash
source .github/smoke.sh
down() { adb shell input swipe 160 450 160 220 400; sleep 0.8; }
tab() { adb shell input tap $1 584; sleep 2; }
ypos() { python3 - "$1" <<'PY'
import re,sys
t=sys.argv[1]; x=open('ui.xml',encoding='utf-8').read()
for m in re.finditer(r'<node [^>]*>', x):
    n=m.group(0)
    txt=(re.search(r'text="([^"]*)"',n) or [None,''])[1]+' '+(re.search(r'content-desc="([^"]*)"',n) or [None,''])[1]
    if t in txt:
        b=re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n); print((int(b.group(2))+int(b.group(4)))//2); break
PY
}
find_tap() { for i in $(seq 1 14); do if find_text "$1"; then y=$(ypos "$1"); if [ -n "$y" ] && [ "$y" -gt 500 ]; then adb shell input swipe 160 400 160 250 400; sleep 1; continue; fi; tap_text "$1"; return 0; fi; down; done; echo "NOT FOUND '$1'"; return 1; }
{
adb install -r -g first.apk; launch; onboard
sleep 5; shot old-version
adb logcat -c
adb install -r dhikrly.apk; echo "installed new"
launch; sleep 8; shot new-version
echo "alive after update: $(alive)"
echo "--- crash"
adb logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime|Caused by|at com\.|at androidx\.|at io\.flutter|Exception|Error" | grep -v "^.*W/" | head -60
echo "--- second launch"
adb logcat -c; launch; sleep 8; echo "alive: $(alive)"
adb logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime" -A25 | head -50
echo "--- fresh install"
adb uninstall com.stacknothing.dhikrly >/dev/null; adb logcat -c
adb install -r -g dhikrly.apk; launch; sleep 8; echo "alive fresh: $(alive)"; onboard; sleep 3; shot fresh-onboarded; echo "alive after onboarding: $(alive)"
adb shell dumpsys jobscheduler | grep -oE "com.stacknothing.dhikrly/androidx.work[^ ]*" | sort -u | head -3
for id in $(adb shell dumpsys jobscheduler | grep -oE "JOB #u0a[0-9]+/[0-9]+: [0-9a-f]+ com.stacknothing.dhikrly/androidx.work" | sed -E "s#JOB \#u0a[0-9]+/([0-9]+).*#\1#" | sort -u); do adb shell cmd jobscheduler run -f com.stacknothing.dhikrly $id; done
sleep 30; adb logcat -d | grep -E "RefreshWorker|FATAL" | tail -4
adb logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime" -A25 | head -50
echo "end"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime|Adhan|ForegroundService" logcat.txt | tail -200 > logcat-short.txt || true
