package uz.qmg.mediadownloader

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performImeAction
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.room.Room
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.rule.GrantPermissionRule
import java.io.File
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeFalse
import org.junit.Before
import org.junit.FixMethodOrder
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.junit.runners.MethodSorters
import uz.qmg.mediadownloader.data.AppDatabase
import uz.qmg.mediadownloader.data.DownloadRow
import uz.qmg.mediadownloader.data.FolderRow
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Quality
import uz.qmg.mediadownloader.data.Status
import uz.qmg.mediadownloader.resolve.Resolved
import uz.qmg.mediadownloader.search.SourceState
import uz.qmg.mediadownloader.security.FileInspector
import uz.qmg.mediadownloader.security.SecretId
import uz.qmg.mediadownloader.security.SecretStore

private val context: Context get() = InstrumentationRegistry.getInstrumentation().targetContext
private val permissions: Array<String> = when {
    Build.VERSION.SDK_INT <= 28 -> arrayOf(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)
    Build.VERSION.SDK_INT >= 33 -> arrayOf(android.Manifest.permission.POST_NOTIFICATIONS)
    else -> emptyArray()
}

/** Haqiqiy Android tizimida: Keystore, Room, MediaStore. */
@RunWith(AndroidJUnit4::class)
class ModuleTest {
    @get:Rule val grant: GrantPermissionRule = GrantPermissionRule.grant(*permissions)

    @Test fun kalitlarShifrlanadi() {
        val store = SecretStore(context)
        store.put(SecretId.X, " maxfiy-kalit-123 ")
        assertEquals("maxfiy-kalit-123", SecretStore(context).get(SecretId.X))
        val raw = context.getSharedPreferences("secrets", Context.MODE_PRIVATE).getString("X", "")!!
        assertFalse(raw.contains("maxfiy"))
        assertFalse(String(android.util.Base64.decode(raw, 0), Charsets.ISO_8859_1).contains("maxfiy"))
        store.put(SecretId.X, null)
        assertNull(store.get(SecretId.X))
    }

    @Test fun bazaIshlaydi() = runBlocking {
        val db = Room.inMemoryDatabaseBuilder(context, AppDatabase::class.java).build()
        val dao = db.downloads()
        val id = dao.insert(DownloadRow(url = "u", title = "t", kind = MediaKind.IMAGE, createdAt = 1))
        assertEquals(1, dao.observeLiveCount().first())
        dao.complete(id, 9, "image/png", MediaKind.IMAGE, "t.png", "content://x", "sha", 5)
        assertEquals(Status.COMPLETED, dao.byUrl("u")!!.status)
        dao.addFolder(FolderRow("B")); dao.addFolder(FolderRow("A")); dao.addFolder(FolderRow("A"))
        assertEquals(listOf("A", "B"), dao.observeFolders().first())
        dao.delete(id)
        assertTrue(dao.observeAll().first().isEmpty())
        db.close()
    }

    @Test fun galereyagaSaqlash() = runBlocking {
        val gallery = (context.applicationContext as App).graph.gallery
        val file = File(context.cacheDir, "t.png")
        Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.MAGENTA) }.let { b -> file.outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) } }
        val uri = gallery.publish(file, "sinov-${System.nanoTime()}.png", FileInspector.detect(file)!!, "Sinov papka")
        assertTrue(gallery.exists(uri))
        assertEquals(file.length(), context.contentResolver.openInputStream(Uri.parse(uri))!!.use { it.readBytes().size.toLong() })
        assertTrue(gallery.move(uri, MediaKind.IMAGE, "Boshqa"))
        if (Build.VERSION.SDK_INT >= 29) context.contentResolver.query(Uri.parse(uri), arrayOf(MediaStore.MediaColumns.RELATIVE_PATH), null, null, null)!!.use {
            it.moveToFirst()
            assertEquals("Pictures/QMG/Boshqa/", it.getString(0))
        }
        assertTrue(gallery.delete(uri))
        assertFalse(gallery.exists(uri))
    }
}

/** Haqiqiy internet va haqiqiy manbalar bilan. */
@RunWith(AndroidJUnit4::class)
class LiveTest {
    @get:Rule val grant: GrantPermissionRule = GrantPermissionRule.grant(*permissions)
    private val graph get() = (context.applicationContext as App).graph

    @Test fun commonsVaOpenverseQidiruvi() = runBlocking {
        val images = graph.search.search("Registan Samarkand", MediaKind.IMAGE, Quality.ANY, 1)
        println("QMG live images ${images.sources}")
        assertTrue(images.sources.toString(), images.items.any { it.source == "Openverse" })
        val busy = (images.sources["Wikimedia Commons"] as? SourceState.Failed)?.reason?.contains("band") == true
        assumeFalse("Wikimedia hozir band", busy) // sinov serverining umumiy IP manzili cheklanganda
        val light = images.items.first { it.source == "Wikimedia Commons" && it.variants.size == 3 }
        val probe = graph.resolver.resolve(light.variants.last().url)
        println("QMG live light ${light.variants.last().url} $probe")
        assertTrue(probe is Resolved.Ready)
        val videos = graph.search.search("mountain", MediaKind.VIDEO, Quality.FULL_HD, 1)
        println("QMG live videos ${videos.sources} ${videos.items.firstOrNull()?.variants}")
        assumeFalse((videos.sources["Wikimedia Commons"] as? SourceState.Failed)?.reason?.contains("band") == true)
        assertTrue(videos.items.isNotEmpty() && videos.items.all { it.bestEdge >= 1920 })
    }

    @Test fun vikipediyaTarjimasi() = runBlocking {
        val plan = graph.search.understand("Jaloliddin Rumiy")
        println("QMG live wiki ${plan.terms}")
        assertTrue(plan.terms, plan.terms.contains("Rumi", ignoreCase = true))
    }

    @Test fun platformaHavolalari() = runBlocking {
        for (link in listOf(
            "https://commons.wikimedia.org/wiki/File:Example.jpg", "https://upload.wikimedia.org/wikipedia/commons/a/a9/Example.jpg",
            "https://archive.org/details/BigBuckBunny_124", "https://t.me/telegram/200", "https://www.youtube.com/watch?v=jNQXAC9IVRw",
            "https://www.tiktok.com/@scout2015/video/6718335390845095173", "https://vimeo.com/76979871", "https://www.instagram.com/p/abc/",
        )) {
            val result = runCatching { graph.resolver.resolve(link) }
            println("QMG live link $link -> ${result.getOrElse { it.toString() }.toString().take(500)}")
            if ("wikimedia" in link || "archive.org" in link) assertTrue("$link: $result", result.getOrNull() is Resolved.Ready)
            if (listOf("youtube", "tiktok", "vimeo", "instagram").any { it in link }) assertTrue("$link: $result", result.getOrNull() is Resolved.Info)
        }
    }

    @Test fun haqiqiyYuklashPauzaBilan() = runBlocking {
        // Ommaviy mulk: 100+ MB bo'lmagan, lekin pauzaga yetadigan ochiq video
        val ready = graph.resolver.resolve("https://archive.org/details/BigBuckBunny_124") as Resolved.Ready
        val item = ready.items.first()
        val variant = item.variants.filter { it.sizeBytes > 5_000_000 }.minBy { it.sizeBytes }
        println("QMG live download ${variant.url} ${variant.sizeBytes}")
        graph.enqueue(item, variant, "Sinov", force = true)
        val id = graph.dao.byUrl(variant.url)!!.id
        withTimeout(90_000) { graph.engine.progress.first { (it[id]?.done ?: 0) > 300_000 } }
        graph.engine.pause(id)
        val paused = graph.dao.get(id)!!
        println("QMG live paused ${paused.status} ${paused.downloadedBytes}/${paused.totalBytes}")
        assertEquals(Status.PAUSED, paused.status)
        assertTrue(paused.downloadedBytes > 0)
        graph.resume(id)
        val done = withTimeout(300_000) { graph.dao.observeAll().first { all -> all.first { it.id == id }.status in setOf(Status.COMPLETED, Status.FAILED) } }.first { it.id == id }
        assertEquals(done.error, Status.COMPLETED, done.status)
        assertEquals(variant.sizeBytes, done.totalBytes)
        assertEquals(MediaKind.VIDEO, done.kind)
        assertTrue(graph.gallery.exists(done.contentUri!!))
    }
}

/** Foydalanuvchi yo'li boshidan oxirigacha, skrinshotlar bilan. */
@OptIn(ExperimentalTestApi::class)
@RunWith(AndroidJUnit4::class)
@FixMethodOrder(MethodSorters.NAME_ASCENDING)
class UiTest {
    @get:Rule(order = 0) val grant: GrantPermissionRule = GrantPermissionRule.grant(*permissions)
    @get:Rule(order = 1) val ui = createAndroidComposeRule<MainActivity>()

    @Before fun ready() { ui.waitForIdle() }

    private fun shot(name: String) {
        ui.waitForIdle()
        Thread.sleep(1500)
        val dir = File(context.filesDir, "shots").apply { mkdirs() }
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { b -> File(dir, "$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) } }
    }

    private fun tab(name: String) = ui.onNodeWithTag("tab_$name", useUnmergedTree = true).performClick()

    @Test fun a_havolaOrqaliYuklash() {
        shot("1_home")
        tab("LINK")
        shot("2_link")
        ui.onNodeWithTag("link_field").performTextInput("https://commons.wikimedia.org/wiki/File:Example.jpg")
        ui.onNodeWithTag("check").performClick()
        ui.waitUntilAtLeastOneExists(hasTestTag("download"), 60_000)
        shot("3_link_ready")
        ui.onNodeWithTag("download").performScrollTo().performClick()
        tab("DOWNLOADS")
        ui.waitUntilAtLeastOneExists(hasTestTag("file"), 60_000)
        shot("4_downloads")
    }

    @Test fun b_yopiqPlatforma() {
        tab("LINK")
        ui.onNodeWithTag("link_field").performTextInput("https://www.youtube.com/watch?v=jNQXAC9IVRw")
        ui.onNodeWithTag("link_field").performImeAction()
        ui.waitUntilAtLeastOneExists(hasText("YouTube: yuklab bo‘lmaydi"), 60_000)
        shot("5_blocked")
    }

    @Test fun c_qidiruv() {
        tab("SEARCH")
        ui.onNodeWithTag("search_field").performTextInput("Samarqand rasmlari")
        ui.onNodeWithTag("search_field").performImeAction()
        ui.waitUntilAtLeastOneExists(hasTestTag("result"), 60_000)
        Thread.sleep(6000)
        shot("6_search")
        ui.onAllNodesWithTag("result")[0].performClick()
        ui.waitUntilAtLeastOneExists(hasTestTag("download"), 20_000)
        Thread.sleep(3000)
        shot("7_detail")
        assertNotNull(ui.onNodeWithText("Sifat va format"))
    }

    @Test fun e_yuklashJarayoni() {
        val graph = (context.applicationContext as App).graph
        runBlocking {
            val item = (graph.resolver.resolve("https://archive.org/details/BigBuckBunny_124") as Resolved.Ready).items.first()
            graph.enqueue(item, item.variants.maxBy { it.sizeBytes }, force = true)
        }
        tab("DOWNLOADS")
        ui.waitUntilAtLeastOneExists(hasTestTag("active"), 20_000)
        // Foiz ekranda haqiqatan ko'rinishi va o'sishi shart
        ui.waitUntil(60_000) {
            ui.onAllNodes(hasText("%", substring = true)).fetchSemanticsNodes().any { n ->
                (n.config[SemanticsProperties.Text].first().text.removeSuffix("%").toIntOrNull() ?: 0) >= 5
            }
        }
        val dir = File(context.filesDir, "shots").apply { mkdirs() }
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { b -> File(dir, "9_active.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) } }
        ui.onNodeWithContentDescription("To‘xtatib turish").performClick()
        ui.waitUntilAtLeastOneExists(hasContentDescription("Davom ettirish"), 20_000)
        ui.onNodeWithContentDescription("Bekor qilish").performClick()
        ui.waitUntilDoesNotExist(hasTestTag("active"), 20_000)
    }

    @Test fun d_sozlamalar() {
        tab("SETTINGS")
        ui.onNodeWithText("API kalitlar").assertExists()
        shot("8_settings")
    }
}
