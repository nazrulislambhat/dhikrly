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
tab 160; sleep 2
find_tap "Al-Baqarah"; sleep 12
tap_text "Pages"; sleep 14; shot pages-arabic
tap_text "Settings"; sleep 3
adb shell input swipe 160 560 160 200 400; sleep 2; shot settings
tap_text "Translation on the page"; sleep 1
tap_text "Transliteration on the page"; sleep 1; shot settings-on
adb shell input keyevent 4; sleep 4; shot pages-notes
adb shell input swipe 160 500 160 200 400; sleep 2; shot pages-notes-scrolled
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "flutter|FATAL|AndroidRuntime|Adhan|ForegroundService" logcat.txt | tail -200 > logcat-short.txt || true
