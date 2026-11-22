package com.dhikrly.app.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.dhikrly.app.data.local.entity.IstighfarSessionEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface IstighfarDao {
    @Query("SELECT * FROM istighfar_sessions WHERE id = 1 LIMIT 1")
    fun getSessionFlow(): Flow<IstighfarSessionEntity?>

    @Query("SELECT * FROM istighfar_sessions WHERE id = 1 LIMIT 1")
    suspend fun getSessionDirect(): IstighfarSessionEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveSession(session: IstighfarSessionEntity)
}
