#!/usr/bin/env bash
# Haqiqiy Android tizimida: sinov fayllarini joylash, modul va interfeys testlari, so'ng release APK.
set -uo pipefail
PKG=uz.qmgempire.esimda
OUT=out; mkdir -p $OUT
API=$(adb shell getprop ro.build.version.sdk | tr -d '\r')
R=app/src/test/resources
S=/sdcard/Download/esimda-seed

grant() {
  for p in READ_SMS READ_CONTACTS WRITE_CONTACTS READ_CALL_LOG WRITE_CALL_LOG READ_EXTERNAL_STORAGE WRITE_EXTERNAL_STORAGE READ_MEDIA_IMAGES READ_MEDIA_VIDEO READ_MEDIA_AUDIO POST_NOTIFICATIONS; do adb shell pm grant $PKG android.permission.$p 2>/dev/null; done
  [ "$API" -ge 30 ] && adb shell appops set --uid $PKG MANAGE_EXTERNAL_STORAGE allow
}
# Yangi emulyatorda /sdcard bir oz keyin ulanadi: ungacha yozilgan fayllar yo'qoladi
for _ in $(seq 1 60); do adb shell 'touch /sdcard/Download/.t && ls /sdcard/Android' >/dev/null 2>&1 && break; sleep 2; done; sleep 25
adb shell mkdir -p $S /sdcard/DCIM/Camera /sdcard/Pictures/Telegram /sdcard/Pictures/.thumbnails /sdcard/.maxfiy /sdcard/Android/.Trash/com.sec.android.gallery3d /sdcard/Keshlar /sdcard/Movies /sdcard/Music
for f in foto1.jpg foto2.jpg foto3.jpg card.img.gz; do adb push $R/$f $S/ >/dev/null; done
adb shell touch $S/.nomedia
adb push $R/foto1.jpg /sdcard/DCIM/Camera/oddiy.jpg
adb push $R/foto1.jpg /sdcard/DCIM/Camera/nusxa.jpg
adb push $R/foto2.jpg /sdcard/DCIM/Camera/savatga.jpg
adb push $R/foto3.jpg /sdcard/Pictures/Telegram/tg_rasm.jpg
adb push $R/foto3.jpg /sdcard/Android/.Trash/com.sec.android.gallery3d/1700000001
adb push $R/foto2.jpg /sdcard/Pictures/.thumbnails/99999999.jpg
adb push $R/rasm.png /sdcard/Keshlar/kengaytmasiz
head -c 14000 $R/foto1.jpg > /tmp/kesik.jpg; adb push /tmp/kesik.jpg /sdcard/.maxfiy/kesik.jpg
(head -c 3001 /dev/zero; cat $R/foto1.jpg; head -c 777 /dev/zero; cat $R/foto3.jpg; head -c 999 /dev/zero) > /tmp/imgcache.0; adb push /tmp/imgcache.0 /sdcard/Keshlar/imgcache.0
adb shell mkdir -p /sdcard/MIUI/Gallery/cloud/.trashBin; adb push $R/eski.mp4 /sdcard/MIUI/Gallery/cloud/.trashBin/VID_20251105_102030.mp4
adb push $R/video.mp4 /sdcard/Movies/video.mp4; adb push $R/ovoz.mp3 /sdcard/Music/ovoz.mp3; adb push $R/hujjat.pdf /sdcard/Download/hujjat.pdf
adb emu sms send +998901234567 "Salom ESIMDA"
adb shell settings put global hide_error_dialogs 1
adb shell getprop ro.product.cpu.abilist
adb shell settings put system screen_off_timeout 1800000
sleep 5

adb install -r -t app/build/outputs/apk/debug/app-debug.apk
adb install -r -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
grant
adb logcat -c
for c in ModuleTest UiTest; do
  adb shell am instrument -w -r -e class $PKG.$c $PKG.test/androidx.test.runner.AndroidJUnitRunner > $OUT/instrument_$c.txt
  grep -E "^(OK|FAILURES|Tests run)|Error|Exception|Failure|at uz\.qmg|topilma|expected" $OUT/instrument_$c.txt | sort -u | cut -c1-700 | head -60
done
adb exec-out run-as $PKG tar c files/shots > $OUT/shots.tar 2>/dev/null || true
adb logcat -d | grep -E "System.out: ESIMDA|AndroidRuntime|FATAL|uz\.qmgempire.*(Exception|Error)" | cut -c1-3000 > $OUT/log.txt
adb uninstall $PKG.test; adb uninstall $PKG

echo "--- release APK ---"
adb install /tmp/release.apk
grant
adb logcat -c
adb shell am start -W -n $PKG/.MainActivity
tap() {
  for _ in $(seq 1 20); do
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
    sleep 2
  done
  echo "TOPILMADI: $1"; adb exec-out screencap -p > "$OUT/miss.png"; return 1
}
SMOKE=ok
# Animatsiya yoqilgan ekranda uiautomator "idle" kutib qolishi mumkin, shuning uchun qayta urinamiz
for b in "Keyingisi" "Keyingisi" "Boshlash" "Tushundim va roziman" "Davom etish"; do tap "$b" || SMOKE=fail; sleep 2; done
adb exec-out screencap -p > $OUT/release_home.png
tap "Skanerlashni boshlash" || SMOKE=fail; sleep 1
tap "Chuqur" || SMOKE=fail; sleep 1
tap "Boshlash" || SMOKE=fail; sleep 12
tap "Natijalarni ko‘rish" || SMOKE=fail; sleep 3
adb exec-out screencap -p > $OUT/release_found.png
adb logcat -d -b crash > $OUT/release_crash.txt
grep -q "$PKG" $OUT/release_crash.txt && SMOKE=fail
adb shell am crash $PKG; sleep 4
tap "Xato matnini nusxalash" || SMOKE=fail
adb exec-out screencap -p > $OUT/crash_screen.png
tap "Qayta ochish" || SMOKE=fail; sleep 3
tap "Skanerlashni boshlash" || SMOKE=fail

# Foydalanuvchiga beriladigan ARM APK, yangi o'rnatilgan holatda: ruxsatlarsiz va ruscha tizimda
echo "--- ARM APK, ruxsatsiz ---"
adb uninstall $PKG
if adb shell getprop ro.product.cpu.abilist | grep -q arm64; then
  adb logcat -c; adb logcat -b crash -c
  adb install /tmp/arm.apk || SMOKE=fail
  adb shell dumpsys package $PKG | grep -E "READ_SMS|CALL_LOG" && { echo "SMS ruxsati qolgan"; SMOKE=fail; }
  adb shell am start -W -n $PKG/.MainActivity
  for b in "Keyingisi" "Keyingisi" "Boshlash" "Tushundim va roziman" "Davom etish" "Skanerlashni boshlash" "Tezkor" "Boshlash"; do tap "$b" || SMOKE=fail; sleep 2; done
  sleep 10; adb exec-out screencap -p > $OUT/arm_noperm.png
  adb shell pidof $PKG || SMOKE=fail
  adb logcat -d -b crash > $OUT/arm_crash.txt; grep -q "$PKG" $OUT/arm_crash.txt && SMOKE=fail
  echo "ARM_TESTED" | tee $OUT/arm.txt
fi
echo "RELEASE_SMOKE=$SMOKE" | tee $OUT/smoke.txt
grep -qE "^OK \(" $OUT/instrument_ModuleTest.txt && grep -qE "^OK \(" $OUT/instrument_UiTest.txt && [ "$SMOKE" = ok ]
