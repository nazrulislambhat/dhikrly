package com.dhikrly.app

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build

class DhikrlyApplication : Application() {

    override fun onCreate() {
        super.onCreate()
        createAzanNotificationChannel()
    }

    private fun createAzanNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                AZAN_CHANNEL_ID,
                "Ṣalāh Azan Alerts",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "High-priority Islamic prayer alerts and Azan audio"
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 500, 250, 500, 250, 500)
                lockscreenVisibility = NotificationManager.IMPORTANCE_HIGH
            }

            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
        }
    }

    companion object {
        const val AZAN_CHANNEL_ID = "dhikrly_azan_alerts_v1"
    }
}
