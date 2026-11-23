package com.dhikrly.app.bridge

import android.Manifest
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.RingtoneManager
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Toast
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.dhikrly.app.DhikrlyApplication
import com.dhikrly.app.MainActivity
import com.dhikrly.app.R
import com.dhikrly.app.alarm.AndroidAzanAlarmScheduler
import org.json.JSONArray

class DhikrlyNativeBridge(
    private val activity: MainActivity,
    private val webView: WebView
) {
    private val alarmScheduler = AndroidAzanAlarmScheduler(activity)

    @JavascriptInterface
    fun isNativeAndroid(): Boolean = true

    @JavascriptInterface
    fun getPlatform(): String = "android"

    @JavascriptInterface
    fun getAppVersion(): String = "2.5.2"

    /**
     * Hardware Haptic Vibration (Duration in ms)
     */
    @JavascriptInterface
    fun vibrate(durationMillis: Long) {
        val duration = if (durationMillis <= 0) 15L else durationMillis.coerceAtMost(1000L)
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = activity.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                vm?.defaultVibrator?.vibrate(
                    VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE)
                )
            } else {
                @Suppress("DEPRECATION")
                val v = activity.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    v?.vibrate(VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE))
                } else {
                    @Suppress("DEPRECATION")
                    v?.vibrate(duration)
                }
            }
        } catch (_: Exception) {}
    }

    /**
     * Haptic Vibration by Named Preset
     */
    @JavascriptInterface
    fun playHaptic(intensity: String) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = activity.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                val effect = when (intensity.lowercase()) {
                    "heavy" -> VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK)
                    "double_click" -> VibrationEffect.createPredefined(VibrationEffect.EFFECT_DOUBLE_CLICK)
                    "tick" -> VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK)
                    else -> VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK)
                }
                vm?.defaultVibrator?.vibrate(effect)
            } else {
                val duration = when (intensity.lowercase()) {
                    "heavy" -> 35L
                    "tick" -> 10L
                    else -> 18L
                }
                vibrate(duration)
            }
        } catch (_: Exception) {
            vibrate(15L)
        }
    }

    /**
     * Vibration by JSON Pattern Array: [pause, vib, pause, vib]
     */
    @JavascriptInterface
    fun vibratePattern(patternJson: String) {
        try {
            val jsonArray = JSONArray(patternJson)
            val timings = LongArray(jsonArray.length()) { i -> jsonArray.getLong(i) }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val v = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    (activity.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
                } else {
                    @Suppress("DEPRECATION")
                    activity.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                }
                v?.vibrate(VibrationEffect.createWaveform(timings, -1))
            } else {
                @Suppress("DEPRECATION")
                val v = activity.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                @Suppress("DEPRECATION")
                v?.vibrate(timings, -1)
            }
        } catch (_: Exception) {
            vibrate(20L)
        }
    }

    /**
     * Native Notifications Dispatcher (2-arg overload for JS reflection)
     */
    @JavascriptInterface
    fun showNotification(title: String, body: String) {
        showNotification(title, body, "general")
    }

    /**
     * Native Notifications Dispatcher (3-arg with tag)
     */
    @JavascriptInterface
    fun showNotification(title: String, body: String, tag: String) {
        activity.runOnUiThread {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    if (ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                        ActivityCompat.requestPermissions(activity, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 101)
                        return@runOnUiThread
                    }
                }

                val openIntent = Intent(activity, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                }
                val pendingIntent = PendingIntent.getActivity(
                    activity,
                    tag.hashCode(),
                    openIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )

                val defaultSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                val notification = NotificationCompat.Builder(activity, DhikrlyApplication.GENERAL_CHANNEL_ID)
                    .setContentTitle(title)
                    .setContentText(body)
                    .setSmallIcon(R.drawable.ic_stat_dhikrly)
                    .setColor(ContextCompat.getColor(activity, R.color.sanctuary_emerald))
                    .setContentIntent(pendingIntent)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setDefaults(NotificationCompat.DEFAULT_ALL)
                    .setSound(defaultSound)
                    .setAutoCancel(true)
                    .build()

                val notificationManager = activity.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                notificationManager.notify(tag.hashCode(), notification)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    @JavascriptInterface
    fun testNotification() {
        showNotification("Dhikrly Sanctuary 🕌", "Allāhu Akbar — Native notifications and exact Azān alerts are active.")
    }

    @JavascriptInterface
    fun requestNotificationPermission() {
        activity.runOnUiThread {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                if (ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    ActivityCompat.requestPermissions(activity, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 101)
                }
            }
        }
    }

    @JavascriptInterface
    fun hasNotificationPermission(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }
    }

    /**
     * Exact Background Azan Alarm Scheduling
     */
    @JavascriptInterface
    fun scheduleAzan(prayerName: String, triggerEpochMillis: Long) {
        if (triggerEpochMillis > System.currentTimeMillis()) {
            alarmScheduler.scheduleExactPrayerAlarm(prayerName, triggerEpochMillis)
        }
    }

    @JavascriptInterface
    fun cancelAzan(prayerName: String) {
        alarmScheduler.cancelPrayerAlarm(prayerName)
    }

    /**
     * Status Bar Color Controller (1-arg: isLight icons)
     */
    @JavascriptInterface
    fun setStatusBarStyle(isLight: Boolean) {
        activity.updateStatusBar(isLight = isLight, colorHex = null)
    }

    /**
     * Status Bar Color Controller (2-arg: isLight icons + background HEX)
     */
    @JavascriptInterface
    fun setStatusBarStyle(isLight: Boolean, colorHex: String?) {
        activity.updateStatusBar(isLight = isLight, colorHex = colorHex)
    }

    /**
     * Native Android Share Sheet
     */
    @JavascriptInterface
    fun share(title: String, text: String, url: String) {
        activity.runOnUiThread {
            try {
                val shareIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    val content = if (url.isNotBlank()) "$text\n\n$url" else text
                    putExtra(Intent.EXTRA_SUBJECT, title)
                    putExtra(Intent.EXTRA_TEXT, content)
                }
                activity.startActivity(Intent.createChooser(shareIntent, title.ifBlank { "Share from Dhikrly" }))
            } catch (_: Exception) {}
        }
    }

    /**
     * Native Toast Notification
     */
    @JavascriptInterface
    fun showToast(message: String) {
        activity.runOnUiThread {
            Toast.makeText(activity, message, Toast.LENGTH_SHORT).show()
        }
    }
}

