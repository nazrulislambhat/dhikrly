package com.stacknothing.dhikrly

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * The adhān at prayer time. Dart (lib/services/reminders.dart) hands over the
 * week's adhāns; each one is an exact alarm, which wakes [AdhanReceiver], which
 * starts [AdhanService] to play the file in full on the alarm stream, with a
 * notification that stops it. The list is kept so a restart can set it again
 * ([AdhanBoot]).
 */
object AdhanAlarms {
    private const val PREFS = "dhikrly_adhan"
    private const val KEY = "planned"

    /** Replaces every planned adhān with [json]: [{id, at (ms), title, body, path}]. */
    fun schedule(context: Context, json: String) {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val old = prefs.getString(KEY, null)
        if (old != null) cancelAll(context, JSONArray(old))
        prefs.edit().putString(KEY, json).apply()
        setAll(context, JSONArray(json))
    }

    /** After a restart or an update: sets the adhāns still to come. */
    fun restore(context: Context) {
        val json = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null) ?: return
        setAll(context, JSONArray(json))
    }

    private fun setAll(context: Context, list: JSONArray) {
        val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val now = System.currentTimeMillis()
        for (i in 0 until list.length()) {
            val a = list.getJSONObject(i)
            val at = a.getLong("at")
            if (at <= now) continue
            val pending = pendingFor(context, a)
            val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
            if (exact) {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
            } else {
                alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
            }
        }
    }

    private fun cancelAll(context: Context, list: JSONArray) {
        val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        for (i in 0 until list.length()) alarms.cancel(pendingFor(context, list.getJSONObject(i)))
    }

    private fun pendingFor(context: Context, a: JSONObject): PendingIntent {
        val intent = Intent(context, AdhanReceiver::class.java)
            .setAction("com.stacknothing.dhikrly.ADHAN")
            .putExtra("title", a.optString("title"))
            .putExtra("body", a.optString("body"))
            .putExtra("path", a.optString("path"))
        return PendingIntent.getBroadcast(
            context, a.getInt("id"), intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
    }

    /** Whether Android may silence the adhān: battery saving for this app, and exact alarms. */
    fun status(context: Context): Map<String, Any> {
        val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return mapOf(
            "unrestricted" to power.isIgnoringBatteryOptimizations(context.packageName),
            "exact" to (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()),
            "maker" to Build.MANUFACTURER.lowercase(),
            "alarmVolume" to (context.getSystemService(Context.AUDIO_SERVICE) as AudioManager)
                .getStreamVolume(AudioManager.STREAM_ALARM),
        )
    }
}

class AdhanReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val title = intent.getStringExtra("title") ?: "Time to pray"
        val body = intent.getStringExtra("body") ?: ""
        try {
            AdhanService.play(context, title, body, intent.getStringExtra("path") ?: "")
        } catch (e: Exception) {
            // Android refused to start the player (an inexact alarm, or battery
            // rules): at least say it's time.
            AdhanService.fallback(context, title, body)
        }
    }
}

/** Sets the planned adhāns again after the phone restarts or the app is updated. */
class AdhanBoot : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        AdhanAlarms.restore(context)
    }
}

/** Plays one adhān in full on the alarm stream, with a notification to stop it. */
class AdhanService : Service() {
    private var player: MediaPlayer? = null
    private var wake: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == STOP) {
            finish()
            return START_NOT_STICKY
        }
        val title = intent?.getStringExtra("title") ?: "Time to pray"
        val body = intent?.getStringExtra("body") ?: ""
        val path = intent?.getStringExtra("path") ?: ""
        val n = notification(title, body)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
        } else {
            startForeground(ID, n)
        }
        if (wake == null) {
            wake = (getSystemService(Context.POWER_SERVICE) as PowerManager)
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "dhikrly:adhan")
                .apply { acquire(10 * 60 * 1000L) }
        }
        player?.release()
        player = MediaPlayer().apply {
            setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build(),
            )
            try {
                if (File(path).exists()) {
                    setDataSource(path)
                } else {
                    // The voice isn't on the phone: the Dhikrly chime instead.
                    val chime = resources.openRawResourceFd(R.raw.adhan_chime)
                    setDataSource(chime.fileDescriptor, chime.startOffset, chime.length)
                    chime.close()
                }
                setOnCompletionListener { finish() }
                setOnErrorListener { _, _, _ -> finish(); true }
                prepare()
                start()
            } catch (e: Exception) {
                finish()
            }
        }
        return START_NOT_STICKY
    }

    /** Android stops a media service after its time allowance; stop cleanly. */
    override fun onTimeout(startId: Int, fgsType: Int) = finish()

    private fun finish() {
        player?.release()
        player = null
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        player?.release()
        player = null
        wake?.let { if (it.isHeld) it.release() }
        wake = null
        super.onDestroy()
    }

    private fun notification(title: String, body: String): Notification {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager.getNotificationChannel(CHANNEL) == null) {
            manager.createNotificationChannel(
                NotificationChannel(CHANNEL, "Adhān", NotificationManager.IMPORTANCE_HIGH).apply {
                    description = "The adhān at the prayers you chose. The sound comes from the app, so this stays silent."
                    setSound(null, null)
                },
            )
        }
        val open = PendingIntent.getActivity(
            this, 0, packageManager.getLaunchIntentForPackage(packageName),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val stop = PendingIntent.getService(
            this, 1, Intent(this, AdhanService::class.java).setAction(STOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val b = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }
        return b.setSmallIcon(R.drawable.ic_stat_dhikrly)
            .setContentTitle(title)
            .setContentText(body)
            .setCategory(Notification.CATEGORY_ALARM)
            .setContentIntent(open)
            .setDeleteIntent(stop)
            .addAction(Notification.Action.Builder(null, "Stop", stop).build())
            .build()
    }

    companion object {
        private const val CHANNEL = "dhikrly_adhan"
        private const val ID = 7302
        private const val STOP = "stop"

        fun play(context: Context, title: String, body: String, path: String) {
            val i = Intent(context, AdhanService::class.java)
                .putExtra("title", title).putExtra("body", body).putExtra("path", path)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(i) else context.startService(i)
        }

        /** A plain notification with the chime, when the player can't start. */
        fun fallback(context: Context, title: String, body: String) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val channel = "prayer_chime" // made by lib/services/reminders.dart
            val b = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Notification.Builder(context, channel)
            } else {
                @Suppress("DEPRECATION")
                Notification.Builder(context)
            }
            manager.notify(
                ID + 1,
                b.setSmallIcon(R.drawable.ic_stat_dhikrly).setContentTitle(title).setContentText(body).setAutoCancel(true).build(),
            )
        }

        fun stop(context: Context) {
            context.startService(Intent(context, AdhanService::class.java).setAction(STOP))
        }
    }
}
