package com.lifegrid.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.widget.RemoteViews
import com.lifegrid.MainActivity
import com.lifegrid.R

abstract class LifeGridWidgetProvider : AppWidgetProvider() {
    protected abstract val widgetKind: LifeGridWidgetKind

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        LifeGridWidgetRenderer.updateAll(context)
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, appWidgetIds: IntArray) {
        LifeGridWidgetRenderer.update(context, manager, appWidgetIds, widgetKind)
    }
}

class LifeGridLargeWidgetProvider : LifeGridWidgetProvider() {
    override val widgetKind = LifeGridWidgetKind.LARGE
}

class LifeGridWideWidgetProvider : LifeGridWidgetProvider() {
    override val widgetKind = LifeGridWidgetKind.WIDE
}

class LifeGridAgeWidgetProvider : LifeGridWidgetProvider() {
    override val widgetKind = LifeGridWidgetKind.AGE
}

class LifeGridMetricsWidgetProvider : LifeGridWidgetProvider() {
    override val widgetKind = LifeGridWidgetKind.METRICS
}

enum class LifeGridWidgetKind(val layoutId: Int, val panelId: Int) {
    LARGE(R.layout.widget_life_large, R.id.widget_info_panel),
    WIDE(R.layout.widget_life_wide, R.id.widget_info_panel),
    AGE(R.layout.widget_life_age, R.id.widget_age_panel),
    METRICS(R.layout.widget_life_metrics, R.id.widget_info_panel),
}

internal object LifeGridWidgetRenderer {
    fun update(context: Context, manager: AppWidgetManager, ids: IntArray, kind: LifeGridWidgetKind) {
        val data = LifeGridWidgetData.load(context).forToday()
        ids.forEach { id -> manager.updateAppWidget(id, createViews(context, data, kind)) }
    }

    fun updateAll(context: Context) {
        val manager = AppWidgetManager.getInstance(context)
        WIDGETS.forEach { (providerClass, kind) ->
            val component = ComponentName(context, providerClass)
            val ids = manager.getAppWidgetIds(component)
            if (ids.isNotEmpty()) update(context, manager, ids, kind)
        }
    }

    private fun createViews(context: Context, data: LifeGridWidgetData, kind: LifeGridWidgetKind): RemoteViews {
        val views = RemoteViews(context.packageName, kind.layoutId)
        val primary = if (data.isDark) Color.WHITE else Color.rgb(19, 48, 73)
        val secondary = if (data.isDark) Color.rgb(213, 230, 244) else Color.rgb(63, 95, 119)
        views.setInt(
            R.id.widget_root,
            "setBackgroundResource",
            if (data.isDark) R.drawable.widget_card_dark else R.drawable.widget_card_light,
        )
        views.setInt(
            kind.panelId,
            "setBackgroundResource",
            if (data.isDark) R.drawable.widget_panel_dark else R.drawable.widget_panel_light,
        )
        views.setInt(
            R.id.widget_scene_scrim,
            "setBackgroundColor",
            if (data.isDark) 0x44071931 else 0x120b2743,
        )
        views.setImageViewResource(R.id.widget_scene_image, R.drawable.widget_winter_scene)
        when (kind) {
            LifeGridWidgetKind.LARGE -> {
                setAge(views, data)
                setAllMetrics(views, data, primary, secondary)
                setBadge(views, data)
            }
            LifeGridWidgetKind.WIDE -> {
                setAge(views, data)
                setWideMetrics(views, data, primary, secondary)
                setBadge(views, data)
            }
            LifeGridWidgetKind.AGE -> setAge(views, data)
            LifeGridWidgetKind.METRICS -> setDaysAndYearProgress(views, data, primary, secondary, showProgress = true)
        }
        val openApp = PendingIntent.getActivity(
            context,
            kind.ordinal,
            Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        views.setOnClickPendingIntent(R.id.widget_root, openApp)
        return views
    }

    private fun setAge(views: RemoteViews, data: LifeGridWidgetData) {
        val primary = if (data.isDark) Color.WHITE else Color.rgb(19, 48, 73)
        val secondary = if (data.isDark) Color.rgb(213, 230, 244) else Color.rgb(63, 95, 119)
        views.setTextColor(R.id.widget_age_value, primary)
        views.setTextColor(R.id.widget_age_unit, secondary)
        views.setTextColor(R.id.widget_months, secondary)
        views.setTextViewText(R.id.widget_age_value, if (data.hasProfile) data.ageYears.toString() else "—")
        views.setTextViewText(R.id.widget_age_unit, data.ageUnit)
        views.setTextViewText(R.id.widget_months, data.ageMonthsLabel)
    }

    private fun setDaysAndYearProgress(
        views: RemoteViews,
        data: LifeGridWidgetData,
        primary: Int,
        secondary: Int,
        showProgress: Boolean,
    ) {
        views.setTextColor(R.id.widget_days_value, primary)
        views.setTextColor(R.id.widget_days_label, secondary)
        views.setTextColor(R.id.widget_year_value, primary)
        views.setTextColor(R.id.widget_year_label, secondary)
        views.setTextViewText(R.id.widget_days_value, data.daysLivedLabel)
        views.setTextViewText(R.id.widget_days_label, if (data.language == "vi") "ngày đã sống" else "days lived")
        views.setTextViewText(R.id.widget_year_value, data.yearProgressLabel)
        views.setTextViewText(R.id.widget_year_label, if (data.language == "vi") "hành trình" else "year")
        if (showProgress) {
            views.setProgressBar(R.id.widget_year_progress, 100, data.yearProgressPercent.coerceIn(0, 100), false)
        }
    }

    private fun setAllMetrics(
        views: RemoteViews,
        data: LifeGridWidgetData,
        primary: Int,
        secondary: Int,
    ) {
        setDaysAndYearProgress(views, data, primary, secondary, showProgress = false)
        views.setTextColor(R.id.widget_life_value, primary)
        views.setTextColor(R.id.widget_life_label, secondary)
        views.setTextViewText(R.id.widget_life_value, data.lifeProgressLabel)
        views.setTextViewText(R.id.widget_life_label, if (data.language == "vi") "cuộc đời" else "life")
        views.setProgressBar(R.id.widget_life_progress, 100, data.lifeProgressPercent.coerceIn(0, 100), false)
    }

    private fun setWideMetrics(
        views: RemoteViews,
        data: LifeGridWidgetData,
        primary: Int,
        secondary: Int,
    ) {
        setDaysAndYearProgress(views, data, primary, secondary, showProgress = false)
        views.setTextColor(R.id.widget_life_value, primary)
        views.setTextColor(R.id.widget_life_label, secondary)
        views.setTextViewText(R.id.widget_life_value, data.lifeProgressLabel)
        views.setTextViewText(R.id.widget_life_label, if (data.language == "vi") "cuộc đời" else "life")
        views.setProgressBar(R.id.widget_life_progress, 100, data.lifeProgressPercent.coerceIn(0, 100), false)
    }

    private fun setBadge(views: RemoteViews, data: LifeGridWidgetData) {
        views.setTextColor(R.id.widget_badge, if (data.isDark) Color.WHITE else Color.rgb(36, 82, 112))
        views.setTextViewText(R.id.widget_badge, data.themeLabel)
    }

    private val WIDGETS = listOf(
        LifeGridLargeWidgetProvider::class.java to LifeGridWidgetKind.LARGE,
        LifeGridWideWidgetProvider::class.java to LifeGridWidgetKind.WIDE,
        LifeGridAgeWidgetProvider::class.java to LifeGridWidgetKind.AGE,
        LifeGridMetricsWidgetProvider::class.java to LifeGridWidgetKind.METRICS,
    )
}