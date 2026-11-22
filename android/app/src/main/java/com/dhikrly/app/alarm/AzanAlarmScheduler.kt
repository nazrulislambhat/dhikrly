package com.dhikrly.app.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

interface AzanAlarmScheduler {
    fun scheduleExactPrayerAlarm(prayerName: String, triggerAtMillis: Long)
    fun cancelPrayerAlarm(prayerName: String)
}

class AndroidAzanAlarmScheduler(private val context: Context) : AzanAlarmScheduler {

    private val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    override fun scheduleExactPrayerAlarm(prayerName: String, triggerAtMillis: Long) {
        val intent = Intent(context, AzanAlarmReceiver::class.java).apply {
            action = ACTION_AZAN_ALARM
            putExtra(EXTRA_PRAYER_NAME, prayerName)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            prayerName.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        // Android 12+ (API 31+) CanScheduleExactAlarms check
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (!alarmManager.canScheduleExactAlarms()) {
                // Fallback to whileIdle window if permission not granted
                alarmManager.setAndAllowWhileIdle(
                    AlarmManager.RTC_WAKEUP,
                    triggerAtMillis,
                    pendingIntent
                )
                return
            }
        }

        // Exact alarm that wakes the CPU up even from deep Doze mode
        alarmManager.setExactAndAllowWhileIdle(
            AlarmManager.RTC_WAKEUP,
            triggerAtMillis,
            pendingIntent
        )
    }

    override fun cancelPrayerAlarm(prayerName: String) {
        val intent = Intent(context, AzanAlarmReceiver::class.java).apply {
            action = ACTION_AZAN_ALARM
        }
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            prayerName.hashCode(),
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pendingIntent != null) {
            alarmManager.cancel(pendingIntent)
        }
    }

    companion object {
        const val ACTION_AZAN_ALARM = "com.dhikrly.app.ACTION_AZAN_ALARM"
        const val EXTRA_PRAYER_NAME = "extra_prayer_name"
    }
}
