package com.stacknothing.dhikrly

import android.content.Context
import android.os.Handler
import android.os.Looper
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import io.flutter.FlutterInjector
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.embedding.engine.dart.DartExecutor
import io.flutter.plugin.common.MethodChannel
import java.util.TimeZone
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * Twice a day, with the app closed, Dhikrly plans its reminders and widgets
 * again (lib/main.dart backgroundRefresh), so they never run out however long
 * the app goes unopened. It runs the app's own Dart code in an engine with no
 * screen, answering the few phone calls that planning makes.
 */
class RefreshWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        val done = CountDownLatch(1)
        val main = Handler(Looper.getMainLooper())
        var engine: FlutterEngine? = null
        main.post {
            try {
                val ctx = applicationContext
                val loader = FlutterInjector.instance().flutterLoader()
                loader.startInitialization(ctx)
                loader.ensureInitializationComplete(ctx, null)
                val e = FlutterEngine(ctx)
                MethodChannel(e.dartExecutor.binaryMessenger, "dhikrly/phone").setMethodCallHandler { call, result ->
                    try {
                        when (call.method) {
                            "timeZone" -> result.success(TimeZone.getDefault().id)
                            "filesDir" -> result.success(ctx.filesDir.path)
                            "adhanSchedule" -> { AdhanAlarms.schedule(ctx, call.arguments as String); result.success(null) }
                            "updateWidget" -> { PrayerWidget.save(ctx, call.arguments as String); result.success(null) }
                            "updateTasbihWidget" -> { DhikrlyWidgets.saveTasbih(ctx, call.arguments as String); result.success(null) }
                            // Widget taps wait for the app, where the Tasbīḥ screen can show them.
                            "takeTasbihTaps" -> result.success(0)
                            "refreshDone" -> { result.success(null); done.countDown() }
                            else -> result.notImplemented()
                        }
                    } catch (x: Exception) {
                        result.error("phone", x.message, null)
                    }
                }
                e.dartExecutor.executeDartEntrypoint(
                    DartExecutor.DartEntrypoint(loader.findAppBundlePath(), "backgroundRefresh"),
                )
                engine = e
            } catch (x: Exception) {
                done.countDown()
            }
        }
        val finished = done.await(90, TimeUnit.SECONDS)
        main.post { engine?.destroy() }
        return if (finished) Result.success() else Result.retry()
    }

    companion object {
        private const val NAME = "dhikrly-refresh"

        /** Set once; WorkManager keeps it through restarts and reboots. */
        fun enqueue(context: Context) {
            val work = PeriodicWorkRequestBuilder<RefreshWorker>(12, TimeUnit.HOURS).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(NAME, ExistingPeriodicWorkPolicy.KEEP, work)
        }
    }
}
