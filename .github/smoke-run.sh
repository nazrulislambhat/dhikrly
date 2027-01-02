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
adb root; sleep 3
adb shell settings put global auto_time 0
adb shell date 010210002027.00; sleep 2; echo "phone date: $(adb shell date)"
adb install -r -g dhikrly.apk
adb shell appops set com.stacknothing.dhikrly SCHEDULE_EXACT_ALARM allow
launch; onboard
sleep 5
alarms() {
  adb shell dumpsys alarm > alarm.txt
  python3 - <<'PY'
import re,time
t=open('alarm.txt').read()
# Alarms of the app: origWhen is the wall-clock time in ms.
ws=[int(m.group(1)) for m in re.finditer(r'Alarm\{[^}]*origWhen (\d+)[^}]*com\.stacknothing\.dhikrly\}', t)]
ws=[w for w in ws if w>1e12]
if not ws: print('app alarms: none'); raise SystemExit
print('app alarms:', len(ws), 'latest', time.strftime('%Y-%m-%d %H:%M', time.gmtime(max(ws)/1000)), 'UTC')
PY
}
echo "--- after opening on 2 January"; alarms
tab 280; sleep 2
find_tap "Ramadan"; sleep 3
for i in 1 2 3 4; do adb shell input swipe 160 500 160 150 400; sleep 1; done
tap_text "Ramadan reminders"; sleep 3
for i in 1 2 3 4 5 6 7 8 9 10; do adb shell input swipe 160 500 160 150 400; sleep 1; done
shot quiet-hours-off
adb shell input keyevent 3; sleep 2
adb shell am kill com.stacknothing.dhikrly; sleep 2
adb shell date 011110002027.00; sleep 2; echo "phone date: $(adb shell date)"
echo "--- nine days later, app not opened"; alarms
echo "--- background refresh"
adb shell dumpsys jobscheduler | grep -E "JOB #[^ ]+ [^ ]+/[0-9]+: [^ ]+ com.stacknothing.dhikrly" | head -5
for id in $(adb shell dumpsys jobscheduler | grep -oE "JOB #u0a[0-9]+/[0-9]+: [0-9a-f]+ com.stacknothing.dhikrly/androidx.work" | sed -E 's#JOB \#u0a[0-9]+/([0-9]+).*#\1#' | sort -u); do
  echo "run job $id"; adb shell cmd jobscheduler run -f com.stacknothing.dhikrly $id
done
sleep 40
echo "--- after the refresh"; alarms
adb logcat -d | grep -iE "Background refresh|WM-|RefreshWorker" | tail -8
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime|Adhan|ForegroundService" logcat.txt | tail -200 > logcat-short.txt || true
