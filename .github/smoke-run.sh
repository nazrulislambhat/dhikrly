#!/usr/bin/env bash
source .github/smoke.sh
{
adb logcat -c
if [ -f first.apk ]; then
  echo "== installing the older build first"; adb install -r -g first.apk; launch; onboard; explore
  echo "== updating"; adb install -r -g dhikrly.apk; launch; explore
else
  adb install -r -g dhikrly.apk; launch; onboard; explore; haptics
fi
} 2>&1 | tee steps.txt
adb root >/dev/null 2>&1; sleep 3
mkdir -p out/anr; adb pull /data/anr out/anr >/dev/null 2>&1 || true
adb shell dumpsys alarm | grep -c dhikrly > out/alarms.txt 2>/dev/null || true
adb logcat -d > logcat.txt
grep -E "dhikrly|AndroidRuntime|FATAL|ANR|flutter|audioservice|not responding" logcat.txt > logcat-short.txt || true
