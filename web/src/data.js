// Fixed data of the game. All people are invented. Institutions follow the real state structure.
import MAP from './map.json';

// pop: people, million (approximate, game values)
export const REGIONS = [
  { id: 'TK', iso: 'UZ-TK', name: 'Toshkent shahri', short: 'Toshkent sh.', loc: 'Toshkent shahrida', pop: 3.0, keys: ['toshkent shahri', 'toshkent shahar', 'poytaxt', 'toshkentda', 'toshkent sh'], head: 'Toshkent shahri hokimi' },
  { id: 'TO', iso: 'UZ-TO', name: 'Toshkent viloyati', short: 'Toshkent v.', loc: 'Toshkent viloyatida', pop: 3.0, keys: ['toshkent viloyat'], head: 'Toshkent viloyati hokimi' },
  { id: 'SA', iso: 'UZ-SA', name: 'Samarqand viloyati', short: 'Samarqand', loc: 'Samarqandda', pop: 4.2, keys: ['samarqand'], head: 'Samarqand viloyati hokimi' },
  { id: 'BU', iso: 'UZ-BU', name: 'Buxoro viloyati', short: 'Buxoro', loc: 'Buxoroda', pop: 2.0, keys: ['buxoro'], head: 'Buxoro viloyati hokimi' },
  { id: 'NW', iso: 'UZ-NW', name: 'Navoiy viloyati', short: 'Navoiy', loc: 'Navoiyda', pop: 1.1, keys: ['navoiy', 'navoi'], head: 'Navoiy viloyati hokimi' },
  { id: 'XO', iso: 'UZ-XO', name: 'Xorazm viloyati', short: 'Xorazm', loc: 'Xorazmda', pop: 1.9, keys: ['xorazm', 'urganch', 'xiva'], head: 'Xorazm viloyati hokimi' },
  { id: 'QR', iso: 'UZ-QR', name: "Qoraqalpog'iston Respublikasi", short: "Qoraqalpog'iston", loc: "Qoraqalpog'istonda", pop: 2.0, keys: ["qoraqalpog'iston", 'qoraqalpoq', 'nukus', "orol bo'yi", 'orol'], head: "Qoraqalpog'iston Vazirlar Kengashi Raisi" },
  { id: 'QA', iso: 'UZ-QA', name: 'Qashqadaryo viloyati', short: 'Qashqadaryo', loc: 'Qashqadaryoda', pop: 3.5, keys: ['qashqadaryo', 'qarshi', 'shahrisabz'], head: 'Qashqadaryo viloyati hokimi' },
  { id: 'SU', iso: 'UZ-SU', name: 'Surxondaryo viloyati', short: 'Surxondaryo', loc: 'Surxondaryoda', pop: 2.9, keys: ['surxondaryo', 'termiz', 'surxon'], head: 'Surxondaryo viloyati hokimi' },
  { id: 'JI', iso: 'UZ-JI', name: 'Jizzax viloyati', short: 'Jizzax', loc: 'Jizzaxda', pop: 1.5, keys: ['jizzax', 'jizzah'], head: 'Jizzax viloyati hokimi' },
  { id: 'SI', iso: 'UZ-SI', name: 'Sirdaryo viloyati', short: 'Sirdaryo', loc: 'Sirdaryoda', pop: 0.9, keys: ['sirdaryo', 'guliston'], head: 'Sirdaryo viloyati hokimi' },
  { id: 'NG', iso: 'UZ-NG', name: 'Namangan viloyati', short: 'Namangan', loc: 'Namanganda', pop: 3.0, keys: ['namangan'], head: 'Namangan viloyati hokimi' },
  { id: 'AN', iso: 'UZ-AN', name: 'Andijon viloyati', short: 'Andijon', loc: 'Andijonda', pop: 3.4, keys: ['andijon'], head: 'Andijon viloyati hokimi' },
  { id: 'FA', iso: 'UZ-FA', name: "Farg'ona viloyati", short: "Farg'ona", loc: "Farg'onada", pop: 4.0, keys: ["farg'ona", 'fargona', "qo'qon", "marg'ilon"], head: "Farg'ona viloyati hokimi" }
];
for (const r of REGIONS) { const m = MAP.find(x => x.iso === r.iso); r.d = m.d; r.cx = m.cx; r.cy = m.cy; }

// topic: what a task is about → which ministry answers for it nationally
export const TOPICS = {
  yol: { name: "Yo'l va transport", min: 'transport', keys: ["yo'l", 'avtomobil', 'ko\'prik', 'asfalt', 'transport', 'metro', 'avtobus', 'temir yo\'l', 'aeroport'] },
  talim: { name: "Ta'lim", min: 'talim', keys: ['maktab', "o'qituvchi", "o'quvchi", "bog'cha", "ta'lim", 'darslik', 'sinf'] },
  oliy: { name: "Oliy ta'lim", min: 'oliy', keys: ['universitet', 'institut', 'talaba', 'rektor', 'oliygoh', 'stipendiya'] },
  sogliq: { name: "Sog'liqni saqlash", min: 'sogliq', keys: ['shifoxona', 'kasalxona', 'poliklinika', 'shifokor', 'vrach', 'dori', "sog'liq", 'tibbiyot', 'tez yordam'] },
  suv: { name: "Suv xo'jaligi", min: 'suv', keys: ['ichimlik suv', 'suv ', 'suv,', 'suvi', 'kanal', 'ariq', 'sug\'orish', 'suvsiz', 'suv.'] },
  energiya: { name: 'Energetika', min: 'energiya', keys: ['elektr', 'svet', 'gaz', 'energiya', 'issiqlik', 'quyosh panel', 'elektrostansiya'] },
  qurilish: { name: 'Qurilish va uy-joy', min: 'qurilish', keys: ['uy-joy', 'uy ', 'uylar', 'bino', 'qurilish', 'mahalla', 'kvartira', 'turar joy'] },
  qishloq: { name: "Qishloq xo'jaligi", min: 'qishloq', keys: ['paxta', "g'alla", 'hosil', 'dehqon', 'fermer', 'bug\'doy', 'chorva', 'issiqxona'] },
  ekologiya: { name: 'Ekologiya', min: 'ekologiya', keys: ['daraxt', 'ekologiya', 'havo', 'chang', 'chiqindi', 'axlat', 'yashil', 'orol'] },
  iqtisod: { name: 'Iqtisodiyot', min: 'iqtisod', keys: ['zavod', 'fabrika', 'investor', 'investitsiya', 'ish o\'rni', 'ish o\'rinlari', 'eksport', 'biznes', 'tadbirkor', 'sanoat'] },
  xavfsizlik: { name: 'Jamoat xavfsizligi', min: 'ichki', keys: ['jinoyat', 'militsiya', 'politsiya', 'xavfsizlik', "o'g'ri", 'tartib'] },
  mudofaa: { name: 'Mudofaa', min: 'mudofaa', keys: ['armiya', 'qo\'shin', 'harbiy', 'askar', 'chegara', 'mudofaa'] },
  madaniyat: { name: 'Madaniyat va turizm', min: 'madaniyat', keys: ['teatr', 'muzey', 'turizm', 'turist', 'madaniyat', 'kutubxona', 'festival'] },
  sport: { name: 'Sport', min: 'sport', keys: ['sport', 'stadion', 'futbol', 'olimpiada', 'sportchi', 'shaxmat'] },
  ijtimoiy: { name: 'Ijtimoiy himoya', min: 'ijtimoiy', keys: ['pensiya', 'nafaqa', 'kambag\'al', 'nogiron', 'yordam puli', 'ijtimoiy'] }
};

// ministries & offices. key → title (who heads it)
export const OFFICES = [
  { key: 'bosh', title: 'Bosh vazir', org: 'Vazirlar Mahkamasi', keys: ['bosh vazir', 'premyer', 'hukumat rahbari'], branch: 'ijro' },
  { key: 'moliya', title: 'Moliya vaziri', org: 'Moliya vazirligi', keys: ['moliya vazir'], branch: 'ijro' },
  { key: 'iqtisod', title: 'Iqtisodiyot vaziri', org: 'Iqtisodiyot vazirligi', keys: ['iqtisodiyot vazir', 'iqtisod vazir'], branch: 'ijro' },
  { key: 'tashqi', title: 'Tashqi ishlar vaziri', org: 'Tashqi ishlar vazirligi', keys: ['tashqi ishlar vazir', 'tiv rahbar'], branch: 'ijro' },
  { key: 'mudofaa', title: 'Mudofaa vaziri', org: 'Mudofaa vazirligi', keys: ['mudofaa vazir'], branch: 'ijro', mil: true },
  { key: 'ichki', title: 'Ichki ishlar vaziri', org: 'Ichki ishlar vazirligi', keys: ['ichki ishlar vazir', 'iiv rahbar'], branch: 'ijro', mil: true },
  { key: 'talim', title: "Maktabgacha va maktab ta'limi vaziri", org: "Maktabgacha va maktab ta'limi vazirligi", keys: ["maktab ta'limi vazir", "xalq ta'limi vazir", "ta'lim vazir"], branch: 'ijro' },
  { key: 'oliy', title: "Oliy ta'lim vaziri", org: "Oliy ta'lim vazirligi", keys: ["oliy ta'lim vazir"], branch: 'ijro' },
  { key: 'sogliq', title: "Sog'liqni saqlash vaziri", org: "Sog'liqni saqlash vazirligi", keys: ["sog'liqni saqlash vazir", "sog'liq vazir"], branch: 'ijro' },
  { key: 'transport', title: 'Transport vaziri', org: 'Transport vazirligi', keys: ['transport vazir'], branch: 'ijro' },
  { key: 'qurilish', title: 'Qurilish vaziri', org: "Qurilish va uy-joy kommunal xo'jaligi vazirligi", keys: ['qurilish vazir', 'uy-joy vazir'], branch: 'ijro' },
  { key: 'energiya', title: 'Energetika vaziri', org: 'Energetika vazirligi', keys: ['energetika vazir', 'energiya vazir'], branch: 'ijro' },
  { key: 'suv', title: "Suv xo'jaligi vaziri", org: "Suv xo'jaligi vazirligi", keys: ["suv xo'jaligi vazir", 'suv vazir'], branch: 'ijro' },
  { key: 'qishloq', title: "Qishloq xo'jaligi vaziri", org: "Qishloq xo'jaligi vazirligi", keys: ["qishloq xo'jaligi vazir"], branch: 'ijro' },
  { key: 'ekologiya', title: 'Ekologiya vaziri', org: 'Ekologiya vazirligi', keys: ['ekologiya vazir'], branch: 'ijro' },
  { key: 'adliya', title: 'Adliya vaziri', org: 'Adliya vazirligi', keys: ['adliya vazir'], branch: 'ijro' },
  { key: 'madaniyat', title: 'Madaniyat vaziri', org: 'Madaniyat vazirligi', keys: ['madaniyat vazir', 'turizm vazir'], branch: 'ijro' },
  { key: 'sport', title: 'Sport vaziri', org: 'Sport vazirligi', keys: ['sport vazir'], branch: 'ijro' },
  { key: 'ijtimoiy', title: 'Ijtimoiy himoya milliy agentligi direktori', org: 'Ijtimoiy himoya milliy agentligi', keys: ['ijtimoiy himoya'], branch: 'ijro' },
  { key: 'admin', title: 'Prezident Administratsiyasi rahbari', org: 'Prezident Administratsiyasi', keys: ['administratsiya rahbar'], branch: 'prez' },
  { key: 'matbuot', title: 'Prezident matbuot kotibi', org: 'Prezident Administratsiyasi', keys: ['matbuot kotib', 'press-sekretar'], branch: 'prez' },
  { key: 'spiker', title: 'Qonunchilik palatasi Spikeri', org: 'Oliy Majlis Qonunchilik palatasi', keys: ['spiker', 'qonunchilik palatasi rais'], branch: 'qonun', elected: true },
  { key: 'senat', title: 'Senat Raisi', org: 'Oliy Majlis Senati', keys: ['senat rais'], branch: 'qonun', elected: true },
  { key: 'prokuror', title: 'Bosh prokuror', org: 'Bosh prokuratura', keys: ['bosh prokuror'], branch: 'nazorat', senate: true },
  { key: 'hisob', title: 'Hisob palatasi Raisi', org: 'Hisob palatasi', keys: ['hisob palatasi'], branch: 'nazorat', senate: true },
  { key: 'bank', title: 'Markaziy bank Raisi', org: 'Markaziy bank', keys: ['markaziy bank'], branch: 'nazorat' },
  { key: 'dxx', title: 'Davlat xavfsizlik xizmati Raisi', org: 'Davlat xavfsizlik xizmati', keys: ['davlat xavfsizlik', 'dxx'], branch: 'nazorat', mil: true },
  { key: 'shtab', title: "Qurolli Kuchlar Bosh shtabi boshlig'i", org: 'Bosh shtab', keys: ['bosh shtab'], branch: 'ijro', mil: true }
];

export const RANKS = ['general-polkovnik', 'general-leytenant', 'general-mayor', 'general', 'polkovnik', 'podpolkovnik', 'mayor', 'kapitan', 'leytenant', 'serjant'];
export const ROLES_WORDS = ['rektor', 'prorektor', 'direktor', 'rais', "o'rinbosar", 'professor', 'akademik', 'deputat', 'senator', 'hokim', 'vazir', 'boshliq', 'mudir', 'muxbir', 'jurnalist', 'shifokor', 'muhandis', 'tadbirkor', 'sudya', 'prokuror'];

export const MALE = ['Akmal', 'Alisher', 'Anvar', 'Aziz', 'Bahodir', 'Bekzod', 'Botir', 'Dilshod', 'Doniyor', 'Elyor', 'Farhod', 'Farrux', "G'ayrat", 'Hamid', 'Ilhom', 'Islom', 'Jahongir', 'Jamshid', 'Javlon', 'Kamol', 'Laziz', 'Mansur', 'Murod', 'Nodir', 'Nurbek', 'Odil', 'Oybek', 'Qahramon', 'Ravshan', 'Rustam', 'Sanjar', 'Sardor', 'Sherzod', 'Shuhrat', 'Sobir', 'Temur', "To'lqin", 'Ulug\'bek', 'Umid', 'Xurshid', 'Yusuf', 'Zafar'];
export const FEMALE = ['Barno', 'Dilfuza', 'Dilnoza', 'Feruza', 'Gulnora', 'Hilola', 'Iroda', 'Kamola', 'Lola', 'Malika', 'Madina', 'Nargiza', 'Nilufar', 'Nodira', 'Ozoda', 'Saida', 'Sevara', 'Shahnoza', 'Umida', 'Yulduz', 'Zarina', 'Zulfiya'];
export const SURN = ['Abdullayev', 'Ahmedov', 'Alimov', 'Aminov', 'Bakirov', 'Boboyev', 'Davronov', 'Ergashev', 'Fayzullayev', "G'ofurov", 'Hakimov', 'Hasanov', 'Ibragimov', 'Ismoilov', 'Jalilov', 'Jo\'rayev', 'Kamolov', 'Karimov', 'Latipov', 'Mahmudov', 'Mamatov', 'Musayev', 'Nabiyev', 'Nazarov', 'Normatov', "O'roqov", 'Pardayev', 'Qodirov', 'Qosimov', 'Rahimov', 'Rasulov', 'Saidov', 'Salimov', 'Sharipov', 'Sobirov', 'Tojiyev', 'Toshpo\'latov', 'Turg\'unov', 'Umarov', 'Usmonov', 'Valiyev', 'Xolmatov', 'Yo\'ldoshev', 'Yusupov', 'Zokirov'];

export const COUNTRIES = [
  { id: 'kz', name: "Qozog'iston", dat: "Qozog'istonga", gen: "Qozog'iston", rel: 72, trade: 4.4, near: true, keys: ["qozog'iston", 'qozoq'] },
  { id: 'kg', name: "Qirg'iziston", dat: "Qirg'izistonga", gen: "Qirg'iziston", rel: 66, trade: 1.7, near: true, keys: ["qirg'iziston", "qirg'iz"] },
  { id: 'tj', name: 'Tojikiston', dat: 'Tojikistonga', gen: 'Tojikiston', rel: 64, trade: 1.2, near: true, keys: ['tojikiston', 'tojik'] },
  { id: 'tm', name: 'Turkmaniston', dat: 'Turkmanistonga', gen: 'Turkmaniston', rel: 68, trade: 1.3, near: true, keys: ['turkmaniston', 'turkman'] },
  { id: 'af', name: "Afg'oniston", dat: "Afg'onistonga", gen: "Afg'oniston", rel: 50, trade: 0.9, near: true, keys: ["afg'oniston", "afg'on"] },
  { id: 'ru', name: 'Rossiya', dat: 'Rossiyaga', gen: 'Rossiya', rel: 66, trade: 9.8, keys: ['rossiya', 'rus'] },
  { id: 'cn', name: 'Xitoy', dat: 'Xitoyga', gen: 'Xitoy', rel: 70, trade: 13.0, keys: ['xitoy'] },
  { id: 'tr', name: 'Turkiya', dat: 'Turkiyaga', gen: 'Turkiya', rel: 70, trade: 3.6, keys: ['turkiya', 'turk'] },
  { id: 'us', name: 'AQSh', dat: 'AQShga', gen: 'AQSh', rel: 58, trade: 0.9, keys: ['aqsh', 'amerika'] },
  { id: 'eu', name: 'Yevropa Ittifoqi', dat: 'Yevropa Ittifoqiga', gen: 'Yevropa Ittifoqi', rel: 60, trade: 6.0, keys: ['yevropa', 'germaniya', 'fransiya', 'italiya'] },
  { id: 'kr', name: 'Janubiy Koreya', dat: 'Janubiy Koreyaga', gen: 'Janubiy Koreya', rel: 66, trade: 2.4, keys: ['koreya'] },
  { id: 'ae', name: 'BAA', dat: 'BAAga', gen: 'BAA', rel: 62, trade: 1.5, keys: ['baa', 'amirlik', 'dubay'] },
  { id: 'in', name: 'Hindiston', dat: 'Hindistonga', gen: 'Hindiston', rel: 60, trade: 1.0, keys: ['hindiston'] },
  { id: 'jp', name: 'Yaponiya', dat: 'Yaponiyaga', gen: 'Yaponiya', rel: 62, trade: 0.5, keys: ['yaponiya'] }
];
export const ORGS = ['BMT', 'ShHT', 'MDH', 'Turkiy davlatlar tashkiloti', 'Markaziy Osiyo davlatlari rahbarlarining maslahat uchrashuvi', 'Islom hamkorlik tashkiloti'];

export const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
