#!/usr/bin/env bash
# Drives Dhikrly on the emulator by the words on screen (uiautomator), and
# records a screenshot and whether the app is alive after every step.
set -u
PKG=com.stacknothing.dhikrly
n=0
shot() { n=$((n+1)); adb shell screencap -p /sdcard/s.png; adb pull -q /sdcard/s.png "out/$(printf %02d $n)-$1.png"; }
alive() { adb shell pidof $PKG >/dev/null && echo "alive" || echo "DEAD"; }
tap_text() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb pull -q /sdcard/ui.xml ui.xml 2>/dev/null
  b=$(python3 - "$1" <<'PY'
import re,sys
t=sys.argv[1]; x=open('ui.xml',encoding='utf-8').read()
for m in re.finditer(r'<node [^>]*>', x):
    n=m.group(0)
    txt=(re.search(r'text="([^"]*)"',n) or [None,''])[1]+' '+(re.search(r'content-desc="([^"]*)"',n) or [None,''])[1]
    if t in txt:
        b=re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n)
        x1,y1,x2,y2=map(int,b.groups()); print((x1+x2)//2,(y1+y2)//2); break
PY
)
  LAST_Y=${b#* }
  if [ -n "$b" ]; then adb shell input tap $b; echo "tapped '$1' at $b: $(alive)"; else echo "no '$1' on screen: $(alive)"; fi
  sleep 3
}
find_text() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull -q /sdcard/ui.xml ui.xml 2>/dev/null
  grep -q "$1" ui.xml
}
tap_scroll() {
  for i in 1 2 3 4 5 6 7 8; do
    if find_text "$1"; then tap_text "$1"; return; fi
    adb shell input swipe 160 200 160 420 400; sleep 1
  done
  echo "never found '$1'"
}
launch() { adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 15; }
onboard() {
  tap_text "Get started"; tap_text "Start without an account"; tap_text "Not now, use"
  tap_text "Turn on prayer chimes"; sleep 3; tap_text "Allow"; sleep 3; shot onboarded
}
haptics() {
  tap_text "More"; sleep 2
  for i in 1 2 3 4 5 6; do adb shell input swipe 160 420 160 100 400; sleep 1; done
  shot more-bottom
  tap_text "Not now"; tap_scroll "Haptics"; adb shell input tap 270 $LAST_Y; sleep 2; shot haptics-on; echo "haptics on: $(alive)"
  for t in "Today" "Qibla" "Dhikr" "Qur" "Prayer" "More" "Today"; do tap_text "$t"; done
  for i in 1 2 3 4 5 6 7 8; do adb shell input tap 160 $((120 + i*55)); sleep 1; echo "tap $i: $(alive)"; done
  sleep 8; shot after-haptics; echo "after haptics: $(alive)"
  adb shell dumpsys window | grep -iE "Application Not Responding|isn.t responding" && echo "ANR dialog shown" || true
}
explore() {
  shot home
  for t in "Qur" "Dhikr" "More" "Today" "Qibla"; do tap_text "$t"; shot "$(echo $t | tr -dc a-zA-Z)"; done
  adb shell input keyevent 4; sleep 2
  for i in 1 2 3 4 5 6; do adb shell input tap 160 $((150 + i*60)); sleep 1; done
  sleep 5; shot after-taps; echo "after taps: $(alive)"
  adb shell dumpsys window | grep -iE "Application Not Responding|isn.t responding" && echo "ANR dialog shown" || true
}
mkdir -p out
