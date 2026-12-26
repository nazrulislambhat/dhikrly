#!/usr/bin/env bash
source .github/smoke.sh
down() { adb shell input swipe 160 450 160 220 400; sleep 0.7; }
top() { for i in 1 2 3 4 5 6; do adb shell input swipe 160 150 160 500 150; done; sleep 1; }
tab() { adb shell input tap $1 584; sleep 2; }
mark() { adb shell log -t SMOKE "step $1"; echo "== $1"; }
find_tap() { for i in $(seq 1 14); do find_text "$1" && { tap_text "$1"; return 0; }; down; done; echo "NOT FOUND '$1'"; return 1; }
visit() { # $1 tab x, $2 text, $3 name
  mark "$3"; tab $1; top
  if find_tap "$2"; then sleep 2; shot "$3"; down; down; down; shot "$3-low"; adb shell input keyevent 4; sleep 2; fi
  echo "$3: $(alive)"
  adb shell dumpsys window | grep -qiE "Application Not Responding" && echo "ANR on $3" || true
}
pass() {
  P=$1
  mark "$P today"; tab 55; top; shot "$P-today"; down; down; shot "$P-today2"; down; down; down; shot "$P-today3"
  mark "$P prayer"; tab 107; top; shot "$P-prayer"
  for c in "Insights" "Your masjid" "Log"; do tap_text "$c"; shot "$P-prayer-$(echo $c|tr -dc a-zA-Z)"; done
  mark "$P quran"; tab 160; top; shot "$P-quran"
  mark "$P dhikr"; tab 212; top
  for c in "Adhk" "My du" "Tasb" "10k"; do tap_text "$c"; shot "$P-dhikr-$(echo $c|tr -dc a-zA-Z)"; done
  adb shell input swipe 300 103 20 103 300; sleep 1; tap_text "Duʿāʾ"; shot "$P-dhikr-duas"
  for t in "Qibla" "Masjids" "Halal check" "The 99 Names" "Sunnah" "Ramadan" "Jumuʿah" "Insights" "Zakāt" "ʿUmrah" "Books" "Qaḍāʾ"; do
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
