package com.lifegrid.wallpaper.engine

import android.content.Context
import java.util.Locale

class WallpaperConfigStore(context: Context) {
    private val preferences = context.getSharedPreferences(PREFERENCES_NAME, Context.MODE_PRIVATE)

    fun saveQualityPreset(preset: WallpaperQualityPreset) {
        preferences.edit().putString(KEY_QUALITY_PRESET, preset.name.lowercase(Locale.ROOT)).apply()
    }

    fun qualityPreset(): WallpaperQualityPreset {
        val stored = preferences.getString(KEY_QUALITY_PRESET, null)
        return WallpaperQualityPreset.values().firstOrNull { it.name.lowercase(Locale.ROOT) == stored }
            ?: WallpaperQualityPreset.BALANCED
    }

    fun saveAppearanceMode(mode: WallpaperAppearanceMode) {
        preferences.edit().putString(KEY_APPEARANCE_MODE, mode.id).apply()
    }

    fun appearanceMode(): WallpaperAppearanceMode =
        WallpaperAppearanceMode.fromId(preferences.getString(KEY_APPEARANCE_MODE, null))

    fun saveThemeId(themeId: String) {
        preferences.edit().putString(KEY_THEME_ID, themeId).apply()
    }

    fun themeId(): String = preferences.getString(KEY_THEME_ID, DEFAULT_THEME_ID) ?: DEFAULT_THEME_ID

    private companion object {
        const val PREFERENCES_NAME = "seasonal_wallpaper"
        const val KEY_THEME_ID = "theme_id"
        const val KEY_QUALITY_PRESET = "quality_preset"
        const val KEY_APPEARANCE_MODE = "appearance_mode"
        const val DEFAULT_THEME_ID = "winter"
    }
}