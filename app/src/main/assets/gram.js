// 27 mavzuning qoidasi va mashqlari: internetsiz ham ishlaydi. Qator: savol|javob/boshqa to'g'ri variant
(function (root) {
'use strict';
var RAW = `
#Odat, ya'ni har doim bo'ladigan ish uchun [en]Present Simple[/en] ishlatamiz: [en]I work. She works.[/en] Uchinchi shaxsda, ya'ni [en]he, she, it[/en] bilan fe'lga [en]s[/en] qo'shiladi. Hozir, shu daqiqada bo'layotgan ish uchun [en]Present Continuous[/en]: [en]I am working now.[/en] Eslab qol: [en]know, want, like, need[/en] kabi holat fe'llari davomli shaklda ishlatilmaydi.
She ___ (work) in a bank.|works
Be quiet! The baby ___ (sleep).|is sleeping/'s sleeping
I ___ (not / like) coffee.|don't like/do not like
___ he ___ (live) in Samarkand? Ikki so'zni yoz.|does live
Look! They ___ (play) football.|are playing/'re playing
I ___ (know) the answer now.|know
#O'tmishda tugagan ish uchun [en]Past Simple[/en]: [en]I visited Bukhara last year.[/en] Noto'g'ri fe'llar yodlanadi: [en]go, went. see, saw.[/en] O'tmishda bir payt davom etib turgan ish uchun [en]Past Continuous[/en]: [en]was[/en] yoki [en]were[/en] va fe'lga [en]ing[/en]. Uzun ish ketayotganda qisqa ish bo'lib qolsa: [en]I was sleeping when the phone rang.[/en]
We ___ (go) to Khiva last summer.|went
I ___ (read) when he called.|was reading
They ___ (not / see) us yesterday.|didn't see/did not see
While we ___ (wait), it started to rain.|were waiting
___ you ___ (enjoy) the trip? Ikki so'zni yoz.|did enjoy
He ___ (break) his leg in 2020.|broke
#Natijasi hozir muhim yoki vaqti aytilmagan ish uchun [en]Present Perfect[/en]: [en]have[/en] yoki [en]has[/en] va fe'lning uchinchi shakli. [en]I have lost my key.[/en] Aniq o'tgan vaqt aytilsa, faqat [en]Past Simple[/en]: [en]I lost it yesterday.[/en] Davr uzunligi bilan [en]for[/en], boshlangan nuqta bilan [en]since[/en]: [en]for two years, since 2020.[/en]
I ___ (finish) my homework already.|have finished/'ve finished/have already finished
She ___ (buy) a car last week.|bought
We have lived here ___ ten years.|for
He has been ill ___ Monday.|since
Have you ___ (ever / be) to London?|ever been
They ___ (not / arrive) yet.|haven't arrived/have not arrived
#Oldin boshlanib, hozirgacha davom etayotgan ish uchun [en]Present Perfect Continuous[/en]: [en]have been[/en] va fe'lga [en]ing[/en]. [en]I have been learning English for two years.[/en] Jarayon muhim bo'lsa shu zamon, natija yoki son muhim bo'lsa oddiy [en]Present Perfect[/en]: [en]I have written three letters.[/en]
I ___ (wait) for you for an hour!|have been waiting/'ve been waiting
She ___ (work) here since 2019.|has been working/'s been working/has worked/'s worked
How long ___ you ___ (learn) English? Uch so'zni yoz.|have been learning
He ___ (write) five emails today.|has written/'s written
My eyes hurt. I ___ (read) all day.|have been reading/'ve been reading
It ___ (rain) since morning.|has been raining/'s been raining
#Shu zahoti qilingan qaror, va'da va taxmin uchun [en]will[/en]: [en]I will help you.[/en] Oldindan bor reja yoki ko'rinib turgan belgi uchun [en]going to[/en]: [en]Look at the clouds. It is going to rain.[/en] Kelishilgan uchrashuv uchun [en]Present Continuous[/en]: [en]I am meeting Ali at six.[/en] Diqqat: [en]when, if, after[/en] dan keyin [en]will[/en] qo'yilmaydi.
The phone is ringing. I ___ (answer) it.|will answer/'ll answer
Look at that car! It ___ (crash).|is going to crash/'s going to crash
I'll call you when I ___ (get) home.|get
We ___ (meet) the director at 10 tomorrow. It's arranged.|are meeting/'re meeting
If she ___ (come), we will start.|comes
I promise I ___ (not / tell) anyone.|won't tell/will not tell
#Qisqa sifatga [en]er[/en] va [en]the, est[/en]: [en]cheap, cheaper, the cheapest.[/en] Uzun sifatga [en]more[/en] va [en]the most[/en]: [en]more expensive.[/en] Istisno: [en]good, better, the best. bad, worse, the worst.[/en] Tenglik uchun [en]as tall as[/en]. Farqni kuchaytirish uchun [en]much[/en]: [en]much better.[/en] Hech qachon [en]more cheaper[/en] dema!
Tashkent is ___ (big) than Bukhara.|bigger
This is the ___ (good) film I've ever seen.|best
City life is ___ (expensive) than village life.|more expensive
He is as ___ (tall) as his father.|tall
The traffic is ___ (bad) than last year.|worse
The more you practise, the ___ (good) you get.|better
#[en]Must[/en] va [en]have to[/en] majburiyat bildiradi. [en]Mustn't[/en] taqiq, ya'ni mumkin emas. [en]Don't have to[/en] esa shart emas degani. Ularni aralashtirsang, ma'no teskari bo'ladi! Maslahat uchun [en]should[/en]: [en]You should sleep more.[/en] Modal fe'ldan keyin [en]to[/en] qo'yilmaydi, faqat [en]have to[/en] da bor.
You ___ smoke in hospital. It's forbidden. (must / mustn't)|mustn't/must not
Tomorrow is Sunday, so I ___ get up early. (mustn't / don't have to)|don't have to/do not have to
You look ill. You ___ see a doctor. (should / mustn't)|should
She ___ (have to) work last Saturday.|had to
He ___ wear a uniform at his school. It's a rule. (has to / have to)|has to
You should ___ (drink) more water.|drink
#Doim to'g'ri bo'lgan haqiqat uchun ikkala qismda hozirgi zamon: [en]If you heat ice, it melts.[/en] Kelajakdagi real shart uchun: [en]if[/en] va hozirgi zamon, keyin [en]will[/en]: [en]If it rains, we will stay home.[/en] [en]Unless[/en] so'zi "agar ... masa" degani, uning ichida inkor yo'q: [en]Unless you hurry, you will be late.[/en]
If we ___ (not / act), the climate will get worse.|don't act/do not act
If you mix blue and yellow, you ___ (get) green.|get
We will miss the bus unless we ___ (run).|run
If he ___ (recycle) more, he will waste less.|recycles
I ___ (call) you as soon as I arrive.|will call/'ll call
Take a coat in case it ___ (be) cold.|is
#Hayoliy, hozir rost bo'lmagan shart uchun: [en]if[/en] va o'tgan zamon, keyin [en]would[/en]: [en]If I had money, I would buy a house.[/en] [en]Be[/en] fe'li hamma shaxsda [en]were[/en]: [en]If I were you, I would study.[/en] Afsus uchun: [en]I wish I had more time.[/en] [en]If[/en] dan keyin [en]would[/en] qo'yma!
If I ___ (have) a car, I would drive to work.|had
If I ___ (be) you, I would save money.|were
She ___ (travel) more if she were rich.|would travel/'d travel
I wish I ___ (speak) English better.|spoke/could speak
What ___ you ___ (do) if you won a million? Ikki so'zni yoz.|would do
If they ___ (not / spend) so much, they would be richer.|didn't spend/did not spend
#Ishni kim qilgani muhim bo'lmasa, [en]Passive[/en] ishlatamiz: [en]be[/en] va fe'lning uchinchi shakli. Zamonni faqat [en]be[/en] ko'rsatadi: [en]is made, was made, will be made, has been made.[/en] Bajaruvchi [en]by[/en] bilan aytiladi. Ishni birovga qildirsang: [en]I had my hair cut.[/en]
English ___ (speak) all over the world.|is spoken
The house ___ (build) in 1990.|was built
The report ___ (publish) next month.|will be published/is going to be published
The thief has ___ (be / catch).|been caught
This song was written ___ a student.|by
I had my car ___ (repair) yesterday.|repaired
#Odam uchun [en]who[/en], narsa uchun [en]which[/en], ikkalasi uchun [en]that[/en], egalik uchun [en]whose[/en], joy uchun [en]where[/en]: [en]The man who lives here is a doctor.[/en] Vergul bilan ajratilgan qo'shimcha ma'lumotda [en]that[/en] ishlatilmaydi. Gapda ikkinchi ega kerak emas: [en]who he lives[/en] xato!
The girl ___ won the prize is my sister.|who/that
The book ___ I bought is interesting.|which/that
The man ___ car was stolen called the police.|whose
This is the town ___ I was born.|where
My father, ___ is 60, still works.|who
Samarkand, ___ is very old, attracts tourists.|which
#Ba'zi fe'ldan keyin [en]ing[/en]: [en]enjoy, finish, avoid, mind, suggest.[/en] Ba'zisidan keyin [en]to[/en]: [en]want, decide, hope, agree, refuse.[/en] Predlogdan keyin doim [en]ing[/en]: [en]good at cooking.[/en] Farqni bil: [en]stop smoking[/en] chekishni tashlash, [en]stop to smoke[/en] chekish uchun to'xtash.
I enjoy ___ (read) novels.|reading
She decided ___ (join) a club.|to join
He is good at ___ (draw).|drawing
I look forward to ___ (hear) from you.|hearing
They refused ___ (pay).|to pay
The museum is worth ___ (visit).|visiting
#Ikki o'tmish ishdan oldinrog'i uchun [en]Past Perfect[/en]: [en]had[/en] va uchinchi shakl. [en]When I arrived, the train had left.[/en] Ilgari bo'lgan, hozir yo'q odat uchun [en]used to[/en]: [en]I used to play football.[/en] Inkorida [en]d[/en] tushadi: [en]I didn't use to eat fish.[/en]
When we arrived, the film ___ (start). We missed the beginning.|had started/had already started
I ___ (used / live) in a village when I was a child.|used to live
She was hungry because she ___ (not / eat).|hadn't eaten/had not eaten
Did you ___ (used / play) outside?|use to play
By the time he called, I ___ (leave).|had left/had already left
He didn't ___ (used / like) school.|use to like
#Birovning gapini aytganda zamon bir qadam orqaga suriladi: [en]am[/en] dan [en]was[/en], [en]do[/en] dan [en]did[/en], [en]will[/en] dan [en]would[/en]. [en]He said he was tired.[/en] [en]Tell[/en] dan keyin odam keladi: [en]She told me.[/en] Savolda so'z tartibi oddiy: [en]He asked where I lived.[/en] Buyruq: [en]He told me to wait.[/en]
"I am busy." He said he ___ busy.|was
"I will help." She said she ___ help.|would
She ___ me that she was ill. (said / told)|told
"Where do you live?" He asked me where I ___.|lived
"Sit down!" The teacher told us ___ (sit) down.|to sit
"I have finished." He said he ___ (finish).|had finished
#Birinchi marta aytilgan sanaladigan narsa uchun [en]a[/en] yoki [en]an[/en], aniq narsa uchun [en]the[/en], umumiy ma'noda artiklsiz: [en]I like tea.[/en] Sanaladigan bilan [en]many, a few[/en], sanalmaydigan bilan [en]much, a little[/en]. [en]A few[/en] biroz bor, [en]few[/en] esa deyarli yo'q degani.
She is ___ honest person. (a / an)|an
How ___ sugar do you need? (much / many)|much
There are ___ eggs left, enough for breakfast. (a few / a little)|a few
Can you close ___ door, please? (a / the)|the
I have very ___ time. I must go. (little / few)|little
How ___ tomatoes do we need? (much / many)|many
#Ishonching komil bo'lsa [en]must be[/en]: [en]He must be at home.[/en] Balki bo'lsa [en]might, may, could[/en]. Mumkin emasligi aniq bo'lsa [en]can't be[/en], [en]mustn't be[/en] emas! O'tmish haqidagi taxmin: modal, [en]have[/en] va uchinchi shakl: [en]She must have forgotten.[/en]
The lights are on. They ___ be at home. (must / can't)|must
He's only ten. He ___ be a doctor! (must / can't)|can't/cannot
I'm not sure, but it ___ rain later. (might / must)|might
The road is wet. It must have ___ (rain).|rained
She didn't answer. She might have ___ (be) asleep.|been
He can't ___ (have / steal) it. He was with me.|have stolen
#O'tmishda bo'lmagan ish haqidagi pushaymon uchun: [en]if[/en], [en]had[/en] va uchinchi shakl, keyin [en]would have[/en] va uchinchi shakl. [en]If I had studied, I would have passed.[/en] Ma'nosi: o'qimadim va o'tmadim. [en]If[/en] qismiga [en]would have[/en] qo'yish qo'pol xato!
If I ___ (know), I would have told you.|had known/'d known
She would have passed if she ___ (study).|had studied/'d studied
If we had left earlier, we ___ (not / miss) the train.|wouldn't have missed/would not have missed
If he hadn't helped me, I would have ___ (fail).|failed
They ___ (win) if they had played better.|would have won/'d have won/could have won
I wish I ___ (work) harder last year.|had worked/'d worked
#[en]Although[/en] dan keyin to'liq gap keladi: [en]Although it rained, we went out.[/en] [en]Despite[/en] va [en]in spite of[/en] dan keyin ot yoki [en]ing[/en]: [en]despite the rain.[/en] [en]However[/en] yangi gap boshlaydi va vergul oladi. [en]Because[/en] dan keyin gap, [en]because of[/en] va [en]due to[/en] dan keyin ot keladi.
___ he was tired, he finished the work. (Although / Despite)|although
___ the rain, we went out. (Although / Despite)|despite
The flight was late ___ fog. (because / because of)|because of
It is cheap. ___, it is slow. (However / Although)|however
Despite ___ (be) ill, she came.|being
I was late ___ I missed the bus. (because / due to)|because
#Muloyim savolda so'z tartibi oddiy gapdek: [en]Could you tell me where the bank is?[/en] Mana bunday dema: [en]where is the bank.[/en] Dum savolda musbat gapga inkor dum, inkor gapga musbat dum: [en]You are ready, aren't you? She doesn't smoke, does she?[/en]
Could you tell me what time it ___ (be)?|is
Do you know where he ___ (live)?|lives
You speak English, ___ you?|don't
She isn't here, ___ she?|is
They went home, ___ they?|didn't
I wonder how much it ___ (cost).|costs
#Fe'lga kichik so'z qo'shilsa, ma'no o'zgaradi: [en]look[/en] qaramoq, [en]look after[/en] g'amxo'rlik qilmoq. Ajraladigan fe'lda olmosh faqat o'rtada turadi: [en]Turn it off.[/en] [en]Turn off it[/en] xato! Ajralmaydiganida oxirida turadi: [en]look after them.[/en] Har birini gap ichida yodla.
Who will look ___ the children tonight?|after
Please turn ___ the light. It's too bright.|off/down
He gave ___ smoking last year.|up
I get ___ well with my sister.|on/along
I was brought ___ by my grandparents.|up
Don't put ___ your homework until tomorrow.|off
#Bir gapda bitta asosiy fe'l bo'lsin. Ikki gapni vergulning o'zi bilan ulama, bog'lovchi qo'y: [en]I was tired, so I slept.[/en] Ergash gap oldin kelsa, vergul qo'yiladi: [en]When I got home, I ate.[/en] Ega tushib qolmasin: [en]It is cold[/en], [en]Is cold[/en] emas. Tartib: ega, fe'l, to'ldiruvchi, joy, vaqt.
I was hungry, ___ I ate an apple. (so / because)|so
___ is important to read every day. (It / Is)|it
He is poor, ___ he is happy. (but / so)|but
When she ___ (arrive), everyone was asleep.|arrived
There ___ many reasons for this. (is / are)|are
People ___ live in cities are busy. (who / which)|who/that
#Aralash shartda o'tmish shart hozirgi natija beradi: [en]If I had studied medicine, I would be a doctor now.[/en] Rasmiy uslubda [en]if[/en] tushib, yordamchi fe'l oldinga chiqadi: [en]Had I known, I would have come.[/en] Yana: [en]Should you need help, call me. Were I rich, I would travel.[/en]
If I had taken the job, I ___ (be) rich now.|would be/'d be
___ I known, I would have helped. (Had / If)|had
___ you need help, please call us. (Should / Had)|should
___ I you, I would accept. (Were / If)|were
If she ___ (sleep) well last night, she wouldn't be tired now.|had slept/'d slept
Had they asked, we would have ___ (agree).|agreed
#Ikki gapning egasi bir xil bo'lsa, qisqartirish mumkin. Bir paytda: [en]Walking home, I met Ali.[/en] Oldin tugagan ish: [en]Having finished the work, she left.[/en] Majhul ma'no uchun uchinchi shakl: [en]Built in 1900, the bridge is still strong.[/en] Egasi har xil bo'lsa, bunday qisqartirma!
___ (walk) to school, I saw an accident.|walking
___ (have / finish) the experiment, they published the results.|having finished
___ (write) in 1920, the book is still popular.|written
___ (not / know) the answer, he said nothing.|not knowing
The people ___ (wait) outside are scientists.|waiting
The method ___ (use) in this study was simple.|used
#Muhim qismni ajratib ko'rsatish uchun: [en]What I need is time. It was Ali who called.[/en] Inkor so'z gap boshiga chiqsa, savol tartibi keladi: [en]Never have I seen such beauty. Not only did he sing, but he also danced.[/en] Bu C1 darajadagi qurilma, ekzaminator yoqtiradi.
___ I need is a holiday. (What / That)|what
It was Navoi ___ wrote this poem. (who / which)|who/that
Never ___ I seen such a building. (have / did)|have
Not only ___ he paint, but he also wrote music. (did / was)|did
Rarely ___ she visit museums. (does / is)|does
What surprised me ___ (be) the price.|was
#Inglizcha so'zlar juft-juft yuradi. [en]Make[/en]: [en]a decision, a mistake, progress.[/en] [en]Do[/en]: [en]homework, research, business.[/en] [en]Take[/en]: [en]a photo, part, action.[/en] [en]Have[/en]: [en]an impact, a rest.[/en] Predlog ham yodlanadi: [en]depend on, interested in, responsible for, good at.[/en]
I have to ___ a decision today. (make / do)|make
They are ___ research on migration. (making / doing)|doing
It depends ___ the weather.|on
She is responsible ___ the project.|for
Globalisation ___ an impact on everyone. (has / makes)|has
Are you interested ___ history?|in
#Takror: zamonni vaqt so'zidan top. [en]Every day[/en] bo'lsa oddiy hozirgi, [en]now[/en] bo'lsa davomli, [en]yesterday[/en] bo'lsa oddiy o'tgan, [en]since, for, already[/en] bo'lsa [en]Perfect[/en], [en]by the time[/en] va o'tmish bo'lsa [en]Past Perfect[/en]. Avval vaqtni ko'r, keyin fe'lni qo'y!
He ___ (go) to the gym every day.|goes
I ___ (see) that film two days ago.|saw
We ___ (know) each other since 2015.|have known/'ve known
When I came in, they ___ (watch) TV.|were watching
By the time we got there, the shop ___ (close).|had closed/had already closed/had been closed
She ___ (study) at the moment.|is studying/'s studying
#Oxirgi takror. Shart: [en]if[/en] ichida [en]will[/en] ham, [en]would[/en] ham yo'q. Majhul: [en]be[/en] va uchinchi shakl. Bog'lovchi: [en]although[/en] dan keyin gap, [en]despite[/en] dan keyin ot. Imtihonda har gapni yozib bo'lgach, egani, fe'lni va zamonni tekshir!
If I ___ (be) rich, I would help the poor.|were/was
If it ___ (rain) tomorrow, we will cancel it.|rains
The decision ___ (make) last week.|was made
___ the high price, people buy it. (Despite / Although)|despite
If she had asked, I would have ___ (help).|helped
I prefer tea, ___ my brother likes coffee. (whereas / despite)|whereas
`;
var G = []; RAW.trim().split('\n').forEach(function (l) { if (l[0] === '#') G.push({ rule: l.slice(1), ex: [] }); else { var p = l.split('|'); G[G.length - 1].ex.push({ id: (G.length - 1) + '-' + G[G.length - 1].ex.length, q: p[0], a: p[1].split('/') }); } });
root.Gram = G; if (typeof module !== 'undefined') module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
