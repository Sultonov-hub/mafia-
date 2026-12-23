package uz.qmg.mediadownloader.net

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

data class NetState(val online: Boolean, val unmetered: Boolean)

class NetworkMonitor(context: Context) {
    private val manager = context.getSystemService(ConnectivityManager::class.java)
    private val current = MutableStateFlow(read(manager.activeNetwork?.let(manager::getNetworkCapabilities)))
    val state: StateFlow<NetState> = current

    init {
        manager.registerDefaultNetworkCallback(object : ConnectivityManager.NetworkCallback() {
            override fun onCapabilitiesChanged(network: Network, capabilities: NetworkCapabilities) {
                current.value = read(capabilities)
            }

            override fun onLost(network: Network) {
                current.value = NetState(online = false, unmetered = false)
            }
        })
    }

    private fun read(caps: NetworkCapabilities?) = NetState(
        online = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true,
        unmetered = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED) == true,
    )
}
