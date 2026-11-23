package com.dhikrly.app

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build

class DhikrlyApplication : Application() {

    override fun onCreate() {
        super.onCreate()
        createNotificationChannels()
    }

    private fun createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

            val audioAttributes = AudioAttributes.Builder()
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .build()

            // 1. High-Priority Ṣalāh Azan Alerts Channel
            val azanChannel = NotificationChannel(
                AZAN_CHANNEL_ID,
                "Ṣalāh Azan Alerts",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "High-priority Islamic prayer alerts and Azan audio"
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 500, 250, 500, 250, 500)
                lockscreenVisibility = NotificationManager.IMPORTANCE_HIGH
            }
            notificationManager.createNotificationChannel(azanChannel)

            // 2. High-Priority Daily Reminders & Alerts Channel
            val generalChannel = NotificationChannel(
                GENERAL_CHANNEL_ID,
                "Daily Reminders & Supplications",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Daily Adhkār reminders, fasting alerts, and spiritual notifications"
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 300, 150, 300)
                setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), audioAttributes)
                lockscreenVisibility = NotificationManager.IMPORTANCE_HIGH
            }
            notificationManager.createNotificationChannel(generalChannel)
        }
    }

    companion object {
        const val AZAN_CHANNEL_ID = "dhikrly_azan_alerts_v1"
        const val GENERAL_CHANNEL_ID = "dhikrly_general_notifications"
    }
}
