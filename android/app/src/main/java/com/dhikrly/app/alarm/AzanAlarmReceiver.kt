package com.dhikrly.app.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

class AzanAlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == AndroidAzanAlarmScheduler.ACTION_AZAN_ALARM) {
            val prayerName = intent.getStringExtra(AndroidAzanAlarmScheduler.EXTRA_PRAYER_NAME) ?: "Prayer"

            val serviceIntent = Intent(context, AzanPlaybackService::class.java).apply {
                putExtra(AzanPlaybackService.EXTRA_PRAYER_LABEL, prayerName)
            }

            // High-priority Foreground Service dispatch to ensure sound plays even if device is asleep
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent)
            } else {
                context.startService(serviceIntent)
            }
        }
    }
}
