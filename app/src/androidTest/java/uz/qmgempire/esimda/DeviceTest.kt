package uz.qmgempire.esimda

import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.ParcelFileDescriptor
import android.provider.CallLog
import android.provider.ContactsContract
import android.provider.MediaStore
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import java.util.zip.GZIPInputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.Assert.*
import org.junit.Before
import org.junit.FixMethodOrder
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.junit.runners.MethodSorters
import uz.qmgempire.esimda.core.*
import uz.qmgempire.esimda.data.Found
import uz.qmgempire.esimda.data.Mode
import uz.qmgempire.esimda.data.Scheme
import uz.qmgempire.esimda.scan.ScanRequest

private val ctx: Context get() = InstrumentationRegistry.getInstrumentation().targetContext
private val g get() = (ctx.applicationContext as App).graph
private val sd: File = Environment.getExternalStorageDirectory()
private fun seed(name: String) = File(sd, "Download/esimda-seed/$name").readBytes()
private fun shell(cmd: String) = ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(cmd)).bufferedReader().readText()

private fun scan(r: ScanRequest): List<Found> = runBlocking {
    g.jobs.startScan(r)
    val s = withTimeout(180_000) { g.jobs.scan.first { it != null && it.session > 0 && !it.running } }!!
    assertNull(s.error)
    g.dao.query(uz.qmgempire.esimda.ui.Filter(s.session, existing = true, limit = 100000).query()).first()
}

/** Haqiqiy Android tizimida: skript oldindan joylagan fayllar topilishi va baytma-bayt tiklanishi kerak. */
@RunWith(AndroidJUnit4::class)
@FixMethodOrder(MethodSorters.NAME_ASCENDING)
class ModuleTest {
    @Test fun a_tezkorSkanerVaTiklash() {
        val files = listOf("DCIM/Camera/oddiy.jpg", "DCIM/Camera/nusxa.jpg", "DCIM/Camera/savatga.jpg", "Pictures/Telegram/tg_rasm.jpg", "Movies/video.mp4", "Music/ovoz.mp3", "Download/hujjat.pdf").map { File(sd, it).path }
        val left = java.util.concurrent.CountDownLatch(files.size)
        android.media.MediaScannerConnection.scanFile(ctx, files.toTypedArray(), null) { _, _ -> left.countDown() }
        assertTrue(left.await(30, java.util.concurrent.TimeUnit.SECONDS))
        if (Build.VERSION.SDK_INT >= 30) {
            val id = ctx.contentResolver.query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, arrayOf("_id"), "_display_name = 'savatga.jpg'", null, null)!!.use { assertTrue("savatga.jpg indekslanmagan", it.moveToFirst()); it.getLong(0) }
            ctx.contentResolver.update(ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id), ContentValues().apply { put("is_trashed", 1) }, null, null)
        }
        val all = scan(ScanRequest(Mode.QUICK))
        println("ESIMDA quick ${all.size}: " + all.joinToString { "${it.name}/${it.origin}/${it.status}/${it.confidence}" })
        fun one(n: String) = all.filter { n in it.path || n in it.name }.also { assertEquals("$n: $it", 1, it.size) }.single()
        one("oddiy.jpg").let { assertEquals(Origin.GALLERY, it.origin); assertFalse(it.recoverable) }
        one("1700000001").let { assertEquals(Origin.RECYCLE, it.origin); assertEquals(Status.ORIGINAL, it.status); assertEquals(FileType.JPEG, it.type) }
        one("99999999.jpg").let { assertEquals(Status.CACHE, it.status); assertTrue(it.recoverable) }
        one("kesik.jpg").let { assertEquals(Status.PARTIAL, it.status) }
        one("tg_rasm.jpg").let { assertEquals("Telegram", it.app) }
        if (Build.VERSION.SDK_INT >= 30) one("savatga").let { assertEquals(Origin.TRASH, it.origin); assertEquals("savatga.jpg", it.name) }

        one("VID_20251105").let { assertEquals(Origin.RECYCLE, it.origin); assertEquals("Kamera", it.app); assertEquals("2024-11-05", java.time.Instant.ofEpochMilli(it.date).toString().take(10)) }
        val cut = java.time.Instant.parse("2025-06-01T00:00:00Z").toEpochMilli()
        runBlocking {
            assertEquals(1, g.dao.query(uz.qmgempire.esimda.ui.Filter(all.first().sessionId, app = "Kamera", before = cut).query()).first().size)
            assertTrue(g.dao.query(uz.qmgempire.esimda.ui.Filter(all.first().sessionId, app = "Kamera", since = cut, existing = true).query()).first().any { it.name == "oddiy.jpg" })
        }

        val pick = all.filter { it.recoverable && it.status != Status.UNKNOWN }
        val batch = g.jobs.startRecover(pick.map { it.id }, null)
        val rows = runBlocking { withTimeout(120_000) { g.jobs.recover.first { it?.batch == batch && !it.running } }; g.dao.batch(batch).first() }
        println("ESIMDA recovered " + rows.joinToString { "${it.name}:${it.uri}:${it.error}" })
        assertEquals(pick.size, rows.size)
        assertTrue(rows.all { it.uri != null })
        val back = rows.first { it.name.startsWith("1700000001") }
        assertArrayEquals(seed("foto3.jpg"), ctx.contentResolver.openInputStream(Uri.parse(back.uri))!!.use { it.readBytes() })
        if (Build.VERSION.SDK_INT >= 30) assertArrayEquals(seed("foto2.jpg"), ctx.contentResolver.openInputStream(Uri.parse(rows.first { it.name == "savatga.jpg" }.uri))!!.use { it.readBytes() })
        // Manba o'zgarmagan bo'lishi shart
        assertArrayEquals(seed("foto3.jpg"), File(sd, "Android/.Trash/com.sec.android.gallery3d/1700000001").readBytes())
    }

    @Test fun b_chuqurSkaner() {
        val all = scan(ScanRequest(Mode.DEEP))
        println("ESIMDA deep ${all.size}: " + all.filter { it.recoverable }.joinToString { "${it.name}/${it.origin}/${it.status}" })
        val boxed = all.filter { it.region }
        assertEquals(boxed.toString(), 2, boxed.size)
        assertTrue(boxed.all { it.status == Status.CACHE })
        assertArrayEquals(seed("foto1.jpg"), g.opener.stream(boxed.minBy { it.offset }).use { it.readBytes() })
        val hidden = all.single { "kengaytmasiz" in it.path }
        assertEquals(FileType.PNG, hidden.type)
        val dup = runBlocking { g.dao.duplicates(all.first().sessionId) }
        assertTrue(dup.any { it.name == "oddiy.jpg" } && dup.any { it.name == "nusxa.jpg" })
        // Ro'yxat so'rovlari haqiqiy SQLite'da
        runBlocking {
            assertTrue(g.dao.query(uz.qmgempire.esimda.ui.Filter(all.first().sessionId, text = "bugun telegram rasmlar", existing = true).query()).first().any { it.name == "tg_rasm.jpg" })
            assertTrue(g.dao.query(uz.qmgempire.esimda.ui.Filter(all.first().sessionId, duplicates = true).query()).first().size >= 2)
            assertTrue(g.dao.query(uz.qmgempire.esimda.ui.Filter(all.first().sessionId, text = "buzilgan").query()).first().any { "kesik" in it.path })
        }
    }

    @Test fun c_diskObrazidanTiklash() {
        val img = File(sd, "Download/card.img")
        GZIPInputStream(File(sd, "Download/esimda-seed/card.img.gz").inputStream()).use { i -> img.outputStream().use(i::copyTo) }
        val all = scan(ScanRequest(Mode.IMPORT, uri = Uri.fromFile(img).toString(), name = "card.img"))
        println("ESIMDA disk " + all.joinToString { "${it.name}@${it.offset}/${it.size}/${it.status}" })
        assertEquals(7, all.size)
        assertTrue(all.all { it.origin == Origin.DISK })
        assertTrue(all.any { f -> g.opener.stream(f).use { it.readBytes() }.contentEquals(seed("foto1.jpg")) })
        img.delete()
    }

    @Test fun d_telegramImporti() {
        val zip = File(sd, "Download/tg.zip")
        ZipOutputStream(zip.outputStream()).use { z ->
            z.putNextEntry(ZipEntry("DataExport/result.json")); z.write("""{"chats":{"list":[{"name":"Dilnoza","type":"personal_chat","id":1,"messages":[{"id":1,"type":"message","date_unixtime":"1704171660","from":"Dilnoza","text":"Assalomu alaykum! Rasmlarni yubordim"},{"id":2,"type":"message","date_unixtime":"1704171670","from":"Dilnoza","photo":"photos/a.jpg","text":"Mana"}]}]}}""".toByteArray()); z.closeEntry()
            z.putNextEntry(ZipEntry("DataExport/photos/a.jpg")); z.write(seed("foto2.jpg")); z.closeEntry()
        }
        repeat(2) { // qayta import nusxa ko'paytirmaydi
            val r = runBlocking { g.importer.social(Uri.fromFile(zip), false, Platform.TELEGRAM) }
            assertEquals(listOf(1, 2, 1), listOf(r.chats, r.messages, r.mediaFiles))
        }
        runBlocking {
            withTimeout(60_000) { g.jobs.scan.first { it != null && it.session > 0 && !it.running } }
            val c = g.dao.chats(Platform.TELEGRAM).first().single()
            assertEquals(2, c.count)
            val m = g.dao.messages(c.id, "", 10).first().first { it.media.isNotEmpty() }
            assertEquals(Scheme.ZIP, m.scheme)
            assertArrayEquals(seed("foto2.jpg"), g.opener.stream(m.scheme!!, m.path, m.entry).use { it.readBytes() })
        }
        assertTrue(runCatching { runBlocking { g.importer.social(Uri.fromFile(zip), false, Platform.WHATSAPP) } }.exceptionOrNull()!!.message!!.contains("Telegram"))
    }

    @Test fun e_yozuvlarArxivi() = runBlocking {
        val repo = g.records
        val who = Rec(RecKind.CONTACT, "Sinov Kontakt", "+998901112233", "sinov@example.com")
        assertEquals(1, repo.restore(listOf(who)))
        assertTrue(repo.current(RecKind.CONTACT).any { it.key == who.key && it.text == who.text })
        repo.snapshot(RecKind.CONTACT)
        assertFalse(File(ctx.noBackupFilesDir, "arxiv-CONTACT.bin").readBytes().toString(Charsets.ISO_8859_1).contains("Sinov"))
        ctx.contentResolver.delete(ContactsContract.RawContacts.CONTENT_URI, "display_name = 'Sinov Kontakt'", null)
        val v = repo.load(RecKind.CONTACT)
        println("ESIMDA contacts missing=${v.missing} synced=${v.synced}")
        assertTrue((v.missing + v.synced).any { it.key == who.key })
        assertEquals(1, repo.restore(listOf(who)))
        assertTrue(repo.load(RecKind.CONTACT).missing.none { it.key == who.key })

        val call = Rec(RecKind.CALL, "", "+998935554433", "", 1_700_000_000_000, 2, 65)
        assertEquals(1, repo.restore(listOf(call)))
        repo.snapshot(RecKind.CALL)
        ctx.contentResolver.delete(CallLog.Calls.CONTENT_URI, "number = '+998935554433'", null)
        assertEquals(listOf(call.key), repo.load(RecKind.CALL).missing.map { it.key })
        assertEquals(1, repo.restore(listOf(call)))

        val sms = repo.current(RecKind.SMS)
        println("ESIMDA sms $sms")
        assertTrue(sms.any { it.text == "Salom ESIMDA" })
        repo.snapshotAll()
        repo.addToArchive(listOf(Rec(RecKind.SMS, "Oyim", "+998901234567", "Kechqurun kelasanmi?", 1_700_000_000_000, 1)))
        assertEquals("Kechqurun kelasanmi?", repo.load(RecKind.SMS).missing.single().text)
    }

    @Test fun f_aiTahlil() = runBlocking {
        val s = g.dao.lastSession().first()!!
        val big = g.dao.sessions().first().first { it.mode == Mode.DEEP }
        println("ESIMDA last=$s deep=$big")
        g.ai.start(big.id)
        delay(300)
        val done = withTimeout(240_000) { g.ai.state.first { it != null && it.session == big.id && !it.running } }!!
        println("ESIMDA ai $done " + g.dao.labelCounts(big.id).first())
        assertNull(done.error)
        assertTrue(done.done > 3)
        assertTrue(g.dao.labelCounts(big.id).first().sumOf { it.n } == done.total)
    }

    @Test fun g_maxfiylik() {
        assertEquals(android.content.pm.PackageManager.PERMISSION_DENIED, ctx.checkSelfPermission(android.Manifest.permission.INTERNET))
    }
}

/** Foydalanuvchi yo'li: har bir ekran ochiladi, har bir menyu bosiladi. */
@OptIn(ExperimentalTestApi::class)
@RunWith(AndroidJUnit4::class)
@FixMethodOrder(MethodSorters.NAME_ASCENDING)
class UiTest {
    @get:Rule val ui = createAndroidComposeRule<MainActivity>()
    private fun shot(name: String) {
        Thread.sleep(1200); ui.waitForIdle(); Thread.sleep(300)
        val dir = File(ctx.filesDir, "shots").apply { mkdirs() }
        InstrumentationRegistry.getInstrumentation().uiAutomation.takeScreenshot()?.let { b -> File(dir, "$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) } }
    }
    private fun wait(m: SemanticsMatcher, ms: Long = 60_000) = ui.waitUntilAtLeastOneExists(m, ms)
    private fun tap(tag: String) { wait(hasTestTag(tag)); ui.onNodeWithTag(tag).run { runCatching { performScrollTo() }; performClick() }; ui.waitForIdle() }
    private fun back() { ui.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }; ui.waitForIdle() }

    // Cheksiz animatsiya Compose sinovini kutib qoldirmasligi uchun
    @Before fun still() { runBlocking { g.prefs.set(uz.qmgempire.esimda.data.Prefs.ANIMATIONS, false) } }

    @Test fun a_tanishuvdanTiklashgacha() {
        wait(hasTestTag("next")); shot("01_welcome")
        tap("next"); ui.waitUntil(5000) { ui.onAllNodesWithText("Ochig‘ini aytadi").fetchSemanticsNodes().isNotEmpty() }; shot("02_welcome2")
        Thread.sleep(500); tap("next"); Thread.sleep(900); ui.waitForIdle(); tap("next")
        wait(hasTestTag("accept")); shot("03_privacy"); tap("accept")
        wait(hasTestTag("continue")); shot("04_permissions"); tap("continue")
        wait(hasTestTag("home")); shot("05_home")
        ui.onNodeWithTag("home").performTouchInput { swipeUp() }; shot("06_home2")
        ui.onNodeWithTag("home").performTouchInput { swipeDown(); swipeDown() }
        tap("scan"); shot("07_mode"); tap("mode_quick"); shot("08_quick"); tap("start")
        wait(hasTestTag("open_results"), 120_000); shot("09_done"); tap("open_results")
        wait(hasTestTag("file")); Thread.sleep(1500); shot("10_found"); tap("old"); shot("10_old"); back(); wait(hasTestTag("file"))
        ui.onAllNodesWithTag("file")[0].performClick(); wait(hasTestTag("recover_one")); Thread.sleep(1500); shot("11_preview")
        tap("recover_one"); wait(hasTestTag("confirm")); shot("12_confirm"); tap("confirm")
        wait(hasTestTag("result"), 60_000); shot("13_result"); tap("home_button")
        wait(hasTestTag("home"))
    }

    @Test fun b_barchaBolimlar() {
        wait(hasTestTag("home"), 20_000)
        for ((i, k) in listOf("images", "videos", "audio", "sms", "contacts", "calls", "telegram", "instagram", "whatsapp", "deep", "ai", "history", "security", "settings").withIndex()) {
            ui.onNodeWithTag("home").performScrollToNode(hasTestTag("tile_$k"))
            ui.onNodeWithTag("tile_$k").performClick()
            ui.waitUntil(10_000) { ui.onAllNodesWithTag("home").fetchSemanticsNodes().isEmpty() }
            Thread.sleep(700)
            shot("2${'a' + i}_$k")
            if (k == "sms" || k == "contacts") { tap("tab_now"); shot("2${'a' + i}_${k}_now") }
            if (k == "telegram") { wait(hasTestTag("chat")); tap("chat"); wait(hasTestTag("messages")); Thread.sleep(1000); shot("2g_chat"); back() }
            if (k == "history") { tap("tab_recovered"); shot("2l_history2") }
            if (k == "settings") { tap("about"); shot("2o_about"); back() }
            back()
            wait(hasTestTag("home"))
        }
    }

    @Test fun c_videoVaHujjat() {
        wait(hasTestTag("home"), 20_000)
        val s = runBlocking { g.dao.sessions().first().first { it.mode == Mode.DEEP } }
        val list = runBlocking { g.dao.query(uz.qmgempire.esimda.ui.Filter(s.id, existing = true, limit = 9999).query()).first() }
        val vm = androidx.lifecycle.ViewModelProvider(ui.activity)[uz.qmgempire.esimda.ui.MainVm::class.java]
        for (n in listOf("video.mp4", "hujjat.pdf", "ovoz.mp3")) {
            val f = list.first { it.name == n }
            // Ro'yxat orqali ochish
            val kind = when (f.kind) { Kind.VIDEO -> "videos"; Kind.AUDIO -> "audio"; else -> null }
            if (kind != null) { ui.onNodeWithTag("home").performScrollToNode(hasTestTag("tile_$kind")); ui.onNodeWithTag("tile_$kind").performClick() } else { ui.onNodeWithTag("home").performScrollToNode(hasTestTag("last")); ui.onNodeWithTag("last").performClick() }
            Thread.sleep(500)
            ui.runOnUiThread { vm.show(uz.qmgempire.esimda.ui.Filter(s.id, f.kind, existing = true, text = n)) }
            wait(hasTestTag("file")); Thread.sleep(800)
            ui.onAllNodesWithTag("file")[0].performClick(); wait(hasTestTag("recover_one")); if (f.kind == Kind.DOCUMENT) wait(hasContentDescription("Birinchi sahifa"), 20_000); Thread.sleep(1500); shot("3_$n")
            back(); back(); wait(hasTestTag("home"))
        }
    }

    /** Android 11+: tizim oynasi orqali savatdagi fayl eski joyiga qaytadi. */
    @Test fun d_savatdanQaytarish() {
        if (Build.VERSION.SDK_INT < 30) return
        wait(hasTestTag("home"), 20_000)
        val s = runBlocking { g.dao.sessions().first().last { it.mode == Mode.QUICK } }
        val f = runBlocking { g.dao.query(uz.qmgempire.esimda.ui.Filter(s.id, text = "savatga", limit = 10).query()).first() }.single { it.origin == Origin.TRASH }
        ui.onNodeWithTag("home").performScrollToNode(hasTestTag("tile_images")); ui.onNodeWithTag("tile_images").performClick()
        val vm = androidx.lifecycle.ViewModelProvider(ui.activity)[uz.qmgempire.esimda.ui.MainVm::class.java]
        ui.runOnUiThread { vm.show(uz.qmgempire.esimda.ui.Filter(s.id, Kind.IMAGE, text = "savatga")) }
        ui.waitUntil(20_000) { ui.onAllNodesWithTag("file").fetchSemanticsNodes().size == 1 }
        ui.onNodeWithTag("file").performClick(); tap("untrash")
        val auto = InstrumentationRegistry.getInstrumentation().uiAutomation
        var clicked = false
        repeat(20) { if (!clicked) { Thread.sleep(700); auto.rootInActiveWindow?.takeIf { it.packageName != ctx.packageName }?.findAccessibilityNodeInfosByText("Allow")?.lastOrNull { it.isClickable }?.let { clicked = it.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_CLICK) } } }
        assertTrue("tizim oynasi chiqmadi", clicked)
        wait(hasText("Fayl galereyadagi eski joyiga qaytdi."), 20_000); shot("4_untrash")
        assertTrue(File(sd, "DCIM/Camera/savatga.jpg").exists())
        assertEquals(f.name, "savatga.jpg")
    }

    /** Bosh sahifadagi bitta tugma: kamera va Telegram, ikki yil oldingi yanvardan beri. */
    @Test fun e_kameraVaTelegram() {
        wait(hasTestTag("home"), 20_000)
        tap("goal"); wait(hasTestTag("open_results"), 120_000); tap("open_results")
        wait(hasTestTag("file")); Thread.sleep(1500); shot("5_goal")
        val vm = androidx.lifecycle.ViewModelProvider(ui.activity)[uz.qmgempire.esimda.ui.MainVm::class.java]
        val got = vm.files.value.orEmpty()
        assertTrue(got.any { it.name.startsWith("VID_20251105") })
        assertTrue(got.all { it.app in listOf("Kamera", "Telegram") && it.recoverable })
    }
}
