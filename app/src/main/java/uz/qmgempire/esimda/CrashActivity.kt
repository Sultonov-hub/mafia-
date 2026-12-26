package uz.qmgempire.esimda

import android.app.Activity
import android.app.Application
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.Process
import android.util.TypedValue
import android.view.Gravity
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import kotlin.system.exitProcess

/**
 * Ilova yiqilsa, jimgina yopilish o'rniga sababini ko'rsatadi. Alohida jarayonda va oddiy View'da
 * ishlaydi: Compose yoki baza ishga tushmagan holatda ham ochiladi. Matn hech qayerga yuborilmaydi.
 */
class CrashActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val report = intent.getStringExtra(EXTRA).orEmpty()
        val dp = resources.displayMetrics.density
        fun px(n: Int) = (n * dp).toInt()
        fun text(s: String, size: Float, color: Int) = TextView(this).apply { text = s; setTextColor(color); setTextSize(TypedValue.COMPLEX_UNIT_SP, size); setPadding(0, 0, 0, px(12)) }
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(px(22), px(56), px(22), px(56))
            addView(text("ESIMDA ochilmadi", 24f, Color.WHITE))
            addView(text("Xatolik yuz berdi. Quyidagi matnni nusxalab yoki rasmga olib dasturchiga yuboring. Unda shaxsiy fayllaringiz yo‘q.", 15f, Color.rgb(171, 171, 207)))
            addView(Button(context).apply {
                isAllCaps = false
                text = "Xato matnini nusxalash"
                setOnClickListener { getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("ESIMDA", report)); Toast.makeText(context, "Nusxalandi", Toast.LENGTH_SHORT).show() }
            }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
            addView(Button(context).apply {
                isAllCaps = false
                text = "Qayta ochish"
                setOnClickListener { startActivity(Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)); finish() }
            }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = px(16) })
            addView(text(report, 11f, Color.rgb(0, 217, 255)).apply { setTextIsSelectable(true); gravity = Gravity.START })
        }
        setContentView(ScrollView(this).apply { setBackgroundColor(Color.rgb(5, 5, 16)); addView(box) })
    }

    companion object {
        private const val EXTRA = "report"

        fun isOwnProcess() = Application.getProcessName().endsWith(":xato")

        fun install(ctx: Context) {
            val system = Thread.getDefaultUncaughtExceptionHandler()
            Thread.setDefaultUncaughtExceptionHandler { thread, e ->
                val shown = runCatching {
                    val head = "ESIMDA ${BuildConfig.VERSION_NAME} · ${Build.MANUFACTURER} ${Build.MODEL} · Android ${Build.VERSION.RELEASE} (${Build.VERSION.SDK_INT}) · ${Build.DISPLAY} · ${thread.name}\n\n"
                    ctx.startActivity(Intent(ctx, CrashActivity::class.java).putExtra(EXTRA, head + e.stackTraceToString().take(12_000)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
                }.isSuccess
                if (!shown) system?.uncaughtException(thread, e)
                Process.killProcess(Process.myPid())
                exitProcess(10)
            }
        }
    }
}
