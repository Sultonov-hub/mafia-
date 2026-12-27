package uz.qmgempire.esimda.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import androidx.sqlite.db.SimpleSQLiteQuery
import java.time.LocalDate
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import uz.qmgempire.esimda.App
import uz.qmgempire.esimda.core.Kind
import uz.qmgempire.esimda.core.SmartQuery
import uz.qmgempire.esimda.core.Status
import uz.qmgempire.esimda.data.Found
import uz.qmgempire.esimda.data.Settings

/** Ikki yil oldingi yilning 1-yanvari: 2026-yilda bu 2024-yil boshi. */
val sinceYear: Int get() = LocalDate.now().year - 2
fun sinceMs(): Long = LocalDate.of(sinceYear, 1, 1).atStartOfDay(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli()

enum class SortBy(val title: String, val sql: String) { NEW("Yangi", "date DESC"), OLD("Eski", "CASE WHEN date > 0 THEN 0 ELSE 1 END, date ASC"), BIG("Katta", "size DESC"), SURE("Ishonchli", "confidence DESC, date DESC") }

data class Filter(
    val session: Long = 0, val kind: Kind? = null, val status: Status? = null, val existing: Boolean = false, val app: String? = null,
    val label: String? = null, val duplicates: Boolean = false, val text: String = "", val since: Long? = null, val mine: Boolean = false, val before: Long? = null, val sort: SortBy = SortBy.NEW, val limit: Int = 300,
) {
    fun query(columns: String = "*", limited: Boolean = true): SimpleSQLiteQuery {
        val w = StringBuilder("sessionId = ?")
        val a = arrayListOf<Any>(session)
        fun and(sql: String, vararg v: Any) { w.append(" AND ").append(sql); a.addAll(v) }
        val q = SmartQuery.parse(text, LocalDate.now())
        if (!existing && !duplicates) and("recoverable = 1")
        kind?.let { and("kind = ?", it.name) }
        if (kind == null && q.kinds.isNotEmpty()) and("kind IN (${q.kinds.joinToString { "?" }})", *q.kinds.map { it.name }.toTypedArray())
        status?.let { and("status = ?", it.name) }
        (app ?: q.app)?.let { and("app = ?", it) }
        (label ?: q.label)?.let { and("label = ?", it) }
        if (mine) and("app IN ('Kamera', 'Telegram') AND kind IN ('IMAGE', 'VIDEO')")
        since?.let { and("date >= ?", it) }
        before?.let { and("date > 0 AND date < ?", it) }
        q.from?.let { and("date >= ?", it) }
        q.to?.let { and("date < ?", it) }
        q.minSize?.let { and("size >= ?", it) }
        q.maxSize?.let { and("size <= ?", it) }
        if (q.damaged) and("(status IN ('PARTIAL', 'UNKNOWN') OR confidence < 50)")
        if (q.text.isNotBlank()) and("(name LIKE ? OR path LIKE ? OR entry LIKE ?)", "%${q.text}%", "%${q.text}%", "%${q.text}%")
        if (duplicates) and("sha IN (SELECT sha FROM found WHERE sessionId = ? AND sha IS NOT NULL GROUP BY sha HAVING COUNT(*) > 1)", session)
        return SimpleSQLiteQuery("SELECT $columns FROM found WHERE $w ORDER BY ${if (duplicates) "sha, recoverable" else sort.sql}${if (limited) " LIMIT $limit" else ""}", a.toTypedArray())
    }
}

@OptIn(ExperimentalCoroutinesApi::class, FlowPreview::class)
class MainVm(app: Application) : AndroidViewModel(app) {
    val g = (app as App).graph
    val settings: StateFlow<Settings?> = g.prefs.flow.stateIn(viewModelScope, SharingStarted.Eagerly, null)
    val last = g.dao.lastSession().stateIn(viewModelScope, SharingStarted.Eagerly, null)
    val scan get() = g.jobs.scan

    val filter = MutableStateFlow(Filter())
    val files: StateFlow<List<Found>?> = filter.debounce { if (it.text.isEmpty()) 0L else 250L }.flatMapLatest { f -> if (f.session == 0L) flowOf(emptyList()) else g.dao.query(f.query()) }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)
    val selection = MutableStateFlow<Set<Long>>(emptySet())

    /** Bosh sahifadagi "kamera va Telegram" tugmasi bosilganmi: tugaganda natija shu bo'yicha ochiladi. */
    var goal = false

    fun show(f: Filter) { selection.value = emptySet(); filter.value = f }
    fun toggle(id: Long) = selection.update { if (id in it) it - id else it + id }
    fun selectAll() = viewModelScope.launch { selection.value = g.dao.ids(filter.value.query("id", false)).toSet() }
    fun <T> set(key: androidx.datastore.preferences.core.Preferences.Key<T>, v: T?) = viewModelScope.launch { g.prefs.set(key, v) }
}
