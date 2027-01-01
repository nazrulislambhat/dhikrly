package com.stacknothing.dhikrly

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager

/**
 * Keeps Dhikrly running while the Qur'an or an app update downloads, so
 * leaving the app or turning the screen off doesn't stop it. The downloading
 * itself stays in Dart (lib/services/quran_offline.dart, updater.dart); this
 * service only shows the progress notification Android asks for and holds
 * the phone awake.
 */
class DownloadService : Service() {
    private var wake: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == STOP) {
            stopForeground(STOP_FOREGROUND_REMOVE)
            intent.getStringExtra("finished")?.let { finished(it) }
            stopSelf()
            return START_NOT_STICKY
        }
        val n = build(
            intent?.getStringExtra("title") ?: "Downloading the Qur’an",
            intent?.getIntExtra("done", 0) ?: 0,
            intent?.getIntExtra("total", 0) ?: 0,
            intent?.getStringExtra("text"),
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        } else {
            startForeground(ID, n)
        }
        if (wake == null) {
            wake = (getSystemService(Context.POWER_SERVICE) as PowerManager)
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "dhikrly:download")
                .apply { acquire(6 * 60 * 60 * 1000L) }
        }
        return START_NOT_STICKY
    }

    /** Android stops a data-sync service after its time allowance; stop cleanly. */
    override fun onTimeout(startId: Int, fgsType: Int) {
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        wake?.let { if (it.isHeld) it.release() }
        wake = null
        super.onDestroy()
    }

    /** A note that stays once the download is done, such as an update ready to install. */
    private fun finished(title: String) {
        val b = builder()
            .setSmallIcon(R.drawable.ic_stat_dhikrly)
            .setContentTitle(title)
            .setContentText("Open Dhikrly to install it")
            .setAutoCancel(true)
            .setContentIntent(openApp())
        (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).notify(ID + 1, b.build())
    }

    private fun openApp(): PendingIntent = PendingIntent.getActivity(
        this, 0,
        packageManager.getLaunchIntentForPackage(packageName),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    private fun builder(): Notification.Builder {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager.getNotificationChannel(CHANNEL) == null) {
            manager.createNotificationChannel(
                NotificationChannel(CHANNEL, "Downloads", NotificationManager.IMPORTANCE_LOW).apply {
                    description = "Progress while the Qur’an or an update downloads"
                    setShowBadge(false)
                },
            )
        }
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }
    }

    private fun build(title: String, done: Int, total: Int, text: String?): Notification {
        return builder().setSmallIcon(R.drawable.ic_stat_dhikrly)
            .setContentTitle(title)
            .setContentText(text ?: if (total > 0) "$done of $total verses" else "Starting")
            .setProgress(total, done, total == 0)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(openApp())
            .build()
    }

    companion object {
        private const val CHANNEL = "dhikrly_downloads"
        private const val ID = 7301
        private const val STOP = "stop"

        /** Starts the service, or updates its notification when it's running. */
        fun show(context: Context, title: String, done: Int, total: Int, text: String? = null) {
            val i = Intent(context, DownloadService::class.java)
                .putExtra("title", title).putExtra("done", done).putExtra("total", total).putExtra("text", text)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(i) else context.startService(i)
        }

        /** Takes away the note [finished] left. */
        fun clearNote(context: Context) {
            (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(ID + 1)
        }

        fun stop(context: Context, finished: String? = null) {
            context.startService(Intent(context, DownloadService::class.java).setAction(STOP).putExtra("finished", finished))
        }
    }
}
