package com.stacknothing.dhikrly

import android.content.Intent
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
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "dhikrly/phone")
            .setMethodCallHandler { call, result ->
                try {
                    when (call.method) {
                        "timeZone" -> result.success(TimeZone.getDefault().id)
                        "openSettings" -> { openSettings(); result.success(null) }
                        "filesDir" -> result.success(filesDir.path)
                        "install" -> { install(call.arguments as String); result.success(true) }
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

    /** Android's own installer checks the signature, asks, and replaces the app. */
    private fun install(path: String) {
        val apk = FileProvider.getUriForFile(this, "$packageName.updates", File(path))
        startActivity(
            Intent(Intent.ACTION_VIEW)
                .setDataAndType(apk, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK),
        )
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
