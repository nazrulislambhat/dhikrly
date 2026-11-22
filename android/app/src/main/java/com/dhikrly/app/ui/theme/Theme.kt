package com.dhikrly.app.ui.theme

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

// Dark Mode Sanctuary Scheme with AMOLED blacks
private val DarkColorScheme = darkColorScheme(
    primary = ForestSanctuary,
    onPrimary = MintHighlight,
    primaryContainer = DeepPineContainer,
    onPrimaryContainer = MintHighlight,
    secondary = AppleSage,
    onSecondary = PineTeal,
    tertiary = AntiqueGold,
    background = AmoledBlack,
    surface = MidnightSurface,
    onBackground = MintHighlight,
    onSurface = MintHighlight
)

// Light Mode Sanctuary Scheme
private val LightColorScheme = lightColorScheme(
    primary = ForestSanctuary,
    onPrimary = MintHighlight,
    primaryContainer = Color(0xFFD4EDE2),
    onPrimaryContainer = PineTeal,
    secondary = AppleSage,
    onSecondary = PineTeal,
    tertiary = AntiqueGold,
    background = Color(0xFFFBFDF9),
    surface = Color(0xFFFFFFFF),
    onBackground = PineTeal,
    onSurface = PineTeal
)

@Composable
fun DhikrlyTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    dynamicColor: Boolean = true,
    content: @Composable () -> Unit
) {
    val colorScheme = when {
        // Material You Dynamic Palette (Android 12+, API 31+)
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        darkTheme -> DarkColorScheme
        else -> LightColorScheme
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        content = content
    )
}
