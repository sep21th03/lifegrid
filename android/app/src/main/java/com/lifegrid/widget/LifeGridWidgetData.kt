package com.lifegrid.widget

import android.content.Context
import java.text.NumberFormat
import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale
import java.util.TimeZone
import kotlin.math.max
import kotlin.math.roundToInt

internal data class LifeGridWidgetData(
    val ageYears: Int = 0,
    val ageMonths: Int = 0,
    val daysLived: Int = 0,
    val yearProgressPercent: Int = 0,
    val lifeProgressPercent: Int = 0,
    val targetAgeYears: Int = 90,
    val birthDate: String = "",
    val themeLabel: String = "Winter",
    val language: String = "vi",
    val isDark: Boolean = false,
    val hasProfile: Boolean = false,
) {
    private val isVietnamese: Boolean
        get() = language.equals("vi", ignoreCase = true)

    val ageUnit: String
        get() = if (isVietnamese) "tuổi" else if (ageYears == 1) "year" else "years"

    val ageMonthsLabel: String
        get() = if (isVietnamese) "$ageMonths tháng" else "$ageMonths months"

    val daysLivedLabel: String
        get() = numberFormat().format(daysLived.coerceAtLeast(0))

    val yearProgressLabel: String
        get() = "${yearProgressPercent.coerceIn(0, 100)}%"

    val lifeProgressLabel: String
        get() = "${lifeProgressPercent.coerceIn(0, 100)}%"

    fun numberFormat(): NumberFormat = NumberFormat.getIntegerInstance(
        if (isVietnamese) Locale.forLanguageTag("vi-VN") else Locale.US,
    )

    fun forToday(nowMillis: Long = System.currentTimeMillis()): LifeGridWidgetData {
        val birthMillis = parseDate(birthDate) ?: return this
        val today = Calendar.getInstance().apply { timeInMillis = nowMillis }
        val birth = calendarAt(birthMillis)
        val todayDateMillis = utcDateMillis(
            today.get(Calendar.YEAR),
            today.get(Calendar.MONTH),
            today.get(Calendar.DAY_OF_MONTH),
        )
        val daysLived = max(0, ((todayDateMillis - birth.timeInMillis) / MILLIS_PER_DAY).toInt())
        var years = today.get(Calendar.YEAR) - birth.get(Calendar.YEAR)
        if (today.get(Calendar.MONTH) < birth.get(Calendar.MONTH) ||
            (today.get(Calendar.MONTH) == birth.get(Calendar.MONTH) && today.get(Calendar.DAY_OF_MONTH) < birth.get(Calendar.DAY_OF_MONTH))
        ) {
            years -= 1
        }
        val monthsLived = max(
            0,
            (today.get(Calendar.YEAR) - birth.get(Calendar.YEAR)) * 12 +
                today.get(Calendar.MONTH) - birth.get(Calendar.MONTH) -
                if (today.get(Calendar.DAY_OF_MONTH) < birth.get(Calendar.DAY_OF_MONTH)) 1 else 0,
        )
        val yearStart = utcDateMillis(today.get(Calendar.YEAR), Calendar.JANUARY, 1)
        val nextYearStart = utcDateMillis(today.get(Calendar.YEAR) + 1, Calendar.JANUARY, 1)
        val yearDays = ((nextYearStart - yearStart) / MILLIS_PER_DAY).toInt().coerceAtLeast(1)
        val daysThisYear = ((todayDateMillis - yearStart) / MILLIS_PER_DAY).toInt().coerceAtLeast(0)
        val totalTargetDays = (targetAgeYears.coerceAtLeast(1) * 365.25).roundToInt().coerceAtLeast(1)
        return copy(
            ageYears = years.coerceAtLeast(0),
            ageMonths = monthsLived % 12,
            daysLived = daysLived,
            yearProgressPercent = (daysThisYear * 100f / yearDays).roundToInt().coerceIn(0, 100),
            lifeProgressPercent = (daysLived * 100f / totalTargetDays).roundToInt().coerceIn(0, 100),
            hasProfile = true,
        )
    }

    companion object {
        const val PREFERENCES_NAME = "life_grid_widget_data"

        fun load(context: Context): LifeGridWidgetData {
            val preferences = context.getSharedPreferences(PREFERENCES_NAME, Context.MODE_PRIVATE)
            return LifeGridWidgetData(
                ageYears = preferences.getInt(KEY_AGE_YEARS, 0),
                ageMonths = preferences.getInt(KEY_AGE_MONTHS, 0),
                daysLived = preferences.getInt(KEY_DAYS_LIVED, 0),
                yearProgressPercent = preferences.getInt(KEY_YEAR_PROGRESS, 0),
                lifeProgressPercent = preferences.getInt(KEY_LIFE_PROGRESS, 0),
                targetAgeYears = preferences.getInt(KEY_TARGET_AGE, 90),
                birthDate = preferences.getString(KEY_BIRTH_DATE, "").orEmpty(),
                themeLabel = preferences.getString(KEY_THEME_LABEL, "Winter").orEmpty(),
                language = preferences.getString(KEY_LANGUAGE, "vi").orEmpty(),
                isDark = preferences.getBoolean(KEY_IS_DARK, false),
                hasProfile = preferences.getBoolean(KEY_HAS_PROFILE, false),
            )
        }

        private const val KEY_AGE_YEARS = "age_years"
        private const val KEY_AGE_MONTHS = "age_months"
        private const val KEY_DAYS_LIVED = "days_lived"
        private const val KEY_YEAR_PROGRESS = "year_progress"
        private const val KEY_LIFE_PROGRESS = "life_progress"
        private const val KEY_TARGET_AGE = "target_age"
        private const val KEY_BIRTH_DATE = "birth_date"
        private const val KEY_THEME_LABEL = "theme_label"
        private const val KEY_LANGUAGE = "language"
        private const val KEY_IS_DARK = "is_dark"
        private const val KEY_HAS_PROFILE = "has_profile"
        private const val MILLIS_PER_DAY = 24 * 60 * 60 * 1000L

        fun save(context: Context, data: LifeGridWidgetData) {
            context.getSharedPreferences(PREFERENCES_NAME, Context.MODE_PRIVATE).edit()
                .putInt(KEY_AGE_YEARS, data.ageYears)
                .putInt(KEY_AGE_MONTHS, data.ageMonths)
                .putInt(KEY_DAYS_LIVED, data.daysLived)
                .putInt(KEY_YEAR_PROGRESS, data.yearProgressPercent)
                .putInt(KEY_LIFE_PROGRESS, data.lifeProgressPercent)
                .putInt(KEY_TARGET_AGE, data.targetAgeYears)
                .putString(KEY_BIRTH_DATE, data.birthDate)
                .putString(KEY_THEME_LABEL, data.themeLabel)
                .putString(KEY_LANGUAGE, data.language)
                .putBoolean(KEY_IS_DARK, data.isDark)
                .putBoolean(KEY_HAS_PROFILE, data.hasProfile)
                .apply()
        }

        private fun parseDate(value: String): Long? = runCatching {
            val parts = value.split('-').map(String::toInt)
            require(parts.size == 3)
            GregorianCalendar(UTC, Locale.US).apply {
                isLenient = false
                clear()
                set(parts[0], parts[1] - 1, parts[2], 0, 0, 0)
                set(Calendar.MILLISECOND, 0)
            }.timeInMillis
        }.getOrNull()

        private fun calendarAt(timeMillis: Long): Calendar = GregorianCalendar(UTC, Locale.US).apply {
            timeInMillis = timeMillis
        }

        private fun utcDateMillis(year: Int, month: Int, day: Int): Long =
            GregorianCalendar(UTC, Locale.US).apply {
                clear()
                set(year, month, day, 0, 0, 0)
            }.timeInMillis

        private val UTC = TimeZone.getTimeZone("UTC")
    }
}