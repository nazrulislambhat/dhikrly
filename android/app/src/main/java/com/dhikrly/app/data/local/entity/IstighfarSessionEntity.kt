package com.dhikrly.app.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "istighfar_sessions")
data class IstighfarSessionEntity(
    @PrimaryKey val id: Int = 1, // Singleton session state
    val count: Int = 0,
    val target: Int = 10000,
    val completedRounds: Int = 0,
    val selectedFormulaId: String = "astaghfirullah",
    val isHardenedLocked: Boolean = false,
    val lockStartedAt: Long? = null,
    val lockExpiresAt: Long? = null,
    val lastUpdated: Long = System.currentTimeMillis(),
    val isSynced: Boolean = false
)
