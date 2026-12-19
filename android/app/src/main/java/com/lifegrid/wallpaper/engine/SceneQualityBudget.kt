package com.lifegrid.wallpaper.engine

internal object SceneQualityBudget {
    fun instanceCount(sourceCount: Int, quality: WallpaperQualityPreset): Int = when (quality) {
        WallpaperQualityPreset.POWER_SAVING,
        WallpaperQualityPreset.BALANCED,
        WallpaperQualityPreset.HIGH,
        -> sourceCount.coerceAtLeast(0)
    }

    fun particleCount(
        sourceCount: Int,
        countByQuality: Map<WallpaperQualityPreset, Int>,
        quality: WallpaperQualityPreset,
    ): Int = minOf(sourceCount.coerceAtLeast(0), countByQuality[quality] ?: sourceCount.coerceAtLeast(0))
        .coerceAtLeast(0)
}