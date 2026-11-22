package com.dhikrly.app.data.sync

import io.github.jan.supabase.SupabaseClient
import io.github.jan.supabase.createSupabaseClient
import io.github.jan.supabase.auth.Auth
import io.github.jan.supabase.postgrest.Postgrest
import io.github.jan.supabase.realtime.Realtime

object SupabaseClientProvider {

    // Configured with Dhikrly Supabase endpoints
    val client: SupabaseClient by lazy {
        createSupabaseClient(
            supabaseUrl = "https://your-dhikrly-id.supabase.co",
            supabaseKey = "your-anon-key"
        ) {
            install(Auth)
            install(Postgrest)
            install(Realtime)
        }
    }
}
