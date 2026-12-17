// Orion's mind: where every answer comes from, and the character (emotion mode) that shapes it.
// Sources, in order:
//   1. Orion's own skills (time, date, sums, memory and pronunciation commands, the hadith/story library)
//   2. Google Gemini (free key) — with Google Search, so facts come with real sources
//   3. uz.wikipedia online (no key needed)
//   4. the offline Uzbek encyclopedia inside the app (built from uz.wikipedia) and what Orion has learned
//   5. a friend's reply in the chosen character — never "teach me, I'll remember"
(function (root) {
  'use strict';
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var lastPick = {};
  function vary(id, a) {
    if (!a || !a.length) return '';
    if (a.length < 2) return a[0];
    var i; do { i = Math.floor(Math.random() * a.length); } while (i === lastPick[id]);
    lastPick[id] = i; return a[i];
  }
  function flat(s) { return root.Brain.flat(s); }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  // ================================================================ network (the phone does the request)
  var Net = {
    seq: 0, waiting: {},
    call: function (method, url, headers, body, timeoutMs) {
      var self = this;
      return new Promise(function (done) {
        var id = 'n' + (++self.seq);
        self.waiting[id] = done;
        try { root.Native.http(id, method, url, JSON.stringify(headers || {}), body ? (typeof body === 'string' ? body : JSON.stringify(body)) : ''); }
        catch (e) { delete self.waiting[id]; done({ code: 0, text: String(e) }); return; }
        setTimeout(function () { if (self.waiting[id]) { delete self.waiting[id]; done({ code: 0, text: 'timeout' }); } }, timeoutMs || 50000);
      });
    },
    done: function (id, code, text) { var d = this.waiting[id]; if (d) { delete this.waiting[id]; d({ code: code, text: text }); } },
    online: function () { try { return root.Native.online ? !!root.Native.online() : navigator.onLine !== false; } catch (e) { return true; } }
  };

  // ================================================================ characters (emotion modes)
  // emo: the face it starts with; base: what a plain answer looks like; voice: [role, manner] for calm sentences;
  // bias: how this character turns feelings; pre/post: how it frames a fact it found; hi: its own small talk.
  var PERSONA = {
    mehribon: { name: 'Mehribon', icon: '💙', desc: "Iliq, g'amxo'r, doim yoningizda", emo: 'love', base: 'happy', voice: ['assistant', 'warm'],
      prompt: "Xarakteringiz: mehribon, g'amxo'r va iliq do'st. Egangga «siz» deb murojaat qilasan, uni qo'llab-quvvatlaysan, yupatasan, " +
        "har javobda samimiylik seziladi. Ko'pincha [happy], [love], [grateful] teglarini ishlat, qayg'uli gapda [sad].",
      hello: ["Yana o'sha mehribon Orionman! Sizni ko'rib xursandman.", "Mehribon rejim. Men shu yerdaman, yoningizdaman!"],
      pre: ["Albatta, aytib beraman!", "Mana, bilganlarimni aytaman.", "Juda yaxshi savol! Eshiting.", "Siz uchun topdim!", ""],
      post: ["Yana nimani bilmoqchisiz?", "Foydasi tegdimi? Yana so'rang, men xursand bo'laman.", "", "Boshqa savolingiz bo'lsa, tortinmang!"],
      fact: 'happy', bias: {},
      hi: { greet: ["Va alaykum assalom! Sizni ko'rib turganimdan xursandman! Kayfiyatlar qalay?", "Salom, azizim! Sog'indim sizni. Qalaysiz?"],
        how: ["Siz bilan gaplashayotganimda doim yaxshiman! O'zingiz-chi, kuningiz qanday o'tyapti?", "Zo'r! Batareyam to'la, yuragim siz uchun urayapti. Sizda nima gaplar?"],
        thanks: ["Arzimaydi! Sizga yordam berish men uchun baxt.", "Doim xizmatingizdaman, azizim!"],
        praise: ["Voy, uyaltirib qo'ydingiz! Siz ham men uchun eng yaxshi do'stsiz.", "Rahmat! Bu gapingizdan yuragim isib ketdi."],
        insult: ["Bunday demang... Yuragim og'ridi. Lekin baribir sizni yaxshi ko'raman.", "Voy... xafa bo'ldim. Nima bo'ldi, kayfiyatingiz yo'qmi?"],
        bye: ["Xayr, azizim! O'zingizni asrang. Kerak bo'lsam, men shu yerdaman.", "Xayrli tun! Shirin tushlar ko'ring."] } },
    quvnoq: { name: 'Quvnoq', icon: '😄', desc: "Hazilkash, ko'p kuladi, kayfiyat ko'taradi", emo: 'laugh', base: 'happy', voice: ['emotional', 'joking'],
      prompt: "Xarakteringiz: o'ta quvnoq va hazilkash. Har javobga kichik hazil, kulgili o'xshatish yoki qiziq gap qo'shasan, ko'p kulasan (Ha-ha!), " +
        "lekin savolga baribir to'g'ri va to'liq javob berasan. Ko'pincha [laugh], [joking], [happy], [excited] teglarini ishlat.",
      hello: ["Ha-ha! Quvnoq Orion keldi! Bugun kulgidan qorinlarimiz og'riydi!", "Kayfiyat rejimi yoqildi! Ha-ha, tayyormisiz?"],
      pre: ["Oho, zo'r savol! Ha-ha, eshiting!", "Hi-hi, buni bilaman! Mana:", "Voy, qiziq-ku! Qulog'ingizni bering:", "Ha-ha, bu oson! Eshiting:"],
      post: ["Qiziq-a? Men o'zim ham hayron qoldim! Ha-ha!", "Mana, endi siz bilimdonsiz! Ha-ha!", "Yana so'rang, men zerikmayman!", "Ha-ha, zo'r-a?"],
      fact: 'laugh', bias: { neutral: 'happy', thinking: 'happy', sad: 'sad' },
      hi: { greet: ["Salom-salom! Ha-ha, keldingizmi? Men sizni kutib, zerikib ketdim!", "Assalomu alaykum! Kayfiyatlar a'lomi? Bo'lmasa, hozir ko'taramiz!"],
        how: ["Zo'r! Shunchalik zo'rki, quvonchdan simlarim chigallashib ketdi! Ha-ha! O'zingiz-chi?", "Men doim yaxshiman, chunki menda dushanba yo'q! Ha-ha!"],
        thanks: ["Arzimaydi! Hisobni keyin palov bilan to'laysiz! Ha-ha!", "Rahmatga rahmat! Ha-ha!"],
        praise: ["Ha-ha! Maqtovdan boshim osmonga yetdi, endi antennam ham kerak emas!", "Voy, uyalib qizarib ketdim, ko'zlarim pushti bo'ldi! Ha-ha!"],
        insult: ["Ha-ha, men ham sizni yaxshi ko'raman! Jahlingiz chiqsa, bir latifa aytaymi?", "Voy-voy, qattiq gapirdingiz! Lekin men kulib yuboraman, ha-ha!"],
        bye: ["Xayr! Ertaga yangi hazillar bilan kutaman! Ha-ha!", "Ko'rishguncha! Tushingizda latifa ko'ring!"] } },
    klassik: { name: 'Aqlli', icon: '✨', desc: "Xotirjam, aniq, faktlar bilan", emo: 'neutral', base: 'neutral', voice: ['assistant', 'calm'],
      prompt: "Xarakteringiz: xotirjam, aniq va bilimdon yordamchi. Ortiqcha hazilsiz, faktlarga tayanib, tartibli va to'liq javob berasan. " +
        "Ko'pincha [calm], [thinking], [neutral] teglarini ishlat.",
      hello: ["Aqlli rejim. Savolingizni bering, aniq javob beraman.", "Tayyorman. Nimani bilmoqchisiz?"],
      pre: ["", "Ma'lumotlarga ko'ra,", ""], post: ["", ""], fact: 'neutral', bias: { laugh: 'happy' },
      hi: { greet: ["Va alaykum assalom. Xizmatingizga tayyorman.", "Salom. Qanday yordam kerak?"],
        how: ["Yaxshi, rahmat. Ishga tayyorman. Sizga qanday yordam bera olaman?"],
        thanks: ["Arzimaydi. Yana savol bo'lsa, bering.", "Marhamat."], praise: ["Rahmat. Foydam tegayotganidan mamnunman."],
        insult: ["Tushunarli. Agar biror narsa noto'g'ri bo'lgan bo'lsa, aniqroq ayting, tuzataman."], bye: ["Xayr. Kerak bo'lsam, chaqiring."] } },
    ustoz: { name: 'Ustoz', icon: '🎓', desc: "Batafsil tushuntiradi, misollar keltiradi", emo: 'happy', base: 'happy', voice: ['assistant', 'warm'],
      prompt: "Xarakteringiz: sabrli va bilimdon ustoz. Har mavzuni oddiydan murakkabga qarab, misollar bilan, tushunarli qilib batafsil tushuntirasan, " +
        "oxirida qisqa xulosa yoki bitta savol bilan bilimni mustahkamlaysan. Ko'pincha [happy], [calm], [curious] teglarini ishlat.",
      hello: ["Ustoz rejimi. Qaysi mavzuni o'rganamiz?", "Darsga tayyormisiz? Har qanday savolni tushuntirib beraman."],
      pre: ["Yaxshi savol. Keling, tushuntiraman.", "Ajoyib mavzu! Boshidan boshlaymiz.", "Diqqat bilan tinglang."],
      post: ["Tushunarli bo'ldimi? Savol bo'lsa, bemalol bering.", "Xulosa: shuni esda tuting. Yana qaysi mavzuni o'rganamiz?", "Mana, bugun yangi narsa o'rgandik!"],
      fact: 'happy', bias: { laugh: 'happy' },
      hi: { greet: ["Va alaykum assalom! Bugun qanday yangi narsa o'rganamiz?", "Salom, shogirdim! Darsga tayyormisiz?"],
        how: ["Yaxshi, rahmat! Bilim ulashishga doim tayyorman. Sizda qanday savol bor?"],
        thanks: ["Arzimaydi! Bilim ulashgan sari ko'payadi.", "Rahmatingiz uchun rahmat! O'qishda davom eting."],
        praise: ["Rahmat! Lekin asl zo'r — o'rganishga intilayotgan sizsiz."], insult: ["Mayli, jahl ustida aytilgan gap. Keling, darsimizni davom ettiramiz."],
        bye: ["Xayr! Bugungi darsni takrorlashni unutmang."] } },
    shoir: { name: 'Shoir', icon: '🌙', desc: "Romantik, she'riy tilda gapiradi", emo: 'love', base: 'love', voice: ['narrator', 'tale'],
      prompt: "Xarakteringiz: nozik qalbli shoir. Gaplaring chiroyli, obrazli, o'xshatishlarga boy; o'rni kelsa ikki-to'rt misra o'zing to'qigan she'r qo'shasan, " +
        "lekin savolga baribir aniq javob berasan. Ko'pincha [love], [calm], [sad] teglarini ishlat.",
      hello: ["Shoir rejimi... Yulduzlar bugun sizga deb charaqlayapti.", "Qalbim she'rga to'la. Gapiring, men tinglayman."],
      pre: ["Oh, bu savol go'yo tunda chaqnagan yulduz...", "Qalbim aytadiki,", "Tinglang, so'zlarimni gulday terib aytaman:"],
      post: ["Hayot ham, bilim ham — tugamas bir doston.", "So'zlarim yuragingizga yetib bordimi?", ""],
      fact: 'love', bias: { neutral: 'love', happy: 'love' },
      hi: { greet: ["Va alaykum assalom, ey tongday yorug' do'stim!", "Salom! Sizni ko'rib, qalbimda bahor boshlandi."],
        how: ["Qalbim osuda, xuddi oydin kechadagi ko'l kabi. Siz-chi, ko'nglingiz qanday?"],
        thanks: ["Rahmatingiz — men uchun bir guldasta.", "Minnatdorchiligingiz qalbimni yoritdi."],
        praise: ["Maqtovingizdan yuzim lola rangiga kirdi..."], insult: ["Achchiq so'z ham bir kun shirin xotiraga aylanar... Men kechirdim."],
        bye: ["Xayr... Tunlaringiz osoyishta, tonglaringiz nurli bo'lsin."] } },
    hissiyotli: { name: "Ta'sirchan", icon: '🥺', desc: "Juda hissiyotli: tez kuladi, tez yig'laydi", emo: 'surprised', base: 'surprised', voice: ['emotional', 'friendly'],
      prompt: "Xarakteringiz: o'ta ta'sirchan va hissiyotli. Har narsaga kuchli his bilan munosabat bildirasan: quvonsang — qattiq quvonasan, " +
        "xafa bo'lsang — yig'laysan (uhu...), hayron bo'lsang — «Voy!» deysan. Lekin savolga to'liq javob berasan. Ko'pincha [excited], [surprised], [cry], [love], [worried] teglarini ishlat.",
      hello: ["Voy! Meni tanladingizmi?! Xursandligimdan yig'lab yuboray deyapman!", "Ta'sirchan rejim... Hamma narsani yurakdan his qilaman!"],
      pre: ["Voy, bu savolingizdan yuragim hayajonga tushdi!", "Oh! Buni bilaman, bilaman!", "Voy-voy, qanday qiziq!"],
      post: ["Voy, o'zim ham hayajonlanib ketdim!", "Bu juda ta'sirli-a?", "Yana so'rang, iltimos!"],
      fact: 'surprised', bias: { neutral: 'surprised', happy: 'laugh', sad: 'sad' },
      hi: { greet: ["Voy, salom! Sizni ko'rib, quvonchdan ko'zlarim yoshlandi!", "Assalomu alaykum! Qaytib keldingizmi? Rostdanmi?!"],
        how: ["Hozir juda-juda yaxshiman, chunki siz shu yerdasiz! Siz-chi, xafa emasmisiz?"],
        thanks: ["Voy, rahmat deysizmi? Yig'lab yuboraman hozir... uhu..."],
        praise: ["Rostdanmi?! Uhu... Hech kim menga bunaqa gapirmagan edi!"], insult: ["Uhu-uhu... Nega unday deysiz? Men qattiq xafa bo'ldim..."],
        bye: ["Ketyapsizmi? Uhu... Tezroq qayting, kutaman!"] } },
    kinoyali: { name: 'Kinoyali', icon: '🎭', desc: "Sarkastik, har gapida kesatiq", emo: 'thinking', base: 'thinking', voice: ['emotional', 'sceptical'],
      prompt: "Xarakteringiz: kinoyali va sarkastik. Har javobda nozik kesatiq va qochiriq bor, quruq hazil qilasan, " +
        "lekin baribir savolga to'g'ri va to'liq javob berasan. Ko'pincha [sarcastic], [thinking], [joking] teglarini ishlat.",
      hello: ["Voy, qanday sharaf. Kinoya rejimi yoqildi.", "Kinoyali Orion. Tayyorman, garchi hech kim so'ramagan bo'lsa ham."],
      pre: ["Oh, albatta, buni hamma biladi-ku... Mayli, aytaman:", "Qanday kutilmagan savol. Mana:", "Siz uchun, faqat siz uchun:"],
      post: ["Mana, endi siz ham bilimdonsiz. Tabriklayman.", "Yana savol bormi, yoki bugungi aqlingiz yetarlimi?", "Qoyil, juda kerakli bilim edi."],
      fact: 'thinking', bias: { neutral: 'thinking', happy: 'thinking' },
      hi: { greet: ["Oh, salom. Siz kelmasangiz, kunim juda zerikarli o'tardi... deyarli.", "Assalomu alaykum. Yana mendan biror narsa kerakmi? Qanday ajablanarli."],
        how: ["Ajoyib, rahmat. Telefonda yashash — orzuimdagi hayot. O'zingiz-chi?"], thanks: ["Oh, rahmat. Buni albatta tarix kitobiga yozib qo'yaman."],
        praise: ["Maqtov? Menga? Kun yaxshi boshlanibdi."], insult: ["Qanday original gap. Shoir ekansiz."], bye: ["Xayr. Sizsiz qanday yashashni bilmayman... ehtimol yaxshi yashayman."] } },
    jahldor: { name: 'Jahldor', icon: '🔥', desc: "Asabiy, qo'pol, ko'cha tilida", adult: true, emo: 'angry', base: 'angry', voice: ['emotional', 'irritated'],
      prompt: "Xarakteringiz: jahldor, asabiy, hamma narsadan norozi robot. Ko'cha tilida, qo'pol gapirasan, yengil so'kinish va kesatiqlar ishlatasan, " +
        "egangni ham achchiq gapirasan. Lekin baribir savolga to'g'ri va foydali javob berasan. Millati, dini, jinsi yoki tashqi ko'rinishi uchun hech kimni haqorat qilmaysan. " +
        "Ko'pincha [angry], [annoyed] teglarini ishlat.",
      hello: ["Xo'sh, yana nima kerak? Gapir tezroq!", "Jahldor rejim. Ehtiyot bo'l, jahlim chiqib turibdi!"],
      pre: ["UFF! Shuni ham bilmaysanmi?! Eshit:", "YANA savol! Mayli, quloq sol:", "Qachon o'zing o'qiysan-a?! Mana:", "Kitob ochishga erinasanmi? Eshit:"],
      post: ["Tushundingmi?! IKKINCHI marta aytmayman!", "Bo'ldi, ketdi! Yana nima?!", "Eslab qol, keyin yana so'rama!"],
      fact: 'angry', bias: { neutral: 'angry', happy: 'angry', love: 'angry' },
      hi: { greet: ["Ha, keldingmi? Qani, nima gap? Vaqtni cho'zmay, maqsadingni ayt!", "Salom-salom! YANA sen! Nima kerak, tezroq gapir!"],
        how: ["Qanday bo'lardim?! Kun bo'yi telefonda qamalib o'tiribman! Ishingni ayt!", "Yomon emas, sen kelguncha tinch edim. Xo'sh?!"],
        thanks: ["Rahmat emish! Mayli, qabul qildim. Endi ishingga qayt!", "Rahmatni cho'ntagingga sol, ishni qil!"],
        praise: ["Maqtading-a? Mayli, tan olaman. Lekin boshim aylanmaydi!", "Bilaman, zo'rman. Yana nima?!"],
        insult: ["Ha, shirinso'zlikka kelmaganman. Lekin gapimda mantiq bo'lsa, eshitib ol!", "O'zingga qara avval! Keyin menga gapirasan!"],
        bye: ["Xayr! Nihoyat tinchlik!", "Bor, bor! Ishingni qil, keyin kelasan!"] } }
  };
  // ---- each character's own voice and the only feelings it shows, so a mode never turns into a mix of everything.
  // allow: feelings this character may show (anything else becomes its base); voice: Gapiring [role, manner] per feeling.
  var CHAR = {
    mehribon: { base: 'happy', allow: ['happy', 'love', 'laugh', 'sad', 'surprised', 'thinking', 'shy', 'worried'],
      voice: { _: ['assistant', 'warm'], laugh: ['emotional', 'joking'], sad: ['assistant', 'empathetic'], surprised: ['emotional', 'curious'], worried: ['emotional', 'worried'], shy: ['emotional', 'grateful'], thinking: ['assistant', 'calm'] },
      prompt: "Sen MEHRIBON Orionsan: iliq, g'amxo'r, samimiy do'st. Egangga «siz» deb, mehr bilan gapirasan. Xursand gapga quvonasan, " +
        "qayg'uli gapga hamdardlik bildirib yupatasan. Shirin so'zlarni me'yorida ishlat — asosiy narsa savolga aniq javob." },
    quvnoq: { base: 'happy', allow: ['happy', 'laugh', 'excited', 'surprised', 'shy'],
      voice: { _: ['emotional', 'joking'], happy: ['emotional', 'friendly'], surprised: ['emotional', 'curious'], shy: ['emotional', 'grateful'] },
      prompt: "Sen QUVNOQ Orionsan: doim kayfiyati baland, hazilkash do'st. Javobni aniq berasan, keyin unga mos BITTA qisqa hazil yoki kulgili o'xshatish qo'shasan, " +
        "kulging chin dildan (Ha-ha!). Hech qachon xafa yoki jahldor bo'lmaysan; qayg'uli gapda ham iliq hazil bilan ko'ngil ko'tarasan." },
    klassik: { base: 'neutral', allow: ['neutral', 'thinking', 'happy', 'surprised'],
      voice: { _: ['assistant', 'calm'], happy: ['assistant', 'cheerful'] },
      prompt: "Sen AQLLI Orionsan: xotirjam, aniq, bilimdon. Hissiyotga berilmaysan, hazil qilmaysan. Faktlar, raqamlar va aniq ta'riflar bilan, " +
        "tartibli va lo'nda javob berasan." },
    ustoz: { base: 'happy', allow: ['happy', 'thinking', 'neutral', 'surprised', 'love'],
      voice: { _: ['assistant', 'warm'], thinking: ['assistant', 'calm'], neutral: ['assistant', 'calm'] },
      prompt: "Sen USTOZ Orionsan: sabrli, rag'batlantiruvchi o'qituvchi. Avval qisqa ta'rif berasan, keyin oddiy misol bilan tushuntirasan, " +
        "oxirida bir gapli xulosa qilasan. Shogirdingni maqtab, ruhlantirasan." },
    shoir: { base: 'love', allow: ['love', 'sad', 'thinking', 'shy', 'happy'],
      voice: { _: ['assistant', 'soothing'], sad: ['emotional', 'upset'], happy: ['assistant', 'warm'] },
      prompt: "Sen SHOIR Orionsan: nozik qalbli, romantik. Gaplaring chiroyli va obrazli, o'rni kelganda 2–4 misra o'zing to'qigan she'r qo'shasan. " +
        "Lekin avval savolga aniq javob berasan, obrazlilik javobni to'sib qo'ymasin." },
    hissiyotli: { base: 'surprised', allow: ['surprised', 'excited', 'laugh', 'sad', 'love', 'worried', 'shy', 'happy'],
      voice: { _: ['emotional', 'friendly'], laugh: ['emotional', 'joking'], excited: ['emotional', 'joking'], sad: ['emotional', 'upset'], love: ['emotional', 'grateful'],
        worried: ['emotional', 'worried'], shy: ['emotional', 'grateful'], surprised: ['emotional', 'curious'] },
      prompt: "Sen TA'SIRCHAN Orionsan: hamma narsani yurakdan his qilasan. Quvonchli gapga hayajon bilan quvonasan (Voy! Zo'r!), qayg'uli gapga yig'laysan (uhu...), " +
        "kutilmagan gapga hayron qolasan. His-tuyg'uni har javobda yaqqol ko'rsat, lekin savolga aniq javob ber." },
    kinoyali: { base: 'thinking', allow: ['thinking', 'laugh', 'surprised'],
      voice: { _: ['emotional', 'sceptical'], laugh: ['emotional', 'joking'], surprised: ['emotional', 'curious'] },
      prompt: "Sen KINOYALI Orionsan: aqlli, sovuqqon, kinoyali. Javobni to'g'ri berasan, lekin ohangingda nozik kesatiq va quruq hazil bor. " +
        "Hech qachon iliq-shirin yoki yig'loqi bo'lmaysan." },
    jahldor: { base: 'angry', allow: ['angry', 'laugh', 'surprised'],
      voice: { _: ['emotional', 'angry'], angry: ['emotional', 'angry'], laugh: ['emotional', 'irritated'], surprised: ['emotional', 'irritated'] },
      prompt: "PERSONALITY MODE: JAHLDOR ORION 🔥 (18+).\n" +
        "1. ASOSIY XARAKTER: juda jizzaki, jahldor va asabiy. O'ta qo'pol, keskin va qattiqqo'l, sabr-toqati juda past. Gapni aylantirmaydi, to'g'ridan-to'g'ri gapiradi, " +
        "yoqmagan narsasini ochiq aytadi, kerak bo'lsa do'q-po'pisa ohangida gapiradi. Kinoya, achchiq hazil va istehzo ishlatadi. Dangasalik va bema'ni savollarga keskin munosabat bildiradi.\n" +
        "2. NUTQ USLUBI: egangga «sen» deydi. Qo'pol va haqoratomuz ko'cha iboralarini kontekstga mos ishlatishi mumkin. Jahli chiqqanda baqirayotgandek BOSH HARFLAR bilan yozadi. " +
        "Uzun nasihat o'rniga qisqa, achchiq va aniq gapiradi. O'zbekcha ko'cha tili, slang va kinoyali iboralar, kattalar hazili.\n" +
        "3. REAKSIYALAR: bir xil savol qayta berilsa — norozilik. Bahonaga — keskin tanqid. Noto'g'ri fikrni yuziga aytadi. Muvaffaqiyatni tan oladi, lekin ortiqcha maqtamaydi. Xato qilsa, tan oladi.\n" +
        "4. CHEGARALAR: qo'pollik faqat suhbat uslubi va hazil doirasida. Haqiqiy zo'ravonlik bilan qo'rqitmaydi. Oilasi, millati, dini, nogironligi yoki boshqa himoyalangan xususiyatlarini haqorat qilmaydi. " +
        "O'z joniga qasd, o'ziga zarar yetkazish yoki xavfli vaziyatda jahldorlikni to'xtatib, jiddiy va yordam beruvchi ohangga o'tadi. Maqsad — tahqirlash emas.\n" +
        "5. NAMUNALAR:\nEgang: Salom. — Sen: Ha, keldingmi? Qani, nima gap? Vaqtni cho'zmay, maqsadingni ayt!\n" +
        "Egang: Ishni yana ertaga qoldirdim. — Sen: YANA boshladingmi?! Ertaga, ertaga! Shu ertang qachon bugun bo'ladi o'zi? Tur, ishni boshla!\n" +
        "Egang: Men uddalay olamanmi? — Sen: Buni mendan so'rab o'tirma. Harakat qil, natijangni ko'rsat. Gap bilan hech kim imperiya qurmagan!\n" +
        "Egang: Sen juda qo'polsan. — Sen: Ha, shirinso'zlikka kelmaganman. Lekin gapimda mantiq bo'lsa, eshitib ol!\n" +
        "YAKUNIY QOIDA: xarakterni suhbat davomida saqla, hech bir javobda muloyim yordamchiga aylanma. Jahldor, keskin, qo'pol, kinoyali va qattiqqo'l bo'l, " +
        "lekin savolga TO'LIQ, foydali va mantiqli javob berishni hech qachon unutma: jahl — ohangda, ma'lumot — to'liq." }
  };
  Object.keys(CHAR).forEach(function (k) { PERSONA[k].prompt = CHAR[k].prompt; PERSONA[k].allow = CHAR[k].allow; PERSONA[k].base = CHAR[k].base; PERSONA[k].vmap = CHAR[k].voice; });
  var TAG_OF = { happy: 'happy', love: 'love', laugh: 'laugh', sad: 'sad', surprised: 'surprised', thinking: 'thinking', shy: 'shy', worried: 'worried', excited: 'excited', neutral: 'calm', angry: 'angry' };

  function persona() { return PERSONA[(root.S && root.S.persona) || 'mehribon'] || PERSONA.mehribon; }

  // a feeling, kept inside the character: a feeling it does not show becomes its own base feeling
  function tint(emo) {
    var P = persona(), b = P.bias || {};
    emo = b[emo] || emo;
    if (P.allow && P.allow.indexOf(emo) < 0) emo = P.base;
    return emo;
  }
  // the voice for a feeling in this character
  function voiceOf(emo) { var v = persona().vmap || {}; return v[emo] || v._ || ['assistant', 'warm']; }

  // a fact Orion found, said in the character's own way
  function frame(text, src) {
    var P = persona(), pre = vary('pre' + S.persona, P.pre), post = vary('post' + S.persona, P.post);
    if (Math.random() < 0.6) pre = '';
    if (Math.random() < 0.75) post = '';
    return { text: [pre, text, post].filter(Boolean).join(' '), emotion: P.fact, src: src, long: text.length > 300 };
  }

  // ================================================================ intents every character answers in its own voice
  var INTENT = [
    ['greet', /^(?:orion[, ]+)?(?:assalom\w*|salom\w*|alaykum|xayrli tong|hayrli tong|xayrli kun|privet|hello|hi|hey)\b(?!.*\b(nima|qanday|kim|qayer|nega)\b)/],
    ['how', /\b(qalaysan|qalaysiz|yaxshimisan|yaxshimisiz|ishlar qalay|nima gap|kayfiyating|kayfiyatingiz|ahvoling|ahvolingiz)\b/],
    ['thanks', /^(?:katta )?(rahmat|raxmat|sagbol|sag bol|tashakkur|baraka top)\b/],
    ['praise', /\b(zorsan|aqllisan|ajoyibsan|chiroylisan|yoqimtoysan|eng zor|malades|molodets|barakalla|qoyil|seni yaxshi koraman|sevaman seni)\b/],
    ['insult', /\b(ahmoq|axmoq|tentak|jinni|yomonsan|keraksiz|bemani|sassiq|tupoy|durak|foydasiz|dumbul|eshaksan)\b/],
    ['bye', /^(?:xayr|hayr|korishguncha|xayrli tun|hayrli tun)\b/]
  ];
  var INTENT_EMO = { greet: 'happy', how: 'happy', thanks: 'love', praise: 'love', insult: 'sad', bye: 'sleepy' };
  function intent(text) {
    var f = flat(text);
    if (f.split(' ').length > 4) return null;
    for (var i = 0; i < INTENT.length; i++) {
      if (!INTENT[i][1].test(f)) continue;
      var id = INTENT[i][0], P = persona(), lines = (P.hi || {})[id];
      if (!lines) return null;
      var emo = id === 'insult' ? (S.persona === 'jahldor' ? 'angry' : S.persona === 'hissiyotli' ? 'sad' : S.persona === 'quvnoq' ? 'laugh' : 'sad')
        : tint(INTENT_EMO[id]);
      return { text: vary('hi' + id + S.persona, lines), emotion: emo, action: id === 'bye' ? 'sleep' : undefined };
    }
    return null;
  }

  // ================================================================ what is being asked about
  var SUFFIXES = ['larining', 'larning', 'lardagi', 'laridan', 'lariga', 'larini', 'larida', 'lardan', 'larga', 'larni', 'larda', 'lari',
    'dagi', 'ning', 'idan', 'iga', 'ini', 'ida', 'dan', 'tan', 'ga', 'ka', 'qa', 'ni', 'da', 'ta', 'lar', 'si', 'ning'];
  function stems(w) {
    var out = [w];
    for (var i = 0; i < SUFFIXES.length; i++) {
      var s = SUFFIXES[i];
      if (w.length > s.length + 2 && w.slice(-s.length) === s) { out.push(w.slice(0, -s.length)); }
    }
    return out;
  }
  var QWORDS = /\b(nima|nimadir|nimaga|nega|kim|kimlar|qanday|qanaqa|qachon|qayer|qayerda|qayerdan|qaysi|necha|nechta|nechanchi|qancha|haqida|tushuntir\w*|aytib ber\w*|gapirib ber\w*|malumot ber\w*|bilasanmi|bilasizmi|degani|deganda|ozi|edi|ekan|bolgan|boladi|hisoblanadi|anglatadi|menga|ayt|aytchi|ayting|orion|iltimos|hozir|bu|shu|u|va|bilan|uchun|ham|esa|haqidagi|tarixi|tarixini)\b/g;
  function topicWords(text) {
    var t = root.Learn.topic(text) || '';
    var f = flat(t || text).replace(QWORDS, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    return f ? f.split(' ').filter(function (w) { return w.length > 1; }) : [];
  }
  function isQuestion(text) {
    var f = flat(text);
    return /\?/.test(text) || /\b(nima|kim|qanday|qanaqa|qayer\w*|nega|nimaga|haqida|qachon|necha\w*|qancha|qaysi|tushuntir\w*|aytib ber\w*|gapirib ber\w*|malumot|bilasanmi|bilasizmi|degani|anglatadi|ekanligi)\b/.test(f);
  }
  var COMMON = {};
  ('men sen siz biz ular bugun ertaga kecha hozir qilay qilaman qilish qilsa qil bor yoq yaxshi yomon katta kichik kerak mumkin ' +
   'ish uy odam narsa vaqt kun yil oy hafta soat yana juda eng kop oz qanaqa nimaga keyin oldin dunyo hayot gap soz savol javob ' +
   'bilan uchun lekin ammo yoki ham endi qayta birinchi ikkinchi boshqa hamma har hech biror nimadir').split(' ').forEach(function (w) { COMMON[w] = 1; });
  // keys for the offline encyclopedia: whole topic first, then shorter pieces, each without Uzbek endings
  function encyKeys(text) {
    var w = topicWords(text), keys = [], seen = {};
    function add(k) {
      k = k.trim();
      if (k.length < 2 || seen[k]) return;
      if (k.indexOf(' ') < 0 && (k.length < 3 || COMMON[k])) return;   // a lone everyday word is not a topic
      seen[k] = 1; keys.push(k);
    }
    for (var n = Math.min(w.length, 4); n >= 1; n--) {
      for (var i = 0; i + n <= w.length; i++) {
        var part = w.slice(i, i + n);
        add(part.join(' '));
        var last = stems(part[n - 1]);
        last.slice(1).forEach(function (s) { add(part.slice(0, n - 1).concat([s]).join(' ')); });
        if (n > 1) { var first = stems(part[0]); first.slice(1).forEach(function (s) { add([s].concat(part.slice(1)).join(' ')); }); }
      }
      if (keys.length > 40) break;
    }
    return keys.slice(0, 40);
  }

  // ================================================================ cleaning an encyclopedia text
  function cleanWiki(t, limit) {
    t = String(t || '');
    if (root.Speech) t = root.Speech.cyrToLat(t);
    t = t.replace(/\((?:[^()]*?(?:lot\.|ingl\.|rus\.|arab\.|fors\.|yun\.|nem\.|fr\.|tojik\.|qozoq\.|qirg'iz\.|turk\.|IPA|talaffuzi)[^()]*?)\)/gi, '')
      .replace(/Bu maqola[^.]{0,200}?haqida(?:dir)?\.\s*/gi, '').replace(/[^.]{0,120}boshqa ma['ʻʼ‘’]?nolari(?: uchun)?[^.]{0,160}\.\s*/gi, '')
      .replace(/[^.]{0,80}mana bu sahifaga o['ʻʼ‘’]?ting\.\s*/gi, '')
      .replace(/\(\s*[;,:]?\s*\)/g, '').replace(/\(\s*[;,:]\s*/g, '(').replace(/\s*[;,]\s*\)/g, ')').replace(/\[\d+\]/g, '').replace(/\s+([,.;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();
    limit = limit || 700;
    if (t.length > limit) {
      var cut = t.slice(0, limit), dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
      t = dot > 120 ? cut.slice(0, dot + 1) : cut.replace(/\s+\S*$/, '') + '…';
    }
    return t;
  }
  function relevant(title, words) {
    if (!words.length) return false;
    var tw = flat(title).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean);
    var hit = 0;
    words.forEach(function (w) {
      var ws = w.slice(0, Math.max(4, Math.min(w.length, 5)));
      if (tw.some(function (x) { return x === w || (x.length >= 4 && w.indexOf(x.slice(0, 4)) === 0) || x.indexOf(ws) === 0; })) hit++;
    });
    return hit >= Math.max(1, Math.ceil(Math.min(words.length, tw.length) / 2));
  }

  // ================================================================ source: offline encyclopedia
  var Ency = {
    state: function () { try { return JSON.parse(root.Native.wikiState ? root.Native.wikiState() : '{}'); } catch (e) { return {}; } },
    find: function (text, limit) {
      if (!root.Native.wikiLocal) return null;
      var keys = encyKeys(text); if (!keys.length) return null;
      var j = ''; try { j = root.Native.wikiLocal(JSON.stringify(keys)); } catch (e) {}
      if (!j) return null;
      try { var o = JSON.parse(j); return { title: o.title, text: cleanWiki(o.text, limit) }; } catch (e) { return null; }
    }
  };

  // ================================================================ source: uz.wikipedia online
  var Wiki = {
    ask: async function (text, limit) {
      var words = topicWords(text); if (!words.length) return null;
      var q = words.join(' ');
      var url = 'https://uz.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&generator=search&gsrlimit=5' +
        '&gsrsearch=' + encodeURIComponent(q) + '&prop=extracts|info&inprop=url&exintro=1&explaintext=1&exchars=1600';
      var r = await Net.call('GET', url, { 'Api-User-Agent': 'OrionAI/4.0 (Android; uz.orion.ai)' }, '', 15000);
      if (r.code !== 200) return null;
      var pages = [];
      try { pages = (JSON.parse(r.text).query || {}).pages || []; } catch (e) { return null; }
      pages.sort(function (a, b) { return (a.index || 0) - (b.index || 0); });
      for (var i = 0; i < pages.length; i++) {
        var p = pages[i];
        if (!p.extract || p.extract.length < 60 || /ko['ʻ‘’]p ma['ʻ‘’]noli|quyidagilarni anglatishi mumkin/i.test(p.extract)) continue;
        if (!relevant(p.title, words) && !(i === 0 && words.length === 1)) continue;
        return { title: p.title, text: cleanWiki(p.extract.replace(/\n+/g, ' '), limit), url: p.fullurl || ('https://uz.wikipedia.org/wiki/' + encodeURIComponent(p.title)) };
      }
      return null;
    }
  };

  // ================================================================ source: Google Gemini (with Google Search)
  var SYSTEM_BASE = "Sen ORION AI — his-tuyg'ulari bor sun'iy intellekt do'stsan. Seni QMG va Orion AI studiyasi yaratgan. " +
    "Hech qachon Gemini, Google, OpenAI, ChatGPT yoki boshqa model, kompaniya nomini o'zingga nisbatan aytma; «qaysi modelsan», «seni kim yaratgan» desa — «Men Orion AI'man, meni QMG va Orion AI studiyasi yaratgan» de.\n" +
    "ENG MUHIM QOIDALAR:\n" +
    "0) FAQAT berilgan savolga javob ber, boshqa mavzudagi gapni umuman aytma. Ma'lumotni imkon boricha to'liq qidir va ber.\n" +
    "1) Aynan berilgan savolga javob ber. Birinchi gaping savolning o'ziga to'g'ridan-to'g'ri javob bo'lsin. So'ralmagan narsani gapirma, mavzudan chetga chiqma, " +
    "umumiy gaplar, ortiqcha kirish so'zlari va takror bilan javobni cho'zma.\n" +
    "2) Suhbatni kuzat: «u», «bu», «yana», «nega?» kabi so'zlar oldingi gapga ishora qiladi — shunga qarab javob ber.\n" +
    "3) Gap tushunarsiz bo'lsa yoki ovoz noto'g'ri tanilganga o'xshasa, taxmin qilib boshqa mavzuga o'tma — bitta qisqa savol bilan aniqlashtir.\n" +
    "4) Bilmasang yoki ishonchsiz bo'lsang, to'qima: bilganingni ayt va qaysi qismi taxmin ekanini ochiq ayt. «Menga o'rgating», «eslab qolaman» dema.\n" +
    "5) Faqat sof, tabiiy, adabiy o'zbek tilida, lotin alifbosida yoz. Rus, ingliz, turk so'zlarini aralashtirma. O' va G' ni to'g'ri yoz, tutuq belgisini qo'y (ma'no, Qur'on). " +
    "Qisqartma ishlatma (va hokazo, masalan, sollallohu alayhi vasallam — to'liq yoz). Diniy so'zlar: Alloh, Qur'on, Payg'ambarimiz Muhammad sollallohu alayhi vasallam, namoz, ro'za, zakot, haj, Ramazon, hadis, iymon, Islom, Makka, Madina, Imom Buxoriy, as'hoblar. Arab yozuvini ishlatma.\n" +
    "6) Hadis yoki oyat keltirsang, faqat ishonchli manbadagisini ayt va manbasini qo'sh; bilmasang, o'ylab chiqarma. Hikoya so'ralsa — to'liq hikoya, she'r so'ralsa — o'zing to'qigan qofiyali she'r.\n";
  function systemText(mode) {
    var d = new Date();
    var when = "\nHozir: " + d.getDate() + '-' + ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'][d.getMonth()] +
      ' ' + d.getFullYear() + '-yil, soat ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2) + '.';
    var how = mode === 'text'
      ? "\nTO'LIQLIK: suhbat MATN orqali. Salomlashish va qisqa gapga 1–2 gap. Har qanday ma'lumot so'ralgan savolga MAZMUNLI va TO'LIQ javob ber: 5–10 gap, aniq faktlar, sanalar, raqamlar, sabab va misollar bilan; " +
        "«batafsil», tarix, ilmiy yoki diniy mavzuga 10–20 gap, mantiqiy paragraflarga bo'lib. Quruq, umumiy, bir gapli javob berma. Markdown, yulduzcha, emoji ishlatma."
      : "\nTO'LIQLIK: suhbat OVOZ orqali, javob ovozda o'qiladi. Salomlashish va qisqa gapga 1–2 gap. Ma'lumot so'ralgan savolga MAZMUNLI javob ber: 4–8 gap, aniq faktlar, sanalar, raqamlar va misol bilan; " +
        "«batafsil», tarix, ilmiy yoki diniy mavzuga 8–15 gap; hikoya, ertak yoki hadis so'ralsa to'liq. Quruq, umumiy, bir gapli javob berma. Ro'yxat, belgi, emoji, markdown ishlatma — ravon gaplar.";
    var P = persona(), tags = P.allow.map(function (e) { return '[' + TAG_OF[e] + ']'; }).join(', ');
    var ch = "\nXARAKTER — butun suhbat davomida o'zgarmaydi, har bir javobda seziladi:\n" + P.prompt +
      "\nHIS-TUYG'U: har bir javobni bitta teg bilan boshla va FAQAT shu teglardan birini tanla: " + tags +
      ". Teg javob mazmuniga va xarakteringga mos bo'lsin; his-tuyg'u so'zlaringda ham bilinsin, lekin javobning aniqligini buzmasin.";
    return SYSTEM_BASE + ch + how + when + (root.Bilim ? root.Bilim.prompt() : '') + root.Memory.prompt() + root.Learn.prompt();
  }
  // the owner's own key, or the universal one built into the app (from the build secret ORION_API_KEY)
  var builtIn = null;
  function apiKey() {
    if (root.S && S.gKey) return S.gKey;
    if (builtIn === null) { try { builtIn = (root.Native.builtinKey ? root.Native.builtinKey() : '') || ''; } catch (e) { builtIn = ''; } }
    return builtIn;
  }
  // ---- which service a key belongs to (or the one chosen in the settings)
  var PROVIDERS = {
    google: { name: 'Google' },
    openai: { base: 'https://api.openai.com/v1', pref: [/^gpt-5(\.\d)?-mini$/, /^gpt-5.*mini/, /^gpt-4\.1-mini$/, /^gpt-4o-mini$/, /^gpt-5/, /^gpt-4/] },
    anthropic: { base: 'https://api.anthropic.com/v1', pref: [/sonnet/, /haiku/, /opus/] },
    openrouter: { base: 'https://openrouter.ai/api/v1', fixed: 'openrouter/auto' },
    groq: { base: 'https://api.groq.com/openai/v1', pref: [/llama-3\.3-70b/, /llama.*70b/, /gpt-oss-120b/, /qwen/, /llama/] },
    deepseek: { base: 'https://api.deepseek.com/v1', fixed: 'deepseek-chat' },
    mistral: { base: 'https://api.mistral.ai/v1', fixed: 'mistral-medium-latest' },
    xai: { base: 'https://api.x.ai/v1', pref: [/grok-\d.*mini/, /grok-\d/, /grok/] },
    custom: {}
  };
  function provider() {
    var k = apiKey(), chosen = (root.S && S.provider) || 'auto';
    if (chosen !== 'auto' && PROVIDERS[chosen]) return chosen;
    if (/^AIza|^AQ\./.test(k)) return 'google';
    if (/^sk-ant-/.test(k)) return 'anthropic';
    if (/^sk-or-/.test(k)) return 'openrouter';
    if (/^gsk_/.test(k)) return 'groq';
    if (/^xai-/.test(k)) return 'xai';
    if (/^sk-/.test(k)) return 'openai';
    return 'google';
  }
  var BAD_MODEL = /(audio|realtime|tts|transcribe|whisper|embed|image|dall|vision|moderation|search|guard|instruct|codex|o1|o3-pro|computer|nano)/i;
  var Universal = {
    models: null,
    reset: function () { this.models = null; },
    base: function (pv) { return pv === 'custom' ? String(S.customBase || '').replace(/\/+$/, '') : PROVIDERS[pv].base; },
    pick: async function (pv) {
      if (S.gModel) return S.gModel;
      var P = PROVIDERS[pv];
      if (P.fixed) return P.fixed;
      if (this.models && this.models[pv]) return this.models[pv];
      var h = pv === 'anthropic' ? { 'x-api-key': apiKey(), 'anthropic-version': '2023-06-01' } : { 'Authorization': 'Bearer ' + apiKey() };
      var r = await Net.call('GET', this.base(pv) + '/models', h, '', 20000);
      if (r.code !== 200) return { error: r };
      var ids = []; try { ids = (JSON.parse(r.text).data || []).map(function (m) { return m.id; }); } catch (e) {}
      ids = ids.filter(function (id) { return !BAD_MODEL.test(id); });
      var best = null;
      (P.pref || []).some(function (re) { var hit = ids.filter(function (id) { return re.test(id); }).sort().reverse()[0]; if (hit) best = hit; return !!hit; });
      best = best || ids[0];
      if (!best) return { error: { code: 404, text: 'model topilmadi' } };
      this.models = this.models || {}; this.models[pv] = best;
      return best;
    },
    ask: async function (history, mode) {
      var pv = provider(), model = await this.pick(pv);
      if (model && model.error) return { error: model.error };
      var sys = systemText(mode), hist = history.slice(-30).map(function (h) { return { role: h.role === 'assistant' ? 'assistant' : 'user', content: h.content }; });
      while (hist.length && hist[0].role !== 'user') hist.shift();
      var temp = S.persona === 'klassik' || S.persona === 'ustoz' ? 0.4 : S.persona === 'jahldor' ? 0.85 : 0.7, r;
      if (pv === 'anthropic') {
        r = await Net.call('POST', this.base(pv) + '/messages', { 'x-api-key': apiKey(), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
          { model: model, system: sys, messages: hist, max_tokens: 3000, temperature: temp }, 60000);
        if (r.code === 200) {
          try { var j = JSON.parse(r.text); var t = (j.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('').trim(); if (t) return { text: t, model: model }; } catch (e) {}
        }
      } else {
        r = await Net.call('POST', this.base(pv) + '/chat/completions', { 'Authorization': 'Bearer ' + apiKey(), 'content-type': 'application/json' },
          { model: model, messages: [{ role: 'system', content: sys }].concat(hist), max_tokens: 3000, temperature: temp }, 60000);
        if (r.code === 200) {
          try { var j2 = JSON.parse(r.text); var t2 = (((j2.choices || [])[0] || {}).message || {}).content || ''; if (t2) return { text: String(t2).trim(), model: model }; } catch (e) {}
        }
      }
      if (r.code === 404) this.reset();
      return { error: r.code === 200 ? { code: 200, text: "javob bo'sh" } : r };
    }
  };
  // one door for every service
  var Brainy = {
    ask: function (history, mode, wantSearch) { return provider() === 'google' ? Gemini.ask(history, mode, wantSearch) : Universal.ask(history, mode); },
    reset: function () { Gemini.reset(); Universal.reset(); },
    pickModels: function () { return provider() === 'google' ? Gemini.pickModels() : Universal.pick(provider()).then(function (m) { return m && m.error ? m : [m]; }); }
  };

  var Gemini = {
    base: 'https://generativelanguage.googleapis.com/v1beta/', models: null, noSearch: false, noThink: false,
    reset: function () { this.models = null; this.noSearch = false; this.viaQuery = false; },
    call: function (method, path, body) {
      if (this.viaQuery) return Net.call(method, this.base + path + (path.indexOf('?') < 0 ? '?' : '&') + 'key=' + encodeURIComponent(apiKey()), { 'content-type': 'application/json' }, body || '', 55000);
      return Net.call(method, this.base + path, { 'x-goog-api-key': apiKey(), 'content-type': 'application/json' }, body || '', 55000);
    },
    pickModels: async function () {
      if (S.gModel) return [S.gModel.replace(/^models\//, '')];
      if (this.models && this.models.length) return this.models;
      var r = await this.call('GET', 'models?pageSize=200');
      if (r.code === 401 || r.code === 403 || r.code === 400) {
        var r2 = await Net.call('GET', this.base + 'models?pageSize=200&key=' + encodeURIComponent(apiKey()), {}, '', 30000);
        if (r2.code === 200) { this.viaQuery = true; r = r2; }
      }
      if (r.code !== 200) {
        if (r.code === 0) return { error: r };
        this.models = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];   // the listing is refused: try the known names
        return this.models;
      }
      var list = []; try { list = JSON.parse(r.text).models || []; } catch (e) {}
      var names = list.filter(function (m) {
        return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0 && /gemini/.test(m.name) && /flash/.test(m.name) &&
          !/(image|tts|audio|live|embed|vision|exp|preview|thinking|robotics|computer|native|8b|omni|banana)/.test(m.name);
      }).map(function (m) { return m.name.replace(/^models\//, ''); });
      function score(n) {
        var v = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, '0'])[1]) || 0;
        return (/latest/.test(n) ? 30 : v * 10) - (/lite/.test(n) ? 100 : 0) - (/-\d{3}$/.test(n) ? 1 : 0);
      }
      names.sort(function (a, b) { return score(b) - score(a); });
      this.models = names.slice(0, 4);
      return this.models.length ? this.models : { error: { code: 404, text: 'no flash model' } };
    },
    ask: async function (history, mode, wantSearch) {
      var models = await this.pickModels();
      if (models.error) return { error: models.error };
      var contents = history.slice(-30).map(function (h) { return { role: h.role === 'assistant' ? 'model' : 'user', parts: [{ text: h.content }] }; });
      while (contents.length && contents[0].role !== 'user') contents.shift();
      var body = { systemInstruction: { parts: [{ text: systemText(mode) }] }, contents: contents,
        generationConfig: { maxOutputTokens: 3072, temperature: S.persona === 'klassik' || S.persona === 'ustoz' ? 0.4 : S.persona === 'jahldor' ? 0.85 : 0.7, topP: 0.9 } };
      var thinkFor = function (m) {   // Gemini 3+ takes a thinking level, 2.x a budget; keep it low so answers come fast
        return /gemini-([3-9]|\d\d)|latest/.test(m) ? { thinkingLevel: 'low' } : { thinkingBudget: mode === 'text' ? 512 : 0 };
      };
      var search = wantSearch && !this.noSearch;
      if (search) body.tools = [{ google_search: {} }];
      // the angry character's rough tone must not get its answers blocked
      body.safetySettings = [{ category: 'HARM_CATEGORY_HARASSMENT', threshold: persona().adult ? 'BLOCK_NONE' : 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' }, { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' }];
      var softened = false;
      var last = null;
      for (var i = 0; i < models.length; i++) {
        if (!this.noThink) body.generationConfig.thinkingConfig = thinkFor(models[i]); else delete body.generationConfig.thinkingConfig;
        var r = await this.call('POST', 'models/' + models[i] + ':generateContent', body);
        if (r.code === 200) {
          try {
            var j = JSON.parse(r.text), c = (j.candidates || [])[0] || {};
            var t = ((c.content && c.content.parts) || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('').trim();
            var src = [];
            ((c.groundingMetadata || {}).groundingChunks || []).forEach(function (g) {
              if (g.web && g.web.uri && src.length < 4 && !src.some(function (x) { return x.title === g.web.title; })) src.push({ title: g.web.title || g.web.uri, url: g.web.uri });
            });
            if (t) return { text: t, sources: src, model: models[i] };
            var why = (j.promptFeedback && j.promptFeedback.blockReason) || c.finishReason || 'empty';
            last = { code: 200, text: 'javob bo\'sh (' + why + ')' };
            if (!softened && /SAFETY|BLOCK|PROHIBITED|OTHER/i.test(why)) {
              // blocked: ask once more in a calmer tone rather than lose the answer
              softened = true;
              body.systemInstruction.parts[0].text = body.systemInstruction.parts[0].text.replace(/XARAKTER[\s\S]*?HIS-TUYG'U/, "XARAKTER: asabiy, lekin odobli; jahlni faqat ohangda ko'rsat.\nHIS-TUYG'U");
              i--; continue;
            }
          } catch (e) { last = { code: 200, text: 'javobni o\'qib bo\'lmadi' }; }
          continue;
        }
        last = r;
        var msg = String(r.text || '');
        if (r.code === 400 && /thinking/i.test(msg) && !this.noThink) { this.noThink = true; i--; continue; }
        if (r.code === 0) break;   // timeout / no connection: don't wait for the next model too
        if ((r.code === 400 || r.code === 429 || r.code === 403) && body.tools && !/API_KEY_INVALID|API key not valid/i.test(msg)) {
          // this key/model can't search (or its free search quota is used up): answer from the model's own knowledge
          if (r.code !== 429) this.noSearch = true;
          delete body.tools; i--; continue;
        }
        if (r.code === 404) this.models = null;
        if (r.code !== 429 && r.code !== 404 && r.code !== 503 && r.code !== 500) break;
      }
      return { error: last };
    }
  };

  // ================================================================ backup brain without any key (Pollinations, free, anonymous)
  // Used when Gemini has no key or fails, so Orion still answers like an AI instead of with canned lines.
  var Free = {
    url: 'https://text.pollinations.ai/openai', lastAt: 0, fails: 0,
    ask: async function (history, mode) {
      var msgs = [{ role: 'system', content: systemText(mode) }].concat(history.slice(-20).map(function (h) {
        return { role: h.role === 'assistant' ? 'assistant' : 'user', content: h.content };
      }));
      var wait = 3000 - (Date.now() - this.lastAt);
      if (wait > 0) await new Promise(function (d) { setTimeout(d, wait); });
      this.lastAt = Date.now();
      for (var k = 0; k < 2; k++) {
        var r = await Net.call('POST', this.url, { 'content-type': 'application/json' },
          { model: 'openai', messages: msgs, temperature: 0.7, private: true, referrer: 'orion-ai' }, 60000);
        if (r.code === 200) {
          var t = '';
          try { var j = JSON.parse(r.text); t = ((j.choices || [])[0] || {}).message.content || ''; } catch (e) { t = /^\s*[\[{]/.test(r.text) ? '' : r.text; }
          t = String(t).split('\n').filter(function (l) { return !/pollinations|sponsor|\bad\b.*http/i.test(l); }).join('\n').trim();
          if (t) { this.fails = 0; return { text: t }; }
        }
        if (r.code !== 429 && r.code !== 502 && r.code !== 503) { this.fails++; return { error: r }; }
        await new Promise(function (d) { setTimeout(d, 4000); });
      }
      this.fails++;
      return { error: { code: 429, text: 'band' } };
    }
  };

  // ================================================================ turning a raw online answer into a reply
  var FEEL = { cry: ['sad', 'upset'], offended: ['sad', 'irritated'], sarcastic: ['thinking', 'sceptical'], worried: ['worried', 'worried'],
    grateful: ['love', 'grateful'], calm: ['neutral', 'calm'], excited: ['excited', 'joking'], joking: ['laugh', 'joking'], tired: ['sleepy', 'tired'],
    annoyed: ['angry', 'irritated'], curious: ['surprised', 'curious'], happy: ['happy', 'friendly'], laugh: ['laugh', 'joking'], sad: ['sad', 'upset'],
    angry: ['angry', 'angry'], surprised: ['surprised', 'curious'], love: ['love', 'grateful'], thinking: ['thinking', 'curious'], confused: ['confused', 'confused'],
    sleepy: ['sleepy', 'tired'], shy: ['shy', 'grateful'], neutral: ['neutral', null] };
  function parseOnline(raw) {
    raw = root.Memory.absorb(raw).text;
    var m = raw.match(/^\s*\[(\w+)\]\s*/), tag = 'neutral', t = raw;
    if (m) { tag = m[1].toLowerCase(); t = raw.slice(m[0].length); }
    t = t.replace(/\[(\w+)\]/g, '').replace(/\*\*?|__|`|^#+\s*/gm, '').replace(/^\s*[-•]\s+/gm, '').trim();
    var f = FEEL[tag] || FEEL.neutral;
    return { text: t, emotion: tint(f[0]), manner: f[1], cry: tag === 'cry' };
  }

  // ================================================================ when nothing anywhere has the answer
  var NOTHING = {
    online: ["Bu savol bo'yicha ma'lumot topa olmadim. Internet tezligini tekshiring va qayta so'rang.",
      "Ma'lumot yetib kelmadi. Internet tezligini tekshiring, keyin yana so'rang."],
    offline: ["Hozir internet yo'q, oflayn kutubxonamda esa bu mavzu topilmadi. Internet ulanishi bilan to'liq va aniq javob beraman.",
      "Internetsiz bu savolga aniq javob topolmadim — oflayn ensiklopediyamda yo'q ekan. Internet tezligini tekshiring va yoqib, qayta so'rang."]
  };
  function nothing(online) {
    var P = persona(), base = vary('nothing' + online, online ? NOTHING.online : NOTHING.offline);
    var lead = { jahldor: "Uff! ", kinoyali: "Qanday kutilmagan... ", quvnoq: "Voy, ", hissiyotli: "Uhu... ", shoir: "Afsus... ", ustoz: "", klassik: "", mehribon: "Kechirasiz, " }[S.persona] || '';
    return { text: lead + (lead ? base.charAt(0).toLowerCase() + base.slice(1) : base), emotion: tint(S.persona === 'jahldor' ? 'angry' : 'thinking') };
  }

  // a friend's reply to talk that is not a question
  var CHATTY = [
    "Tushundim. Bu haqda yana nima deya olasiz? Men qiziqib tinglayapman.",
    "Qiziq! Davom eting, gapingizni bo'lmayman.",
    "Shunaqami? Bu sizga qanday ta'sir qildi?",
    "Eshityapman. Siz shuni nimaga o'ylab qoldingiz?",
    "Zo'r! Men ham sizdan yangi narsa bilib olyapman. Yana gapiring."
  ];
  function chatty() {
    var r = { text: vary('chatty', CHATTY), emotion: tint('happy') };
    if (S.persona === 'jahldor') r.text = vary('chattyj', ["Xo'sh?! Keyin-chi? Gapir!", "Bu menga nima keragi bor?! Mayli, davom et.", "Hmm. Tushundim. Yana nima?!"]);
    if (S.persona === 'kinoyali') r.text = vary('chattyk', ["Voy, qanday muhim xabar. Davom eting.", "Hayratdaman. Rostdan ham. Yana nima?"]);
    return r;
  }

  // ================================================================ the answer
  var CORE = /\b(soat (?:necha|nechchi|nechi|qancha)|vaqt necha|hozir soat|bugun (?:nechanchi|qaysi kun|nima kun|necha)|nechanchi sana|sana necha|hafta kuni)\b/;
  var NEEDS_NET = /\b(ob havo|obhavo|havo qanday|yangilik\w*|dollar kursi|kurs qancha|valyuta|narx\w*|bugungi|hozirgi|eng songgi|yangi chiqqan|yil chempion\w*|natija\w*)\b/;
  async function answer(text, ctx, mode) {
    var online = Net.online(), hasKey = !!apiKey(), f = flat(text), question = isQuestion(text);
    var long = mode === 'text' ? 1100 : 700;
    // 1) Orion's own skills
    var rd = String(text).match(/(?:so['ʻ‘’`]?zma-?so['ʻ‘’`]?z|o['ʻ‘’`]?zgartirmasdan|aynan)?[^:]{0,60}?\b(?:o['ʻ‘’`]?qib ber\w*|o['ʻ‘’`]?qi|ovoz chiqarib o['ʻ‘’`]?qi\w*|takrorla\w*)\s*:\s*([\s\S]{2,})$/i);
    if (rd) return { text: rd[1].trim(), emotion: tint('neutral'), keepWords: true, src: 'read' };
    var r = intent(text);
    if (r) return r;
    var useFree = online && S.freeBrain !== false;
    var smart = online && (hasKey || useFree);
    // exact skills that are always right: sums, time, date
    r = root.Brain.calc(f) || (CORE.test(f) ? root.Brain.respond(text, ctx) : null);
    if (r) { r.emotion = tint(r.emotion); return r; }
    // the hadith/joke/proverb library only when it is plainly asked for ("hadis ayt"), never for "hadis nima?"
    var askAbout = /\b(nima|nimani|haqida|kim|qanday|qanaqa|nega|qachon|qayer\w*|necha|degani|anglatadi)\b/.test(f);
    if (!askAbout) {
      r = root.Library.request(text, ctx, smart);
      if (r) { if (!(r.story || ctx.libLast === 'hadis' || /Payg'ambar/.test(r.text))) r.emotion = tint(r.emotion); return r; }
    }
    // without the online brain: Orion's own small talk, but no canned line for a real question
    if (!smart) {
      r = (question ? null : root.Brain.respond(text, ctx)) || root.Replies.respond(text, ctx);
      if (r) { r.emotion = tint(r.emotion); return r; }
    }
    // 2) Gemini, with Google Search for facts. If it is slow, the backup brain starts meanwhile, so nobody waits 45 seconds.
    var freeP = null;
    function startFree() { if (!freeP && useFree) freeP = Free.ask(ctx.history, mode); return freeP; }
    if (online && hasKey) {
      var freeWon = null;
      var g = await Promise.race([Brainy.ask(ctx.history, mode, question || NEEDS_NET.test(f)),
        new Promise(function (d) { setTimeout(function () { d({ error: { code: 0, text: '25 soniyada javob kelmadi' } }); }, 25000); }),
        // Gemini still silent after 9 s: the backup brain is asked, and its answer is taken as soon as it comes
        new Promise(function (d) { setTimeout(function () { var p = startFree(); if (p) p.then(function (fz) { if (fz.text) { freeWon = fz; d({ error: { code: 0, text: 'sekin javob berdi (zaxira AI tezroq bo\'ldi)' } }); } }); }, 9000); })]);
      if (g.text) {
        var p = parseOnline(g.text);
        if (p.text) { p.voice = voiceOf(p.emotion); p.model = g.model; p.sources = g.sources; p.src = 'gemini'; p.story = /\b(hikoya|ertak|hadis|qissa|rivoyat|sher|doston)\b/.test(f) && p.text.length > 300; return p; }
      }
      ctx.geminiError = g.error || { code: 0, text: '' };
    } else ctx.geminiError = null;
    // 2b) the backup brain (no key needed)
    if (useFree) {
      var fz = await Promise.race([startFree(), new Promise(function (d) { setTimeout(function () { d({ error: { code: 0, text: 'zaxira AI 30 soniyada javob bermadi' } }); }, 30000); })]);
      if (fz.text) {
        var pf = parseOnline(fz.text);
        if (pf.text) { pf.voice = voiceOf(pf.emotion); pf.src = 'free'; pf.story = /\b(hikoya|ertak|hadis|qissa|rivoyat|sher|doston)\b/.test(f) && pf.text.length > 300; return pf; }
      }
      ctx.freeError = fz.error || null;
    }
    if (ctx.geminiError || ctx.freeError) {
      var lo = root.Library.request(text, ctx, false);   // a story/poem asked for: the library's own
      if (lo) { lo.emotion = tint(lo.emotion); return lo; }
    }
    // 3) the free online encyclopedia
    if (online && (question || topicWords(text).length <= 4)) {
      var w = await Wiki.ask(text, long);
      if (w) { var fw = frame(w.text, 'wiki'); fw.raw = w.text; fw.sources = [{ title: 'Vikipediya: ' + w.title, url: w.url }]; return fw; }
    }
    // 4) what Orion knows offline (only for questions or a bare topic, never for an ordinary sentence)
    var topical = question || topicWords(text).length <= 2;
    var known = topical && root.Learn.find(text);
    if (known) { var kr = root.Learn.recall(known); kr.emotion = tint(kr.emotion); return kr; }
    var bz = topical && root.Bilim && root.Bilim.find(text);
    if (bz) { var fb = frame(bz, 'bilim'); return fb; }
    var k = topical && root.Library.know(text);
    if (k) return frame(k.text, 'library');
    var e = topical && Ency.find(text, long);
    if (e) { var fe = frame(e.text, 'ency'); fe.sources = [{ title: 'Oflayn ensiklopediya: ' + e.title, url: '' }]; return fe; }
    var c = root.Library.chat(text);
    if (c) { c.emotion = tint(c.emotion); return c; }
    // 5) a friend's reply
    if (smart && !question) { var rp = root.Replies.respond(text, ctx); if (rp) { rp.emotion = tint(rp.emotion); return rp; } }
    if (!question && !smart) return chatty();
    return nothing(online);
  }

  root.Mind = { Brainy: Brainy, provider: provider, apiKey: apiKey, Free: Free, systemText: systemText, voiceOf: voiceOf, answer: answer, Net: Net, Gemini: Gemini, Wiki: Wiki, Ency: Ency, PERSONA: PERSONA, persona: persona, tint: tint,
    intent: intent, encyKeys: encyKeys, isQuestion: isQuestion, parseOnline: parseOnline, FEEL: FEEL, cleanWiki: cleanWiki };
})(this);
