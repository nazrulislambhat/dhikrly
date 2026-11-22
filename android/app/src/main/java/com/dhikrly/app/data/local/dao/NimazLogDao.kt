package com.dhikrly.app.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.dhikrly.app.data.local.entity.NimazLogEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface NimazLogDao {
    @Query("SELECT * FROM nimaz_logs WHERE date = :date LIMIT 1")
    fun getLogForDate(date: String): Flow<NimazLogEntity?>

    @Query("SELECT * FROM nimaz_logs WHERE isSynced = 0")
    suspend fun getPendingUnsyncedLogs(): List<NimazLogEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertLog(log: NimazLogEntity)

    @Query("UPDATE nimaz_logs SET isSynced = 1 WHERE date = :date")
    suspend fun markAsSynced(date: String)
}
