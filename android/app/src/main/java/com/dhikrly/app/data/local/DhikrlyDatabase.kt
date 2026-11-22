package com.dhikrly.app.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.dhikrly.app.data.local.dao.IstighfarDao
import com.dhikrly.app.data.local.dao.NimazLogDao
import com.dhikrly.app.data.local.entity.IstighfarSessionEntity
import com.dhikrly.app.data.local.entity.NimazLogEntity

@Database(
    entities = [NimazLogEntity::class, IstighfarSessionEntity::class],
    version = 1,
    exportSchema = false
)
abstract class DhikrlyDatabase : RoomDatabase() {

    abstract fun nimazLogDao(): NimazLogDao
    abstract fun istighfarDao(): IstighfarDao

    companion object {
        @Volatile
        private var INSTANCE: DhikrlyDatabase? = null

        fun getInstance(context: Context): DhikrlyDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    DhikrlyDatabase::class.java,
                    "dhikrly_local.db"
                ).fallbackToDestructiveMigration().build()
                INSTANCE = instance
                instance
            }
        }
    }
}
