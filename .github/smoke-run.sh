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
adb shell settings put global auto_time_zone 0
adb shell setprop persist.sys.timezone Asia/Kolkata
adb shell date 021910002027.00; sleep 2; echo "phone date: $(adb shell date)"
adb install -r -g dhikrly.apk; launch; onboard
tab 280; sleep 2
find_tap "Ramadan"; sleep 4; shot ramadan-today
tap_text "Missed"; sleep 2; shot missed
adb shell input swipe 160 500 160 150 400; sleep 1; adb shell input swipe 160 500 160 150 400; sleep 1; shot today-bottom
tap_text "fast to make up"; sleep 3; shot qada
adb shell input swipe 160 500 160 200 400; sleep 1; shot qada-fasts
adb shell input keyevent 4; sleep 2
adb shell input swipe 160 150 160 550 300; sleep 1; adb shell input swipe 160 150 160 550 300; sleep 1
tap_text "Month"; sleep 2; shot month
tap_text "Khatmah"; sleep 2; shot khatmah
tap_text "Mark as read"; sleep 2; shot khatmah-read
adb shell input keyevent 4; sleep 2
find_tap "Reminders"; sleep 3
for i in 1 2 3 4 5 6 7 8; do adb shell input swipe 160 500 160 150 400; sleep 1; done
shot reminders-bottom
for t in "Iftar" "Odd nights"; do
  if find_text "$t"; then y=$(ypos "$t"); adb shell input tap 285 $y; sleep 2; echo "toggled $t at $y"; fi
done
sleep 2; shot reminders-on
adb shell input keyevent 4; sleep 2; adb shell input keyevent 4; sleep 2
find_tap "Ramadan"; sleep 4
adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull -q /sdcard/ui.xml ui.xml
IFTAR=$(python3 - <<'PY'
import re
x=open('ui.xml',encoding='utf-8').read()
txt=[ (re.search(r'text="([^"]*)"',n) or [None,''])[1] for n in re.findall(r'<node [^>]*>',x)]
seen=False
for t in txt:
    if 'Ifṭār' in t: seen=True; continue
    m=re.fullmatch(r'(\d{1,2}):(\d\d) ([AP])M', t.strip())
    if seen and m:
        h=int(m.group(1))%12+(12 if m.group(3)=='P' else 0); print(f"{h:02d}{m.group(2)}"); break
PY
)
echo "iftar at $IFTAR"
adb shell dumpsys alarm | grep -c "com.stacknothing.dhikrly" | sed 's/^/dhikrly alarms: /'
if [ -n "$IFTAR" ]; then
  HH=${IFTAR:0:2}; MM=${IFTAR:2:2}; M1=$(printf %02d $((10#$MM - 1))); [ "$M1" = "-1" ] && M1=59
  adb shell date 0219${HH}${M1}2027.30; echo "phone date: $(adb shell date)"
  sleep 75
  adb shell dumpsys notification --noredact | grep -E "android.title=|android.text=|android.bigText=" | head -12
  adb shell cmd statusbar expand-notifications; sleep 3; shot iftar-shade
  adb shell input swipe 160 180 160 400 300; sleep 2; shot iftar-shade-open
fi
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime|Adhan|ForegroundService" logcat.txt | tail -200 > logcat-short.txt || true
