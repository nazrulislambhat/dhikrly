package com.stacknothing.dhikrly

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * The home-screen widget: the next prayer and its time, and on a wider widget
 * the day's five prayers with the next in tint. The app writes three days of
 * times (dhikrly_core widgetSchedule) through MainActivity; the widget moves on
 * to the next prayer by itself at each prayer time, with the app closed.
 */
class PrayerWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        for (id in ids) render(context, manager, id)
        scheduleNext(context)
    }

    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
        render(context, manager, id)
    }

    override fun onDisabled(context: Context) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        am.cancel(tickIntent(context))
    }

    companion object {
        private const val PREFS = "dhikrly_widget"
        private const val KEY = "schedule"
        private val clock = SimpleDateFormat("h:mm a", Locale.US)

        private data class Prayer(val name: String, val at: Long)

        /** Called by MainActivity with the app's newest schedule. */
        fun save(context: Context, json: String) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()
            refreshAll(context)
            DhikrlyWidgets.refreshAll(context)
        }

        fun refreshAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(ComponentName(context, PrayerWidget::class.java))
            for (id in ids) render(context, manager, id)
            if (ids.isNotEmpty()) scheduleNext(context)
        }

        private fun prayers(context: Context): Pair<String, List<Prayer>> {
            val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null)
                ?: return "" to emptyList()
            return try {
                val o = JSONObject(raw)
                val list = o.getJSONArray("prayers")
                val out = (0 until list.length()).map {
                    val p = list.getJSONObject(it)
                    Prayer(p.getString("name"), p.getLong("at"))
                }
                o.optString("city") to out
            } catch (e: Exception) {
                "" to emptyList()
            }
        }

        private fun render(context: Context, manager: AppWidgetManager, id: Int) {
            val (city, all) = prayers(context)
            val now = System.currentTimeMillis()
            val nextIndex = all.indexOfFirst { it.at > now }
            val wide = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH) >= 250
            val views = RemoteViews(context.packageName, if (wide) R.layout.prayer_widget_wide else R.layout.prayer_widget)

            if (nextIndex < 0) {
                // No times yet, or they ran out: opening the app writes new ones.
                views.setTextViewText(R.id.widget_label, "Open Dhikrly")
                views.setTextViewText(R.id.widget_name, "Prayer times")
                views.setTextViewText(R.id.widget_time, "")
            } else {
                val next = all[nextIndex]
                views.setTextViewText(R.id.widget_label, if (city.isEmpty()) "Next prayer" else "Next prayer, $city")
                views.setTextViewText(R.id.widget_name, next.name)
                views.setTextViewText(R.id.widget_time, clock.format(Date(next.at)))
                views.setContentDescription(
                    R.id.widget_root,
                    "Next prayer, ${next.name} at ${clock.format(Date(next.at))}",
                )
            }

            if (wide) {
                // The five prayers of the day the next one is in.
                val rows = listOf(
                    R.id.widget_p0 to R.id.widget_t0, R.id.widget_p1 to R.id.widget_t1,
                    R.id.widget_p2 to R.id.widget_t2, R.id.widget_p3 to R.id.widget_t3,
                    R.id.widget_p4 to R.id.widget_t4,
                )
                val start = if (nextIndex < 0) -1 else (nextIndex / 5) * 5
                val tint = context.getColor(R.color.widget_tint)
                val ink = context.getColor(R.color.widget_ink)
                val ink2 = context.getColor(R.color.widget_ink2)
                for ((i, pair) in rows.withIndex()) {
                    val p = if (start >= 0) all.getOrNull(start + i) else null
                    views.setViewVisibility(pair.first, if (p == null) View.GONE else View.VISIBLE)
                    views.setViewVisibility(pair.second, if (p == null) View.GONE else View.VISIBLE)
                    if (p == null) continue
                    val isNext = start + i == nextIndex
                    views.setTextViewText(pair.first, p.name)
                    views.setTextViewText(pair.second, clock.format(Date(p.at)).removeSuffix(" AM").removeSuffix(" PM"))
                    views.setTextColor(pair.first, if (isNext) tint else ink2)
                    views.setTextColor(pair.second, if (isNext) tint else ink)
                }
            }

            val open = PendingIntent.getActivity(
                context,
                0,
                Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )
            views.setOnClickPendingIntent(R.id.widget_root, open)
            manager.updateAppWidget(id, views)
        }

        private fun tickIntent(context: Context): PendingIntent {
            val intent = Intent(context, PrayerWidget::class.java).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
            val ids = AppWidgetManager.getInstance(context).getAppWidgetIds(ComponentName(context, PrayerWidget::class.java))
            intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
            return PendingIntent.getBroadcast(context, 7, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }

        /** Wakes the widget just after the next prayer begins. */
        private fun scheduleNext(context: Context) {
            val (_, all) = prayers(context)
            val now = System.currentTimeMillis()
            val next = all.firstOrNull { it.at > now } ?: return
            val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            val at = next.at + 1000
            val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
            if (exact) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC, at, tickIntent(context))
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC, at, tickIntent(context))
            }
        }
    }
}
