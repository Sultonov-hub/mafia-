# Speaking Ustoz

Ingliz tilida gapirishni o'zbekcha ovozda o'rgatadigan Android ilova. Darslar, talaffuz va imtihon mashqi internetsiz ishlaydi.

- `app/src/main/assets/course.js` darslar matni, `lines.js` ustozning gaplari, `flow.js` dars oqimi, `score.js` baholash, `ui.js` ekranlar
- `app/src/main/assets/aud/` tayyor ovozlar. Matn o'zgarsa: `node tools/lines.js > lines.json`, keyin `tools/render.py`
- Tinglash: Vosk `vosk-model-small-en-us-0.15` (Apache 2.0), build paytida qo'shiladi
- O'zbekcha ovoz: Gapiring by Gapi (https://gapi.uz), an adaptation of Kyutai Pocket TTS, CC BY 4.0
- Inglizcha ovoz: Kokoro-82M (Apache 2.0)
- APK `speaking` branch'iga push qilinganda GitHub Actions'da yig'iladi. Imzo kaliti bu yerda saqlanmaydi.
