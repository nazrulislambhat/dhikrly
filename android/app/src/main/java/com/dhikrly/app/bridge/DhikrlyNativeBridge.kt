package com.dhikrly.app.bridge

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.widget.Toast
import com.dhikrly.app.alarm.AndroidAzanAlarmScheduler
import org.json.JSONArray

class DhikrlyNativeBridge(
    private val activity: Activity,
    private val webView: WebView
) {
    private val alarmScheduler = AndroidAzanAlarmScheduler(activity)

    @JavascriptInterface
    fun isNativeAndroid(): Boolean = true

    @JavascriptInterface
    fun getPlatform(): String = "android"

    @JavascriptInterface
    fun getAppVersion(): String = "2.5.0"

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
