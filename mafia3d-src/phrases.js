// Phrase generator: each line is assembled from parts, so thousands of combinations exist.
// `used` is a per-game Set, so the same sentence is never said twice in one game.
const R = a => a[Math.floor(Math.random() * a.length)];
const fill = (s, o) => s.replace(/\{(\w)\}/g, (m, k) => o[k] ?? m);

const B = {
  accuse: [
    ['Qaranglar,', 'Menimcha,', 'Ochigʻini aytaman:', 'Bilasizlarmi,', 'Kechadan beri kuzatyapman:', 'Rostini aytsam,', 'Hamma eshitsin:', 'Doʻstlar,', 'Gapimni boʻlmanglar:', 'Ishonchim komil:', 'Shubham bor:', 'Yuragim sezib turibdi:', 'Eh, qoʻysanglar-chi,', 'Endi jim turolmayman:', 'Xafa boʻlmanglar-u,', '', '', 'Bir narsani payqadim:', 'Hamma jim, lekin men aytaman:'],
    ['{t} kechadan beri bir ogʻiz ham gapirmadi.', '{t} ovoz berishda doim eng oxirida qoʻl koʻtaradi.', '{t}ning koʻzlari yugurib turibdi.', '{t} har safar mavzuni boshqa tomonga burib yuboradi.', '{t} qurbonlar haqida juda xotirjam gapiryapti.', '{t} kecha boshqacha gapirgan edi, bugun butunlay boshqacha.', '{t} hech kimni ayblamaydi — bu juda qulay joy.', '{t} doim begunohlarni ayblaydi.', '{t} kulib oʻtiribdi, odam oʻlgan-u!', '{t}ning ovozi titrayapti.', '{t} juda koʻp gapiryapti, lekin hech narsa demayapti.', '{t} mafiaga oʻxshab oʻylaydi.', '{t} har safar ovozini oxirgi daqiqada oʻzgartiradi.', '{t}ning gaplarida mantiq yoʻq.', '{t} kechasi uxlamaganga oʻxshaydi.', '{t} har gal birinchi boʻlib ayblaydi — eʼtiborni chalgʻityapti.', '{t} hech qachon oʻz fikrini aniq aytmaydi.', '{t} begunohlar oʻlganda ham xafa boʻlmadi.', '{t}ning qoʻllari terlab ketdi.', '{t} juda tez himoyaga oʻtyapti.', '{t} kechagi ovozlarda gʻalati yoʻl tutdi.', '{t} doim mafiaga foydali tomonda turadi.', '{t} har safar boshqalarning orqasiga yashirinadi.'],
    ['Men unga ovoz beraman.', 'Uni tekshirish kerak.', 'Bugun uni sudga chiqaramiz!', 'Shu yetarli dalil emasmi?', 'Kim men bilan?', 'Boshqa variant koʻrmayapman.', 'Ishonmasangiz — ertaga afsuslanasiz.', 'Hozir terlay boshlaydi, qarab turinglar.', 'Uni tinch qoʻysak, yana kimdir oʻladi.', '', '', 'Men oʻz ovozimni bilaman.', 'Gap tamom.', 'Javob ber, {t}!'],
  ],
  defend: [
    ['Toʻxtanglar!', 'Nima?!', 'Voy, nima deyapsiz?!', 'Eshitinglar,', 'Bir daqiqa!', 'Kulgili-ku!', 'Shoshmanglar,', 'Iltimos,', 'Nima boʻldi sizlarga?', 'Qoʻyinglar-e,', 'Men?!', 'Hazillashyapsizmi?'],
    ['men tinch aholiman, qasamyod qilaman.', 'men hech kimni oʻldirmaganman.', 'meni ayblash — mafiaga sovgʻa qilish degani.', 'dalilingiz qani? Faqat taxmin!', 'kecha men ham qoʻrqib uxlay olmadim.', 'men sizlar bilan birgaman, nega menga hujum qilyapsiz?', 'agar men mafia boʻlsam, allaqachon sizni oʻldirgan boʻlardim.', 'meni ayblayotganlarning oʻzi shubhali.', 'men ham qotilni qidiryapman!', 'vaqtni behuda ketkazyapmiz.', 'men jim oʻtirsam ham, bu aybdorlik emas.', 'mening ovozlarimga qarang — hammasi toza.'],
    ['', '', 'Haqiqiy mafia hozir kulyapti.', 'Ertaga afsuslanasiz.', 'Meni emas, boshqalarni kuzating.', 'Iltimos, aqlli boʻlinglar.', 'Men hech qayoqqa qochmayman.', 'Kim meni ayblayotganini eslab qoldim.'],
  ],
  agree: [
    ['Toʻgʻri aytasan!', 'Qoʻshilaman.', 'Ha, men ham shuni oʻylayapman.', 'Aynan!', 'Gaping joyida.', 'Men ham sezgandim.', 'Ana!', 'Ha-ha, xuddi shunday!'],
    ['{t} menga ham yoqmayapti.', '{t}ga ovoz beraman.', '{t}ni kuzatib turibman.', '{t} juda shubhali.', '{t}ni bugun sudga chiqaraylik.', '{t}ning gaplari menga ham gʻalati tuyuldi.', ''],
  ],
  disagree: [
    ['Yoʻq, yoʻq!', 'Shoshma,', 'Men qarshiman.', 'Bu xato.', 'Unaqa emas.', 'Toʻxta-toʻxta,', 'Kechirasan-u,'],
    ['{t} tinch, ishonchim komil.', '{t}ni bekorga ayblayapsan.', '{t}ning gaplari menga samimiy tuyuldi.', '{t}ni tinch qoʻy, haqiqiy mafia boshqa joyda.', '{t}ga emas, oʻzingga qara.', '{t} kecha toʻgʻri ovoz bergan edi.'],
  ],
  insult: [
    ['Koʻrdinglarmi?!', 'Ana xolos!', 'Voy-dod!', 'Bas qilinglar!', 'Uyat!', 'Mana natija!', 'Ahmoqona!', 'Qoyil-e!', 'Ajoyib…'],
    ['{t}, hammasi sening aybing! {v} begunoh edi!', '{t}, koʻzing koʻrmi? {v} tinch odam edi!', '{t}, kallang ishlamaydimi? Begunohni oʻldirding!', 'Laqmalar! {v}ni bekorga yoʻqotdik!', '{t}, sen bizni adashtirding!', '{v}ning qoni {t}ning boʻynida!', '{t}, endi sendan shubhalanyapman — balki ataylab qilgandirsan?', '{t}, bundan keyin ogʻzingni ochma!', '{t}, sen mafiaga eng katta yordam berding!', 'Begunoh {v}ni oʻldirdik… {t}, xursandmisan endi?'],
  ],
  retort: [
    ['Menga baqirma!', 'Ogʻzingga qarab gapir!', 'Tinchlan!', 'Eshit,', 'Hoy!', 'Bas!'],
    ['Sen ham ovoz berding-ku!', 'Hammamiz adashdik, faqat meni ayblama!', 'Shunchalik aqlli boʻlsang, nega mafiani topmading?', 'Men faqat fikrimni aytdim, ovozni sen berding!', 'Xato qildim, tan olaman. Lekin sen ham jim turmading!', 'Bu oʻyin, hamma adashadi.', 'Sen meni ayblab, mafiaga xizmat qilyapsan!'],
  ],
  calm: [
    ['Janjallashmanglar!', 'Tinchlaninglar!', 'Ikkovingiz ham jim boʻlinglar!', 'Bas, yetar!', 'Doʻstlar,'],
    ['Mafia aynan shuni kutyapti.', 'Bu mafianing tuzogʻi.', 'Urishsak — yutqazamiz.', 'Bir-birimizni yeb qoʻyamiz-ku.', 'Hozir qotilni qidirishimiz kerak, aybdorni emas.'],
  ],
  cheer: [['Ura!', 'Mana!', 'Qoyil!', 'Zoʻr!', 'Ana, koʻrdinglarmi?', 'Adolat!'], ['Bittasini topdik!', 'Aytgandim-ku!', 'Adolat qaror topdi!', 'Endi navbatdagisi!', 'Birga kuchlimiz!', 'Bittasi ketdi, qolganlari titrasin!', 'Bugun yaxshi ishladik!']],
  blame: [
    ['{t}, sen {v}ga ishonaman degan eding-a!', 'Rahmat senga, {t}…', '{t}, endi qanday javob berasan?', 'Bravo, {t}!', '{t}, esingdami?', 'Hoy, {t}!'],
    ['Sening aybing bilan yana odam oʻldi!', 'Ajoyib sezgi! {v} mafia ekan.', '{v}ni sen qutqarding!', '{v}ni himoya qilib, mafiaga xizmat qilding.', 'Keyingi safar «ishonaman» deyishdan oldin oʻyla!', 'Sening yuzingdan yutqazyapmiz!', '«U yigʻlayapti, rost gapiryapti» degan eding…'],
  ],
  blameResp: [['U shunaqa samimiy yigʻladi-ku, men qayerdan bilay?!', 'Ha, adashdim… Kechiringlar.', 'Hamma adashadi! Boshqalar ham ishongandi.', 'Menga emas, mafiaga gʻazablaninglar!', 'Hozir meni ayblab, yana xato qilmanglar.', 'Ovoz yashirin edi, balki sen ham «yoʻq» bosgandirsan!']],
  believe: [['Men unga ishonaman.', 'Gaplari samimiy tuyuldi.', 'Koʻzida yosh bor… ishonsa boʻladi.', 'Menimcha u rost gapiryapti.', 'Uni oʻldirsak, xato qilamiz.', 'Bir imkon beraylik.', 'U tinchga oʻxshaydi.', 'Yoʻq, bunday odam mafia boʻlolmaydi.', 'Men uni kechiraman.']],
  disbelieve: [['Aktyorlik qilma!', 'Yolgʻon! Ovozing titrayapti.', 'Bu koʻz yoshlarga ishonmayman.', 'Chiroyli gapirasan, lekin ishonmayman.', 'Mafia ham xuddi shunday yigʻlaydi.', 'Kech qolding, doʻstim.', 'Teatr yetar!', 'Qasamingga ham ishonmayman.', 'Hamma shunday deydi.']],
  plea: [
    ['Iltimos, eshitinglar!', 'Yalinaman!', 'Bir daqiqa, faqat bir daqiqa!', 'Xudo haqqi!', 'Onamning nomi bilan qasam ichaman!', 'Doʻstlar!', 'Toʻxtanglar!'],
    ['Men begunohman!', 'Meni oʻldirsangiz, ertaga yana bir begunoh oʻladi!', 'Bolalarim bor, xato qilmanglar!', 'Koʻzimga qarang — men sizlar bilan birgaman!', 'Haqiqiy qotil hozir kulib oʻtiribdi!', 'Men mafiani qidirayotgan edim, nega meni?!', 'Meni qutqaringlar, men foydaliman!', 'Men hech qachon sizga yomonlik qilmaganman!'],
  ],
  mourn: [['Afsus, {v}…', '{v} ketdi…', 'Yoʻq! {v}!', 'Ishonolmayapman…', 'Yuragim ezildi…', 'Voy, {v}…'], ['U yaxshi odam edi.', 'Qotil shu stolda oʻtiribdi!', 'Kecha u bilan gaplashgan edim.', 'Qasos olamiz!', 'Bunga chek qoʻyish kerak!', 'Uning oʻrnini hech kim bosolmaydi.', 'Navbatdagisi kim boʻladi?']],
  quiet: [['Bu kecha hamma tirik!', 'Hech kim oʻlmadi…', 'Tinch kecha.', 'Hammamiz shu yerdamiz.'], ['Shifokorga rahmat!', 'Gʻalati, juda gʻalati.', 'Bu hali hech narsani anglatmaydi.', 'Mafia nimadir rejalashtiryapti.', '']],
  neutral: [['Hali aniq bir narsa deya olmayman.', 'Shoshilmaylik.', 'Kim kechasi gʻalati harakat qildi — oʻylab koʻringlar.', 'Men hozircha kuzataman.', 'Faktlarga qaraylik: kim kimni ayblayapti — shuni eslab qoling.', 'Ovozlarni eslab qolinglar. Mafia oʻz sherigiga ovoz bermaydi.', 'Jim oʻtirganlardan ehtiyot boʻlinglar.', 'Menimcha mafia oramizda juda ustomon.', 'Hamma bir-birini ayblayapti, bu mafiaga qoʻl keladi.', 'Bugun shoshilib xato qilmaylik.', 'Kim kimni himoya qilayotganiga eʼtibor bering.']],
  jester: [['Balki men mafiadirman… balki yoʻq. Hi-hi.', 'Menga ovoz beringlar, qiziq boʻladi!', 'Kecha men kimnidir oʻldirdimmi? Esimda yoʻq…', 'Hammadan koʻra men shubhaliroqman, toʻgʻrimi?', 'Men shu yerda eng xavfli odamman. Ehtimol.', 'Ovoz beringlar-chi, nima boʻlarkin?']],
  'hazilkash': [['Agar men mafia boʻlganimda, allaqachon hammangizni qoʻrqitgan boʻlardim!', 'Kechasi kimdir xurrak otdi — balki oʻsha mafiadir?', 'Men faqat palov uchun kelgandim, qotilliklar uchun emas!', 'Mafia boʻlsam, birinchi oʻzimni otardim, ha-ha!', 'Choy ichsak-chi, balki mafia ham tinchlanar?']],
  'asabiy': [['Qoʻrqyapman… navbatdagi qurbon men boʻlsam-chi?!', 'Hamma menga qarayapti, nega?!', 'Yuragim tars yorilib ketay deyapti…', 'Men uyga ketmoqchiman!', 'Nega hech kim hech narsa qilmayapti?!']],
  'vazmin': [['Faktlarga qaraylik.', 'Shoshmang. Mafia aynan shoshqaloqlikni kutyapti.', 'Kecha kim kimga ovoz berganini eslang.', 'Hissiyot emas, mantiq kerak.', 'Men xulosa chiqarishga shoshilmayman.']],
  'qizgʻin': [['Bas! Bugun kimnidir albatta qatl qilamiz!', 'Gapirib oʻtirish yetar, harakat qilish kerak!', 'Men qoʻrqmayman! Mafia, eshityapsanmi?!', 'Kim jim oʻtirsa — oʻsha aybdor!', 'Hozir hammasini hal qilamiz!']],
  lastTown: [['Men tinch edim…', 'Men sizlarga ishongandim…', 'Ehtiyot boʻlinglar…', 'Kechiringlar…', 'Eh…', 'Esingizda boʻlsin…'], ['Meni oʻldirganlarni topinglar!', 'Qasos olinglar.', 'Ular yonginangizda oʻtiribdi.', 'Yordam berolmadim.', 'Men qahramon boʻlib ketyapman.', 'Shaharni asranglar.']],
  lastInfo: [['Men {r} edim!', 'Soʻnggi soʻzim:', 'Eshitinglar, men {r} edim:'], ['{t} — yovuz! Uni tutinglar!', '{t}ga ishonmanglar!', '{t}ni sudga chiqaringlar!']],
  lastMafia: [['Siz hali hammamizni topolmaysiz… Ha-ha.', 'Oilam meni unutmaydi.', 'Yutqazdim, lekin oʻyin tugamadi.', 'Kecha men… yoʻq, baribir aytmayman.', 'Sherigim sizni topadi.']],
  lastSolo: [['Men yolgʻiz edim, yolgʻiz ketyapman…', 'Siz meni hech qachon tushunmadingiz.', 'Oy guvoh — men qaytaman…']],
  lastExecTown: [['Xato qilyapsizlar… Ertaga bilasizlar.', 'Men begunoh oʻlyapman. Bu sizning vijdoningizda.', 'Mayli… Lekin men tinch edim!', 'Qotil hozir kulyapti, bilasizlarmi?', 'Kechiraman sizlarni… lekin yutqazasizlar.']],
  lastExecBad: [['Baribir yutamiz…', 'Tabriklayman… lekin bu hali oxiri emas.', 'Yaxshi oʻynadinglar. Hozircha.', 'Sherigim mening oʻrnimni bosadi.']],
  host_night: [['Shahar uyquga ketmoqda. Hamma koʻzlarini yumsin…', 'Tun tushdi. Koʻchalar boʻshab qoldi…', 'Shahar uxlaydi. Mafia esa uygʻonadi…', 'Qorongʻi tushdi. Bugun kim omon qoladi?', 'Koʻzlaringizni yuming. Tun oʻz ishini boshlaydi…', 'Chiroqlar oʻchdi. Qotillar ovga chiqdi…']],
  host_morning: [['Tong otdi. Shahar uygʻonmoqda…', 'Quyosh chiqdi. Lekin hamma ham uygʻonmadi…', 'Xayrli tong, shahar. Kechasi nimalar boʻldi — hozir bilamiz.', 'Yangi kun. Koʻzlaringizni oching…', 'Tong. Stol atrofiga yigʻiling…']],
  host_death: [['Afsuski, bu tun {v} oramizdan ketdi.', '{v} bu tongni koʻra olmadi.', 'Bugun tunda {v} halok boʻldi.', 'Stolda bitta stul boʻshadi: {v}.']],
  host_nodeath: [['Moʻjiza! Bu tun hech kim oʻlmadi.', 'Bu tun hamma tirik qoldi. Kimdir yaxshi ishladi.', 'Qotillar bu tun quruq qoldi!']],
  host_talk: [['Muhokamani boshlaymiz. Qotilni toping!', 'Soʻz sizlarda. Kim birinchi?', 'Vaqt ketyapti. Gapiring!', 'Fikrlaringizni ayting. Kim shubhali?']],
  host_floor: [['Soʻz — {t}ga.', '{t}, sizni eshitamiz.', '{t}, nima deysiz?', '{t}, sizning fikringiz?']],
  host_vote: [['Muhokama tugadi. Ovoz berish vaqti!', 'Ovoz bering! Kimni sudga chiqaramiz?', 'Qaror vaqti keldi. Kim sudga chiqadi?']],
  host_last: [['{v}ning soʻnggi soʻzlari:', '{v} ketishdan oldin shunday dedi:', '{v}ning soʻnggi vasiyati:']],
  // ---- 7 personalities ----
  'kinoyali': [['Ha, albatta,', 'Qoyil,', 'Voy, qanday ajoyib,', 'Bravo,', 'Ha-ha,'], ['hammamiz detektiv boʻlib qoldik-ku.', 'yana bir «aqlli» fikr eshitdik.', 'mafia bizdan rosa kulayotgandir.', 'shunaqa davom etsak, ertaga bitta ham odam qolmaydi.', 'eng zoʻr strategiya — hammani ayblash, toʻgʻrimi?', 'men hayratdaman, chin soʻzim.']],
  'jahldor': [['Yetar!', 'Jahlimni chiqarmanglar!', 'Bas qilinglar!', 'Boʻldi!'], ['Hozir qotilni topmasak, oʻzim topaman!', 'Yana bitta begunoh oʻlsa, hammangizdan soʻrayman!', 'Bu bema’ni gaplarni toʻxtating!', 'Mafia, chiq oʻrtaga, qoʻrqoq!', 'Asabimni buzmanglar, men hozir portlayman!']],
  'quvnoq': [['Hey, doʻstlar!', 'Kayfiyatni tushirmaylik!', 'Ha-ha,', 'Qani, jilmayinglar!'], ['bugun albatta yutamiz!', 'mafia qanchalik ayyor boʻlmasin, biz birga kuchlimiz!', 'kecha yaxshi uxladim, miyam yangi — qotilni topamiz!', 'men hammaga ishonaman… deyarli hammaga!', 'oʻyin endi qiziq boʻldi!']],
  'baqiroq': [['HOY!', 'ESHITINGLAR!', 'QULOQ SOLINGLAR!', 'MANA BU YOQQA QARANG!'], ['Qotil shu yerda, men buni BILAMAN!', 'Hech kim menga indamasin, men HAQMAN!', 'Bugun kimdir ketadi, BU ANIQ!', 'Jim oʻtirganlar — ENG XAVFLISI!', 'Men baqirmayapman, men GAPIRYAPMAN!']],
  'sokin': [['Sekin-sekin,', 'Xotirjam boʻlaylik.', 'Bir oʻylab koʻraylik:', 'Shoshmaylik.'], ['kim kimni himoya qilganini eslab qolish kerak.', 'mafia doim eng baland gapiradiganlar orasida emas.', 'ovozlar tarixida javob bor.', 'his-tuygʻuga berilmaylik, faktlar gapirsin.', 'men kuzatyapman, hali erta xulosa qilish.']],
  'jizzaki': [['Yana boshlandi!', 'Uff!', 'Nima?!', 'Bu qanaqasi?!'], ['Har safar meni ayblaysizlar, toʻydim!', 'Kim menga tik qarasa, oʻshanga ovoz beraman!', 'Gapni choʻzmanglar, tezroq ovoz beraylik!', 'Asabimga tegmang, hozir hammasini aytaman!', 'Yana bitta soʻz aytsang, senga ovoz beraman!']],
  'arazchi': [['Mayli…', 'Hm.', 'Kerak emas…', 'Boʻpti…'], ['meni hech kim tinglamaydi baribir.', 'men xafa boʻldim, endi gapirmayman.', 'kechagi gapimga hech kim eʼtibor bermadi.', 'oʻzlaringiz bilasizlar, men indamayman.', 'yana meni ayblaysizlar, bilaman.']],
  'sulk': [['Mayli, endi umuman gapirmayman.', 'Xafa qildingiz… Oʻzingiz bilasiz.', 'Meni ayblab nima topasizlar? Hm.', 'Boʻpti, men chetda oʻtiraman.', 'Har doim men aybdor-a? Mayli.']],
  // ---- host night stories ----
  st_mafia: [['Tun yarmida {v} hovliga chiqdi. Qorongʻida u mafiani koʻrib qoldi… Mafia {v}ni ayamadi.', '{v} uxlab yotgan edi. Eshik sekin gʻichirladi… Mafia ichkariga kirdi va {v} boshqa uygʻonmadi.', '{v} kechqurun choy ichib oʻtirgan edi. Derazadan soya oʻtdi — bu mafia edi. Bitta oʻq ovozi… va {v} yiqildi.', '{v} uyiga qaytayotganda koʻcha chirogʻi oʻchdi. Mafia uni burchakda kutib turgan edi.', 'Yarim tunda {v}ning eshigi taqilladi. «Kim?» — deb soʻradi u. Javob oʻrniga oʻq ovozi keldi. Mafia ishini qildi.', '{v} mafianing yashirin uchrashuvini koʻrib qoldi. Afsuski, mafia ham uni koʻrdi…']],
  st_manyak: [['Shahar chetida qichqiriq eshitildi. Ertalab {v} topildi. Bu manyakning ishi edi…', '{v} qorongʻi koʻchada yolgʻiz yurgan edi. Orqasidan sekin qadam tovushlari… Manyak yana ov qildi.', 'Tumanli kechada {v}ning uyiga notanish kishi kirdi. Manyak hech kimni ayamaydi.']],
  st_bori: [['Toʻlin oy ostida uvillash eshitildi. Ertalab {v}ning uyi yonida ulkan panja izlari topildi.', '{v} oy nurida oʻrmon tomonga qaradi… va u yerdan ikki sariq koʻz unga tikilib turardi. Boʻri ov qildi.']],
  st_vampir: [['{v}ning boʻynida ikkita kichik iz qoldi. Vampir bu tun och edi.', 'Derazadan koʻrshapalak uchib kirdi… {v} tongni koʻrmadi. Vampir qon soʻrdi.']],
  st_fire: [['Tun yarmida {v}ning uyidan alanga koʻtarildi. Piroman gugurt chaqgan edi.', 'Benzin hidi… keyin olov. {v}ning uyi kulga aylandi.']],
  st_poison: [['{v} kechagi choydan keyin oʻzini yomon his qildi… Zahar oʻz ishini qildi.', '{v}ning qadahida zahar bor ekan. Tongga yetib bormadi.']],
  st_alert: [['{v} Faxriyning uyiga yashirincha kirdi — va qurol ovozi yangradi. Faxriy hushyor edi.']],
  st_snayper: [['Uzoq tomdan bitta oʻq uzildi. Snayper {v}ni nishonga olgan edi.', 'Hech kim hech narsa eshitmadi. Faqat {v} yiqildi. Snayper xato qilmaydi… yoki qiladimi?']],
  st_shot: [['{v} qorongʻida halok boʻldi.']],
  st_guard: [['{v} boshqa birovni himoya qilib, oʻqni oʻz koʻksiga oldi. Qoʻriqchi qahramonlarcha halok boʻldi.']],
  st_healed: [['Mafia kimningdir eshigini taqillatdi, ammo Shifokor oʻz vaqtida yetib keldi va jonini saqlab qoldi.', 'Bir kishi oʻlim yoqasida edi… lekin oq xalatli kishi uni qaytarib oldi.', 'Qotil oʻz qurbonini topdi, ammo dori undan tezroq ishladi.']],
  st_guarded: [['Qotil hujum qildi, ammo Qoʻriqchi oʻrtaga tushdi va qurbonni saqlab qoldi.']],
  st_vest: [['Oʻq kimningdir koʻkragiga tegdi… lekin zirhdan qaytdi.']],
  st_bat: [['Hujumchi qorongʻida faqat koʻrshapalakni koʻrdi… nishon gʻoyib boʻldi.']],
  st_armor: [['Qotil Oqsoqolning uyiga kirdi. Lekin keksa odam bunday tunlarni koʻp koʻrgan — omon qoldi.']],
  st_immune: [['Kimdir boʻriga oʻq uzdi — lekin oddiy oʻq unga taʼsir qilmadi.']],
  st_block: [['Kimdir bu tun ishga chiqa olmadi — eshigi tashqaridan qulflangan edi.', 'Bir kishining rejasi buzildi: unga kutilmagan mehmon keldi.']],
  st_quietnight: [['Tun juda sokin oʻtdi. Hatto itlar ham hurmadi.', 'Bu tun shamol ham esmadi. Qotillar qayerda edi?']],
  st_intro: [['Kecha shaharda koʻp narsa boʻldi.', 'Tun sirlar bilan oʻtdi.', 'Qorongʻida hamma oʻz ishini qildi.', 'Kecha uxlamaganlar koʻp edi.']],
  host_votesum: [['Ovozlar sanab chiqildi.', 'Natijalar maʼlum boʻldi.', 'Ovoz berish yakunlandi.']],
  host_quarrel: [['Stol atrofida janjal koʻtarildi!', 'Vaziyat qizib ketdi!', 'Asablar taranglashdi!']],
};

export function line(kind, vars, used) {
  const parts = B[kind]; if (!parts) return '';
  let s = '';
  for (let i = 0; i < 24; i++) {
    s = fill(parts.map(p => R(p)).filter(Boolean).join(' '), vars).replace(/\s+/g, ' ').trim();
    if (!used || !used.has(s)) break;
  }
  if (used) used.add(s);
  return s;
}
export function count(kind) { const p = B[kind]; return p ? p.reduce((a, x) => a * x.length, 1) : 0; }
