package uz.qmgempire.esimda.scan

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.label.ImageLabeling
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import uz.qmgempire.esimda.core.Similarity
import uz.qmgempire.esimda.core.Status
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.data.EsimdaDao
import uz.qmgempire.esimda.data.Found

data class AiState(val session: Long, val done: Int, val total: Int, val running: Boolean, val damaged: Int = 0, val error: String? = null)

/**
 * Rasm mazmunini telefonning o'zida ishlaydigan neyron model (ML Kit) aniqlaydi. Internet ruxsati
 * ilovada yo'q, ya'ni rasm hech qayerga yuborilmaydi. O'xshashlik esa dHash bilan hisoblanadi.
 */
class AiEngine(private val dao: EsimdaDao, private val opener: Opener, private val scope: CoroutineScope) {
    val state = MutableStateFlow<AiState?>(null)
    private var job: Job? = null

    fun stop() { job?.cancel() }

    fun start(session: Long, limit: Int = 3000) {
        if (job?.isActive == true) return
        state.value = AiState(session, 0, 0, true)
        job = scope.launch(Dispatchers.IO) {
            var damaged = 0
            val list = dao.unlabeled(session, limit)
            val result = runCatching {
                ImageLabeling.getClient(ImageLabelerOptions.Builder().setConfidenceThreshold(0.55f).build()).use { labeler ->
                    list.forEachIndexed { i, f ->
                        if (!isActive) return@use
                        state.value = AiState(session, i, list.size, true, damaged)
                        val bmp = runCatching { decode(f) }.getOrNull()
                        if (bmp == null) {
                            damaged++
                            dao.setAnalysis(f.id, OTHER, null)
                            if (f.status != Status.UNKNOWN) dao.setVerdict(f.id, if (f.status == Status.CACHE) Status.CACHE else Status.PARTIAL, 10, t("Rasmni ochib bo‘lmadi: ma’lumoti buzilgan yoki telefon bu formatni ochmaydi."))
                        } else {
                            val labels = Tasks.await(labeler.process(InputImage.fromBitmap(bmp, 0))).map { it.text to it.confidence }
                            dao.setAnalysis(f.id, group(labels), hash(bmp))
                            bmp.recycle()
                        }
                    }
                }
            }
            val e = result.exceptionOrNull()?.takeIf { it !is kotlinx.coroutines.CancellationException }
            state.value = AiState(session, if (e == null && isActive) list.size else state.value?.done ?: 0, list.size, false, damaged, e?.message)
        }
    }

    private fun decode(f: Found): Bitmap? {
        val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        opener.stream(f).use { BitmapFactory.decodeStream(it, null, o) }
        if (o.outWidth <= 0) return null
        o.inJustDecodeBounds = false
        o.inSampleSize = 1
        while (minOf(o.outWidth, o.outHeight) / (o.inSampleSize * 2) >= 300) o.inSampleSize *= 2
        return opener.stream(f).use { BitmapFactory.decodeStream(it, null, o) }?.let { b -> if (b.config == Bitmap.Config.ARGB_8888) b else b.copy(Bitmap.Config.ARGB_8888, false) }
    }

    private fun hash(b: Bitmap): Long {
        // Avval 36x32 ga, keyin 9x8 ga: bir qadamda kichraytirish tasodifiy piksellarni oladi
        val s = Bitmap.createScaledBitmap(Bitmap.createScaledBitmap(b, 72, 64, true), 36, 32, true)
        val g = IntArray(72)
        for (y in 0 until 8) for (x in 0 until 9) {
            var sum = 0
            for (dy in 0 until 4) for (dx in 0 until 4) s.getPixel(x * 4 + dx, y * 4 + dy).let { sum += ((it shr 16 and 255) * 3 + (it shr 8 and 255) * 6 + (it and 255)) }
            g[y * 9 + x] = sum
        }
        return Similarity.dHash(g)
    }

    companion object {
        const val OTHER = "Boshqa"
        private val groups = linkedMapOf(
            "Hujjat va matn" to setOf("Paper", "Receipt", "Document", "Newspaper", "Menu", "Handwriting", "Whiteboard", "Font", "Poster", "Presentation"),
            "Odamlar" to setOf("Person", "People", "Selfie", "Smile", "Beard", "Baby", "Child", "Crowd", "Skin", "Eyelash", "Hair", "Hand", "Laugh", "Team", "Moustache", "Standing", "Sitting", "Ear", "Muscle", "Mouth", "Lipstick", "Nail", "Dude", "Bangs", "Model", "Community", "Superman", "Santa claus"),
            "Hayvonlar" to setOf("Cat", "Dog", "Bird", "Horse", "Cattle", "Pet", "Duck", "Butterfly", "Bear", "Fish", "Pomacentridae", "Herd", "Turtle", "Penguin", "Shetland sheepdog", "Himalayan", "Insect", "Aquarium", "Bull", "Dinosaur", "Nest", "Crocodile"),
            "Taom" to setOf("Food", "Fruit", "Vegetable", "Cake", "Bread", "Cheeseburger", "Fast food", "Lunch", "Cuisine", "Supper", "Pizza", "Pho", "Bento", "Coffee", "Juice", "Cola", "Pie", "Couscous", "Alcohol", "Wine", "Gelato", "Cup", "Tableware", "Cutlery"),
            "Transport" to setOf("Car", "Vehicle", "Bus", "Airplane", "Boat", "Motorcycle", "Bicycle", "Van", "Tire", "Bumper", "Wheel", "Tractor", "Aircraft", "Airliner", "Helicopter", "Train", "Van", "Cruise ship", "Rickshaw", "Sled", "Speedboat", "Windshield", "Road"),
            "Tadbir va bayram" to setOf("Event", "Bride", "Party", "Balloon", "Fireworks", "Wedding", "Graduation", "Christmas", "Concert", "Carnival", "Parade", "Prom", "Circus", "Stage", "Musical instrument", "Musical", "Ball", "Dance", "Gown"),
            "Shahar va binolar" to setOf("Building", "Skyscraper", "Bridge", "Skyline", "City", "Tower", "Church", "Infrastructure", "Stairs", "Factory", "Stadium", "Cathedral", "Castle", "Monument", "Arch", "Neon", "Ruins", "Roof", "Pier", "Lighthouse", "House"),
            "Tabiat" to setOf("Sky", "Mountain", "Beach", "Flower", "Plant", "Forest", "Garden", "Lake", "River", "Waterfall", "Sunset", "Field", "Jungle", "Petal", "Twig", "Leaf", "Tree", "Desert", "Canyon", "Rock", "Snow", "Ice", "Iceberg", "Park", "Prairie", "Marsh", "Star", "Cliff", "Cave", "Branch", "Grass", "Rainbow", "Hill"),
            "Uy va buyumlar" to setOf("Room", "Furniture", "Couch", "Chair", "Desk", "Bed", "Bathroom", "Kitchen", "Curtain", "Lampshade", "Cushion", "Carpet", "Toy", "Computer", "Mobile phone", "Television", "Shelf", "Bag", "Shoe", "Sneakers", "Jacket", "Clock", "Bookcase", "Cabinetry", "Sink", "Wall", "Window", "Doll", "Umbrella", "Jewellery", "Glasses", "Sunglasses", "Watch", "Pattern", "Metal", "Textile"),
        )

        /** Modelning inglizcha yorliqlari orasidan eng ishonchli o'zbekcha guruhni tanlaydi. */
        fun group(labels: List<Pair<String, Float>>): String {
            val score = HashMap<String, Float>()
            labels.forEach { (l, c) -> groups.forEach { (g, set) -> if (l in set) score.merge(g, c, Float::plus) } }
            return score.maxByOrNull { it.value }?.key ?: OTHER
        }
    }
}
