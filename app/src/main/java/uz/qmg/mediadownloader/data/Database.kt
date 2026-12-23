package uz.qmg.mediadownloader.data

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Index
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

enum class Status { QUEUED, RUNNING, PAUSED, WAITING, COMPLETED, FAILED }

@Entity(tableName = "downloads", indices = [Index("status"), Index("sha256"), Index("url")])
data class DownloadRow(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val url: String,
    val title: String,
    val kind: MediaKind,
    val quality: String = "",
    val source: String = "",
    val pageUrl: String = "",
    val author: String? = null,
    val license: String? = null,
    val thumbUrl: String? = null,
    val folder: String = "",
    val status: Status = Status.QUEUED,
    val downloadedBytes: Long = 0,
    val totalBytes: Long = 0,
    val validator: String? = null,
    val mime: String? = null,
    val fileName: String? = null,
    val contentUri: String? = null,
    val sha256: String? = null,
    val error: String? = null,
    val createdAt: Long = 0,
    val finishedAt: Long = 0,
)

@Entity(tableName = "folders")
data class FolderRow(@PrimaryKey val name: String)

@Dao
interface DownloadDao {
    @Query("SELECT * FROM downloads ORDER BY createdAt DESC, id DESC")
    fun observeAll(): Flow<List<DownloadRow>>

    @Query("SELECT COUNT(*) FROM downloads WHERE status IN ('QUEUED','RUNNING')")
    fun observeLiveCount(): Flow<Int>

    @Query("SELECT COUNT(*) FROM downloads WHERE status = :status")
    suspend fun count(status: Status): Int

    @Query("SELECT * FROM downloads WHERE id = :id")
    suspend fun get(id: Long): DownloadRow?

    @Query("SELECT * FROM downloads WHERE status = :status ORDER BY createdAt, id LIMIT :limit")
    suspend fun byStatus(status: Status, limit: Int): List<DownloadRow>

    @Query("SELECT * FROM downloads WHERE url = :url ORDER BY id DESC LIMIT 1")
    suspend fun byUrl(url: String): DownloadRow?

    @Insert
    suspend fun insert(row: DownloadRow): Long

    @Query("UPDATE downloads SET status = :status, error = :error WHERE id = :id")
    suspend fun setStatus(id: Long, status: Status, error: String?)

    @Query("UPDATE downloads SET status = :to WHERE status = :from")
    suspend fun swapStatus(from: Status, to: Status)

    @Query("UPDATE downloads SET downloadedBytes = :done, totalBytes = :total, validator = :validator WHERE id = :id")
    suspend fun setProgress(id: Long, done: Long, total: Long, validator: String?)

    @Query(
        "UPDATE downloads SET status = 'COMPLETED', error = NULL, downloadedBytes = :size, totalBytes = :size, " +
            "mime = :mime, kind = :kind, fileName = :fileName, contentUri = :uri, sha256 = :sha, finishedAt = :at WHERE id = :id",
    )
    suspend fun complete(id: Long, size: Long, mime: String, kind: MediaKind, fileName: String, uri: String, sha: String, at: Long)

    @Query("UPDATE downloads SET folder = :folder WHERE id = :id")
    suspend fun setFolder(id: Long, folder: String)

    @Query("DELETE FROM downloads WHERE id = :id")
    suspend fun delete(id: Long)

    @Query("SELECT name FROM folders ORDER BY name")
    fun observeFolders(): Flow<List<String>>

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun addFolder(folder: FolderRow)
}

@Database(entities = [DownloadRow::class, FolderRow::class], version = 1, exportSchema = false)
abstract class AppDatabase : RoomDatabase() {
    abstract fun downloads(): DownloadDao
}
