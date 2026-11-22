package com.dhikrly.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import com.dhikrly.app.feature.istighfar.IstighfarScreen
import com.dhikrly.app.ui.theme.DhikrlyTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            DhikrlyTheme(
                darkTheme = isSystemInDarkTheme(),
                dynamicColor = true // Material You dynamic wallpaper theming on Android 12+
            ) {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    // Launches with 10k Istighfār Sanctuary & Focus Lock Engine
                    IstighfarScreen()
                }
            }
        }
    }
}
