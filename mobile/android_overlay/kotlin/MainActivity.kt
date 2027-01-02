package com.stacknothing.dhikrly

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.net.Uri
import android.provider.Settings
import com.ryanheise.audioservice.AudioServiceActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import androidx.core.content.FileProvider
import java.io.File
import java.util.TimeZone

/** Shares downloaded updates with Android's installer. A class of its own, so it can't clash with a plugin's. */
class UpdateFiles : FileProvider()

/** Answers lib/services/phone.dart: the few things only Android knows or can do. */
class MainActivity : AudioServiceActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        // Reminders and widgets planned again twice a day, app closed or not.
        runCatching { RefreshWorker.enqueue(applicationContext) }
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "dhikrly/phone")
            .setMethodCallHandler { call, result ->
                try {
                    when (call.method) {
                        "timeZone" -> result.success(TimeZone.getDefault().id)
                        "openSettings" -> { openSettings(); result.success(null) }
                        "shareText" -> {
                            val send = android.content.Intent(android.content.Intent.ACTION_SEND).apply {
                                type = "text/plain"
                                putExtra(android.content.Intent.EXTRA_TEXT, call.arguments as String)
                            }
                            startActivity(android.content.Intent.createChooser(send, null))
                            result.success(null)
                        }
                        "filesDir" -> result.success(filesDir.path)
                        "install" -> { install(call.arguments as String); result.success(true) }
                        "vibrate" -> { vibrate(call.arguments as? String ?: "tick"); result.success(null) }
                        "downloadProgress" -> {
                            val a = call.arguments as Map<*, *>
                            DownloadService.show(
                                applicationContext,
                                a["title"] as String,
                                (a["done"] as Number).toInt(),
                                (a["total"] as Number).toInt(),
                                a["text"] as? String,
                            )
                            result.success(null)
                        }
                        "downloadNoteClear" -> { DownloadService.clearNote(applicationContext); result.success(null) }
                        "downloadDone" -> { DownloadService.stop(applicationContext, call.arguments as? String); result.success(null) }
                        "adhanSchedule" -> { AdhanAlarms.schedule(applicationContext, call.arguments as String); result.success(null) }
                        "adhanPlay" -> {
                            val a = call.arguments as Map<*, *>
                            AdhanService.play(applicationContext, a["title"] as String, a["body"] as String, a["path"] as String)
                            result.success(null)
                        }
                        "adhanStop" -> { AdhanService.stop(applicationContext); result.success(null) }
                        "adhanStatus" -> result.success(AdhanAlarms.status(applicationContext))
                        "openBatterySettings" -> { openBatterySettings(); result.success(null) }
                        "openExactAlarmSettings" -> { openExactAlarmSettings(); result.success(null) }
                        "updateTasbihWidget" -> {
                            DhikrlyWidgets.saveTasbih(this, call.arguments as String)
                            result.success(null)
                        }
                        "takeTasbihTaps" -> result.success(DhikrlyWidgets.takeTaps(this))
                        "updateWidget" -> {
                            PrayerWidget.save(this, call.arguments as String)
                            result.success(null)
                        }
                        else -> result.notImplemented()
                    }
                } catch (e: Exception) {
                    result.error("phone", e.message, null)
                }
            }
    }

    /** The list of apps Android may pause to save battery, where Dhikrly can be allowed. */
    private fun openBatterySettings() {
        val tries = listOf(
            Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS),
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")),
        )
        for (i in tries) {
            try {
                startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return
            } catch (_: Exception) {
            }
        }
    }

    /** "Alarms & reminders" for Dhikrly, so adhāns come on the minute. */
    private fun openExactAlarmSettings() {
        val i = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:$packageName"))
        } else {
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))
        }
        startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    /** Android's own installer checks the signature, asks, and replaces the app. */
    private fun install(path: String) {
        val apk = FileProvider.getUriForFile(this, "$packageName.updates", File(path))
        startActivity(
            Intent(Intent.ACTION_VIEW)
                .setDataAndType(apk, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK),
        )
    }

    private val vibrator: Vibrator? by lazy {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
    }

    /**
     * A short buzz from the vibration motor. Flutter's HapticFeedback asks the
     * view for touch feedback, which many phones play faintly or not at all,
     * so taps use the phone's own tick and click effects instead.
     */
    private fun vibrate(kind: String) {
        val v = vibrator ?: return
        if (!v.hasVibrator()) return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val effect = when (kind) {
                "click" -> VibrationEffect.EFFECT_CLICK
                "heavy" -> VibrationEffect.EFFECT_HEAVY_CLICK
                else -> VibrationEffect.EFFECT_TICK
            }
            v.vibrate(VibrationEffect.createPredefined(effect))
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ms = when (kind) { "click" -> 20L; "heavy" -> 40L; else -> 12L }
            v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
        } else {
            @Suppress("DEPRECATION")
            v.vibrate(if (kind == "heavy") 40L else 15L)
        }
    }

    /** Android's notification settings for this app. */
    private fun openSettings() {
        val intent = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            startActivity(intent)
        } catch (e: Exception) {
            startActivity(
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            )
        }
    }
}
