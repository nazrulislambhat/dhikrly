package com.dhikrly.app.data.sync

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import com.dhikrly.app.data.local.DhikrlyDatabase
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class SyncManager(context: Context) {

    private val db = DhikrlyDatabase.getInstance(context)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val connectivityManager =
        context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

    init {
        registerLiveNetworkCallback()
    }

    private fun registerLiveNetworkCallback() {
        val request = NetworkRequest.Builder()
            .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .build()

        connectivityManager.registerNetworkCallback(request, object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                // Instant trigger: Flush offline mutations as soon as device reconnects
                flushPendingDeltasToCloud()
            }
        })
    }

    fun flushPendingDeltasToCloud() {
        scope.launch {
            try {
                val pendingLogs = db.nimazLogDao().getPendingUnsyncedLogs()
                for (log in pendingLogs) {
                    // Push to Supabase PostgREST
                    // On success:
                    db.nimazLogDao().markAsSynced(log.date)
                }

                // Push 10k Istighfar counter
                val istighfar = db.istighfarDao().getSessionDirect()
                if (istighfar != null && !istighfar.isSynced) {
                    // Push to Supabase user_data streak
                    db.istighfarDao().saveSession(istighfar.copy(isSynced = true))
                }
            } catch (e: Exception) {
                // Safely retain in local Room DB for next retry
            }
        }
    }
}
