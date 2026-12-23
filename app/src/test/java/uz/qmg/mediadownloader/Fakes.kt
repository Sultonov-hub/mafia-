package uz.qmg.mediadownloader

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import uz.qmg.mediadownloader.data.DownloadDao
import uz.qmg.mediadownloader.data.DownloadRow
import uz.qmg.mediadownloader.data.FolderRow
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Status
import uz.qmg.mediadownloader.security.SecretId
import uz.qmg.mediadownloader.security.Secrets

class FakeDao : DownloadDao {
    val rows = MutableStateFlow<List<DownloadRow>>(emptyList())
    private val folders = MutableStateFlow<List<String>>(emptyList())
    private fun edit(id: Long, change: (DownloadRow) -> DownloadRow) = rows.update { all -> all.map { if (it.id == id) change(it) else it } }

    override fun observeAll() = rows
    override fun observeLiveCount() = rows.map { all -> all.count { it.status == Status.QUEUED || it.status == Status.RUNNING } }
    override suspend fun count(status: Status) = rows.value.count { it.status == status }
    override suspend fun get(id: Long) = rows.value.firstOrNull { it.id == id }
    override suspend fun byStatus(status: Status, limit: Int) = rows.value.filter { it.status == status }.take(limit)
    override suspend fun byUrl(url: String) = rows.value.lastOrNull { it.url == url }
    override suspend fun insert(row: DownloadRow): Long {
        var id = 0L
        rows.update { id = (it.maxOfOrNull { r -> r.id } ?: 0) + 1; it + row.copy(id = id) }
        return id
    }
    override suspend fun setStatus(id: Long, status: Status, error: String?) = edit(id) { it.copy(status = status, error = error) }
    override suspend fun swapStatus(from: Status, to: Status) = rows.update { all -> all.map { if (it.status == from) it.copy(status = to) else it } }
    override suspend fun setProgress(id: Long, done: Long, total: Long, validator: String?) = edit(id) { it.copy(downloadedBytes = done, totalBytes = total, validator = validator) }
    override suspend fun complete(id: Long, size: Long, mime: String, kind: MediaKind, fileName: String, uri: String, sha: String, at: Long) =
        edit(id) { it.copy(status = Status.COMPLETED, totalBytes = size, downloadedBytes = size, mime = mime, kind = kind, fileName = fileName, contentUri = uri, sha256 = sha, finishedAt = at) }
    override suspend fun setFolder(id: Long, folder: String) = edit(id) { it.copy(folder = folder) }
    override suspend fun delete(id: Long) = rows.update { all -> all.filterNot { it.id == id } }
    override fun observeFolders() = folders
    override suspend fun addFolder(folder: FolderRow) = folders.update { (it + folder.name).distinct() }
}

class FakeSecrets(private val keys: Map<SecretId, String> = emptyMap()) : Secrets {
    override fun get(id: SecretId) = keys[id]
}
