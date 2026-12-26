#!/usr/bin/env bash
source .github/smoke.sh
down() { adb shell input swipe 160 450 160 220 400; sleep 0.7; }
top() { for i in 1 2 3 4 5 6; do adb shell input swipe 160 150 160 500 150; done; sleep 1; }
tab() { adb shell input tap $1 584; sleep 2; }
mark() { adb shell log -t SMOKE "step $1"; echo "== $1"; }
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
# Finds the words, keeps them clear of the floating tab bar, then taps them.
find_tap() {
  for i in $(seq 1 16); do
    if find_text "$1"; then
      y=$(ypos "$1")
      if [ -n "$y" ] && [ "$y" -gt 500 ]; then adb shell input swipe 160 400 160 250 400; sleep 1; continue; fi
      tap_text "$1"; return 0
    fi
    down
  done; echo "NOT FOUND '$1'"; return 1; }
visit() { # $1 tab x, $2 text, $3 name
  mark "$3"; tab $1; top
  if find_tap "$2"; then sleep 2; shot "$3"; down; down; down; shot "$3-low"; adb shell input keyevent 4; sleep 2; fi
  echo "$3: $(alive)"
  if ! adb shell dumpsys window | grep -E "mCurrentFocus" | grep -q stacknothing; then echo "left the app after $3; reopening"; adb shell monkey -p com.stacknothing.dhikrly -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 4; fi
  adb shell dumpsys window | grep -qiE "Application Not Responding" && echo "ANR on $3" || true
}
pass() {
  P=$1
  mark "$P more"; tab 265; top; shot "$P-more"; down; down; shot "$P-more2"; down; down; down; shot "$P-more3"; down; down; down; shot "$P-more4"
  for t in "Zakāt" "ʿUmrah" "Books" "Qaḍāʾ" "Sunnah" "Ramadan" "Jumuʿah" "Insights"; do
    visit 265 "$t" "$P-$(echo $t | tr -dc a-zA-Z0-9)"
  done
  for t in "Location" "Calculation" "Prayer chimes" "Morning adhk" "More reminders" "Qur’an settings" "Offline Qur" "What’s new" "Support Dhikrly" "Report a problem" "Profile"; do
    visit 265 "$t" "$P-$(echo $t | tr -dc a-zA-Z0-9)"
  done
  mark "$P qibla-from-today"; tab 55
}
{
adb install -r -g dhikrly.apk; launch; onboard
pass light
echo "== big text and dark"
adb shell settings put system font_scale 1.3; adb shell cmd uimode night yes; sleep 3
adb shell am force-stop com.stacknothing.dhikrly; launch
pass dark
echo "end: $(alive)"
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -E "SMOKE|flutter|FATAL|AndroidRuntime|RenderFlex|overflowed|Exception|E/flutter" logcat.txt > logcat-short.txt || true
