# QMG MEDIA DOWNLOADER
Barcha media — bir joyda. `uz.qmg.mediadownloader`, Android 8.0+ (minSdk 26, targetSdk 36), Kotlin va Jetpack Compose.

## Tuzilma (`app/src/main/java/uz/qmg/mediadownloader`)
| Papka | Vazifasi |
|---|---|
| `data` | Room bazasi, modellar, sozlamalar |
| `security` | Keystore bilan shifrlangan kalitlar, URL va fayl tekshiruvi |
| `net` | OkHttp, Retrofit API'lar, tarmoq holati |
| `resolve` | Havolani tanish va har platforma uchun alohida adapter |
| `search` | O'zbekcha mavzuni tushunish, 4 ta ochiq manbadan qidiruv, 24 soatlik kesh |
| `engine` | Navbat, pauza/davom, Foreground Service, WorkManager, MediaStore |
| `ui` | 5 ta bo'lim: Bosh sahifa, Havola, AI qidiruv, Yuklangan, Sozlama |

Yangi platforma qo'shish: `PlatformAdapter` yozib, `defaultAdapters()` ro'yxatiga qo'shing.

## Yig'ish
Android Studio'da oching yoki: `./gradlew testDebugUnitTest assembleRelease`

Imzolangan APK uchun ildizga `keystore.properties` yarating (repoga qo'yilmaydi):
```
storeFile=qmg-media-release.jks
storePassword=...
keyAlias=qmg
keyPassword=...
```
Qurilma testlari: `scripts/device-test.sh` (CI'da Android 8, 11 va 15 emulyatorlarida ishlaydi).

Shrift: Manrope (SIL OFL, `OFL-Manrope.txt`).
