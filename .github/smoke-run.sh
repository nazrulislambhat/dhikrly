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
adb install -r -g dhikrly.apk; launch; onboard
tab 265; find_tap "Prayer chimes"; sleep 2; shot reminders
# Turn on Dhuhr and ʿAsr reminders (the toggle sits at the row's right edge).
for p in Dhuhr "ʿAṣr"; do find_text "$p" && y=$(ypos "$p") && adb shell input tap 285 $y; sleep 1; done
shot toggles
find_tap "Adhān"; sleep 25; shot adhan-page
adb shell dumpsys alarm | grep -c "com.stacknothing.dhikrly.ADHAN" | sed 's/^/adhan alarms set: /'
adb shell dumpsys alarm | grep -B2 -A6 "com.stacknothing.dhikrly.ADHAN" | grep -E "when|origWhen|ADHAN" | head -6
y=""; for i in 1 2 3 4 5 6 7 8; do if find_text "Mosque"; then y=$(ypos "Mosque"); [ -n "$y" ] && [ "$y" -lt 500 ] && break; fi; down; done; echo "row at $y"; adb shell input tap 290 $y; sleep 6; adb shell input tap 290 $y; sleep 4; shot playing
adb shell dumpsys activity services com.stacknothing.dhikrly | grep -iE "AdhanService|isForeground" | head -4
adb shell dumpsys audio | grep -iE "usage=USAGE_ALARM" | tail -3; adb shell cmd statusbar expand-notifications; sleep 2; shot notification; adb shell cmd statusbar collapse
adb shell dumpsys notification --noredact | grep -A3 "dhikrly_adhan" | head -8
adb shell dumpsys audio | grep -iE "USAGE_ALARM|player piid" | head -6
down; down; down; down; shot adhan-low; down; down; down; shot adhan-credits
find_text "Mosque"; y=$(ypos "Mosque"); adb shell input tap 290 $y; sleep 2
adb shell dumpsys activity services com.stacknothing.dhikrly | grep -ic AdhanService | sed "s/^/services named AdhanService after Stop: /"
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime|Adhan|ForegroundService" logcat.txt | tail -200 > logcat-short.txt || true
