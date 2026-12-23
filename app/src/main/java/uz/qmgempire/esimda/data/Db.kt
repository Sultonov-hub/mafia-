package uz.qmgempire.esimda.data

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Index
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RawQuery
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.Update
import androidx.sqlite.db.SupportSQLiteQuery
import kotlinx.coroutines.flow.Flow
import uz.qmgempire.esimda.core.FileType
import uz.qmgempire.esimda.core.Kind
import uz.qmgempire.esimda.core.Origin
import uz.qmgempire.esimda.core.Platform
import uz.qmgempire.esimda.core.Status

enum class Mode(val title: String) { QUICK("Tezkor skanerlash"), DEEP("Chuqur skanerlash"), IMPORT("Backup tahlili"), FOLDER("Papka tahlili"), ROOT("Root tahlili") }
enum class RunState { RUNNING, DONE, STOPPED, FAILED }

@Entity(tableName = "sessions")
data class Session(
    @PrimaryKey(autoGenerate = true) val id: Long = 0, val mode: Mode, val startedAt: Long, val finishedAt: Long = 0,
    val state: RunState = RunState.RUNNING, val scanned: Long = 0, val found: Int = 0, val recoverable: Int = 0, val note: String = "",
)

/** Fayl qayerda turgani: oddiy fayl, tizim havolasi (content://), arxiv ichi yoki root orqali. */
enum class Scheme { FILE, URI, ZIP, ROOT }

@Entity(tableName = "found", indices = [Index("sessionId", "path", "offset", "entry", unique = true), Index("sessionId", "kind"), Index("sha")])
data class Found(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val sessionId: Long, val name: String,
    val scheme: Scheme, val path: String, val offset: Long = 0, val region: Boolean = false, val entry: String = "",
    val type: FileType?, val kind: Kind, val size: Long, val date: Long,
    val origin: Origin, val status: Status, val confidence: Int, val reason: String,
    val recoverable: Boolean, val app: String? = null, val label: String? = null, val sha: String? = null, val dhash: Long? = null, val mediaUri: String? = null,
)

@Entity(tableName = "recovered")
data class Recovered(
    @PrimaryKey(autoGenerate = true) val id: Long = 0, val batch: Long, val at: Long, val name: String, val kind: Kind, val mime: String,
    val size: Long, val uri: String?, val origin: Origin, val status: Status, val error: String? = null,
)

@Entity(tableName = "chats", indices = [Index("platform", "key", unique = true)])
data class ChatRow(@PrimaryKey(autoGenerate = true) val id: Long = 0, val platform: Platform, val key: String, val title: String, val importedAt: Long, val count: Int = 0, val lastAt: Long = 0)

@Entity(tableName = "messages", indices = [Index("chatId", "time")])
data class MsgRow(@PrimaryKey(autoGenerate = true) val id: Long = 0, val chatId: Long, val sender: String, val time: Long, val text: String, val scheme: Scheme? = null, val path: String = "", val entry: String = "", val media: String = "")

data class CountRow(val name: String, val n: Int, val bytes: Long)

@Dao
interface EsimdaDao {
    @Insert suspend fun addSession(s: Session): Long
    @Update suspend fun update(s: Session)
    @Query("SELECT * FROM sessions WHERE id = :id") suspend fun session(id: Long): Session?
    @Query("SELECT * FROM sessions WHERE id = :id") fun watchSession(id: Long): Flow<Session?>
    @Query("SELECT * FROM sessions ORDER BY id DESC") fun sessions(): Flow<List<Session>>
    @Query("SELECT * FROM sessions WHERE found > 0 ORDER BY mode = 'IMPORT', id DESC LIMIT 1") fun lastSession(): Flow<Session?>
    @Query("UPDATE sessions SET state = 'STOPPED', finishedAt = startedAt WHERE state = 'RUNNING'") suspend fun closeStale()
    @Query("DELETE FROM sessions WHERE id = :id") suspend fun dropSession(id: Long)
    @Query("DELETE FROM found WHERE sessionId = :id") suspend fun dropFound(id: Long)

    @Insert(onConflict = OnConflictStrategy.IGNORE) suspend fun addFound(list: List<Found>): List<Long>
    @Query("SELECT * FROM found WHERE id = :id") suspend fun found(id: Long): Found?
    @Query("SELECT * FROM found WHERE id IN (:ids)") suspend fun foundByIds(ids: List<Long>): List<Found>
    @RawQuery(observedEntities = [Found::class]) fun query(q: SupportSQLiteQuery): Flow<List<Found>>
    @RawQuery suspend fun ids(q: SupportSQLiteQuery): List<Long>
    @Query("SELECT COUNT(*) FROM found WHERE sessionId = :s") suspend fun countFound(s: Long): Int
    @Query("SELECT COUNT(*) FROM found WHERE sessionId = :s AND recoverable = 1") suspend fun countRecoverable(s: Long): Int
    @Query("SELECT kind AS name, COUNT(*) AS n, SUM(size) AS bytes FROM found WHERE sessionId = :s AND recoverable = 1 GROUP BY kind") fun kindCounts(s: Long): Flow<List<CountRow>>
    @Query("SELECT status AS name, COUNT(*) AS n, SUM(size) AS bytes FROM found WHERE sessionId = :s GROUP BY status") fun statusCounts(s: Long): Flow<List<CountRow>>
    @Query("SELECT label AS name, COUNT(*) AS n, SUM(size) AS bytes FROM found WHERE sessionId = :s AND label IS NOT NULL GROUP BY label ORDER BY n DESC") fun labelCounts(s: Long): Flow<List<CountRow>>
    @Query("SELECT strftime('%Y', date / 1000, 'unixepoch', 'localtime') AS name, COUNT(*) AS n, SUM(size) AS bytes FROM found WHERE sessionId = :s AND date > 0 GROUP BY name ORDER BY name DESC") fun yearCounts(s: Long): Flow<List<CountRow>>
    @Query("SELECT * FROM found WHERE sessionId = :s AND size IN (SELECT size FROM found WHERE sessionId = :s GROUP BY size HAVING COUNT(*) > 1) AND size BETWEEN 1024 AND 209715200 AND sha IS NULL") suspend fun sameSize(s: Long): List<Found>
    @Query("UPDATE found SET sha = :sha WHERE id = :id") suspend fun setSha(id: Long, sha: String)
    @Query("SELECT * FROM found WHERE sessionId = :s AND sha IN (SELECT sha FROM found WHERE sessionId = :s AND sha IS NOT NULL GROUP BY sha HAVING COUNT(*) > 1) ORDER BY size DESC, sha, recoverable") suspend fun duplicates(s: Long): List<Found>
    @Query("SELECT * FROM found WHERE sessionId = :s AND kind = 'IMAGE' AND label IS NULL ORDER BY recoverable DESC, date DESC LIMIT :n") suspend fun unlabeled(s: Long, n: Int): List<Found>
    @Query("SELECT * FROM found WHERE sessionId = :s AND dhash IS NOT NULL") suspend fun hashed(s: Long): List<Found>
    @Query("UPDATE found SET label = :label, dhash = :dhash WHERE id = :id") suspend fun setAnalysis(id: Long, label: String, dhash: Long?)
    @Query("UPDATE found SET status = :status, confidence = :confidence, reason = :reason WHERE id = :id") suspend fun setVerdict(id: Long, status: Status, confidence: Int, reason: String)

    @Insert suspend fun addRecovered(r: Recovered): Long
    @Query("SELECT * FROM recovered ORDER BY id DESC") fun recovered(): Flow<List<Recovered>>
    @Query("SELECT * FROM recovered WHERE batch = :b ORDER BY id") fun batch(b: Long): Flow<List<Recovered>>
    @Query("DELETE FROM recovered") suspend fun clearRecovered()

    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun addChat(c: ChatRow): Long
    @Query("SELECT id FROM chats WHERE platform = :p AND `key` = :key") suspend fun chatId(p: Platform, key: String): Long?
    @Query("DELETE FROM messages WHERE chatId = :id") suspend fun dropMessages(id: Long)
    @Query("DELETE FROM chats WHERE id = :id") suspend fun dropChat(id: Long)
    @Insert suspend fun addMessages(m: List<MsgRow>)
    @Query("UPDATE chats SET count = (SELECT COUNT(*) FROM messages WHERE chatId = :id), lastAt = COALESCE((SELECT MAX(time) FROM messages WHERE chatId = :id), 0) WHERE id = :id") suspend fun refreshChat(id: Long)
    @Query("SELECT * FROM chats WHERE platform = :p ORDER BY lastAt DESC") fun chats(p: Platform): Flow<List<ChatRow>>
    @Query("SELECT * FROM chats WHERE id = :id") fun chat(id: Long): Flow<ChatRow?>
    @Query("SELECT * FROM messages WHERE chatId = :id AND (:q = '' OR text LIKE '%' || :q || '%' OR sender LIKE '%' || :q || '%') ORDER BY time DESC, id DESC LIMIT :n") fun messages(id: Long, q: String, n: Int): Flow<List<MsgRow>>
}

@Database(entities = [Session::class, Found::class, Recovered::class, ChatRow::class, MsgRow::class], version = 1, exportSchema = false)
abstract class EsimdaDb : RoomDatabase() {
    abstract fun dao(): EsimdaDao

    companion object {
        fun open(ctx: Context) = Room.databaseBuilder(ctx, EsimdaDb::class.java, "esimda.db").build()
    }
}
