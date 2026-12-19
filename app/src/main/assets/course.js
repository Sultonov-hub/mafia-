// A1 dan C1 gacha kurs: 16 ta yangi A1 darsi, 3 ta yangi C1 darsi va har darsga matn
(function (root) {
'use strict';
// # mavzu | dars nomi ; qoida ; ~ jaydarisi ; mashqlar ; + so'zlar
var NEW = `
#A1|To be: am, is, are|Salomlashish
Inglizcha gapda fe'l doim bo'lishi shart. O'zbekchada "Men o'quvchi" deymiz, inglizchada esa "Men o'quvchi bo'laman" degandek: [en]I am a student.[/en] Men bilan [en]am[/en]: [en]I am.[/en] U bilan [en]is[/en]: [en]He is. She is. It is.[/en] Biz, siz, ular bilan [en]are[/en]: [en]We are. You are. They are.[/en]
~[en]Am, is, are[/en] gapning mixi. Mixsiz taxta tushib ketadi: [en]I student[/en] desang, gaping yerda yotadi! [en]I am a student.[/en] Mana, mixlandi.
I ___ from Uzbekistan.|am/'m
She ___ my sister.|is/'s
They ___ at home.|are/'re
We ___ friends.|are/'re
It ___ a cat.|is/'s
You ___ late!|are/'re
+hello|salom|Hello, I am Ali.
name|ism|My name is Anna.
student|o'quvchi, talaba|I am a student.
teacher|o'qituvchi|She is a teacher.
friend|do'st|He is my friend.
from|...dan|I am from Bukhara.
country|davlat|My country is beautiful.
city|shahar|Tashkent is a big city.
happy|baxtli, xursand|I am happy.
tired|charchagan|She is tired.
nice to meet you|tanishganimdan xursandman|Hi, nice to meet you.
goodbye|xayr|Goodbye, see you tomorrow.
#A1|To be: inkor va savol|Tanishuv
Inkor qilish uchun [en]not[/en] qo'shamiz: [en]I am not tired. He is not here.[/en] Qisqasi: [en]isn't, aren't.[/en] Savol uchun so'zlar o'rnini almashtiramiz: [en]He is a doctor. Is he a doctor?[/en] Qisqa javob: [en]Yes, he is. No, he isn't.[/en]
~Savol bermoqchimisan? Fe'lni to'rga chiqar, egasi orqada o'tirsin: [en]Is he at home?[/en] Mehmon oldin kiradi, mezbon keyin. Vassalom!
I am ___ a doctor. I'm a teacher.|not
___ you hungry?|are
___ she your mother?|is
They ___ (not) at school today.|aren't/are not
Is he a driver? No, he ___.|isn't/is not
Are you ready? Yes, I ___.|am
+doctor|shifokor|He is a doctor.
driver|haydovchi|My uncle is a driver.
job|ish, kasb|What is your job?
hungry|och|Are you hungry?
thirsty|chanqagan|I am thirsty.
ready|tayyor|We are ready.
here|shu yerda|Is Anna here?
there|u yerda|The bus is there.
old|eski; qari|How old are you?
young|yosh|She is very young.
married|turmush qurgan|Is he married?
phone number|telefon raqami|What is your phone number?
#A1|Artikl a, an va ko'plik|Uydagi narsalar
Bitta, aniq bo'lmagan narsa oldida [en]a[/en] turadi: [en]a book.[/en] So'z unli tovushdan boshlansa [en]an[/en]: [en]an apple.[/en] Ko'plikda [en]s[/en] qo'shiladi va [en]a[/en] tushib qoladi: [en]books.[/en] [en]s, sh, ch, x[/en] dan keyin [en]es[/en]: [en]boxes.[/en] Istisnolar: [en]one child, two children. one man, two men.[/en]
~Kasb aytganda ham [en]a[/en] ni unutma: [en]He is a farmer.[/en] [en]A[/en] bu so'zning do'ppisi. Bittasiga do'ppi kiydirasan, ko'p bo'lsa, do'ppi yetmaydi, dumiga [en]s[/en] taqasan!
It is ___ umbrella.|an
He is ___ engineer.|an
I have two ___ (box).|boxes
She has three ___ (child).|children
This is ___ chair.|a
There are five ___ (man) in the room.|men
+table|stol|The book is on the table.
chair|stul|This chair is old.
window|deraza|Open the window, please.
door|eshik|Close the door.
bed|karavot|My bed is big.
key|kalit|Where is my key?
bag|sumka|This is a new bag.
umbrella|soyabon|It is an umbrella.
lamp|chiroq|The lamp is on the desk.
kitchen|oshxona|Mum is in the kitchen.
room|xona|My room is small.
children|bolalar|The children are happy.
#A1|This, that, these, those|Bozor va narxlar
Yaqindagi bitta narsa [en]this[/en], uzoqdagi bitta narsa [en]that[/en]. Yaqindagi ko'p narsa [en]these[/en], uzoqdagi ko'p narsa [en]those[/en]. [en]This is my pen. Those are my shoes.[/en] Narx so'rash: [en]How much is this? How much are these?[/en]
~Bozorga tushding. Qo'lingdagi qovun [en]this melon[/en], anavi dalada yotgani [en]that melon.[/en] Bir savat bo'lsa [en]these melons.[/en] Qo'ling yetsa [en]this[/en], yetmasa [en]that[/en], bori shu!
(qo'limda) ___ is my phone.|this
(uzoqda, bitta) Look at ___ house over there.|that
(yaqinda, ko'p) ___ apples are sweet.|these
(uzoqda, ko'p) ___ birds in the sky are big.|those
How much ___ these shoes?|are
How much ___ this shirt?|is
+apple|olma|These apples are sweet.
bread|non|This bread is fresh.
milk|sut|Milk is good for children.
meat|go'sht|That meat is expensive.
price|narx|The price is too high.
cheap|arzon|This shirt is cheap.
expensive|qimmat|Those shoes are expensive.
shirt|ko'ylak|How much is this shirt?
shoes|poyabzal|My shoes are new.
market|bozor|The market is open.
buy|sotib olmoq|I want to buy bread.
how much|qancha|How much is it?
#A1|Egalik: my, your va 's|Mening oilam
Kimniki ekanini aytish: [en]my, your, his, her, its, our, their.[/en] [en]This is my brother. His name is Olim.[/en] Ism bilan [en]'s[/en]: [en]Olim's car[/en] Olimning mashinasi. Diqqat: erkakniki [en]his[/en], ayolniki [en]her[/en]. O'zbekchada ikkalasi "uning", shu joyda hamma qoqiladi!
~Qo'shni Salimaning sigiri: [en]Salima's cow. It is her cow.[/en] Qo'shni Salimning sigiri: [en]his cow.[/en] Adashtirsang, sigirni boshqa hovliga haydab yuborasan, janjal chiqadi!
Anna is here. This is ___ bag.|her
Bobur has a car. ___ car is red.|his
We live here. This is ___ house.|our
I have a dog. ___ name is Rex.|its/his
(Laylo) This is ___ book. (Layloning)|laylo's
They have two sons. ___ sons are tall.|their
+mother|ona|My mother is a nurse.
father|ota|His father is tall.
brother|aka, uka|I have one brother.
sister|opa, singil|Her sister is ten.
parents|ota-ona|My parents are at work.
grandmother|buvi|Our grandmother is eighty.
uncle|amaki, tog'a|My uncle is a farmer.
aunt|amma, xola|Their aunt lives here.
husband|er|Her husband is kind.
wife|xotin|His wife is a doctor.
son|o'g'il|They have a son.
daughter|qiz|Our daughter is at school.
#A1|Have got / have|Tashqi ko'rinish
Bir narsang borligini aytish uchun [en]have[/en]: [en]I have a car.[/en] U bilan [en]has[/en]: [en]She has long hair.[/en] Ko'cha tilida [en]have got[/en] ham deyiladi: [en]I've got a car.[/en] Inkor: [en]I don't have a car.[/en] Yosh aytishda [en]have[/en] ishlatma: [en]I am twenty[/en], [en]I have twenty[/en] emas!
~Molingni [en]have[/en] bilan sanaysan: [en]I have three sheep.[/en] Yoshingni esa [en]am[/en] bilan: [en]I am thirty.[/en] Yosh mol emas, uni bozorda sotib bo'lmaydi!
I ___ two brothers.|have/'ve got/have got
She ___ blue eyes.|has/'s got/has got
I ___ 25 years old. (yosh)|am/'m
We don't ___ a garden.|have
He ___ a black beard.|has/'s got/has got
Do you ___ a pen?|have
+hair|soch|She has long hair.
eyes|ko'zlar|He has brown eyes.
face|yuz|Her face is round.
hand|qo'l|My hands are cold.
head|bosh|My head hurts.
tall|baland bo'yli|My brother is tall.
short|past bo'yli; qisqa|He has short hair.
strong|kuchli|My father is strong.
beautiful|chiroyli|She has a beautiful smile.
dark|to'q, qorong'i|I have dark hair.
glasses|ko'zoynak|He has glasses.
pet|uy hayvoni|Do you have a pet?
#A1|Sonlar, soat va hafta kunlari|Vaqt
Soat so'rash: [en]What time is it?[/en] Butun soat: [en]It's three o'clock.[/en] Yarim: [en]half past three.[/en] Chorak o'tdi: [en]quarter past three.[/en] Chorak qoldi: [en]quarter to four.[/en] Soat oldida [en]at[/en]: [en]at seven.[/en] Kun oldida [en]on[/en]: [en]on Monday.[/en] Oy va yil oldida [en]in[/en]: [en]in May, in 2027.[/en]
~[en]At[/en] igna: aniq bitta nuqta, soat. [en]On[/en] supa: kunning ustida o'tirasan. [en]In[/en] ombor: oy ham, yil ham ichiga sig'adi. Igna, supa, ombor: shuni yodla, umring bo'yi adashmaysan!
The lesson is ___ nine o'clock.|at
My birthday is ___ June.|in
We don't work ___ Sunday.|on
It's half ___ six. (6:30)|past
It's quarter ___ eight. (7:45)|to
I was born ___ 2001.|in
+today|bugun|Today is Friday.
tomorrow|ertaga|See you tomorrow.
week|hafta|A week has seven days.
month|oy|January is a cold month.
year|yil|This year is important.
morning|ertalab|I drink tea in the morning.
evening|kechqurun|We eat at seven in the evening.
night|tun|Good night!
hour|soat (davomiylik)|The lesson is one hour.
clock|soat (asbob)|Look at the clock.
early|erta|It is early.
late|kech|You are late again.
#A1|Present Simple: darak gap|Mening kunim
Har kuni qiladigan ishing: [en]I work. You work. We work. They work.[/en] [en]He, she, it[/en] bilan fe'lga [en]s[/en] qo'shiladi: [en]She works.[/en] [en]Go, do, watch[/en] kabi fe'llarga [en]es[/en]: [en]He goes. She watches.[/en] [en]Study[/en] bo'lsa [en]studies.[/en]
~[en]S[/en] harfi uchinchi odamning soliq qog'ozi. Men bilan sen to'lamaymiz, [en]he[/en] bilan [en]she[/en] esa har safar to'laydi: [en]She works.[/en] To'lamasa, ekzaminator jarima yozadi!
She ___ (live) in Nukus.|lives
I ___ (get) up at six.|get
He ___ (go) to work by bus.|goes
We ___ (eat) lunch at one.|eat
My sister ___ (study) English.|studies
The shop ___ (open) at nine.|opens
+get up|uyqudan turmoq|I get up at six.
breakfast|nonushta|We have breakfast at seven.
lunch|tushlik|Lunch is at one o'clock.
dinner|kechki ovqat|My mother cooks dinner.
work|ishlamoq|He works in a school.
go to bed|uxlashga yotmoq|I go to bed at ten.
wash|yuvmoq|I wash my face.
read|o'qimoq|She reads every evening.
watch TV|televizor ko'rmoq|They watch TV at night.
walk|yurmoq, sayr qilmoq|We walk in the park.
every day|har kuni|I study every day.
always|doim|He is always late.
#A1|Present Simple: don't, doesn't, do, does|Yoqtirish va yoqtirmaslik
Inkor: [en]I don't like fish.[/en] U bilan [en]doesn't[/en]: [en]She doesn't like fish.[/en] Diqqat: [en]doesn't[/en] kelsa, fe'ldagi [en]s[/en] tushib qoladi. Savol: [en]Do you like tea? Does he like tea?[/en] Javob: [en]Yes, I do. No, he doesn't.[/en]
~[en]S[/en] bitta odam, ikki uyda yashamaydi! [en]Does[/en] ga ko'chib o'tdimi, fe'lni tashlab ketadi: [en]Does she work?[/en] [en]Does she works[/en] desang, ikki xotinli [en]s[/en] bo'lib qoladi!
I ___ (not) like coffee.|don't/do not
He ___ (not) eat meat.|doesn't/does not
___ you speak English?|do
___ she work here?|does
Does he ___ (play) chess?|play
Do they live here? No, they ___.|don't/do not
+like|yoqtirmoq|I like music.
love|sevmoq|She loves her job.
hate|yomon ko'rmoq|He hates cold weather.
fish|baliq|I don't like fish.
tea|choy|Do you drink tea?
water|suv|I drink a lot of water.
music|musiqa|They listen to music.
sport|sport|Does he like sport?
play|o'ynamoq|We play football.
speak|gapirmoq|Do you speak English?
want|xohlamoq|I want a new phone.
favourite|sevimli|What is your favourite food?
#A1|Wh- savollar|Savol berish
Savol so'zi birinchi turadi: [en]What[/en] nima, [en]Who[/en] kim, [en]Where[/en] qayerda, [en]When[/en] qachon, [en]Why[/en] nega, [en]How[/en] qanday. Tartib: savol so'zi, yordamchi, ega, fe'l: [en]Where do you live? Why is he angry?[/en]
~Savol karvoni: oldinda tuya, ya'ni [en]Where[/en], orqasida eshak, ya'ni [en]do[/en], keyin yo'lovchi [en]you[/en], oxirida yuk [en]live[/en]. [en]Where do you live?[/en] Eshak tushib qolsa, yuk yo'lda qoladi!
___ do you live? In Khiva.|where
___ is that man? He's my boss.|who
___ do you get up? At six.|when/what time
___ are you sad? Because I'm tired.|why
Where ___ she work?|does
What ___ you want?|do
+what|nima|What is this?
who|kim|Who is she?
where|qayerda|Where do you live?
when|qachon|When is the exam?
why|nega|Why are you late?
because|chunki|Because the bus is slow.
how|qanday|How are you?
answer|javob (bermoq)|Answer my question.
question|savol|I have a question.
know|bilmoq|I don't know.
live|yashamoq|We live in a village.
learn|o'rganmoq|I learn ten words a day.
#A1|Can: qila olish|Qobiliyatlar
[en]Can[/en] qila olaman degani: [en]I can swim.[/en] Hamma shaxsda bir xil, [en]s[/en] qo'shilmaydi: [en]She can swim.[/en] Inkor: [en]I can't drive.[/en] Savol va iltimos: [en]Can you help me?[/en] [en]Can[/en] dan keyin toza fe'l keladi, [en]to[/en] qo'yilmaydi.
~[en]Can[/en] o'jar eshak: dumiga [en]s[/en] ham taqtirmaydi, orqasiga [en]to[/en] ham ergashtirmaydi. [en]He can run.[/en] Bori shu. [en]He cans to run[/en] desang, tepadi!
I ___ swim, but I can't dive.|can
She can ___ (drive) a car.|drive
He ___ (inkor) speak French.|can't/cannot/can not
___ you help me, please?|can/could
Can birds ___ (swim)?|swim
I'm sorry, I ___ come tomorrow. I'm busy.|can't/cannot
+swim|suzmoq|I can swim.
drive|mashina haydamoq|Can you drive?
cook|pishirmoq|My brother can cook.
sing|kuylamoq|She can sing well.
dance|raqsga tushmoq|I can't dance.
run|yugurmoq|He can run fast.
write|yozmoq|Can she write in English?
help|yordam bermoq|Can you help me?
well|yaxshi (qanday?)|You speak well.
fast|tez|This car is fast.
busy|band|I'm busy today.
sorry|kechirasiz|I'm sorry, I can't.
#A1|There is, there are va joy predloglari|Uy va ko'cha
Biror joyda nimadir borligini aytish: bitta bo'lsa [en]there is[/en], ko'p bo'lsa [en]there are[/en]: [en]There is a park near my house. There are two banks.[/en] Joy: [en]in[/en] ichida, [en]on[/en] ustida, [en]under[/en] tagida, [en]next to[/en] yonida, [en]behind[/en] orqasida, [en]between[/en] o'rtasida.
~Mushukni quv! [en]In the box[/en], quti ichida. [en]On the box[/en], ustiga chiqdi. [en]Under the box[/en], tagiga kirdi. [en]Behind the box[/en], orqasiga qochdi. Mushuk qayerga yugursa, predlog ham o'sha yerda.
There ___ a cat on the roof.|is/'s
There ___ three rooms in my house.|are
The keys are ___ my bag. (ichida)|in
The dog is ___ the table. (tagida)|under
___ there a bank near here?|is
The shop is ___ the school and the park. (o'rtasida)|between
+house|uy|My house is near the river.
street|ko'cha|This street is quiet.
park|bog', park|There is a park here.
bank|bank|The bank is next to the shop.
shop|do'kon|There are two shops.
near|yaqin|The school is near my house.
under|tagida|The cat is under the bed.
behind|orqasida|The garden is behind the house.
between|o'rtasida|I sit between Ali and Vali.
garden|bog', hovli|We have a big garden.
river|daryo|There is a river in our city.
floor|pol; qavat|I live on the third floor.
#A1|Some, any, much, many|Ovqat va ichimlik
Sanaladigan narsa: [en]one egg, two eggs.[/en] Sanalmaydigan: [en]water, rice, money.[/en] Darak gapda [en]some[/en]: [en]I have some bread.[/en] Inkor va savolda [en]any[/en]: [en]We don't have any milk.[/en] Taklifda [en]some[/en]: [en]Would you like some tea?[/en] Qancha: [en]how many eggs, how much water.[/en]
~Pulni sanaymiz-ku, deysanmi? Yo'q, so'mni sanaysan! [en]Money[/en] inglizchada suvday oqadi, sanalmaydi: [en]much money.[/en] Yarmidan ko'pining xatosi shu yerda. Yodla!
Would you like ___ tea? (taklif)|some
We don't have ___ eggs.|any
How ___ apples do you want?|many
How ___ money do you have?|much
There is ___ rice in the pot. (darak)|some
Are there ___ shops near here?|any
+egg|tuxum|I eat two eggs.
rice|guruch|There is some rice.
sugar|shakar|No sugar, please.
salt|tuz|The soup needs salt.
vegetable|sabzavot|Eat more vegetables.
fruit|meva|Fruit is good for you.
soup|sho'rva|This soup is hot.
bottle|shisha idish|A bottle of water, please.
cup|piyola, finjon|A cup of tea, please.
money|pul|I don't have any money.
drink|ichmoq; ichimlik|Would you like a drink?
would you like|xohlaysizmi (muloyim)|Would you like some tea?
#A1|Me, him, her va buyruq gap|Yo'l ko'rsatish
Ish kimga qaratilgan bo'lsa: [en]me, you, him, her, it, us, them.[/en] [en]I love her. Call me.[/en] Buyruq uchun fe'lning o'zi yetadi: [en]Sit down. Open the book.[/en] Taqiq: [en]Don't run.[/en] Birga qilaylik: [en]Let's go.[/en] Muloyimlik uchun [en]please.[/en]
~[en]I[/en] uradi, [en]me[/en] kaltak yeydi. [en]He hit me[/en] bo'ladi, [en]He hit I[/en] emas. Fe'ldan oldin turgan xo'jayin, keyin turgani esa xizmatkor. Kim qayerda turishini bil!
That's Sara. I know ___.|her
My parents are kind. I love ___.|them
Can you help ___? I'm lost.|me
___ (not / open) the window. It's cold.|don't open/do not open
We are here. Wait for ___!|us
It's late. ___ go home.|let's/let us
+turn left|chapga burilmoq|Turn left at the bank.
turn right|o'ngga burilmoq|Turn right here.
stop|to'xtamoq|Stop the car, please.
wait|kutmoq|Wait for me!
listen|tinglamoq|Listen to the teacher.
sit down|o'tirmoq|Sit down, please.
stand up|turmoq (o'rnidan)|Stand up, everyone.
open|ochmoq|Open your books.
close|yopmoq|Close the window.
come|kelmoq|Come here.
station|bekat, vokzal|The station is near.
map|xarita|Look at the map.
#A1|O'tmish: was, were|Kecha
O'tmishda [en]am, is[/en] o'rniga [en]was[/en], [en]are[/en] o'rniga [en]were[/en]: [en]I was tired. They were at home.[/en] Inkor: [en]wasn't, weren't.[/en] Savol: [en]Were you at school yesterday?[/en] Vaqt so'zlari: [en]yesterday, last week, two days ago.[/en]
~Bitta odam [en]was[/en], to'da odam [en]were[/en]. Kecha to'yda kim bor edi? [en]I was there. My friends were there.[/en] Faqat [en]you[/en] bitta bo'lsa ham o'zini to'daman deb o'ylaydi: [en]you were[/en].
I ___ at home yesterday.|was
They ___ very tired last night.|were
___ you at the party?|were
The film ___ (not) good.|wasn't/was not
Where ___ she last week?|was
We ___ (not) late.|weren't/were not
+yesterday|kecha|I was ill yesterday.
last week|o'tgan hafta|Last week was busy.
ago|oldin|Two years ago I was a student.
party|bazm, ziyofat|The party was great.
weather|ob-havo|The weather was bad.
cold|sovuq|It was very cold.
hot|issiq|Yesterday was hot.
rain|yomg'ir|There was a lot of rain.
ill|kasal|He was ill last week.
great|zo'r|The food was great.
boring|zerikarli|The film was boring.
together|birga|We were together.
#A1|Past Simple: muntazam va noto'g'ri fe'llar|Dam olish kuni
O'tgan ish uchun fe'lga [en]ed[/en]: [en]I worked. She played.[/en] Ba'zi fe'llar noto'g'ri, yodlanadi: [en]go went, see saw, eat ate, have had, buy bought.[/en] Inkor va savolda [en]did[/en] keladi va fe'l asl holiga qaytadi: [en]I didn't go. Did you see?[/en]
~[en]Did[/en] kelsa, o'tmishni u ko'taradi, fe'l yengil yuradi: [en]Did you go?[/en] Ikkalasiga ham yuk ortsang, [en]Did you went[/en], eshakka ustma-ust ikki qop bo'ladi. Uvol!
I ___ (go) to the cinema on Sunday.|went
She ___ (play) tennis yesterday.|played
We ___ (see) a good film.|saw
Did you ___ (buy) bread?|buy
He didn't ___ (come) to class.|come
They ___ (eat) plov last night.|ate
+went|bordi (go)|We went home.
saw|ko'rdi (see)|I saw a bird.
ate|yedi (eat)|They ate fish.
bought|sotib oldi (buy)|She bought a dress.
came|keldi (come)|He came late.
had|bor edi, qildi (have)|We had a good time.
made|yasadi, qildi (make)|I made a cake.
visit|borib ko'rmoq|We visited my aunt.
stay|qolmoq|I stayed at home.
weekend|dam olish kunlari|The weekend was short.
holiday|ta'til, bayram|The holiday was great.
picture|rasm|I took a picture.
#C1|Ehtiyotkor til: hedging|Akademik fikr
C1 darajadagi odam hamma narsani qat'iy kesib aytmaydi. [en]This causes problems[/en] o'rniga: [en]This may cause problems. This tends to cause problems. It appears that this causes problems.[/en] Foydali birikmalar: [en]be likely to, it could be argued that, to a certain extent, generally speaking.[/en]
~Tabibdan "o'ladimi, qoladimi" deb so'rasang, "ehtimol, tuzalib ketar" deydi. Aqlli odam doim chiqish yo'lini qoldiradi: [en]It may work.[/en] [en]Always[/en] bilan [en]everyone[/en] degan so'zlar esa yolg'onchining so'zi!
Online learning tends ___ (be) cheaper.|to be
Prices are ___ to rise next year. (ehtimol: likely / maybe)|likely
It could be ___ (argue) that exams are unfair.|argued
It ___ (appear) that the plan has failed.|appears
Teenagers ___ have difficulty sleeping. (may / are)|may
I agree to a certain ___. (extent / size)|extent
+tend to|moyil bo'lmoq|Cities tend to grow quickly.
likely|ehtimoliy|It is likely to rain.
presumably|taxminan, chamasi|Presumably, he forgot.
it could be argued that|...deb aytish mumkin|It could be argued that travel educates us.
to a certain extent|ma'lum darajada|I agree to a certain extent.
arguably|bahsli bo'lsa-da, aytish mumkinki|It is arguably his best book.
somewhat|bir oz|The results were somewhat surprising.
seemingly|go'yoki|It was a seemingly simple task.
plausible|ishonsa bo'ladigan|That is a plausible explanation.
assumption|taxmin, faraz|Your assumption is wrong.
#C1|Ot uslubi: nominalisation|Rasmiy yozuv
Rasmiy matnda fe'l o'rniga ot ishlatiladi: [en]The government decided to act[/en] emas, [en]The government's decision to act.[/en] [en]Prices rose sharply[/en] o'rniga [en]There was a sharp rise in prices.[/en] Yasash: [en]decide, decision. develop, development. arrive, arrival. fail, failure.[/en]
~Oddiy gap ish kiyimi, ot uslubi esa to'yga kiyadigan kostyum. [en]They argued[/en] desang, dalada gaplashayapsan. [en]The argument lasted an hour[/en] desang, minbarda turibsan. Task 1.2 ga dala kiyimida borma!
His ___ (decide) surprised us.|decision
The ___ (develop) of the city took years.|development
There was a sharp ___ (reduce) in crime.|reduction
We are waiting for your ___ (respond).|response
Her ___ (fail) to reply was rude.|failure
The ___ (arrive) of the train was delayed.|arrival
+decision|qaror|It was a difficult decision.
development|rivojlanish|Economic development takes time.
reduction|kamayish|We need a reduction in costs.
failure|muvaffaqiyatsizlik|Failure to pay leads to a fine.
implementation|amalga oshirish|The implementation of the plan was slow.
assessment|baholash|The assessment was fair.
requirement|talab|It is a legal requirement.
emphasis|urg'u, alohida e'tibor|The course puts emphasis on speaking.
distinction|farq, tafovut|There is a clear distinction.
involvement|ishtirok|Parental involvement helps children.
#C1|Takrorsiz gapirish: substitution va ellipsis|Ravon uslub
So'zni qayta-qayta aytmaslik uchun o'rniga boshqasini qo'yamiz: [en]I think so. I hope not.[/en] Ot o'rniga [en]one, ones[/en]: [en]the red one.[/en] Fe'l o'rniga [en]do so[/en]: [en]He refused to sign, and she did so too.[/en] Rasmiy qiyosda: [en]Life here is better than that in the city.[/en]
~To'yda bitta ashulani o'n marta aytadigan hofizni haydashadi. Bitta so'zni o'n marta yozadigan o'quvchini esa ekzaminator yiqitadi. Almashtir: [en]one, so, that, do so.[/en]
Will it rain? I hope ___. (yomg'ir bo'lishini xohlamayman)|not
Is he coming? I think ___. (ha)|so
I don't like this shirt. Show me the blue ___.|one
The climate of Tashkent is drier than ___ of London.|that
She asked me to apologise, and I did ___. (so / it's)|so
These shoes are old. I need new ___.|ones
+alternatively|yoki bo'lmasa|Alternatively, we could walk.
respectively|mos ravishda|Ali and Vali are ten and twelve respectively.
the former|birinchisi (ikkovidan)|I prefer the former.
the latter|ikkinchisi (ikkovidan)|The latter is cheaper.
likewise|xuddi shunday|He left, and I did likewise.
hence|shu sababli|It is cheap, hence its popularity.
thereby|shu bilan, shu orqali|He lied, thereby losing our trust.
notwithstanding|...ga qaramay|Notwithstanding the cost, we agreed.
albeit|garchi ...bo'lsa ham|It was a useful, albeit long, meeting.
seamless|uzluksiz, silliq|The change was seamless.
`;
// har darsga matn: sarlavha | matn ; savollar: ? savol | to'g'ri | noto'g'ri | noto'g'ri. Tartib: A1 16 ta, keyin eski 27 mavzu, keyin C1 3 ta
var TXT = `
=Hello, I'm Madina|Hello! My name is Madina. I am nineteen. I am a student in Tashkent. I am from Andijan. My best friend is Sara. She is from Turkey. We are in the same class. Our teacher is Mr Brown. He is from England. He is funny, but he is always tired!
?Where is Madina from?|Andijan|Tashkent|Turkey
?Who is Sara?|Madina's friend|Madina's teacher|Madina's sister
?What is Mr Brown like?|Funny|Angry|Young
=At the airport|"Excuse me, are you Mr Smith?" "No, I'm not. I'm Mr Jones." "Oh, sorry! Is this your bag?" "No, it isn't. My bag is black." "Are you from London?" "Yes, I am." "Is Mr Smith with you?" "Yes, he is. He is there, next to the door. He is very hungry!"
?What colour is Mr Jones's bag?|Black|Red|White
?Where is Mr Jones from?|London|Paris|New York
?What is the problem with Mr Smith?|He is hungry.|He is ill.|He is late.
=My small room|This is my room. It is small, but I like it. There is a bed, a desk and two chairs. On the desk I have a lamp, three books and an old clock. My key is always under the books, because I am not a tidy person. My mother is not happy about it!
?How many chairs are in the room?|Two|Three|One
?Where is the key?|Under the books|On the bed|Next to the lamp
?Who is not happy?|The mother|The writer|The father
=At the market|"Good morning! How much are these tomatoes?" "Five thousand a kilo." "And that melon over there?" "That one is twenty thousand. It is very sweet." "It is expensive!" "For you, fifteen." "Okay. Two kilos of these tomatoes and that melon, please." "Here you are. Thank you, and come again!"
?What is twenty thousand at first?|The melon|The tomatoes|The apples
?How many kilos of tomatoes does the customer buy?|Two|One|Five
?What does the seller do?|He makes the price lower.|He gives a free melon.|He closes the shop.
=My family|There are six people in my family. My father's name is Karim. He is a driver. My mother is a nurse, and her hospital is near our house. My brother's name is Jasur, and his wife is called Lola. Their son is only two. He is the king of our house!
?What is the mother's job?|She is a nurse.|She is a teacher.|She is a driver.
?Who is Lola?|Jasur's wife|Karim's wife|The writer's daughter
?How old is the little boy?|Two|Six|Ten
=Who is this?|My uncle Rustam is a big man. He has a black beard and small brown eyes. He has got a loud voice, but he is very kind. He has three dogs and an old blue car. He doesn't have any children, so he always has chocolate for me and my sister.
?What is Rustam's voice like?|Loud|Quiet|Sad
?What colour is his car?|Blue|Black|Brown
?What does he give the children?|Chocolate|A dog|Books
=A busy week|Today is Monday. My English lesson is at half past nine. On Tuesday I have a test at eleven. On Wednesday evening there is football. On Friday my grandmother's birthday party is at six. And on Sunday? On Sunday I sleep until ten. Sunday is my favourite day!
?What time is the English lesson?|9:30|10:30|9:15
?When is the test?|On Tuesday|On Monday|On Friday
?What does the writer do on Sunday morning?|Sleeps|Plays football|Studies
=Olim's day|Olim is a baker. He gets up at three o'clock in the morning. He goes to work by bicycle. He makes two hundred loaves of bread before six. People come and buy the hot bread. Olim has breakfast at seven and goes to bed at eight in the evening. He loves his job, but his wife hates his alarm clock.
?What does Olim do?|He makes bread.|He sells bicycles.|He drives a bus.
?How does he go to work?|By bicycle|By bus|On foot
?When does he go to bed?|At eight in the evening|At three in the morning|At seven in the evening
=Two sisters|Nilu and Lola are sisters, but they are very different. Nilu likes sport and she doesn't watch TV. Lola doesn't like sport. She reads and listens to music. Nilu drinks coffee, and Lola drinks green tea. Do they like the same things? Yes, they do: they both love their little brother and their mother's plov.
?Who likes sport?|Nilu|Lola|Both sisters
?What does Lola drink?|Green tea|Coffee|Water
?What do both sisters love?|Plov|Music|TV
=An interview|"What do you do?" "I'm a zoo worker." "Where do you work?" "In the city zoo." "When do you start?" "At five, because the animals eat early." "Why do you like your job?" "Because animals don't talk!" "Who is your best friend at work?" "An elephant called Bobo. He knows my voice."
?Why does the man start early?|The animals eat early.|The zoo opens at five.|He lives far away.
?Why does he like the job?|Animals don't talk.|The money is good.|He has many friends.
?Who is Bobo?|An elephant|A manager|A visitor
=Wonderful grandmother|My grandmother is seventy-five. She can't use a computer, but she can cook for fifty people. She can drive a tractor and she can speak three languages. She can't swim, because there is no river in her village. Can she sing? Yes, she can, but please don't ask her. My grandfather says the cows run away!
?What can't the grandmother do?|Use a computer|Drive a tractor|Cook
?How many languages can she speak?|Three|Two|Five
?What do we learn about her singing?|It is not very good.|She is a famous singer.|She never sings.
=Our street|I live on a quiet street. There is a small shop next to my house and there are two old trees in front of it. Behind the shop there is a garden. There isn't a bank, but there is a pharmacy between the shop and the school. There are always cats on the roof. At night they sing.
?What is next to the writer's house?|A shop|A school|A bank
?Where is the pharmacy?|Between the shop and the school|Behind the garden|In front of the trees
?Where are the cats?|On the roof|In the garden|Under the trees
=What's for dinner?|"What can we cook tonight?" "Let me see. We have some rice and two onions." "Is there any meat?" "No, there isn't any meat, and there aren't any carrots." "How much oil do we have?" "Not much." "So, no plov today." "We have six eggs and some bread." "Great! Eggs again." "Would you like some tea with them?"
?What do they have?|Rice and onions|Meat and carrots|Fish and bread
?Why can't they make plov?|There isn't any meat.|There isn't any rice.|They don't like it.
?What will they eat?|Eggs|Soup|Plov
=Find the museum|"Excuse me, can you help us? We are lost." "Of course. Where do you want to go?" "To the museum." "Go straight and turn left at the bank. Don't cross the river. Walk for five minutes, and you can see it on your right. Ask the man at the door. I know him, he is my brother!"
?Where do the visitors want to go?|To the museum|To the bank|To the river
?Where must they turn left?|At the bank|At the river|At the door
?Who is the man at the door?|The speaker's brother|A police officer|A visitor
=A bad day|Yesterday was a terrible day. The weather was cold, and the bus was late. I was at work at ten, and my boss was very angry. The soup at lunch was cold too. In the evening my friends were at the cinema, but I was at home, because my ticket was in my other coat.
?What was the weather like?|Cold|Hot|Windy
?How was the boss?|Angry|Happy|Ill
?Why was the writer at home in the evening?|The ticket was in another coat.|The cinema was closed.|The writer was ill.
=A weekend in the mountains|Last weekend we went to the mountains. My father drove, and my mother made sandwiches. We walked for three hours and saw a wild goat. My brother wanted to take a picture, but the goat ate his hat! We laughed a lot. We came home late on Sunday, and I slept for ten hours.
?How long did they walk?|Three hours|Ten hours|Two days
?What did the goat eat?|A hat|A sandwich|A phone
?When did they come home?|On Sunday|On Saturday|On Monday
=The night nurse|Dilnoza is a nurse, but she doesn't work in the daytime. She usually starts at eight in the evening and finishes at eight in the morning. While most people are sleeping, she is checking patients and giving medicine. This week she is also training two new nurses, so she is busier than usual. She likes the quiet hours, but she misses breakfast with her children.
?When does Dilnoza usually finish work?|In the morning|In the evening|At midnight
?Why is she busier this week?|She is teaching new nurses.|There are more patients.|She is ill.
?What does she miss?|Breakfast with her children|The quiet hours|Her old hospital
=Lost in Bukhara|Two years ago I visited Bukhara with my cousin. While we were walking through the old town, my phone died. We didn't have a map and it was getting dark. Then a boy on a bicycle stopped and asked if we needed help. He was only ten, but he knew every street. He took us to our hotel, refused our money and said, "You are guests." I still remember his face.
?What was the problem?|They did not know the way.|They lost their money.|The hotel was closed.
?Who helped them?|A young boy|A taxi driver|A police officer
?What did the boy do when they offered money?|He refused it.|He asked for more.|He gave it to a friend.
=The oldest student|Mr Akbarov is sixty-eight and he has just finished his first year at university. He has worked as a farmer all his life, but he has always loved history. His grandchildren have taught him to use a computer. He has already passed five exams, and he hasn't missed a single lesson. "The young students have helped me a lot," he says, "but they never come on time."
?What did Mr Akbarov do before?|He was a farmer.|He was a teacher.|He was a driver.
?Who taught him to use a computer?|His grandchildren|His teachers|The young students
?What does he say about young students?|They are often late.|They are lazy.|They are very serious.
=Two brothers, two cities|My older brother lives in the capital and my younger brother lives in our village. The capital is bigger, noisier and more exciting, but my older brother's flat is smaller than our kitchen. My younger brother earns less, but his life is healthier and his food is much better. Who is happier? When they meet, each of them says that the other one is the luckiest man in the world.
?What is true about the flat in the capital?|It is very small.|It is very cheap.|It is quiet.
?Who earns less money?|The younger brother|The older brother|They earn the same.
?What does each brother think?|The other has a better life.|His own life is better.|They should live together.
=Doctor's orders|"Well, Mr Hasanov, you don't have to take any medicine, but you must change your habits. You should walk for thirty minutes every day, and you mustn't eat after eight in the evening." "Do I have to stop drinking coffee?" "No, you don't have to, but you shouldn't drink more than two cups." "And cakes?" "You should say goodbye to them." "Doctor, I think I need a second opinion!"
?What must Mr Hasanov do?|Change his habits|Take medicine|Stay in hospital
?How much coffee can he drink?|Two cups a day|No coffee|As much as he likes
?How does he feel about the advice on cakes?|He doesn't like it.|He agrees happily.|He has already stopped.
=A cup of tea|If you visit an Uzbek home, the first thing you get is a cup of tea. The cup is not full, and this surprises many tourists. A little tea means that the host wants to give you more and is happy to see you. A full cup means that it is time to go home. There are a few other rules: the youngest person usually pours the tea, and the first cup goes back into the pot three times.
?What surprises tourists?|The cup is not full.|The tea is cold.|The tea is expensive.
?What does a full cup mean?|The guest should leave.|The host is very happy.|The tea is very good.
?Who usually pours the tea?|The youngest person|The oldest person|The guest
=The man who builds boats|Sobir has been building boats for thirty years, although he lives two hundred kilometres from the sea. He learned the skill from his father, who worked on the Aral Sea when it was still full of fish. Since the water disappeared, most boat builders have changed their jobs. Sobir hasn't. He has been making small wooden boats for museums and hotels, and lately people have been ordering them from abroad. "I have never sailed on the sea," he says. "But I have dreamed about it every night."
?Why is Sobir's job unusual?|He lives far from the sea.|He has no tools.|He is very young.
?Who are his customers now?|Museums and hotels|Fishermen|His neighbours
?What has Sobir never done?|Sailed on the sea|Sold a boat|Met a foreigner
=Life in 2050|Scientists do not agree about our future, but most of them think that our homes will change. Fridges will order food by themselves, and walls will become screens. Some cities are going to ban petrol cars completely within ten years. One thing, however, probably won't change. "People will still need other people," says Professor Grey. "When machines do most of the work, the most valuable skill will be kindness."
?What will fridges do?|Order food|Cook dinner|Clean the kitchen
?What are some cities planning?|To ban petrol cars|To build more roads|To sell more screens
?What does Professor Grey think will be most valuable?|Being kind|Working with machines|Speaking many languages
=The plastic village|A small village in the mountains had a problem: if the wind blew, plastic bags flew everywhere. Then a teacher had an idea. "If you bring me fifty bags," she told her pupils, "I will give you a book." Within a month the streets were clean, and the school had sold the plastic to a factory. The teacher says the plan is simple. "Unless children see a reason, they will not act. If they see one, nobody can stop them."
?What did children get for fifty bags?|A book|Money|A day off
?What happened to the plastic?|A factory bought it.|It was burned.|It was put in the river.
?What does the teacher believe?|Children need a reason to act.|Children are lazy.|Parents should clean the streets.
=If I won a million|We asked three people what they would do if they won a million dollars. Aziz, a student, said he would travel round the world and never open a book again. Mrs Salimova, a cook, said she would buy the restaurant where she works and give everyone a holiday. The third person, an old shoemaker, thought for a long time. "If I had a million," he said at last, "I would worry about losing it. I wish I had better eyes. That is all."
?What would Mrs Salimova buy?|The place where she works|A house abroad|A new car
?What does the old man wish for?|Better eyesight|More money|A holiday
?Why wouldn't he enjoy the money?|He would worry about it.|He is too old to travel.|He doesn't like rich people.
=The photo that travelled|In 2019 a photo was taken by a schoolgirl on her father's old phone. It showed her grandfather sleeping next to a huge pumpkin. It was posted on a family page, but within two days it had been seen by three million people. The photo was used in newspapers, and even printed on T-shirts. The grandfather was invited to a television show. He was asked how it felt to be famous. "I was woken up for this?" he said.
?Who took the photo?|A schoolgirl|A journalist|The grandfather
?Where was it first posted?|On a family page|In a newspaper|On television
?How did the grandfather react to fame?|He was not impressed.|He was very excited.|He was afraid.
=The neighbour upstairs|For years I hated the man who lived above me. He was the person whose piano woke me at six every morning. Then, one winter, I slipped on the ice in the place where we leave our rubbish. The neighbour, who was seventy-two, carried my shopping up four floors. His flat was full of photographs. The piano, which was older than both of us, had belonged to his wife. He played it every morning at the time when she used to wake up. I have never complained again.
?Why did the writer dislike the neighbour?|He played music early.|He left rubbish outside.|He was rude.
?How did they become closer?|The neighbour helped after an accident.|They shared a piano.|They met at a party.
?Why does the man play at six?|In memory of his wife|To practise for a concert|To wake the neighbours
=Learning to do nothing|Nodira used to be proud of being busy. She ran a company, managed to learn two languages and never stopped checking her phone. Then her doctor suggested taking up a hobby with no purpose at all. She tried painting, but ended up planning to sell the pictures. She considered running, but began to count every step. Finally she agreed to sit by a river with a fishing rod. She hasn't caught anything yet, and she has stopped hoping to. "It's worth doing badly," she says.
?What did the doctor advise?|A hobby without a goal|A long holiday|Learning a language
?What went wrong with painting?|She turned it into business.|She was bad at it.|It was too expensive.
?How does Nodira feel about fishing now?|She enjoys it without results.|She wants to catch more.|She is bored.
=The letter in the wall|When workers were repairing an old house in Samarkand, they found a letter that someone had hidden in the wall. It had been written in 1941 by a young man who had just been called to the war. He had asked his mother not to sell his bicycle, because he would need it when he came back. The workers found his family. He had never returned. But his sister, now ninety-three, had kept the bicycle for over eighty years, although nobody had ever told her why.
?When was the letter written?|In 1941|Eighty years before the war|Last year
?What did the young man ask?|To keep his bicycle|To repair the house|To write to him
?What is surprising at the end?|The sister had kept the bicycle.|The young man came home.|The family had read the letter.
=What did she say?|My aunt has a special talent: every story grows in her mouth. Last week I told her that I had a small cold. She told my mother that I was seriously ill. My mother told my grandmother that I had been taken to hospital. That evening eleven relatives arrived with soup. My grandmother asked me where the doctors were. When I explained what I had really said, everybody looked at my aunt. She answered that she had only passed on the information.
?What was the writer's real problem?|A small cold|A serious illness|An accident
?Who came in the evening?|Eleven relatives|Two doctors|The grandmother alone
?What does the story show?|News changes as people repeat it.|Families never help each other.|Doctors are too busy.
=The missing painting|The painting must have disappeared between six and seven o'clock. It can't have been a visitor, because the museum had already closed. The cleaner might have seen something, but she says she was on another floor. The guard must have been asleep: his coffee was cold and his newspaper was on the floor. Then the detective noticed a small detail. The painting was very large, and the window was very small. "It can't have left the building," she said. An hour later they found it. The director had taken it to his office, since he liked it.
?Why can't a visitor have taken it?|The museum was closed.|The painting was too small.|The guard saw everyone.
?What made the detective think?|The size of the window|The cold coffee|The cleaner's story
?Who had the painting?|The director|The guard|The cleaner
=The wrong train|If Karl hadn't overslept on the fourth of March, his life would have been completely different. He ran to the station and jumped onto the wrong train. If he had looked at the sign, he would have arrived at a job interview in Berlin. Instead he found himself in a small town with no money and an empty phone. A bakery owner gave him coffee and a broom. That was twenty years ago. Karl now owns the bakery. "If I had caught the right train," he says, "I might have become a rich man. And a bored one."
?Why did Karl take the wrong train?|He was in a hurry.|He wanted to escape.|The sign was broken.
?What did the bakery owner give him first?|Coffee and some work|A ticket to Berlin|Money
?How does Karl feel about his mistake?|He is glad it happened.|He still regrets it.|He has forgotten it.
=A letter of complaint|Dear Sir or Madam, I am writing to complain about my stay at your hotel last weekend. Although I had booked a quiet room, I was given one above the restaurant. Despite my request, the staff refused to move me. Furthermore, breakfast finished at eight, whereas your website says ten. As a result, I was both tired and hungry during an important conference. I would therefore be grateful if you could refund half of the price. I look forward to your reply. Yours faithfully, R. Nazarov
?What was wrong with the room?|It was noisy.|It was dirty.|It was too small.
?What was the problem with breakfast?|It ended earlier than promised.|It was too expensive.|There was no choice.
?What does the guest want?|Some money back|Another free weekend|A new manager
=Lost property|"Could you tell me where the lost property office is?" "You've found it. What have you lost?" "A wooden leg." "I'm sorry, did you say a leg? You're not joking, are you?" "No, I'm not. I work in a theatre, and I left it on the number seven bus." "I see. Do you remember what colour it is?" "Brown, with a red boot." "We've got three wooden legs here. You wouldn't believe what people forget, would you?"
?Why does the man have a wooden leg?|He works in a theatre.|He had an accident.|He collects them.
?Where did he leave it?|On a bus|In a theatre|At a station
?What is surprising about the office?|It has several wooden legs.|It is closed.|It has never found anything.
=Growing apart, growing together|My parents broke up when I was eleven. For a while they couldn't get on with each other at all, and I was the one who had to pass messages on. Then my little brother fell ill, and everything else was put off. They took turns at the hospital, and somewhere between the night shifts they made up. They didn't get back together, but they turned into good friends. Now we all get together every Friday. My father brings up the same old jokes, and my mother still laughs at them.
?What was the writer's role after the separation?|Carrying messages|Looking after the brother|Earning money
?What brought the parents closer?|Their son's illness|A family holiday|A new house
?What is their relationship now?|They are friends.|They are married again.|They never speak.
=Should students work?|In my view, students who have a part-time job learn lessons that no lecture can give. Firstly, they discover the value of money, since it is much harder to waste something that you have earned yourself. Secondly, they meet people of different ages, which prepares them for real life. Critics point out that working students have less time to study. This is true to some extent. However, those who have less time often organise it better. On balance, I believe that ten hours of work a week does more good than harm.
?What is the writer's main opinion?|A small job is useful for students.|Students should never work.|Lectures are useless.
?What do critics say?|Working students study less.|Students earn too little.|Older people are difficult.
?How does the writer answer the critics?|Busy students plan better.|Studying is not important.|Jobs pay well.
=The invisible city|Had you asked me ten years ago who cleaned our streets, I would not have known. Were these people to stop work for a single week, however, the city would become impossible to live in. I spent a night with one team. They started at two. By dawn they had collected eleven tonnes of rubbish, and not one passer-by had said good morning. "If people had to do this job for one day," said Rano, who has three daughters at university, "they would look at us differently now."
?What point does the writer make?|We depend on people we ignore.|Cities should be smaller.|Rubbish is getting heavier.
?How did passers-by behave?|They didn't greet the workers.|They helped the team.|They complained about noise.
?What does Rano think would change people's attitude?|Doing the job themselves|Higher salaries|Cleaner streets
=The accidental discovery|Having left a dish of bacteria near an open window, Alexander Fleming went on holiday in the summer of 1928. Returning in September, he noticed something odd. A mould had grown in the dish, and the bacteria surrounding it had died. Many researchers would have thrown the dish away, annoyed by their own carelessness. Fleming, trained to look twice, kept it. Developed further by other scientists, the substance became penicillin, the medicine said to have saved more lives than any other. Chance, as Pasteur once remarked, favours only the prepared mind.
?What did Fleming notice?|The bacteria near the mould were dead.|The window was broken.|The dish had disappeared.
?What made Fleming different from others?|He paid attention to an accident.|He never took holidays.|He worked alone.
?What does the last sentence suggest?|Luck helps those who are ready.|Science depends only on luck.|Good scientists avoid mistakes.
=The potter of Rishton|Never has Rishton been so busy, and rarely has its future been so uncertain. What attracts tourists is the blue glaze, made from a mountain plant according to a recipe that is centuries old. It is not the colour, however, that worries master Alisher. It is time. Not only does the process take weeks, but it also demands years of training. "What young people want is a salary at the end of the month," he says. Only when his granddaughter sat down at the wheel did he begin to smile again.
?What worries the master most?|Few young people learn the craft.|Tourists have stopped coming.|The plant has disappeared.
?What is special about the glaze?|It is made from a plant.|It is imported.|It is very cheap.
?What gave him hope?|His granddaughter's interest|A rise in prices|A new machine
=One shirt, five countries|The shirt you are wearing has probably travelled further than you have. The cotton may have been grown in Uzbekistan, spun in Turkey, dyed in India and sewn in Bangladesh before being sold in a shop in Berlin. Each step makes economic sense, since every country does what it can do most cheaply. Yet the final price says little about the true cost. Rivers near dye factories have turned purple, and the person who sewed the buttons earned less than the cost of the paper bag. Globalisation has an impact on all of us; it simply doesn't have the same impact.
?Why is the work divided between countries?|It is cheaper.|It is faster.|The law requires it.
?What environmental problem is mentioned?|Polluted rivers|Dry fields|Dirty air
?What is the writer's conclusion?|The effects of globalisation are unequal.|Clothes should be more expensive.|Countries should stop trading.
=The day before the exam|It is ten in the evening, and tomorrow is the exam. Jamshid has been studying since morning. He has read forty pages, but he doesn't remember the first ten. His friend Malika finished at five. She had made a plan a month before, and today she only looked through her mistakes. Now she is sleeping. Jamshid calls her to ask a question, but nobody answers. By the time he closes his books, it will be three o'clock. He has put his alarm clock on the other side of the room. He hopes he will hear it.
?What is Jamshid's problem?|He left everything to the last day.|He has no books.|He is ill.
?What did Malika do today?|She reviewed her mistakes.|She read forty pages.|She helped Jamshid.
?Why is the alarm clock far away?|So that he has to get up|Because it is broken|Because it is too loud
=The great zoo debate|Should zoos be closed? Those in favour argue that no animal should be kept behind bars for our entertainment, however well it is treated. Whereas a wild elephant walks fifty kilometres a day, one in a zoo may walk five. Their opponents reply that if zoos had not existed, several species would already have been lost. The Arabian oryx, for instance, was saved by a handful of zoos. Despite their differences, both sides agree on one point: a bad zoo should be shut without delay. The real question, perhaps, is not whether zoos should exist, but what they are for.
?What is the first argument against zoos?|Animals should not be kept for fun.|Zoos cost too much.|Visitors are in danger.
?What does the oryx example show?|Zoos can save species.|Zoos harm animals.|Oryxes are dangerous.
?On what do both sides agree?|Bad zoos must be closed.|All zoos must be closed.|Elephants need more food.
=Can we trust our memory?|Most of us tend to treat memory as a kind of camera. The evidence, however, seems to point in another direction. In a number of studies, adults who were repeatedly asked about an invented childhood event, such as being lost in a shopping centre, gradually began to "remember" it, and some even added details. It would be wrong to conclude that all memories are false. What these findings appear to suggest is that each act of remembering is, to a certain extent, an act of creation. This may be uncomfortable for courts, where a confident witness is likely to be believed.
?What did some adults in the studies do?|Remembered something that never happened|Refused to answer|Forgot their childhood
?What does the writer avoid claiming?|That all memories are false|That memory can change|That studies exist
?Why does this matter in court?|Confident witnesses may be wrong.|Witnesses are often absent.|Judges have poor memories.
=The closure of a library|The council's decision to close the Mill Road library has led to widespread criticism. The explanation offered, a reduction in the number of visitors, is disputed by residents, who point to the cancellation of evening hours two years ago. Failure to consult the public has caused particular anger. A spokesperson has promised a full assessment of the impact, but its publication is not expected before the sale of the building. "An assessment after the event," commented one former librarian, "is not an assessment. It is an apology."
?What reason did the council give?|Fewer people came.|The building was unsafe.|The books were old.
?What do residents believe?|Shorter hours caused the problem.|Nobody reads any more.|The library was too expensive.
?What does the librarian mean?|The study will come too late.|The council has apologised.|The study is unnecessary.
=Two kinds of silence|There are two kinds of silence in conversation, and learners of a language tend to fear both. The former is empty: the speaker has nothing to say and would like to be rescued. The latter is full; it is the pause in which a good answer is being prepared. Native speakers use the second kind constantly, and do so without embarrassment. Learners, by contrast, rush to fill it, thereby losing the very seconds they need. Will a short pause lower your mark? Examiners think not. A thoughtful silence of two seconds is worth more than ten seconds of noise, albeit fluent noise.
?What is the second kind of silence?|Time used for thinking|A sign of fear|A lack of ideas
?What mistake do learners make?|They speak too soon.|They pause too long.|They copy native speakers.
?What is the writer's advice?|Accept short pauses.|Speak as fast as possible.|Avoid silence completely.
`;
var P = root.Plan, G = root.Gram, J = root.Jay, L = [], cur = null;
NEW.trim().split('\n').forEach(function (l) {
  var p; if (l[0] === '#') { p = l.slice(1).split('|'); cur = { lv: p[0], g: p[1], t: p[2], rule: '', jay: '', ex: [], words: [], st: 0, nw: true }; L.push(cur); return; }
  if (l[0] === '~') { cur.jay = l.slice(1); return; } if (!cur.rule) { cur.rule = l; return; }
  if (l[0] === '+') { cur.st = 1; l = l.slice(1); }
  p = l.split('|'); if (cur.st) { P.words.push({ id: P.words.length, en: p[0], uz: p[1], ex: p[2], day: 0, lv: cur.lv }); cur.words.push(P.words.length - 1); } else cur.ex.push({ q: p[0], a: p[1].split('/') });
});
var gi = G.length; L.forEach(function (x) { G.push({ rule: x.rule, ex: x.ex.map(function (e, i) { return { id: gi + '-' + i, q: e.q, a: e.a }; }) }); J.push(x.jay); x.gi = gi++; x.ex = G[x.gi].ex; });
var LV = { A2: [1, 2, 3, 6, 7, 15], B1: [4, 5, 8, 9, 10, 11, 12, 13], B2: [14, 16, 17, 18, 19, 20, 21, 26], C1: [22, 23, 24, 25, 27] }, T = TXT.trim().split('\n='), tx = T.map(function (b) { b = b.replace(/^=/, '').split('\n'); var h = b[0].split('|'); return { title: h[0], text: h.slice(1).join('|'), q: b.slice(1).map(function (q) { var p = q.slice(1).split('|'); return { q: p[0], o: p.slice(1), a: 0 }; }) }; });
var ORD = [1, 2, 3, 6, 7, 15, 4, 5, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27];
var A1 = L.filter(function (x) { return x.lv === 'A1'; }), NC = L.filter(function (x) { return x.lv === 'C1'; }), OUT = [];
A1.forEach(function (x, i) { x.tx = tx[i]; OUT.push(x); });
Object.keys(LV).forEach(function (k) { LV[k].forEach(function (n) { var d = P.days[n - 1]; OUT.push({ lv: k, g: d.g, t: d.t, rule: G[n - 1].rule, jay: J[n - 1], ex: G[n - 1].ex, gi: n - 1, words: d.words, tx: tx[16 + ORD.indexOf(n)] }); }); });
NC.forEach(function (x, i) { x.tx = tx[43 + i]; OUT.push(x); });
OUT.forEach(function (x, i) { x.i = i; x.id = 'c' + x.gi; });
root.Course = OUT;
})(typeof window !== 'undefined' ? window : globalThis);
