package com.lifegrid.wallpaper.winter

import com.lifegrid.wallpaper.engine.ThemeSceneAdapter
import com.lifegrid.wallpaper.engine.ThemeSceneConfig
import com.lifegrid.wallpaper.engine.WallpaperQualityPreset

object WinterSceneAdapter : ThemeSceneAdapter {
    override val config = ThemeSceneConfig(
        themeId = "winter",
        sceneBundleAssetPath = "wallpaper/winter-scene-v1.bin",
        sceneBundleSchemaVersion = 1,
        staticFallbackAssetPath = "wallpaper/winter-static-fallback.png",
        minimumGlesVersion = 3,
        defaultQuality = WallpaperQualityPreset.BALANCED,
        palette = mapOf(
            "snow" to 0xFFF1F6FA.toInt(),
            "needle" to 0xFF193E36.toInt(),
            "ice" to 0xFF86BFD9.toInt(),
            "deepIce" to 0xFF285775.toInt(),
            "night" to 0xFF101C35.toInt(),
        ),
    )
}