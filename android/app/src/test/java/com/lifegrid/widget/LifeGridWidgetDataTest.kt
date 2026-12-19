package com.lifegrid.widget

import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale
import java.util.TimeZone
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class LifeGridWidgetDataTest {
    @Test
    fun formatsTheAgeAndProgressMetricsFromLifeSummary() {
        val data = LifeGridWidgetData(
            ageYears = 30,
            ageMonths = 7,
            daysLived = 11_176,
            yearProgressPercent = 96,
            lifeProgressPercent = 34,
            targetAgeYears = 90,
            language = "vi",
            hasProfile = true,
        )

        assertEquals("tuổi", data.ageUnit)
        assertEquals("7 tháng", data.ageMonthsLabel)
        assertEquals("11.176", data.daysLivedLabel)
        assertEquals("96%", data.yearProgressLabel)
        assertEquals("34%", data.lifeProgressLabel)
    }

    @Test
    fun clampsProgressLabelsAndLocalizesEnglishAgeUnits() {
        val data = LifeGridWidgetData(
            ageYears = 1,
            ageMonths = 13,
            yearProgressPercent = 120,
            lifeProgressPercent = -5,
            language = "en",
        )

        assertEquals("year", data.ageUnit)
        assertEquals("13 months", data.ageMonthsLabel)
        assertEquals("100%", data.yearProgressLabel)
        assertEquals("0%", data.lifeProgressLabel)
    }

    @Test
    fun refreshesTheStoredProfileAgainstTheCurrentDay() {
        val today = GregorianCalendar(TimeZone.getTimeZone("UTC"), Locale.US).apply {
            clear()
            set(2026, Calendar.DECEMBER, 19, 12, 0, 0)
        }.timeInMillis

        val data = LifeGridWidgetData(
            birthDate = "1996-05-12",
            targetAgeYears = 90,
            hasProfile = true,
        ).forToday(today)

        assertEquals(30, data.ageYears)
        assertEquals(7, data.ageMonths)
        assertTrue(data.daysLived in 11_000..12_000)
        assertEquals(96, data.yearProgressPercent)
        assertEquals(34, data.lifeProgressPercent)
    }
}