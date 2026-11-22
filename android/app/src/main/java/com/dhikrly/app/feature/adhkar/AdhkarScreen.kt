package com.dhikrly.app.feature.adhkar

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.dhikrly.app.ui.theme.AntiqueGold
import com.dhikrly.app.ui.theme.ForestSanctuary
import com.dhikrly.app.ui.theme.PineTeal
import com.dhikrly.app.ui.theme.VividSunnah

data class DhikrItem(
    val arabic: String,
    val transliteration: String,
    val translation: String,
    val target: Int,
    val reward: String
)

private val MORNING_ADHKAR = listOf(
    DhikrItem(
        arabic = "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
        transliteration = "Aṣbaḥnā wa-aṣbaḥa al-mulku lillāh, wal-ḥamdu lillāh, lā ilāha illallāhu waḥdahu lā sharīka lah",
        translation = "We have entered the morning and the kingdom belongs to Allah, and all praise is due to Allah.",
        target = 1,
        reward = "Sunnah protection for the day"
    ),
    DhikrItem(
        arabic = "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
        transliteration = "Subḥānallāhi wa bi-ḥamdihi",
        translation = "Glory be to Allah and His is the praise.",
        target = 100,
        reward = "Sins forgiven even if like the foam of the sea"
    ),
    DhikrItem(
        arabic = "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالإِسْلاَمِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا",
        transliteration = "Raḍītu billāhi Rabban, wa bil-Islāmi dīnan, wa bi-Muḥammadin (ṣallallāhu 'alayhi wa sallam) Nabiyyā",
        translation = "I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (pbuh) as my Prophet.",
        target = 3,
        reward = "Allah guarantees to please whoever recites this thrice"
    ),
    DhikrItem(
        arabic = "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
        transliteration = "Bismillāhilladhī lā yaḍurru ma'asmihi shay'un fil-arḍi wa lā fis-samā'i wa Huwas-Samī'ul-'Alīm",
        translation = "In the Name of Allah with Whose Name nothing can cause harm in earth or heaven.",
        target = 3,
        reward = "Protection from unexpected affliction until evening"
    )
)

private val EVENING_ADHKAR = listOf(
    DhikrItem(
        arabic = "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
        transliteration = "Amsaynā wa-amsal mulku lillāh, wal-ḥamdu lillāh, lā ilāha illallāhu waḥdahu lā sharīka lah",
        translation = "We have entered the evening and the kingdom belongs to Allah, and all praise is due to Allah.",
        target = 1,
        reward = "Sunnah sanctuary for the night"
    ),
    DhikrItem(
        arabic = "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
        transliteration = "A'ūdhu bi-kalimātillāhit-tāmmāti min sharri mā khalaq",
        translation = "I seek refuge in the perfect words of Allah from the evil of what He created.",
        target = 3,
        reward = "Protection from poison and harm overnight"
    ),
    DhikrItem(
        arabic = "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
        transliteration = "Subḥānallāhi wa bi-ḥamdihi",
        translation = "Glory be to Allah and His is the praise.",
        target = 100,
        reward = "Unsurpassed excellence on the Day of Resurrection"
    )
)

@Composable
fun AdhkarScreen() {
    val context = LocalContext.current
    var selectedTab by remember { mutableIntStateOf(0) }
    val tabTitles = listOf("Morning (الصباح)", "Evening (المساء)", "Digital Tasbīḥ")

    val morningCounts = remember { mutableStateListOf(0, 0, 0, 0) }
    val eveningCounts = remember { mutableStateListOf(0, 0, 0) }
    var tasbihCount by remember { mutableIntStateOf(0) }
    var tasbihRound by remember { mutableIntStateOf(1) }
    val tasbihPhrases = listOf("Subḥānallāh (سُبْحَانَ اللَّهِ)", "Alḥamdulillāh (الْحَمْدُ لِلَّهِ)", "Allāhu Akbar (اللَّهُ أَكْبَرُ)")
    var tasbihPhraseIndex by remember { mutableIntStateOf(0) }

    fun triggerVibrate(intensity: Int = 1) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                vm?.defaultVibrator?.vibrate(
                    VibrationEffect.createPredefined(
                        if (intensity > 1) VibrationEffect.EFFECT_HEAVY_CLICK else VibrationEffect.EFFECT_CLICK
                    )
                )
            } else {
                @Suppress("DEPRECATION")
                val v = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    v?.vibrate(VibrationEffect.createOneShot(if (intensity > 1) 40L else 18L, VibrationEffect.DEFAULT_AMPLITUDE))
                } else {
                    @Suppress("DEPRECATION")
                    v?.vibrate(20L)
                }
            }
        } catch (_: Exception) {}
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        // Header
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 16.dp)
        ) {
            Text(
                text = "Adhkār Sanctuary",
                fontSize = 24.sp,
                fontWeight = FontWeight.Black,
                color = MaterialTheme.colorScheme.onBackground
            )
            Text(
                text = "Authentic Sunnah Remembrances · 100% Offline",
                fontSize = 12.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        // Tabs
        TabRow(
            selectedTabIndex = selectedTab,
            containerColor = MaterialTheme.colorScheme.surface,
            contentColor = MaterialTheme.colorScheme.primary
        ) {
            tabTitles.forEachIndexed { index, title ->
                Tab(
                    selected = selectedTab == index,
                    onClick = {
                        selectedTab = index
                        triggerVibrate(1)
                    },
                    text = {
                        Text(
                            text = title,
                            fontSize = 12.sp,
                            fontWeight = if (selectedTab == index) FontWeight.Bold else FontWeight.Medium
                        )
                    }
                )
            }
        }

        when (selectedTab) {
            0 -> {
                // Morning Adhkar
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    itemsIndexed(MORNING_ADHKAR) { index, item ->
                        DhikrCard(
                            item = item,
                            count = morningCounts.getOrElse(index) { 0 },
                            onIncrement = {
                                if (morningCounts[index] < item.target) {
                                    morningCounts[index] += 1
                                    triggerVibrate(if (morningCounts[index] == item.target) 2 else 1)
                                }
                            },
                            onReset = {
                                morningCounts[index] = 0
                                triggerVibrate(1)
                            }
                        )
                    }
                }
            }
            1 -> {
                // Evening Adhkar
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    itemsIndexed(EVENING_ADHKAR) { index, item ->
                        DhikrCard(
                            item = item,
                            count = eveningCounts.getOrElse(index) { 0 },
                            onIncrement = {
                                if (eveningCounts[index] < item.target) {
                                    eveningCounts[index] += 1
                                    triggerVibrate(if (eveningCounts[index] == item.target) 2 else 1)
                                }
                            },
                            onReset = {
                                eveningCounts[index] = 0
                                triggerVibrate(1)
                            }
                        )
                    }
                }
            }
            2 -> {
                // Digital Tasbih Bead Counter
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(20.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.SpaceBetween
                ) {
                    // Phrase Selector
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                        shape = RoundedCornerShape(16.dp)
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(16.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text(
                                text = "Current Dhikr",
                                fontSize = 11.sp,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = tasbihPhrases[tasbihPhraseIndex],
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                        }
                    }

                    // Interactive Bead Counter
                    Box(
                        modifier = Modifier
                            .size(240.dp)
                            .clip(CircleShape)
                            .background(MaterialTheme.colorScheme.primaryContainer)
                            .border(3.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.5f), CircleShape)
                            .clickable {
                                tasbihCount += 1
                                if (tasbihCount % 33 == 0) {
                                    tasbihPhraseIndex = (tasbihPhraseIndex + 1) % tasbihPhrases.size
                                    if (tasbihPhraseIndex == 0) {
                                        tasbihRound += 1
                                    }
                                    triggerVibrate(2)
                                } else {
                                    triggerVibrate(1)
                                }
                            },
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = "$tasbihCount",
                                fontSize = 54.sp,
                                fontWeight = FontWeight.Black,
                                color = MaterialTheme.colorScheme.onPrimaryContainer
                            )
                            Text(
                                text = "Round $tasbihRound · Tap Anywhere",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                    }

                    // Reset & Controls
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 12.dp),
                        horizontalArrangement = Arrangement.SpaceEvenly,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        IconButton(
                            onClick = {
                                tasbihCount = 0
                                tasbihRound = 1
                                tasbihPhraseIndex = 0
                                triggerVibrate(1)
                            }
                        ) {
                            Icon(
                                imageVector = Icons.Default.Refresh,
                                contentDescription = "Reset Tasbih",
                                tint = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }

                        Text(
                            text = "33 Beads Cycle · Haptic Touch Enabled",
                            fontSize = 11.sp,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun DhikrCard(
    item: DhikrItem,
    count: Int,
    onIncrement: () -> Unit,
    onReset: () -> Unit
) {
    val isComplete = count >= item.target

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .clickable { onIncrement() },
        colors = CardDefaults.cardColors(
            containerColor = if (isComplete) ForestSanctuary.copy(alpha = 0.08f) else MaterialTheme.colorScheme.surface
        ),
        shape = RoundedCornerShape(20.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(18.dp)
        ) {
            // Arabic Text
            Text(
                text = item.arabic,
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Right,
                color = MaterialTheme.colorScheme.onSurface,
                lineHeight = 32.sp,
                modifier = Modifier.fillMaxWidth()
            )

            Spacer(modifier = Modifier.height(10.dp))

            // Transliteration
            Text(
                text = item.transliteration,
                fontSize = 12.sp,
                fontWeight = FontWeight.Medium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                lineHeight = 18.sp
            )

            Spacer(modifier = Modifier.height(4.dp))

            // Translation
            Text(
                text = item.translation,
                fontSize = 11.sp,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.75f),
                lineHeight = 16.sp
            )

            Spacer(modifier = Modifier.height(12.dp))

            // Progress Bar
            LinearProgressIndicator(
                progress = { (count.toFloat() / item.target.toFloat()).coerceIn(0f, 1f) },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(RoundedCornerShape(3.dp)),
                color = if (isComplete) VividSunnah else MaterialTheme.colorScheme.primary,
                trackColor = MaterialTheme.colorScheme.surfaceVariant
            )

            Spacer(modifier = Modifier.height(10.dp))

            // Counter Badge & Actions
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = item.reward,
                    fontSize = 10.sp,
                    color = AntiqueGold,
                    fontWeight = FontWeight.SemiBold
                )

                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (isComplete) {
                        Icon(
                            imageVector = Icons.Default.Check,
                            contentDescription = "Completed",
                            tint = VividSunnah,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                    }

                    Text(
                        text = "$count / ${item.target}",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Black,
                        color = if (isComplete) VividSunnah else MaterialTheme.colorScheme.primary
                    )

                    Spacer(modifier = Modifier.width(8.dp))

                    IconButton(
                        onClick = onReset,
                        modifier = Modifier.size(28.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Refresh,
                            contentDescription = "Reset item",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(14.dp)
                        )
                    }
                }
            }
        }
    }
}
