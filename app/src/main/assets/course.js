// SPEAKING USTOZ: darslar. {…} ichidagi matn inglizcha ovozda aytiladi.
// Dars: [sarlavha, kirish, [[inglizcha, o'zbekcha, izoh]…], [[savol, o'zbekcha ma'nosi, namuna javob]…]]
(function (root) {
'use strict';
var LV = {
A1: ["Noldan: salomlashish, o'zim, kundalik gaplar", [
["Salomlashish", "Bugun salomlashishni o'rganamiz. Inglizlar salomdan keyin albatta hol so'raydi, shuning uchun javobni ham tayyor turing.", [
["Hello, nice to meet you.", "Salom, tanishganimdan xursandman.", "Birinchi marta ko'rishganda shuni aytasiz. {meet you} tez aytilganda qo'shilib, michu bo'lib eshitiladi."],
["How are you today?", "Bugun qalaysiz?", "Ovoz gap oxirida pastga tushadi. Baqirib so'ramang, yumshoq ayting."],
["I'm fine, thank you.", "Yaxshiman, rahmat.", "{thank} so'zida tilning uchi tishlar orasidan sal chiqadi. Sank emas, tank ham emas."],
["And what about you?", "O'zingiz-chi?", "Javob berib, jim qolmang. Shu gap bilan savolni suhbatdoshga qaytarasiz."],
["See you tomorrow.", "Ertaga ko'rishguncha.", "Xayrlashuv. {tomorrow} so'zida urg'u o'rtada."]],
[["How are you today?", "Bugun qalaysiz?", "I'm very well, thank you. And you?"], ["Are you tired or happy today?", "Bugun charchaganmisiz yoki xursandmisiz?", "I'm a little tired, but I'm happy."]]],
["O'zim haqimda", "Bugun o'zingizni tanishtirasiz. Qoida oddiy: men haqimda gap boshlansa, {I am} deymiz. O'zbekchada man qo'shimchasi bor, inglizchada esa {am} so'zi shu ishni qiladi.", [
["I am from Uzbekistan.", "Men O'zbekistondanman.", "{from} so'zi dan qo'shimchasining o'rnida keladi, lekin shahar yoki davlatdan oldin turadi."],
["I live in a small city.", "Men kichik shaharda yashayman.", "{live} qisqa i bilan aytiladi. Cho'zib yuborsangiz, {leave}, ya'ni ketmoq bo'lib qoladi."],
["I am a student.", "Men talabaman.", "Kasb oldidan {a} qo'yish shart. O'zbekchada bunday so'z yo'q, shuning uchun ko'p tushib qoladi."],
["I have two brothers.", "Mening ikkita ukam bor.", "Menda bor demoqchi bo'lsangiz, {I have} deysiz. Ikkitadan ko'p bo'lsa, oxiriga s tovushi qo'shiladi."],
["I speak Uzbek and a little English.", "Men o'zbekcha va ozgina inglizcha gapiraman.", "{a little} ozgina degani. Kamtarlik bilan aytasiz, suhbatdosh sekinroq gapiradi."]],
[["Where are you from?", "Qayerdansiz?", "I am from Uzbekistan. I live in Tashkent."], ["What languages do you speak?", "Qaysi tillarda gapirasiz?", "I speak Uzbek and a little English."], ["Do you have brothers or sisters?", "Aka-uka yoki opa-singillaringiz bormi?", "Yes, I have one brother and two sisters."]]],
["Mening oilam", "Bugun oila haqida gapiramiz. Eng muhim narsa: u, ya'ni uchinchi odam haqida gapirsangiz, fe'lga s tovushi qo'shiladi. {I work}, lekin {she works}.", [
["This is my family.", "Bu mening oilam.", "{this} so'zidagi birinchi tovush jarangli: til tishlar orasida, ovoz bilan. Zis emas."],
["My father works in a hospital.", "Otam kasalxonada ishlaydi.", "{father} uchinchi shaxs, shuning uchun {works}. Oxiridagi s tovushini yutib yubormang."],
["My mother is a teacher.", "Onam o'qituvchi.", "Kasb oldidan yana {a}. {mother} so'zining o'rtasida til yana tishlar orasida."],
["She cooks very well.", "U juda yaxshi pishiradi.", "{very} so'zida v tovushi: pastki lab yuqori tishga tegadi."],
["We are a big family.", "Biz katta oilamiz.", "Biz uchun {are} ishlatiladi. {we} so'zida lablarni dumaloq qilib boshlang."]],
[["How many people are in your family?", "Oilangizda necha kishi bor?", "There are five people in my family."], ["What does your father do?", "Otangiz nima ish qiladi?", "He is a driver. He works every day."], ["Who cooks in your family?", "Oilangizda kim ovqat pishiradi?", "My mother cooks, and I help her."]]],
["Kun tartibi", "Bugun har kuni qiladigan ishlarni aytamiz. Odat bo'lib qolgan ishlar uchun oddiy hozirgi zamon yetarli: {I get up}, {I go}, {I eat}.", [
["I get up at seven.", "Men soat yettida turaman.", "Soat oldidan doim {at} keladi. {get up} qo'shilib, getap bo'lib eshitiladi."],
["I have breakfast with my family.", "Oilam bilan nonushta qilaman.", "Nonushta qilmoq {have breakfast}. {breakfast} ikki bo'g'inda aytiladi."],
["I go to work by bus.", "Ishga avtobusda boraman.", "Transportda borsangiz, {by} ishlating: {by bus}, {by car}."],
["I usually come home at six.", "Odatda uyga soat oltida kelaman.", "Uyga demoq uchun {home} o'zi yetadi. {to home} deyish xato."],
["I go to bed early.", "Men erta yotaman.", "{go to bed} yotmoq degani. Bu yerda {the} kerak emas."]],
[["What time do you get up?", "Soat nechada turasiz?", "I usually get up at half past six."], ["How do you go to work or school?", "Ishga yoki maktabga qanday borasiz?", "I go to work by bus, but sometimes I walk."], ["What do you do in the evening?", "Kechqurun nima qilasiz?", "In the evening I watch videos and read a book."]]],
["Yoqtirgan narsalar", "Bugun nimani yoqtirishingizni aytasiz. {like} so'zidan keyin ish-harakat kelsa, unga ing qo'shiladi: {I like reading}.", [
["I like drinking green tea.", "Men ko'k choy ichishni yaxshi ko'raman.", "{like} so'zidan keyin {drinking}. Oxirgi tovush burunda qoladi, g harfi alohida aytilmaydi."],
["I don't like cold weather.", "Men sovuq ob-havoni yoqtirmayman.", "Inkor uchun {don't}. {weather} so'zida lab dumaloq boshlanadi, v emas."],
["My favourite food is plov.", "Mening sevimli ovqatim osh.", "{favourite} ikki bo'g'inda tez aytiladi."],
["She loves playing football.", "U futbol o'ynashni juda yaxshi ko'radi.", "{love} so'zi {like} so'zidan kuchliroq. U haqida bo'lgani uchun {loves}."],
["What kind of music do you like?", "Qanaqa musiqani yoqtirasiz?", "{what kind of} qanaqa degani. Suhbatni davom ettirish uchun juda qulay savol."]],
[["What food do you like?", "Qanday ovqatni yoqtirasiz?", "I like plov and fresh bread."], ["What do you like doing at the weekend?", "Dam olish kunlari nima qilishni yoqtirasiz?", "I like playing football with my friends."], ["What don't you like?", "Nimani yoqtirmaysiz?", "I don't like cold weather and loud music."]]],
["Do'konda", "Bugun do'konda gaplashamiz. Narx so'rash, xushmuomala so'rash va rad etishni o'rganamiz.", [
["How much is this?", "Bu qancha turadi?", "{how much} narx so'rashning eng oddiy yo'li. Ko'rsatib tursangiz, boshqa so'z kerak emas."],
["Can I have some water, please?", "Suv bersangiz, iltimos.", "{can I have} xushmuomala so'rov. {give me} deyish qo'pol eshitiladi."],
["It's too expensive.", "Bu juda qimmat.", "{too} haddan tashqari degani. {very} esa shunchaki juda."],
["Do you have a bigger size?", "Kattaroq o'lchami bormi?", "Solishtirganda er qo'shiladi: {big}, {bigger}."],
["I'll take this one.", "Mana shunisini olaman.", "Do'konda {buy} demaymiz, {take} deymiz. Qaror shu zahoti qabul qilingani uchun {I'll}."]],
[["Hello, can I help you?", "Sotuvchi: sizga yordam kerakmi?", "Yes, please. How much is this shirt?"], ["It's twenty dollars. Is that okay?", "Yigirma dollar, bo'ladimi?", "It's too expensive. Do you have a cheaper one?"], ["Would you like a bag?", "Xaltacha kerakmi?", "Yes, please. Thank you very much."]]],
["Yo'l so'rash", "Bugun yo'l so'raymiz va ko'rsatamiz. Notanish odamga gap boshlashdan oldin {excuse me} deyish odob hisoblanadi.", [
["Excuse me, where is the station?", "Kechirasiz, vokzal qayerda?", "{excuse me} e'tiborni tortish uchun. {sorry} esa uzr so'rash uchun."],
["Go straight and turn left.", "To'g'ri yuring va chapga buriling.", "Yo'l ko'rsatganda fe'lning o'zi yetarli, ega kerak emas."],
["It's next to the bank.", "U bankning yonida.", "{next to} yonida degani. Keyin {the bank}, chunki qaysi bank ekani aniq."],
["Is it far from here?", "Bu yerdan uzoqmi?", "{far from here} bu yerdan uzoq. Savolda {is} oldinga chiqadi."],
["It takes ten minutes on foot.", "Piyoda o'n daqiqa oladi.", "{it takes} vaqt oladi degani. Piyoda {on foot}."]],
[["Excuse me, where is the nearest shop?", "Eng yaqin do'kon qayerda?", "Go straight and turn right. It's next to the school."], ["Is it far from here?", "Bu yerdan uzoqmi?", "No, it takes five minutes on foot."]]],
["Hozir nima qilyapman", "Bugun ayni hozir bo'layotgan ishni aytamiz. Formulasi: {am}, {is} yoki {are}, keyin fe'lga ing. O'zbekchadagi yapman qo'shimchasining aynan o'zi.", [
["I'm learning English now.", "Men hozir ingliz tilini o'rganyapman.", "{I'm} ichida {am} bor. Uni tushirib qoldirsangiz, gap buziladi."],
["What are you doing?", "Nima qilyapsiz?", "Tez aytilganda, bitta uzun so'zdek eshitiladi. Siz esa hozircha aniq ayting."],
["My friend is waiting for me.", "Do'stim meni kutyapti.", "{wait} so'zidan keyin doim {for} keladi."],
["It's raining outside.", "Tashqarida yomg'ir yog'yapti.", "Ob-havo gaplari {it} bilan boshlanadi, garchi u hech narsani bildirmasa ham."],
["They are not listening.", "Ular eshitmayapti.", "Inkorda {not} so'zi {are} dan keyin turadi. {listen} so'zida t harfi o'qilmaydi."]],
[["What are you doing now?", "Hozir nima qilyapsiz?", "I'm sitting at home and learning English."], ["What is your family doing now?", "Oilangiz hozir nima qilyapti?", "My mother is cooking and my brother is sleeping."]]],
["Qila olaman", "Bugun qo'limdan keladi deyishni o'rganamiz. {can} so'zidan keyin fe'l hech qanday qo'shimchasiz keladi.", [
["I can speak English a little.", "Men inglizcha ozgina gapira olaman.", "{can} bu yerda qisqa, kin kabi aytiladi. Kuch asosiy fe'lga tushadi."],
["I can't swim.", "Men suza olmayman.", "{can't} kuchli va aniq aytiladi, {can} esa qisqa. Adashtirmaslik uchun inkorga urg'u bering."],
["Can you help me, please?", "Menga yordam bera olasizmi?", "Savolda {can} birinchi o'ringa chiqadi."],
["Can you repeat that, please?", "Iltimos, takrorlay olasizmi?", "Tushunmay qolsangiz, sizni qutqaradigan gap shu. Yodlab oling."],
["I can drive, but I don't have a car.", "Mashina hayday olaman, lekin mashinam yo'q.", "{but} lekin degani. Undan oldin kichik to'xtash qiling."]],
[["What can you do well?", "Nimani yaxshi qila olasiz?", "I can cook very well."], ["Can you swim?", "Suza olasizmi?", "Yes, I can, but not very well."], ["What can't you do?", "Nima qila olmaysiz?", "I can't drive a car."]]],
["Uy va xona", "Bugun uyingizni tasvirlaysiz. Biror joyda narsa bor demoqchi bo'lsangiz, {there is} yoki ko'plik uchun {there are} deysiz.", [
["There are three rooms in my house.", "Uyimda uchta xona bor.", "Uchta, ya'ni ko'plik, shuning uchun {there are}."],
["There is a table near the window.", "Deraza yonida stol bor.", "Bitta narsa uchun {there is a}. {near} yonida, yaqinida degani."],
["My room is small but comfortable.", "Xonam kichkina, lekin qulay.", "{comfortable} uch bo'g'inda aytiladi, yozilganidek emas."],
["I like my kitchen the most.", "Menga oshxonam eng ko'p yoqadi.", "{the most} eng ko'p degani. {kitchen} bilan {chicken} so'zini adashtirmang."],
["We have a garden with fruit trees.", "Mevali daraxtlari bor bog'imiz bor.", "{fruit} bir bo'g'in: frut. Ichidagi i harfi o'qilmaydi."]],
[["Do you live in a house or a flat?", "Hovlida yashaysizmi yoki kvartirada?", "I live in a house with a small garden."], ["What is there in your room?", "Xonangizda nima bor?", "There is a bed, a table and a lot of books."], ["Which room do you like the most?", "Qaysi xona sizga eng ko'p yoqadi?", "I like the kitchen because it is warm."]]]
]],
A2: ["Boshlang'ich: o'tgan zamon, rejalar, kundalik vaziyatlar", [
["Kecha nima bo'ldi", "Bugun o'tgan ishlarni aytamiz. Ko'p fe'llarga ed qo'shiladi, lekin eng ko'p ishlatiladiganlari o'zgarib ketadi: {go} bo'ladi {went}, {see} bo'ladi {saw}.", [
["I went to the market yesterday.", "Kecha bozorga bordim.", "{went} so'zi {go} ning o'tgan zamoni. {goed} degan so'z yo'q."],
["I bought some fruit.", "Men meva sotib oldim.", "{bought} bot deb, cho'ziq o bilan aytiladi. g va h harflari o'qilmaydi."],
["We watched a good film.", "Biz yaxshi film ko'rdik.", "{watched} bir bo'g'inda aytiladi, uni ikkiga bo'lmang."],
["I didn't have time.", "Vaqtim bo'lmadi.", "{didn't} o'tgan zamonni ko'rsatib bo'ldi, shuning uchun {had} emas, {have}."],
["Did you sleep well?", "Yaxshi uxladingizmi?", "Savol {did} bilan boshlanadi, fe'l esa asl holida qoladi."]],
[["What did you do yesterday?", "Kecha nima qildingiz?", "I went to work, and then I met my friends."], ["What did you eat for breakfast?", "Nonushtaga nima yedingiz?", "I ate bread with honey and drank tea."], ["Did you have a good weekend?", "Dam olish kunlaringiz yaxshi o'tdimi?", "Yes, I did. We visited my grandmother."]]],
["Rejalar", "Bugun rejalar haqida gapiramiz. Oldindan qaror qilgan bo'lsangiz, {going to}. Shu zahoti qaror qilsangiz, {I'll}.", [
["I'm going to visit my uncle.", "Amakimnikiga bormoqchiman.", "{going to} oldindan o'ylangan reja. {visit} so'zidan keyin {to} kerak emas."],
["What are you going to do tonight?", "Bugun kechqurun nima qilmoqchisiz?", "{tonight} bugun kechqurun degani."],
["I'll call you later.", "Sizga keyinroq qo'ng'iroq qilaman.", "Va'da yoki shu paytdagi qaror. {I'll} tez aytiladi, ayl."],
["We are planning a trip.", "Biz sayohat rejalashtiryapmiz.", "{trip} qisqa sayohat. Qisqa i bilan ayting."],
["Maybe it will rain tomorrow.", "Balki ertaga yomg'ir yog'ar.", "Taxmin uchun {will}. {maybe} gap boshida turadi."]],
[["What are you going to do this weekend?", "Shu dam olish kunlari nima qilmoqchisiz?", "I'm going to visit my parents and help them."], ["Where are you going to travel next year?", "Kelasi yil qayerga sayohat qilmoqchisiz?", "I'm going to travel to Samarkand with my friends."], ["What will you do after this lesson?", "Shu darsdan keyin nima qilasiz?", "I'll drink some tea and have a rest."]]],
["Kafe va restoranda", "Bugun ovqat buyurtma qilamiz. Asosiy ibora {I'd like}. U {I want} so'zining muloyim shakli.", [
["I'd like a cup of coffee, please.", "Menga bir piyola qahva, iltimos.", "{cup of} qo'shilib, kapa bo'lib eshitiladi."],
["Could we see the menu, please?", "Menyuni ko'rsak bo'ladimi?", "{could} so'zi {can} dan ham muloyimroq. l harfi o'qilmaydi."],
["What do you recommend?", "Nimani tavsiya qilasiz?", "Nima olishni bilmasangiz, shuni so'rang. Urg'u oxirida: {recommend}."],
["Is it spicy?", "Achchiqmi?", "Juda foydali savol. {spicy} spaysi deb aytiladi."],
["Could we have the bill, please?", "Hisobni keltirsangiz, iltimos.", "{bill} hisob. Qisqa i bilan. Amerikada {check} deyishadi."]],
[["Good evening. Are you ready to order?", "Buyurtma berasizmi?", "Yes. I'd like chicken soup and a salad, please."], ["What would you like to drink?", "Nima ichasiz?", "I'd like a glass of water and some tea, please."], ["How was your meal?", "Ovqat qanday bo'ldi?", "It was delicious, thank you. Could we have the bill?"]]],
["Solishtirish", "Bugun solishtirishni o'rganamiz. Qisqa so'zga er qo'shamiz, uzun so'z oldidan {more} qo'yamiz. Ikkalasini birga ishlatmaymiz.", [
["The train is faster than the bus.", "Poyezd avtobusdan tezroq.", "Dan ko'ra degani {than}. {then} esa keyin degani, adashtirmang."],
["English is easier than Russian.", "Ingliz tili rus tilidan osonroq.", "y harfi i ga aylanadi: {easy}, {easier}."],
["This phone is more expensive.", "Bu telefon qimmatroq.", "{expensive} uzun so'z, shuning uchun oldidan {more}."],
["Summer is the hottest season.", "Yoz eng issiq fasl.", "Eng degani {the} va est qo'shimchasi: {the hottest}."],
["Life in a village is quieter.", "Qishloqda hayot tinchroq.", "{quiet} tinch, ikki bo'g'in. {quite} esa ancha degani."]],
[["Which is better, city life or village life?", "Shahar hayoti yaxshimi yoki qishloq?", "Village life is quieter, but city life is more interesting."], ["Which season do you like the most?", "Qaysi faslni eng ko'p yoqtirasiz?", "I like spring the most because it is warmer than winter."], ["Is English harder than your language?", "Ingliz tili o'z tilingizdan qiyinroqmi?", "I think English is easier, but the sounds are harder."]]],
["Shifokorda", "Bugun o'zimizni yomon his qilganimizda nima deyishni o'rganamiz. {I have} va og'riq nomi: {I have a headache}.", [
["I don't feel well.", "O'zimni yaxshi his qilmayapman.", "{feel} cho'ziq i bilan. Eng umumiy va xavfsiz gap."],
["I have a headache.", "Boshim og'riyapti.", "{headache} so'zida ch harflari k deb o'qiladi."],
["How long have you had it?", "Bu qachondan beri?", "Shifokor shuni so'raydi. {how long} qancha vaqt degani."],
["Take this medicine twice a day.", "Bu dorini kuniga ikki marta iching.", "Dori uchun {drink} emas, {take}. Ikki marta {twice}."],
["You should see a doctor.", "Shifokorga ko'rinishingiz kerak.", "{should} maslahat. Undan keyin {to} kelmaydi."]],
[["What's the matter?", "Nima bo'ldi?", "I don't feel well. I have a headache."], ["How long have you felt like this?", "Qachondan beri shunday?", "I have felt like this for two days."], ["Your friend is very tired. What should he do?", "Do'stingiz juda charchagan. Nima qilishi kerak?", "He should go to bed early and drink more water."]]],
["Telefonda gaplashish", "Bugun telefonda gaplashamiz. Telefonda {I am Tom} demaymiz, {this is Tom} deymiz.", [
["Hello, this is Tom speaking.", "Allo, bu Tom.", "{this is} va ism. Bu telefon qoidasi."],
["Can I speak to the manager, please?", "Menejer bilan gaplashsam bo'ladimi?", "{speak to} kimdir bilan gaplashmoq."],
["Sorry, I can't hear you.", "Kechirasiz, sizni eshita olmayapman.", "{hear} quloqqa eshitilmoq, {listen} diqqat bilan tinglamoq."],
["Could you speak more slowly, please?", "Sekinroq gapira olasizmi?", "Chet ellik bilan gaplashganda eng kerakli gap. {slow} emas, {slowly}."],
["I'll send you a message.", "Sizga xabar yuboraman.", "{message} xabar, urg'u boshida."]],
[["Hello, who is calling, please?", "Kim qo'ng'iroq qilyapti?", "Hello, this is Anna speaking. Can I speak to the manager?"], ["Sorry, he is busy now. Can I take a message?", "U hozir band, xabar qoldirasizmi?", "Yes, please. Tell him to call me back."]]],
["Ob-havo va tabiat", "Bugun ob-havo haqida gaplashamiz. Inglizlar suhbatni ko'pincha ob-havodan boshlaydi.", [
["It's a lovely day, isn't it?", "Ajoyib kun, to'g'rimi?", "{isn't it} shunday emasmi degani. Suhbat boshlash uchun eng qulay gap."],
["It was very hot last week.", "O'tgan hafta juda issiq bo'ldi.", "O'tgan zamonda {is} o'rniga {was}."],
["I prefer cool weather.", "Men salqin havoni afzal ko'raman.", "{prefer} afzal ko'rmoq. Urg'u oxirida: {prefer}."],
["Don't forget your umbrella.", "Soyaboningizni unutmang.", "Buyruqning inkori {don't} bilan. {umbrella} urg'usi o'rtada."],
["The mountains are beautiful in spring.", "Tog'lar bahorda chiroyli.", "Fasl oldidan {in}. {mountains} tog'lar."]],
[["What is the weather like today?", "Bugun ob-havo qanday?", "It's cold and cloudy today."], ["What do you do when it rains?", "Yomg'ir yog'sa, nima qilasiz?", "When it rains, I stay at home and read."], ["Which place in your country is the most beautiful?", "Yurtingizda eng chiroyli joy qayer?", "I think the mountains are the most beautiful place."]]],
["Taklif va rad etish", "Bugun do'stni taklif qilishni va xafa qilmasdan rad etishni o'rganamiz.", [
["Would you like to come with us?", "Biz bilan borishni xohlaysizmi?", "{would you like} muloyim taklif. Bitta so'zdek qo'shib ayting."],
["That sounds great.", "Zo'r fikr.", "Rozi bo'lish. So'zma-so'z: ajoyib eshitilyapti."],
["I'd love to, but I'm busy.", "Jon deb borardim, lekin bandman.", "Quruq {no} demang. Avval xohishni, keyin sababni ayting."],
["Let's meet at five o'clock.", "Keling, soat beshda uchrashaylik.", "{let's} keling degani, undan keyin fe'l qo'shimchasiz."],
["How about next Saturday?", "Kelasi shanba bo'lsa-chi?", "{how about} boshqa variant taklif qilish uchun."]],
[["Would you like to go to the cinema tonight?", "Bugun kinoga borasizmi?", "That sounds great. What time?"], ["Let's play football tomorrow morning.", "Ertaga ertalab futbol o'ynaylik.", "I'd love to, but I'm busy. How about Sunday?"], ["Where shall we meet?", "Qayerda uchrashamiz?", "Let's meet near the station at six."]]],
["Bolalik xotiralari", "Bugun ilgari qiladigan, hozir qilmaydigan ishlarimizni aytamiz. Buning uchun {used to} bor.", [
["I used to play in the street.", "Men ilgari ko'chada o'ynardim.", "{used to} qo'shib, bitta so'zdek aytiladi. Endi bunday emas degan ma'no bor."],
["We used to live in a village.", "Biz ilgari qishloqda yashardik.", "Undan keyin fe'l asl holida keladi."],
["I was afraid of dogs.", "Men itlardan qo'rqardim.", "{afraid of} dan qo'rqmoq. {from} emas, {of}."],
["My grandfather told us stories.", "Bobom bizga ertaklar aytib berardi.", "{tell} o'tgan zamonda {told}. {told} so'zidan keyin {to} kerak emas."],
["It was the best time of my life.", "Bu hayotimning eng yaxshi davri edi.", "{the best} eng yaxshi. {good} so'zi shunday o'zgaradi."]],
[["What did you use to do as a child?", "Bolaligingizda nimalar qilardingiz?", "I used to play football in the street every day."], ["What were you afraid of?", "Nimadan qo'rqardingiz?", "I was afraid of dogs and the dark."], ["Who told you stories?", "Sizga kim ertak aytib berardi?", "My grandmother told us stories before bed."]]],
["Mehmonxona va sayohat", "Bugun sayohatdamiz. Mehmonxonada joy olish va muammoni aytishni o'rganamiz.", [
["I have a reservation.", "Mening bronim bor.", "Mehmonxonaga kirib birinchi aytadigan gapingiz. {reservation} bron degani."],
["I'd like a room for two nights.", "Ikki kechaga xona kerak edi.", "Muddat uchun {for}: {for two nights}."],
["Is breakfast included?", "Nonushta narxga kiradimi?", "{included} ichiga kirgan degani. Pulingizni tejaydigan savol."],
["The shower doesn't work.", "Dush ishlamayapti.", "Narsa buzilgan bo'lsa, {doesn't work} deng."],
["What time is check-out?", "Xonani soat nechada bo'shatish kerak?", "{check-out} mehmonxonadan chiqish."]],
[["Good morning. How can I help you?", "Sizga qanday yordam bera olaman?", "Hello, I have a reservation for two nights."], ["Is everything okay with your room?", "Xonangizda hammasi joyidami?", "Not really. The shower doesn't work."], ["Do you like travelling?", "Sayohatni yoqtirasizmi?", "Yes, I love travelling because I meet new people."]]]
]],
B1: ["O'rta: fikr bildirish, tajriba, hikoya qilish", [
["Hayotiy tajriba", "Bugun hayotimda shunday bo'lgan deyishni o'rganamiz. Qachonligi muhim bo'lmasa, {I have} va fe'lning uchinchi shakli.", [
["I have never been abroad.", "Men hech qachon chet elda bo'lmaganman.", "{never} o'zi inkor, yana {not} qo'shmang."],
["Have you ever tried sushi?", "Hech sushi yeb ko'rganmisiz?", "{ever} biror marta degani. Faqat savolda keladi."],
["I've just finished my work.", "Men hozirgina ishimni tugatdim.", "{just} hozirgina. {have} va fe'l orasida turadi."],
["I have lived here for ten years.", "Men bu yerda o'n yildan beri yashayman.", "Hali ham yashayman degani. Muddat uchun {for}."],
["I have already seen this film.", "Men bu filmni allaqachon ko'rganman.", "{already} allaqachon. Urg'u o'rtada."]],
[["Have you ever been to another country?", "Boshqa davlatda bo'lganmisiz?", "No, I haven't, but I have always wanted to see London."], ["How long have you studied English?", "Qachondan beri ingliz tilini o'rganasiz?", "I have studied English for three years."], ["What is the best food you have ever eaten?", "Umringizda yegan eng mazali ovqatingiz qaysi?", "It was my mother's plov. I have never eaten anything better."]]],
["Fikr bildirish", "Bugun fikr bildirishni o'rganamiz. Har gapni {I think} bilan boshlamang. Bir nechta boshqa usuli bor.", [
["In my opinion, sport is very important.", "Menimcha, sport juda muhim.", "{in my opinion} fikr boshlashning ishonchli usuli. Keyin kichik to'xtash."],
["I'm not sure about that.", "Bunga ishonchim komil emas.", "Yumshoq e'tiroz. {you are wrong} deyishdan ancha odobli."],
["I completely agree with you.", "Sizga to'liq qo'shilaman.", "{agree} o'zi fe'l. {I am agree} deyish ko'p uchraydigan xato."],
["It depends on the situation.", "Bu vaziyatga bog'liq.", "Aniq javob bo'lmasa, shuni ayting. {depend} so'zidan keyin {on}."],
["The main reason is money.", "Asosiy sabab pul.", "Fikrdan keyin sabab ayting, shunda javobingiz to'liq bo'ladi."]],
[["Is sport important for everyone?", "Sport hamma uchun muhimmi?", "In my opinion, it is important because it keeps us healthy."], ["Should children have phones?", "Bolalarda telefon bo'lishi kerakmi?", "It depends on their age. Small children don't need phones."], ["Do you agree that money brings happiness?", "Pul baxt keltiradi degan fikrga qo'shilasizmi?", "I'm not sure about that. Money helps, but family is more important."]]],
["Voqea hikoya qilish", "Bugun voqeani qiziq qilib aytishni o'rganamiz. Fon uchun {was} va ing, voqeaning o'zi uchun oddiy o'tgan zamon.", [
["I was walking home when it started to rain.", "Uyga ketayotgan edim, yomg'ir boshlandi.", "{was walking} davom etayotgan fon, {started} birdan bo'lgan voqea."],
["Suddenly, I heard a strange noise.", "Birdan g'alati ovoz eshitdim.", "{suddenly} birdan. Hikoyaga jon kiritadi, undan keyin to'xtang."],
["At first, I didn't understand anything.", "Avvaliga hech narsani tushunmadim.", "{at first} avvaliga. Inkordan keyin {nothing} emas, {anything}."],
["In the end, everything was fine.", "Oxirida hammasi joyida bo'ldi.", "Hikoyani shu bilan yopasiz. {in the end} nihoyat, pirovardida."],
["You won't believe what happened.", "Nima bo'lganiga ishonmaysiz.", "Hikoyani shunday boshlasangiz, hamma sizga quloq soladi. {won't} vount deb aytiladi."]],
[["Tell me about a funny day in your life.", "Hayotingizdagi kulgili kun haqida ayting.", "I was going to school when I saw my friend in his pyjamas. Everyone was laughing."], ["What were you doing yesterday at eight in the evening?", "Kecha kech soat sakkizda nima qilayotgan edingiz?", "I was having dinner with my family."], ["Have you ever lost something important?", "Muhim narsa yo'qotganmisiz?", "Yes, I lost my phone on the bus, but in the end I found it."]]],
["Ish va kasb", "Bugun ish haqida gapiramiz. Ish {job}, mehnat esa {work}. {a work} deyilmaydi.", [
["I'm looking for a new job.", "Men yangi ish qidiryapman.", "{look for} qidirmoq. Birga yodlang."],
["I'm responsible for teaching students.", "Men talabalarni o'qitishga mas'ulman.", "{responsible for} mas'ul. {for} dan keyin fe'lga ing qo'shiladi."],
["I work well in a team.", "Men jamoada yaxshi ishlayman.", "Suhbatda kerak bo'ladigan gap. {good} emas, {well}."],
["I want to improve my skills.", "Ko'nikmalarimni yaxshilamoqchiman.", "{improve} yaxshilamoq. Oxiridagi v tovushini yutmang."],
["The salary is good, but the hours are long.", "Maosh yaxshi, lekin ish vaqti uzun.", "{salary} maosh. Yaxshi va yomon tomonni bitta gapda aytyapmiz."]],
[["What do you do for a living?", "Nima ish qilasiz?", "I'm a teacher. I'm responsible for teaching young students."], ["What is your dream job?", "Orzuingizdagi ish qaysi?", "I want to have my own company and make useful apps."], ["What makes a good boss?", "Yaxshi rahbar qanday bo'ladi?", "A good boss listens to people and is always honest."]]],
["Shartli gaplar", "Bugun agar haqida gapiramiz. Real shart uchun: {if} dan keyin hozirgi zamon, ikkinchi qismda {will}.", [
["If it rains, we will stay at home.", "Agar yomg'ir yog'sa, uyda qolamiz.", "{if it will rain} deyilmaydi. {will} faqat ikkinchi qismda."],
["If you practise every day, you will speak well.", "Har kuni mashq qilsangiz, yaxshi gapirasiz.", "Bu gap siz haqingizda. Birinchi qism oxirida ovoz ko'tariladi."],
["If I were rich, I would travel a lot.", "Boy bo'lganimda, ko'p sayohat qilardim.", "Xayoliy holat: {were} va {would}."],
["What would you do in my place?", "Mening o'rnimda nima qilardingiz?", "Maslahat so'rashning chiroyli usuli."],
["I won't go unless you come with me.", "Siz men bilan bormasangiz, bormayman.", "{unless} agar bo'lmasa degani. O'zi inkor, yana inkor kerak emas."]],
[["What will you do if you pass the exam?", "Imtihondan o'tsangiz, nima qilasiz?", "If I pass the exam, I will celebrate with my family."], ["If you had a million dollars, what would you do?", "Million dollaringiz bo'lsa, nima qilardingiz?", "I would buy a house for my parents and open a school."], ["If you could live anywhere, where would you live?", "Istagan joyda yashash mumkin bo'lsa, qayerda yashardingiz?", "I would live near the sea because I love the water."]]],
["Muammo va yechim", "Bugun muammoni aytib, yechim taklif qilamiz. Shikoyat muloyim boshlansa, natija yaxshi bo'ladi.", [
["I'm afraid there is a problem.", "Afsuski, muammo bor.", "{I'm afraid} bu yerda qo'rqaman emas, afsuski degani."],
["Could you do something about it?", "Bu borada biror narsa qila olasizmi?", "Yechim so'rayapsiz, lekin buyruq bermayapsiz."],
["Why don't we ask for help?", "Yordam so'rasak-chi?", "{why don't we} taklif. Nega so'ramaymiz emas, so'rasak-chi."],
["We need to find another way.", "Boshqa yo'l topishimiz kerak.", "{need to} kerak, zarur. {another} boshqa bir."],
["That should solve the problem.", "Bu muammoni hal qilishi kerak.", "{solve} hal qilmoq. {should} bu yerda ehtimol degan ma'noda."]],
[["Your new phone doesn't work. What do you say in the shop?", "Yangi telefoningiz ishlamayapti. Do'konda nima deysiz?", "I'm afraid there is a problem. I bought this phone yesterday and it doesn't work."], ["There is too much traffic in the city. What can we do?", "Shaharda tirbandlik ko'p. Nima qilsa bo'ladi?", "We need to use buses more and cars less."], ["Your friend can't learn new words. What do you suggest?", "Do'stingiz yangi so'zlarni yodlay olmayapti. Nima taklif qilasiz?", "Why don't you use the new words in short sentences every day?"]]],
["Texnologiya", "Bugun texnologiya haqida gaplashamiz. Foyda va zararni {on the one hand}, {on the other hand} bilan solishtirasiz.", [
["I can't imagine my life without the internet.", "Hayotimni internetsiz tasavvur qila olmayman.", "{imagine} tasavvur qilmoq, urg'u o'rtada. {without} siz qo'shimchasi."],
["It saves a lot of time.", "Bu ko'p vaqtni tejaydi.", "{save time} vaqt tejamoq. Uchinchi shaxs bo'lgani uchun {saves}."],
["People spend too much time online.", "Odamlar internetda haddan tashqari ko'p vaqt sarflaydi.", "{spend} sarflamoq. {people} ko'plik, shuning uchun s qo'shilmaydi."],
["On the other hand, it can be dangerous.", "Boshqa tomondan, bu xavfli bo'lishi mumkin.", "{on the other hand} ikkinchi tomonni ochadi. {dangerous} xavfli."],
["Technology is changing the way we learn.", "Texnologiya o'rganish usulimizni o'zgartiryapti.", "{the way we learn} qanday o'rganishimiz degani."]],
[["How often do you use your phone?", "Telefoningizdan qanchalik tez-tez foydalanasiz?", "I use it all the time, for work and for learning."], ["Is the internet good or bad for children?", "Internet bolalar uchun yaxshimi yoki yomon?", "On the one hand, it helps them learn. On the other hand, it can be dangerous."], ["Will robots replace teachers?", "Robotlar o'qituvchilar o'rnini egallaydimi?", "I don't think so. Students need a real person who understands them."]]],
["Sog'lom turmush", "Bugun sog'lik haqida maslahat berishni o'rganamiz. Maslahat kuchi har xil: {should} yumshoq, {have to} majburiy.", [
["You should eat more vegetables.", "Ko'proq sabzavot yeyishingiz kerak.", "{vegetables} so'zini uch bo'g'inda ayting, to'rtta emas."],
["I'm trying to lose weight.", "Ozishga harakat qilyapman.", "{lose} luz deb, {weight} veyt deb o'qiladi."],
["I gave up smoking last year.", "O'tgan yili chekishni tashladim.", "{give up} tashlamoq. Undan keyin ing."],
["It's good for your health.", "Bu sog'lig'ingiz uchun foydali.", "{health} oxirida til tishlar orasida."],
["You don't have to go to the gym.", "Sport zaliga borishingiz shart emas.", "{don't have to} shart emas. {mustn't} esa mumkin emas, butunlay boshqa narsa."]],
[["How do you keep fit?", "Qanday qilib sog'lom yurasiz?", "I walk every day and I try to sleep eight hours."], ["What advice would you give to a person who is always tired?", "Doim charchab yuradigan odamga nima maslahat berasiz?", "You should sleep more and drink less coffee."], ["Is fast food a big problem?", "Fast fud katta muammomi?", "Yes, it is, because it is cheap but not good for your health."]]],
["Urf-odatlar", "Bugun chet ellikka o'z urf-odatimizni tushuntiramiz. Kim qilgani muhim bo'lmasa, majhul nisbat: {is celebrated}, ya'ni nishonlanadi.", [
["Navruz is celebrated in March.", "Navro'z martda nishonlanadi.", "Kim nishonlashi muhim emas. Oy oldidan {in}."],
["Guests are always welcome.", "Mehmonlar doim aziz.", "{welcome} bu yerda xush kelibsiz, aziz degani."],
["It is a tradition to help each other.", "Bir-biriga yordam berish an'ana.", "{each other} bir-biri. {tradition} urg'usi o'rtada."],
["The dish is made from rice and meat.", "Bu taom guruch va go'shtdan tayyorlanadi.", "{is made from} dan tayyorlanadi."],
["Young people respect older people.", "Yoshlar kattalarni hurmat qiladi.", "{respect} hurmat qilmoq. {older people} kattalar, muloyim ibora."]],
[["What is the most important holiday in your country?", "Yurtingizda eng muhim bayram qaysi?", "It is Navruz. It is celebrated in March and people cook special food."], ["How do people treat guests in your country?", "Yurtingizda mehmonni qanday kutishadi?", "Guests are always welcome. We give them tea and the best food."], ["Can you describe a national dish?", "Milliy taomni ta'riflab bera olasizmi?", "Plov is made from rice, meat and carrots. It is cooked in a big pot."]]],
["So'zni bilmasangiz", "Bugun eng foydali dars: so'z esingizdan chiqsa, jim qolmasdan aylantirib tushuntirish. Imtihonda ham sizni shu qutqaradi.", [
["I can't remember the word in English.", "Inglizchasi esimda yo'q.", "Tan olish uyat emas. Keyin darhol tushuntirishga o'ting."],
["It's a thing that you use for cooking.", "Bu ovqat pishirishda ishlatiladigan narsa.", "{a thing that you use for} har qanday buyumga yaraydi."],
["It's a person who repairs cars.", "Bu mashina tuzatadigan odam.", "Odam uchun {who}, narsa uchun {that}."],
["Let me think for a moment.", "Bir lahza o'ylab olay.", "Jimlik o'rniga shuni ayting. Vaqt yutasiz va ravon eshitilasiz."],
["What I mean is that it's not easy.", "Aytmoqchimanki, bu oson emas.", "Fikringiz chalkashsa, {what I mean is} bilan qaytadan boshlang."]],
[["Describe an umbrella, but don't say the word.", "Soyabonni nomini aytmasdan tushuntiring.", "It's a thing that you use when it rains."], ["Describe a doctor, but don't say the word.", "Shifokorni nomini aytmasdan tushuntiring.", "It's a person who helps people when they are ill."], ["What is a kitchen? Explain it in simple words.", "Oshxona nima? Sodda tushuntiring.", "It's a room where you cook and eat."]]]
]],
B2: ["O'rtadan yuqori: asoslash, bahs, ravon nutq", [
["Fikrni asoslash", "Bugun fikrni uch qavatda quramiz: fikr, sabab, misol. B2 darajadagi javobning skeleti shu.", [
["I strongly believe that education should be free.", "Ta'lim bepul bo'lishi kerakligiga qattiq ishonaman.", "{strongly believe} kuchli fikr. Urg'uni {strongly} so'ziga bering."],
["This is mainly because it gives everyone a chance.", "Bu asosan hammaga imkon bergani uchun.", "{this is mainly because} sababga ko'prik. Fikrdan keyin nafas olib, shuni qo'shing."],
["A good example of this is online learning.", "Bunga yaxshi misol onlayn ta'lim.", "Misol javobni ishonarli qiladi. Uzun bo'lishi shart emas."],
["As a result, more people find better jobs.", "Natijada ko'proq odam yaxshi ish topadi.", "{as a result} natijada. Sababdan oqibatga o'tish."],
["That's why I think it is worth the money.", "Shuning uchun bu pulga arziydi, deb o'ylayman.", "{worth} arziydi. {worth} so'zining oxirida til tishlar orasida."]],
[["Should university education be free?", "Universitet ta'limi bepul bo'lishi kerakmi?", "I strongly believe it should be free. This is mainly because talented people are not always rich. As a result, the country loses good doctors and engineers."], ["Is it better to study alone or in a group?", "Yolg'iz o'qigan yaxshimi yoki guruhda?", "I prefer a group, mainly because other people ask questions that I would never think of."]]],
["Bahslashish", "Bugun qarshi fikrni hurmat qilib, o'z fikrimizni himoya qilishni o'rganamiz. Siri: avval qo'shiling, keyin e'tiroz bildiring.", [
["I see your point, but I disagree.", "Fikringizni tushunyapman, lekin qo'shilmayman.", "Avval hurmat, keyin e'tiroz. {point} bu yerda fikr."],
["That may be true, but there is another side.", "Bu to'g'ridir, lekin boshqa tomoni ham bor.", "{may be true} qisman tan olish. Kuchli bahschi shunday qiladi."],
["Some people argue that it is a waste of time.", "Ba'zilar bu vaqtni behuda sarflash deydi.", "{argue} bu yerda janjal emas, dalil keltirib aytmoq."],
["However, the advantages are much greater.", "Biroq afzalliklari ancha katta.", "{however} so'zidan keyin albatta to'xtang. {advantages} afzalliklar."],
["At the end of the day, it's a personal choice.", "Oxir-oqibat, bu shaxsiy tanlov.", "{at the end of the day} kun oxirida emas, oxir-oqibat degani."]],
[["Some people say homework is useless. Do you agree?", "Ba'zilar uy vazifasi foydasiz deydi. Qo'shilasizmi?", "I see their point, but I disagree. However boring it is, homework helps us remember what we learned."], ["Should cars be banned in city centres?", "Shahar markazida mashinalar taqiqlanishi kerakmi?", "That may be a good idea, but there is another side. Old people need cars, and shops need deliveries."]]],
["Bog'lovchilar", "Bugun nutqni silliq qiladigan bog'lovchilar. Faqat {and}, {but}, {because} bilan B2 olib bo'lmaydi.", [
["Although it was late, we kept working.", "Kech bo'lsa ham, ishlashda davom etdik.", "{although} garchi. Ikkinchi qismda {but} ishlatilmaydi."],
["Despite the rain, the match went on.", "Yomg'irga qaramay, o'yin davom etdi.", "{despite} dan keyin ot keladi. {despite of} xato."],
["Not only is it cheap, but it is also healthy.", "Bu nafaqat arzon, balki foydali hamdir.", "{not only} boshida kelsa, savoldagidek {is it} bo'ladi. Juda kuchli konstruksiya."],
["I moved here so that I could study.", "O'qishim uchun bu yerga ko'chib keldim.", "{so that} maqsad: toki, uchun."],
["In addition to this, we saved some money.", "Bundan tashqari, biz ozroq pul ham tejadik.", "{in addition to this} bundan tashqari. {also} o'rniga ishlating."]],
[["Tell me about something difficult that you managed to do.", "Uddalagan qiyin ishingiz haqida ayting.", "Although I had no experience, I made my first app. It took months, but in addition to the app, I learned a lot about patience."], ["Why do people move to big cities?", "Nega odamlar katta shaharlarga ko'chadi?", "People move so that they can find better jobs. Despite the noise and high prices, cities offer more chances."]]],
["O'tmishdagi afsus", "Bugun shunday qilganimda edi deyishni o'rganamiz. O'tib ketgan xayoliy holat: {if I had}, keyin {I would have}.", [
["I should have started earlier.", "Ertaroq boshlashim kerak edi.", "{should have} tez nutqda shudav. Qilmadim, afsus degani."],
["If I had known, I would have helped.", "Bilganimda, yordam bergan bo'lardim.", "Ikkala qism ham o'tmish haqida. {would have} vudav bo'lib eshitiladi."],
["I wish I had more free time.", "Qani endi bo'sh vaqtim ko'proq bo'lsa.", "{I wish} dan keyin zamon bitta orqaga ketadi: {have} emas, {had}."],
["I regret not learning it at school.", "Buni maktabda o'rganmaganimdan afsusdaman.", "{regret} dan keyin ing. Inkor uchun {not} oldiga qo'yiladi."],
["Looking back, it was the right decision.", "Orqaga qarasam, bu to'g'ri qaror ekan.", "{looking back} ortga nazar tashlasam. {decision} qaror."]],
[["Is there anything you regret not doing?", "Qilmaganingizdan afsuslanadigan narsa bormi?", "I regret not learning English earlier. If I had started at school, I would have spoken much better now."], ["What was the best decision of your life?", "Hayotingizdagi eng to'g'ri qaror qaysi bo'lgan?", "Looking back, it was becoming a teacher. At first I wasn't sure, but now I can't imagine another job."]]],
["Ekologiya", "Bugun atrof-muhit haqida gaplashamiz. Bu mavzu imtihonda juda ko'p tushadi.", [
["Air pollution is getting worse every year.", "Havo ifloslanishi har yili yomonlashyapti.", "{getting worse} yomonlashyapti. {worse} o'zi qiyosiy, {more worse} deyilmaydi."],
["We should reduce the amount of plastic we use.", "Ishlatadigan plastik miqdorini kamaytirishimiz kerak.", "{reduce} kamaytirmoq, urg'u oxirida."],
["The government should take action.", "Hukumat chora ko'rishi kerak.", "{take action} chora ko'rmoq. Tayyor birikma, yodlab oling."],
["Planting trees makes a real difference.", "Daraxt ekish haqiqiy o'zgarish qiladi.", "{make a difference} ta'sir qilmoq, o'zgarish qilmoq."],
["If nothing changes, our children will suffer.", "Hech narsa o'zgarmasa, farzandlarimiz aziyat chekadi.", "{nothing} o'zi inkor, shuning uchun {changes}, {doesn't change} emas."]],
[["What is the biggest environmental problem in your area?", "Hududingizdagi eng katta ekologik muammo nima?", "Air pollution is getting worse every year, mainly because of cars and old heating systems."], ["Who should solve it, people or the government?", "Uni kim hal qilishi kerak, odamlarmi yoki hukumat?", "Both. The government should take action, but small habits of ordinary people also make a real difference."]]],
["Ehtimol va taxmin", "Bugun taxmin qilishni o'rganamiz. Rasm tasvirlashda va bilmagan savolga javob berishda juda kerak.", [
["They might be colleagues.", "Ular hamkasb bo'lishi mumkin.", "{might be} balki. {maybe} so'zidan ko'ra tabiiyroq. {colleagues} hamkasblar."],
["He must be very tired.", "U juda charchagan bo'lsa kerak.", "{must} bu yerda shart emas, ishonchli taxmin."],
["It can't be easy to live there.", "U yerda yashash oson bo'lmasa kerak.", "{can't be} bo'lishi mumkin emas, inkor taxmin."],
["It looks as if they are arguing.", "Ular tortishayotganga o'xshaydi.", "{it looks as if} rasm tasvirlashda oltin ibora."],
["It is likely to become more popular.", "Bu ommalashib ketishi ehtimoli katta.", "{likely to} ehtimoli bor. Kelajak haqida savolga juda mos."]],
[["Imagine a photo of people in an office at midnight. What can you say?", "Yarim tunda ofisda o'tirgan odamlar rasmi. Nima deya olasiz?", "They might be colleagues who are working on an important project. They must be very tired."], ["How will people learn languages in twenty years?", "Yigirma yildan keyin odamlar tilni qanday o'rganadi?", "It is likely to become much easier. People might practise with smart machines every day, but they will still need real conversation."]]],
["Pul va muvaffaqiyat", "Bugun muvaffaqiyat haqida chuqurroq gaplashamiz va tayyor birikmalarni ishlatamiz.", [
["Success means different things to different people.", "Muvaffaqiyat har kim uchun har xil ma'noga ega.", "Mavhum savolga ajoyib kirish. Deyarli har mavzuga moslashadi."],
["Money can't buy real friends.", "Pulga haqiqiy do'st sotib olib bo'lmaydi.", "{can't} ni aniq ayting, aks holda teskari ma'no chiqadi."],
["She achieved her goal through hard work.", "U maqsadiga mehnat bilan erishdi.", "{achieve a goal} maqsadga erishmoq. {through} bu yerda orqali."],
["You have to take risks sometimes.", "Ba'zan tavakkal qilish kerak.", "{take risks} tavakkal qilmoq. {do risks} deyilmaydi."],
["I learned more from failure than from success.", "Men muvaffaqiyatdan ko'ra xatodan ko'proq o'rgandim.", "{failure} muvaffaqiyatsizlik, {success} muvaffaqiyat."]],
[["What does success mean to you?", "Siz uchun muvaffaqiyat nima?", "Success means different things to different people. For me, it means doing useful work and having time for my family."], ["Is it necessary to take risks to be successful?", "Muvaffaqiyat uchun tavakkal qilish shartmi?", "I think so. You have to take risks sometimes, but you should always have a plan."]]],
["Birovning gapini yetkazish", "Bugun boshqalar aytgan gapni yetkazamiz. Gap o'tgan zamonga siljiydi: {I am busy} bo'ladi {he said he was busy}.", [
["He told me that he was busy.", "U menga bandligini aytdi.", "{told me} menga aytdi. {said me} deyilmaydi."],
["She asked me where I lived.", "U mendan qayerda yashashimni so'radi.", "Savol tartibi yo'qoladi: {where did I live} emas, {where I lived}."],
["They promised to finish it by Friday.", "Ular juma kunigacha tugatishga va'da berishdi.", "{by Friday} jumagacha, muddatdan kechikmay."],
["I was told that the office was closed.", "Menga ofis yopiq deb aytishdi.", "{I was told} menga aytishdi. Kim aytgani muhim emas."],
["According to the news, prices will go up.", "Yangiliklarga ko'ra, narxlar oshadi.", "{according to} ga ko'ra. Dalil keltirganda foydali."]],
[["What was the best advice someone gave you?", "Sizga berilgan eng yaxshi maslahat nima edi?", "My teacher told me that I should never be afraid of mistakes. She said that mistakes were part of learning."], ["Tell me about a conversation you had yesterday.", "Kechagi bir suhbatingizni aytib bering.", "I spoke to my friend. He told me that he was looking for a new job, and he asked me if I could help him."]]],
["Tabiiy iboralar", "Bugun jonli inglizchada ko'p aytiladigan iboralar. Har javobda bittasi yetadi, ko'paytirib yubormang.", [
["To be honest, I'm not a big fan of it.", "Rostini aytsam, unchalik yoqtirmayman.", "{not a big fan of} yoqtirmayman degani, lekin muloyim."],
["It's not my cup of tea.", "Bu men uchun emas.", "So'zma-so'z: bu mening choyim emas. Ya'ni didimga to'g'ri kelmaydi."],
["I can't make up my mind.", "Bir qarorga kela olmayapman.", "{make up my mind} qaror qilmoq."],
["It slipped my mind.", "Esimdan chiqib ketibdi.", "{I forgot} ning tabiiyroq shakli."],
["We are on the same page.", "Biz bir fikrdamiz.", "Bitta sahifadamiz, ya'ni bir-birimizni to'g'ri tushundik."]],
[["Do you enjoy shopping?", "Xarid qilishni yoqtirasizmi?", "To be honest, it's not my cup of tea. I usually buy what I need and go home."], ["Is it hard for you to make decisions?", "Qaror qabul qilish sizga qiyinmi?", "Sometimes I can't make up my mind about small things, but with big decisions I'm quite fast."]]],
["Ikki daqiqa gapirish", "Bugun uzun javob qurishni o'rganamiz. To'rt g'isht: kirish, voqea, his-tuyg'u va xulosa. Har g'ishtga ikki gap yetadi.", [
["I'd like to talk about a person who inspired me.", "Menga ilhom bergan inson haqida gapirmoqchiman.", "Uzun javob kirishi. Mavzuni darhol aytyapsiz."],
["What makes him special is his patience.", "Uni alohida qiladigan narsa sabri.", "{what makes him special is} tavsifga chiroyli o'tish. {patience} sabr."],
["I still remember the day we met.", "Tanishgan kunimizni hali ham eslayman.", "Voqeaga o'tish. Shundan keyin o'tgan zamonda davom eting."],
["It made me realise how lucky I was.", "Bu menga qanchalik omadli ekanimni anglatdi.", "{made me realise} anglatdi. {made} dan keyin {to} yo'q."],
["All in all, it was an experience I will never forget.", "Umuman olganda, bu hech unutmaydigan tajribam.", "{all in all} xulosa. Ovozingiz pastga tushib, gap tugaganini bildirsin."]],
[["Talk about a person who inspired you.", "Sizga ilhom bergan inson haqida gapiring.", "I'd like to talk about my first teacher. What made her special was her patience. I still remember the day she stayed after lessons just to help me. All in all, she made me realise that anyone can learn."], ["Talk about a trip you will never forget.", "Hech unutmaydigan sayohatingiz haqida gapiring.", "I'd like to talk about a trip to the mountains. We got lost, and it was getting dark. Suddenly, an old man invited us to his house. It made me realise how kind people can be."]]]
]]
};

// Talaffuz: [sarlavha, tushuntirish, [[so'z, o'xshashi, o'zbekcha ma'nosi]…], [gaplar]]
var PR = [
["{think} tovushi", "Til uchini tishlar orasidan sal chiqaring va yumshoq puflang. Ovoz chiqmaydi, faqat havo. O'zbekchada bunday tovush yo'q, shuning uchun sinov shu yerda.", [["think", "sink", "o'ylamoq"], ["thin", "tin", "ingichka"], ["three", "tree", "uch"], ["faith", "face", "ishonch"], ["path", "pass", "so'qmoq"]], ["I think it is the third month.", "Thank you for everything."]],
["{this} tovushi", "Til yana tishlar orasida, lekin endi ovoz qo'shing. Tomog'ingizga qo'l qo'ysangiz, titrashi kerak.", [["there", "dare", "u yerda"], ["then", "den", "keyin"], ["those", "doze", "anavilar"], ["breathe", "breeze", "nafas olmoq"]], ["My mother and father are there.", "This one is better than the other."]],
["{w} va {v}", "Birinchisida lablar dumaloq, xuddi pufak puflagandek, tish ishtirok etmaydi. Ikkinchisida pastki lab yuqori tishga tegadi.", [["west", "vest", "g'arb"], ["wine", "vine", "vino"], ["wet", "vet", "nam"], ["while", "vile", "paytida"]], ["We went for a walk in the village.", "The weather was very warm."]],
["Qisqa va cho'ziq i", "Qisqasida og'iz bo'sh, tez aytasiz. Cho'zig'ida jilmaygandek lablarni yoyasiz va cho'zasiz.", [["ship", "sheep", "kema"], ["sheep", "ship", "qo'y"], ["live", "leave", "yashamoq"], ["leave", "live", "ketmoq"], ["fill", "feel", "to'ldirmoq"], ["seat", "sit", "o'rindiq"]], ["Please sit in this seat.", "I live near the sea."]],
["{bad} va {bed}", "Birinchisida og'izni katta oching, jag' pastga tushadi. Ikkinchisida og'iz yarim ochiq, o'zbekcha e ga yaqin.", [["bad", "bed", "yomon"], ["man", "men", "erkak"], ["sad", "said", "xafa"], ["pan", "pen", "tova"], ["land", "lend", "yer"]], ["The man had a bad day.", "My black bag is in the back."]],
["So'z oxiridagi undosh", "O'zbekchada so'z oxirida d t bo'lib, g k bo'lib qoladi. Inglizchada unday qilsangiz, boshqa so'z chiqadi. Oxirgi tovushda ovozni saqlang va undan oldingi unlini cho'zing.", [["bag", "back", "sumka"], ["eyes", "ice", "ko'zlar"], ["bad", "bat", "yomon"], ["feed", "feet", "ovqatlantirmoq"], ["prize", "price", "sovrin"]], ["I need a big bag.", "He closed his eyes."]],
["{worked}, {wanted}", "Ed qo'shimchasi uch xil o'qiladi. Faqat t yoki d dan keyin alohida bo'g'in bo'ladi: {wanted}, {needed}. Qolganida bitta bo'g'in ichida qoladi: {worked}, {played}.", [["worked", "work", "ishladi"], ["walked", "walk", "yurdi"], ["wanted", "want", "xohladi"], ["needed", "need", "kerak bo'ldi"], ["played", "play", "o'ynadi"]], ["I worked hard and then I rested.", "We talked, laughed and danced."]],
["So'z urg'usi", "Inglizchada urg'uli bo'g'in uzunroq va balandroq, qolganlari yutilib ketadi. Urg'u noto'g'ri bo'lsa, so'zni tanishmaydi. Endi uzun so'zlarni ohangi bilan takrorlang.", [["important", "", "muhim"], ["information", "", "ma'lumot"], ["photographer", "", "suratkash"], ["development", "", "rivojlanish"], ["comfortable", "", "qulay"], ["opportunity", "", "imkoniyat"]], ["It is an important opportunity.", "I need more information about the hotel."]]
];

// Imtihon mashqi: p1 — qisqa savollar, p2 — vaziyatlarni solishtirish, p3 — uzun javob, p4 — tarafdor va qarshi
var EX = [
{ t: "Bo'sh vaqt va do'stlar", p1: ["What do you usually do in your free time?", "How often do you meet your friends?", "Do you prefer staying at home or going out?"],
  p2: ["Imagine two pictures. In the first one, friends are playing football in a park. In the second one, friends are playing video games at home. Compare them.", "Which activity would you choose, and why?"],
  p3: "Talk about a friend who is important to you. Say how you met, what you do together, and why this person is special.", p4: "Online friends can be as good as real friends. Give reasons for and against, and say what you think.",
  m: ["Both pictures show friends having fun together. However, the first group is outside and active, while the second group is sitting indoors.", "I'd like to talk about my best friend. We met at school ten years ago. What makes him special is that he always tells me the truth.", "On the one hand, online friends can understand you and share your interests. On the other hand, they can't be with you when you really need help. All in all, I believe real friends are better."] },
{ t: "Ta'lim", p1: ["What was your favourite subject at school?", "Do you like learning online?", "What would you like to learn in the future?"],
  p2: ["Imagine two pictures. In the first one, a teacher is speaking to thirty students in a classroom. In the second one, a girl is studying alone with a laptop. Compare them.", "Which way of learning is more effective, and why?"],
  p3: "Talk about a teacher who helped you. Say what this teacher was like, what you learned, and how it changed you.", p4: "Students should wear a school uniform. Give reasons for and against, and say what you think.",
  m: ["Both pictures show people who are learning. In the first one the students can ask questions, whereas in the second one the girl has to find the answers herself.", "I'd like to talk about my English teacher. She was strict but fair. I still remember the day she told me that I could become a teacher too.", "Some people argue that uniforms make everyone equal. However, others say that clothes help young people express themselves. In my opinion, a simple uniform is a good idea."] },
{ t: "Shahar va transport", p1: ["Where do you live?", "How do you usually travel around your city?", "What would you change in your city?"],
  p2: ["Imagine two pictures. In the first one, people are waiting in a long line of cars. In the second one, people are riding bicycles by a river. Compare them.", "How can cities become better places to live?"],
  p3: "Talk about a place in your country that visitors should see. Say where it is, what people can do there, and why you recommend it.", p4: "Public transport should be free. Give reasons for and against, and say what you think.",
  m: ["Both pictures show people travelling. The drivers look as if they are stressed, but the people on bicycles look relaxed and healthy.", "I'd like to talk about an old city in my country. Visitors can see beautiful buildings and try local food. I recommend it because the history there feels alive.", "If buses were free, more people would leave their cars at home. However, somebody has to pay for it. I think it should be very cheap, but not completely free."] },
{ t: "Sog'liq va ovqat", p1: ["What do you usually have for breakfast?", "Do you like cooking?", "What do you do to stay healthy?"],
  p2: ["Imagine two pictures. In the first one, a family is eating dinner together at home. In the second one, a man is eating fast food in his car. Compare them.", "Why do many people choose fast food?"],
  p3: "Talk about a healthy habit that you have or would like to have. Say what it is, how it helps, and why it is difficult.", p4: "Fast food advertising should be banned. Give reasons for and against, and say what you think.",
  m: ["Both pictures show people having a meal. The family is relaxed and talking, whereas the man must be in a hurry because he is eating in his car.", "I'd like to talk about walking. I walk for one hour every evening. It helps me think, but it is difficult in winter when it is cold and dark.", "On the one hand, advertising makes children want unhealthy food. On the other hand, people should be free to choose. I believe we should ban it only for children."] },
{ t: "Texnologiya", p1: ["How many hours a day do you use your phone?", "What is your favourite app?", "When did you get your first phone?"],
  p2: ["Imagine two pictures. In the first one, an old woman is writing a letter by hand. In the second one, a young man is sending a voice message. Compare them.", "Has technology made communication better or worse?"],
  p3: "Talk about a piece of technology that you can't live without. Say when you got it, how you use it, and how your life would be without it.", p4: "Robots and computers will take most jobs from people. Give reasons for and against, and say what you think.",
  m: ["Both pictures show people communicating. Writing a letter takes more time, but it feels more personal than a voice message.", "I'd like to talk about my laptop. I bought it two years ago, and I use it for work and study. Without it, I wouldn't be able to make my own apps.", "Some people argue that machines are faster and cheaper. However, new technology also creates new jobs. All in all, I believe people who keep learning have nothing to fear."] },
{ t: "Ish va kelajak", p1: ["Do you work or study?", "What job did you want as a child?", "Would you like to work from home?"],
  p2: ["Imagine two pictures. In the first one, people are working in a busy office. In the second one, a woman is working at home with her baby. Compare them.", "Which is better for young people, and why?"],
  p3: "Talk about a goal that you would like to achieve. Say what it is, what you are doing now, and how you will feel when you achieve it.", p4: "It is better to have an interesting job than a well-paid job. Give reasons for and against, and say what you think.",
  m: ["Both pictures show people at work. The office looks noisy, while the woman at home has more freedom but less quiet time.", "I'd like to talk about my goal, which is to speak English fluently. I practise every day, and when I achieve it, I will feel proud.", "On the one hand, an interesting job makes you happy every day. On the other hand, you need money for your family. In my opinion, it is worth looking for both."] }
];

// Suhbat mavzulari (internet va AI kalit bilan)
var TK = [["Erkin suhbat", "a friendly chat about the student's day, interests and plans"], ["Kafeda", "role-play: you are a waiter in a cafe, the student is a customer"], ["Ish suhbati", "role-play: you are an interviewer, the student is applying for a job of their choice"], ["Aeroportda", "role-play: you are an airport officer, the student is a passenger"], ["Bahs", "a friendly debate: take the opposite side of the student's opinion"], ["Shifokorda", "role-play: you are a doctor's receptionist, the student wants an appointment"]];

root.Course = { LV: LV, PR: PR, EX: EX, TK: TK };
if (typeof module !== 'undefined') module.exports = root.Course;
})(typeof window !== 'undefined' ? window : globalThis);
