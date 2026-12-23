#!/usr/bin/env bash
# Haqiqiy Android tizimida modul, tarmoq va interfeys testlari, so'ng release APK sinovi.
set -uo pipefail
PKG=uz.qmg.mediadownloader
OUT=${OUT:-out}; mkdir -p "$OUT"
adb shell settings put global hide_error_dialogs 1 # emulyator launcheri xato oynasi ekranni to'smasin
adb install -r -t app/build/outputs/apk/debug/app-debug.apk
adb install -r -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb logcat -c
adb shell am instrument -w -r $PKG.test/androidx.test.runner.AndroidJUnitRunner | tee "$OUT/instrument.txt" | grep -E "^(OK|FAILURES|Tests run)|test=|Error|Exception|at uz\.qmg" | sort -u | head -80
adb exec-out run-as $PKG tar c files/shots > "$OUT/shots.tar" 2>/dev/null || true
adb logcat -d | grep -E "QMG live|AndroidRuntime|FATAL|uz\.qmg.*(Exception|Error)" | cut -c1-900 > "$OUT/log.txt"
adb uninstall $PKG.test; adb uninstall $PKG

echo "--- release APK ---"
adb install -g "$RELEASE_APK"
adb logcat -c
adb shell am start -W -n $PKG/.MainActivity -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT "https://commons.wikimedia.org/wiki/File:Example.jpg"
tap() { # matni bo'yicha bosish
  for _ in $(seq 1 25); do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull -q /sdcard/ui.xml ui.xml >/dev/null 2>&1
    xy=$(python3 - "$1" <<'P'
import re,sys
s=open('ui.xml',encoding='utf-8').read()
for n in re.findall(r'<node[^>]*>',s):
    if f'text="{sys.argv[1]}"' in n:
        a,b,c,d=map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups()); print((a+c)//2,(b+d)//2); break
P
)
    [ -n "$xy" ] && { adb shell input tap $xy; echo "bosildi: $1"; return 0; }
    [ -n "${2:-}" ] && adb shell input swipe 300 900 300 400 200
    sleep 2
  done
  echo "TOPILMADI: $1"; return 1
}
SMOKE=ok
tap "Tekshirish" || SMOKE=fail
sleep 4
tap "Yuklab olish" scroll || SMOKE=fail
sleep 10
tap "Yuklangan" || SMOKE=fail
sleep 3
adb exec-out screencap -p > "$OUT/release_downloads.png"
adb shell content query --uri content://media/external/images/media --projection _display_name:_size > "$OUT/media.txt"
grep -q "Example" "$OUT/media.txt" || SMOKE=fail
adb logcat -d -b crash > "$OUT/release_crash.txt"
grep -q "$PKG" "$OUT/release_crash.txt" && SMOKE=fail
echo "RELEASE_SMOKE=$SMOKE" | tee "$OUT/smoke.txt"
grep -qE "^OK \(" "$OUT/instrument.txt" && [ "$SMOKE" = ok ]
