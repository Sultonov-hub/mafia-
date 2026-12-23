package uz.qmg.mediadownloader.search

import kotlinx.serialization.Serializable
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Quality

data class QueryPlan(
    val original: String,
    /** Manbalarga yuboriladigan inglizcha so'rov. */
    val terms: String,
    val kind: MediaKind? = null,
    val quality: Quality = Quality.ANY,
    /** Lug'atda topilmagan o'zbekcha so'zlar. */
    val unknown: List<String> = emptyList(),
)

/** Mavzuni telefonning o'zida tushunadi: media turi, sifat va o'zbekcha → inglizcha atamalar. */
object TopicUnderstanding {
    private val cyrillic = mapOf(
        'а' to "a", 'б' to "b", 'в' to "v", 'г' to "g", 'д' to "d", 'е' to "e", 'ё' to "yo", 'ж' to "j", 'з' to "z", 'и' to "i",
        'й' to "y", 'к' to "k", 'л' to "l", 'м' to "m", 'н' to "n", 'о' to "o", 'п' to "p", 'р' to "r", 'с' to "s", 'т' to "t",
        'у' to "u", 'ф' to "f", 'х' to "x", 'ц' to "s", 'ч' to "ch", 'ш' to "sh", 'ъ' to "'", 'ь' to "", 'э' to "e", 'ю' to "yu",
        'я' to "ya", 'ў' to "o'", 'қ' to "q", 'ғ' to "g'", 'ҳ' to "h",
    )

    fun normalize(text: String): String = text.lowercase()
        .replace(Regex("[ʻʼ‘’`´]"), "'")
        .map { cyrillic[it] ?: it.toString() }.joinToString("")
        .replace(Regex("[^\\p{L}\\p{N}'\\s-]"), " ")
        .replace(Regex("\\s+"), " ").trim()

    private val videoWords = setOf("video", "videolar", "videosi", "videolari", "rolik", "roliklar", "film", "kadr", "kadrlar")
    private val imageWords = setOf("rasm", "rasmlar", "rasmi", "rasmlari", "surat", "suratlar", "surati", "suratlari", "foto", "fotolar", "fotosurat", "oboy", "photo", "image")
    private val noise = setOf(
        "haqida", "haqidagi", "uchun", "va", "bilan", "menga", "kerak", "top", "topib", "ber", "bering", "qidir", "izla", "sifatli", "sifatda",
        "yuqori", "eng", "yaxshi", "bepul", "ochiq", "bir", "nechta", "bo'yicha", "yukla", "yuklab", "the", "of",
    )

    private val phrases: List<Pair<String, String>> = """
        amir temur=Amir Timur; sohibqiron=Amir Timur; mirzo ulug'bek=Ulugh Beg; ulug'bek=Ulugh Beg; alisher navoiy=Ali-Shir Nava'i; navoiy=Ali-Shir Nava'i
        zahiriddin muhammad bobur=Babur; bobur=Babur; ibn sino=Avicenna; abu ali ibn sino=Avicenna; al-xorazmiy=Al-Khwarizmi; xorazmiy=Al-Khwarizmi
        beruniy=Al-Biruni; al-beruniy=Al-Biruni; jaloliddin manguberdi=Jalal al-Din Mangburni; imom buxoriy=Imam Bukhari; chingizxon=Genghis Khan
        napoleon=Napoleon Bonaparte; iskandar zulqarnayn=Alexander the Great; eynshteyn=Albert Einstein; nyuton=Isaac Newton; nikola tesla=Nikola Tesla
        tarixiy shaxslar=historical figures portrait; tarixiy shaxs=historical figure portrait; tarixiy=historical; tarix=history; shaxs=portrait
        sun'iy intellekt=artificial intelligence; ai=artificial intelligence; texnologiya=technology; robot=robot; kompyuter=computer; noutbuk=laptop
        dasturlash=programming; dasturchi=programmer; telefon=smartphone; kosmos=space; koinot=universe; raketa=rocket; yulduz=star; sayyora=planet; oy=moon
        quyosh=sun; quyosh botishi=sunset; quyosh chiqishi=sunrise; yer=earth; ilm=science; fan=science; laboratoriya=laboratory
        avtomobil=car; avtomashina=car; mashina=car; sport mashina=sports car; poyga mashina=race car; poyga=racing; elektromobil=electric car
        mototsikl=motorcycle; velosiped=bicycle; samolyot=airplane; vertolyot=helicopter; poyezd=train; kema=ship; yo'l=road
        tabiat=nature landscape; tog'=mountain; o'rmon=forest; dengiz=sea; okean=ocean; daryo=river; ko'l=lake; sharshara=waterfall; cho'l=desert
        osmon=sky; bulut=cloud; yomg'ir=rain; qor=snow; qish=winter; bahor=spring season; yoz=summer; kuz=autumn; gul=flower; atirgul=rose; daraxt=tree; bog'=garden
        lola=tulip; chaqmoq=lightning; vulqon=volcano; tun=night; tong=dawn; kecha=night
        hayvon=animal; sher=lion; arslon=lion; yo'lbars=tiger; bo'ri=wolf; ot=horse; it=dog; mushuk=cat; qush=bird; burgut=eagle; fil=elephant; ayiq=bear
        baliq=fish; kapalak=butterfly; tuya=camel; qor qoploni=snow leopard; qoplon=leopard; ilon=snake; asalari=bee
        sport=sport; futbol=football soccer; futbolchi=football player; basketbol=basketball; tennis=tennis; boks=boxing; kurash=wrestling; suzish=swimming
        yugurish=running; shaxmat=chess; olimpiada=olympic games; stadion=stadium; voleybol=volleyball; gimnastika=gymnastics
        o'zbekiston=Uzbekistan; samarqand=Samarkand; registon=Registan Samarkand; buxoro=Bukhara; xiva=Khiva; toshkent=Tashkent; ipak yo'li=Silk Road
        farg'ona=Fergana; masjid=mosque; madrasa=madrasah; qal'a=fortress; saroy=palace; minora=minaret; ko'prik=bridge; shahar=city; qishloq=village
        bino=building; me'morchilik=architecture; uy=house; ko'cha=street; bozor=market; maktab=school; universitet=university; kitob=book; kutubxona=library
        odam=people; bola=child; bolalar=children; oila=family; qiz=girl; ayol=woman; erkak=man; o'qituvchi=teacher; shifokor=doctor; dehqon=farmer
        ovqat=food; taom=food dish; palov=pilaf plov; osh=pilaf plov; non=bread; choy=tea; qahva=coffee; meva=fruit; olma=apple; uzum=grapes; anor=pomegranate; tarvuz=watermelon
        musiqa=music; gitara=guitar; raqs=dance; san'at=art; rasm chizish=drawing; naqsh=ornament pattern; kulolchilik=pottery; bayram=holiday celebration; navro'z=Nowruz; to'y=wedding
        ish=work; ofis=office; pul=money; biznes=business; zavod=factory; qurilish=construction; mebel=furniture; suv=water; olov=fire; oltin=gold; paxta=cotton
        qora=black; oq=white; qizil=red; ko'k=blue; yashil=green; sariq=yellow; binafsha=purple; eski=old; zamonaviy=modern; katta=big; kichik=small; chiroyli=beautiful
    """.trimIndent().split(';', '\n').map { it.trim() }.filter { it.isNotEmpty() }
        .map { it.substringBefore('=') to it.substringAfter('=') }
        .sortedByDescending { it.first.split(' ').size }

    private val byLength = phrases.groupBy { it.first.split(' ').size }.mapValues { it.value.toMap() }
    private val longest = byLength.keys.max()

    private val suffixes = listOf(
        "larining", "laridan", "larida", "lariga", "larini", "larning", "lardan", "larda", "larga", "larni", "lari", "lar",
        "sining", "sidan", "sida", "siga", "sini", "ining", "ning", "dagi", "dan", "ida", "da", "iga", "ga", "ini", "ni", "si", "i", "im",
    )

    private fun lookup(words: List<String>): String? {
        val table = byLength[words.size] ?: return null
        table[words.joinToString(" ")]?.let { return it }
        val last = words.last()
        for (suffix in suffixes) {
            if (last.length - suffix.length < 2 || !last.endsWith(suffix)) continue
            val stem = last.removeSuffix(suffix)
            table[(words.dropLast(1) + stem).joinToString(" ")]?.let { return it }
        }
        return null
    }

    fun understand(text: String): QueryPlan {
        var rest = normalize(text)
        val quality = when {
            Regex("\\b(4k|uhd|ultra hd)\\b").containsMatchIn(rest) -> Quality.UHD
            Regex("\\b(full ?hd|fhd|1080p?)\\b").containsMatchIn(rest) -> Quality.FULL_HD
            Regex("\\b(hd|720p?)\\b").containsMatchIn(rest) -> Quality.HD
            else -> Quality.ANY
        }
        rest = rest.replace(Regex("\\b(4k|ultra hd|uhd|full ?hd|fhd|1080p?|hd|720p?)(da|li)?\\b"), " ")
        var words = rest.split(' ').filter { it.isNotBlank() }
        val wantsVideo = words.any { it in videoWords }
        val wantsImage = words.any { it in imageWords }
        val kind = if (wantsVideo == wantsImage) null else if (wantsVideo) MediaKind.VIDEO else MediaKind.IMAGE
        words = words.filterNot { it in videoWords || it in imageWords || it in noise }

        val terms = mutableListOf<String>()
        val unknown = mutableListOf<String>()
        var i = 0
        while (i < words.size) {
            val size = (minOf(longest, words.size - i) downTo 1).firstOrNull { lookup(words.subList(i, i + it)) != null }
            if (size == null) {
                terms += words[i]
                unknown += words[i]
                i++
            } else {
                terms += lookup(words.subList(i, i + size))!!
                i += size
            }
        }
        return QueryPlan(text.trim(), terms.distinct().joinToString(" ").ifEmpty { normalize(text) }, kind, quality, unknown)
    }

    /** Vikipediya topgan maqola haqiqatan so'ralgan mavzumi? */
    fun titleMatches(query: String, title: String): Boolean {
        val titleWords = normalize(title).split(' ')
        val wanted = normalize(query).split(' ').filter { it.length >= 3 && it !in noise }
        return wanted.isNotEmpty() && wanted.all { w -> titleWords.any { it.startsWith(w) || (it.length >= 4 && w.startsWith(it)) } }
    }
}

@Serializable
data class AiPlan(val query: String = "", val kind: String = "any")
