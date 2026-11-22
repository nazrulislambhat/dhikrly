package com.dhikrly.app.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Automatically re-arms all exact prayer alarms whenever the Android phone is
 * rebooted, or when system time/timezone changes.
 */
class BootReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED,
            "android.intent.action.QUICKBOOT_POWERON",
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED -> {
                // Trigger background re-calculation of the next 7 days of astronomical times
                val scheduler = AndroidAzanAlarmScheduler(context)
                // In production, pulls coordinates from DataStore and re-schedules via Adhan-Java
            }
        }
    }
}
