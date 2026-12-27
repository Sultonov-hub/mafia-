# ESIMDA

**Raqamli xotirangiz yana siz bilan!** — QMG EMPIRE · Powered by AI

Android 10+ uchun raqamli xotirani izlash va tiklash ilovasi. Package: `uz.qmgempire.esimda`, versiya 1.0.2.
Internet ruxsati yo‘q: hech qanday ma’lumot telefondan chiqmaydi.

## Nima ishlaydi

| Bo‘lim | Amalda nima qiladi |
|---|---|
| Tezkor skaner | MediaStore, Android savati (11+), ilovalar savati, yashirin papkalar, thumbnaillar |
| Chuqur skaner | Kengaytmasiz fayllarni imzosidan tanish, `imgcache`/`thumbdata` ichidan rasm ajratish, SHA-256 dublikatlar |
| Backup/obraz | ZIP ichini ochish, `.img`/`.dd` dan o‘chirilgan fayllarni imzo bo‘yicha ajratish (carving) |
| Tiklash | Nusxani `ESIMDA` papkasiga yoki tanlangan joyga yozadi. Manbaga yozilmaydi |
| SMS, kontakt, qo‘ng‘iroq | Shifrlangan arxiv yuritadi, keyin nima o‘chirilganini solishtirib topadi. Kontakt va qo‘ng‘iroqni qaytaradi |
| Telegram | Desktop eksporti: JSON va HTML, papka yoki ZIP |
| Instagram | Account Information arxivi: JSON xabarlar va media |
| WhatsApp | «Chatni eksport qilish» ZIP/TXT, papkadagi media, lokal zaxirani aniqlash |
| AI tahlil | Rasm mazmuni (ML Kit, telefonning o‘zida), o‘xshash rasmlar (dHash), yillar, buzilganlar |
| Root (tajribaviy) | Faqat o‘qish: galereya keshi va SD karta bloklari |

## Nima ishlamaydi va nega

- **Ichki xotiradan butunlay o‘chirilgan fayl.** Android 10+ fayllarni alohida kalit bilan shifrlaydi (FBE), bo‘shagan joyni TRIM tozalaydi. Alternativ: savat, thumbnail, kesh, zaxira.
- **O‘chirilgan SMS.** Android uni ilovalarga bermaydi. Alternativ: oldindan yaratilgan arxiv. SMS’ni qaytarib yozish faqat asosiy SMS ilovasiga ruxsat etilgan, shuning uchun `.xml` eksport beriladi.
- **WhatsApp `.crypt14/15`.** Shifrlangan, chetlab o‘tilmaydi: faqat WhatsApp’ning o‘zi tiklaydi.
- **Ijtimoiy tarmoq serveridagi o‘chirilgan xabarlar.** Hech qaysi ilova qaytara olmaydi.

## Tuzilishi

```
core/     sof Kotlin: formatlar, carving, baholash, eksport o‘quvchilar (Androidsiz test qilinadi)
data/     Room baza, DataStore sozlamalar
scan/     skaner, root, tiklash, AI, import, WorkManager ishlari
records/  SMS/kontakt/qo‘ng‘iroq arxivi (Android Keystore + AES-GCM)
ui/       Jetpack Compose ekranlari
```

Yangi til: barcha matnlar `t("...")` orqali o‘tadi. `Lang.table` ga o‘zbekcha → tarjima lug‘ati yuklansa, interfeys o‘sha tilda chiqadi.

## APK yig‘ish

1. Android Studio’da loyihani oching (JDK 17, SDK 36).
2. Loyiha ildiziga `keystore.properties` qo‘ying:
   ```
   storeFile=esimda.jks
   storePassword=...
   keyAlias=esimda
   keyPassword=...
   ```
3. `./gradlew testDebugUnitTest assembleRelease` → `app/build/outputs/apk/release/`

`-Plite` qo‘shilsa, SMS va qo‘ng‘iroqlar bo‘limisiz variant chiqadi. Play Protect ayrim davlatlarda SMS o‘qiydigan, brauzer yoki messenjerdan olingan APK’ni bloklaydi, shuning uchun tarqatiladigan APK shu variant.

Kalit va parol repoga yuklanmaydi (`.gitignore`). Kalit yo‘qolsa, ilovani yangilab bo‘lmaydi: zaxirasini saqlang.

## Testlar

`app/src/test` — 17 ta test, jumladan haqiqiy FAT kartadan `mdel` bilan o‘chirilgan 7 ta faylni baytma-bayt tiklash.
`app/src/androidTest` + `scripts/device-test.sh` — emulyatorda (Android 10, 11, 12, 14) skaner, tiklash, import, arxiv, AI va barcha ekranlar.

Google Play uchun eslatma: «Barcha fayllar», SMS va qo‘ng‘iroqlar ruxsati alohida ariza talab qiladi va rad etilishi mumkin.
