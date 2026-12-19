package com.lifegrid.wallpaper.engine

import org.junit.Assert.assertEquals
import org.junit.Test

class SceneQualityBudgetTest {
    @Test
    fun everyStaticInstanceIsKeptAtAllQualityLevels() {
        WallpaperQualityPreset.values().forEach { quality ->
            assertEquals(32_493, SceneQualityBudget.instanceCount(32_493, quality))
        }
    }

    @Test
    fun particleBudgetsFollowTheSourceQualityCountsAndLeaveOtherPointsIntact() {
        val snowfallCounts = mapOf(
            WallpaperQualityPreset.POWER_SAVING to 240,
            WallpaperQualityPreset.BALANCED to 400,
            WallpaperQualityPreset.HIGH to 620,
        )

        assertEquals(240, SceneQualityBudget.particleCount(620, snowfallCounts, WallpaperQualityPreset.POWER_SAVING))
        assertEquals(400, SceneQualityBudget.particleCount(620, snowfallCounts, WallpaperQualityPreset.BALANCED))
        assertEquals(620, SceneQualityBudget.particleCount(620, snowfallCounts, WallpaperQualityPreset.HIGH))
        assertEquals(170, SceneQualityBudget.particleCount(170, emptyMap(), WallpaperQualityPreset.POWER_SAVING))
    }
}