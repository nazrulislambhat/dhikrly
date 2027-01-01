package com.stacknothing.dhikrly

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import org.json.JSONObject
import android.widget.RemoteViews
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/**
 * Widgets B, tinted: the next prayer with a countdown, a tasbīḥ to tap, ifṭār
 * and suḥūr in Ramadan, and a duʿāʾ a day. They read what the app last wrote
 * (dhikrly_core widgetSchedule and tasbihWidgetState, through MainActivity)
 * and move on by themselves at each prayer and at midnight, with the app
 * closed. Tasbīḥ taps are kept here until the app adds them to its count.
 */
object DhikrlyWidgets {
    private const val PREFS = "dhikrly_widget"
    private const val SCHEDULE = "schedule"
    private const val TASBIH = "tasbih"
    private const val PENDING = "tasbih_pending"
    const val TAP = "com.stacknothing.dhikrly.TASBIH_TAP"
    const val TICK = "com.stacknothing.dhikrly.WIDGET_TICK"
    private val clock = SimpleDateFormat("h:mm a", Locale.US)
    private val months = listOf(
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
    )

    private data class Prayer(val name: String, val at: Long)

    private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private fun schedule(context: Context): JSONObject? =
        prefs(context).getString(SCHEDULE, null)?.let { runCatching { JSONObject(it) }.getOrNull() }

    private fun prayers(o: JSONObject?): List<Prayer> {
        val list = o?.optJSONArray("prayers") ?: return emptyList()
        return (0 until list.length()).mapNotNull {
            val p = list.optJSONObject(it) ?: return@mapNotNull null
            Prayer(p.optString("name"), p.optLong("at"))
        }
    }

    private fun openApp(context: Context, code: Int): PendingIntent = PendingIntent.getActivity(
        context,
        code,
        Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    private fun countdown(views: RemoteViews, id: Int, to: Long) {
        val base = SystemClock.elapsedRealtime() + (to - System.currentTimeMillis())
        views.setChronometer(id, base, null, true)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) views.setChronometerCountDown(id, true)
    }

    private fun ids(context: Context, cls: Class<*>): IntArray =
        AppWidgetManager.getInstance(context).getAppWidgetIds(ComponentName(context, cls))

    /** Every Dhikrly widget redrawn, and the next tick set. */
    fun refreshAll(context: Context) {
        val m = AppWidgetManager.getInstance(context)
        for (id in ids(context, NextPrayerWidget::class.java)) renderNextPrayer(context, m, id)
        for (id in ids(context, TasbihWidget::class.java)) renderTasbih(context, m, id)
        for (id in ids(context, IftarWidget::class.java)) renderIftar(context, m, id)
        for (id in ids(context, DhikrWidget::class.java)) renderDhikr(context, m, id)
        scheduleTick(context)
    }

    // ── Next prayer ───────────────────────────────────────────────────────────

    fun renderNextPrayer(context: Context, manager: AppWidgetManager, id: Int) {
        val o = schedule(context)
        val now = System.currentTimeMillis()
        val next = prayers(o).firstOrNull { it.at > now }
        val v = RemoteViews(context.packageName, R.layout.next_prayer_widget)
        if (next == null) {
            v.setTextViewText(R.id.np_label, "Prayer times")
            v.setTextViewText(R.id.np_name, "Open Dhikrly")
            v.setChronometer(R.id.np_count, SystemClock.elapsedRealtime(), null, false)
            v.setTextViewText(R.id.np_count, "")
        } else {
            val city = o?.optString("city").orEmpty()
            v.setTextViewText(R.id.np_label, if (city.isEmpty()) "Next prayer" else "Next prayer, $city")
            v.setTextViewText(R.id.np_name, "${next.name}, ${clock.format(Date(next.at))}")
            countdown(v, R.id.np_count, next.at)
            v.setContentDescription(R.id.np_root, "Next prayer, ${next.name} at ${clock.format(Date(next.at))}")
        }
        v.setOnClickPendingIntent(R.id.np_root, openApp(context, 11))
        manager.updateAppWidget(id, v)
    }

    // ── Tasbīḥ ────────────────────────────────────────────────────────────────

    /** Called by MainActivity with the app's count, after it took the taps. */
    fun saveTasbih(context: Context, json: String) {
        prefs(context).edit().putString(TASBIH, json).apply()
        refreshAll(context)
    }

    /** The taps made here since the app last took them, now taken. */
    fun takeTaps(context: Context): Int {
        val p = prefs(context)
        val n = p.getInt(PENDING, 0)
        p.edit().putInt(PENDING, 0).apply()
        return n
    }

    fun tap(context: Context) {
        val p = prefs(context)
        val o = p.getString(TASBIH, null)?.let { runCatching { JSONObject(it) }.getOrNull() } ?: JSONObject()
        // One tap as the Tasbīḥ screen counts it: a round ends at the goal,
        // and the after-prayer sequence moves on to its next dhikr.
        var count = o.optInt("count", 0) + 1
        var target = o.optInt("target", 33)
        if (target > 0 && count >= target) {
            count = 0
            if (o.optBoolean("sequence", false)) {
                val step = (o.optInt("sequenceStep", 0) + 1) % 3
                o.put("sequenceStep", step)
                target = if (step == 2) 34 else 33
                o.put("target", target)
                val names = o.optJSONArray("sequenceNames")
                if (names != null && step < names.length()) o.put("name", names.optString(step))
            }
        }
        o.put("count", count)
        p.edit().putString(TASBIH, o.toString()).putInt(PENDING, p.getInt(PENDING, 0) + 1).apply()
        val m = AppWidgetManager.getInstance(context)
        for (id in ids(context, TasbihWidget::class.java)) renderTasbih(context, m, id)
    }

    fun renderTasbih(context: Context, manager: AppWidgetManager, id: Int) {
        val o = prefs(context).getString(TASBIH, null)?.let { runCatching { JSONObject(it) }.getOrNull() }
        val count = o?.optInt("count", 0) ?: 0
        val target = o?.optInt("target", 33) ?: 33
        val name = o?.optString("name").takeUnless { it.isNullOrEmpty() } ?: "Subḥān Allāh"
        val v = RemoteViews(context.packageName, R.layout.tasbih_widget)
        v.setTextViewText(R.id.tb_count, "$count")
        v.setTextViewText(R.id.tb_name, if (target > 0) "$name, of $target" else name)
        v.setProgressBar(R.id.tb_bar, if (target > 0) target else 1, if (target > 0) count else 0, false)
        v.setContentDescription(R.id.tb_root, if (target > 0) "Count $name. $count of $target" else "Count $name. $count")
        val tap = PendingIntent.getBroadcast(
            context,
            12,
            Intent(context, TasbihWidget::class.java).setAction(TAP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        v.setOnClickPendingIntent(R.id.tb_root, tap)
        manager.updateAppWidget(id, v)
    }

    // ── Ramadan: ifṭār and suḥūr ──────────────────────────────────────────────

    fun renderIftar(context: Context, manager: AppWidgetManager, id: Int) {
        val o = schedule(context)
        val now = System.currentTimeMillis()
        val v = RemoteViews(context.packageName, R.layout.iftar_widget)
        val r = o?.optJSONObject("ramadan")
        val all = prayers(o)
        v.setOnClickPendingIntent(R.id.if_root, openApp(context, 13))
        if (r == null || all.isEmpty()) {
            v.setTextViewText(R.id.if_label, "Ramadan")
            v.setTextViewText(R.id.if_what, "")
            v.setTextViewText(R.id.if_time, "Open Dhikrly")
            v.setChronometer(R.id.if_count, SystemClock.elapsedRealtime(), null, false)
            v.setTextViewText(R.id.if_count, "")
            manager.updateAppWidget(id, v)
            return
        }
        val start = r.optLong("start")
        val length = r.optInt("length", 30)
        val day = Math.floorDiv(now - start, 86_400_000L).toInt() + 1
        if (day < 1) {
            // Before Ramadan: the days to it.
            val cal = Calendar.getInstance().apply { timeInMillis = start }
            val today = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
            }
            val days = Math.round((start - today.timeInMillis) / 86_400_000.0).toInt()
            v.setTextViewText(R.id.if_label, "Ramaḍān ${r.optInt("year")}")
            v.setTextViewText(R.id.if_what, "Begins ${cal.get(Calendar.DAY_OF_MONTH)} ${months[cal.get(Calendar.MONTH)]}")
            v.setTextViewText(R.id.if_time, if (days == 1) "Tomorrow" else "In $days days")
            v.setChronometer(R.id.if_count, SystemClock.elapsedRealtime(), null, false)
            v.setTextViewText(R.id.if_count, "")
        } else if (day > length) {
            v.setTextViewText(R.id.if_label, "Ramadan")
            v.setTextViewText(R.id.if_what, "")
            v.setTextViewText(R.id.if_time, "ʿĪd Mubārak")
            v.setChronometer(R.id.if_count, SystemClock.elapsedRealtime(), null, false)
            v.setTextViewText(R.id.if_count, "")
        } else {
            // Ifṭār is the next Maghrib; after it, suḥūr ends at the next Fajr.
            val maghrib = all.firstOrNull { it.name == "Maghrib" && it.at > now }
            val fajr = all.firstOrNull { it.name == "Fajr" && it.at > now }
            val suhoorFirst = fajr != null && (maghrib == null || fajr.at < maghrib.at)
            val next = if (suhoorFirst) fajr else maghrib
            v.setTextViewText(R.id.if_label, "Ramadan, day $day")
            v.setTextViewText(R.id.if_what, if (suhoorFirst) "Suḥūr ends" else "Ifṭār")
            if (next == null) {
                v.setTextViewText(R.id.if_time, "Open Dhikrly")
                v.setTextViewText(R.id.if_count, "")
            } else {
                v.setTextViewText(R.id.if_time, clock.format(Date(next.at)))
                countdown(v, R.id.if_count, next.at)
            }
        }
        manager.updateAppWidget(id, v)
    }

    // ── Duʿāʾ of the day ──────────────────────────────────────────────────────

    fun renderDhikr(context: Context, manager: AppWidgetManager, id: Int) {
        val o = schedule(context)
        val today = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
        val list = o?.optJSONArray("dhikr")
        val d = list?.let { a -> (0 until a.length()).mapNotNull { a.optJSONObject(it) }.firstOrNull { it.optString("date") == today } }
        val v = RemoteViews(context.packageName, R.layout.dhikr_widget)
        if (d == null) {
            v.setTextViewText(R.id.dk_ar, "")
            v.setTextViewText(R.id.dk_en, "Open Dhikrly")
            v.setTextViewText(R.id.dk_source, "")
        } else {
            v.setTextViewText(R.id.dk_ar, d.optString("ar"))
            v.setTextViewText(R.id.dk_en, d.optString("en"))
            v.setTextViewText(R.id.dk_source, d.optString("source"))
        }
        v.setOnClickPendingIntent(R.id.dk_root, openApp(context, 14))
        manager.updateAppWidget(id, v)
    }

    // ── Moving on by themselves ───────────────────────────────────────────────

    private fun tickIntent(context: Context): PendingIntent = PendingIntent.getBroadcast(
        context,
        15,
        Intent(context, NextPrayerWidget::class.java).setAction(TICK),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    /** Wakes the widgets just after the next prayer, or at midnight for the duʿāʾ. */
    private fun scheduleTick(context: Context) {
        val any = listOf(NextPrayerWidget::class.java, IftarWidget::class.java, DhikrWidget::class.java)
            .any { ids(context, it).isNotEmpty() }
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        if (!any) {
            am.cancel(tickIntent(context))
            return
        }
        val now = System.currentTimeMillis()
        val midnight = Calendar.getInstance().apply {
            add(Calendar.DAY_OF_MONTH, 1)
            set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 5); set(Calendar.MILLISECOND, 0)
        }.timeInMillis
        val next = prayers(schedule(context)).firstOrNull { it.at > now }?.at?.plus(1000)
        val at = if (next != null && next < midnight) next else midnight
        val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
        if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC, at, tickIntent(context))
        else am.setAndAllowWhileIdle(AlarmManager.RTC, at, tickIntent(context))
    }
}

class NextPrayerWidget : AppWidgetProvider() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == DhikrlyWidgets.TICK) DhikrlyWidgets.refreshAll(context) else super.onReceive(context, intent)
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = DhikrlyWidgets.refreshAll(context)
}

class TasbihWidget : AppWidgetProvider() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == DhikrlyWidgets.TAP) DhikrlyWidgets.tap(context) else super.onReceive(context, intent)
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        for (id in ids) DhikrlyWidgets.renderTasbih(context, manager, id)
    }
}

class IftarWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = DhikrlyWidgets.refreshAll(context)
}

class DhikrWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = DhikrlyWidgets.refreshAll(context)
}
