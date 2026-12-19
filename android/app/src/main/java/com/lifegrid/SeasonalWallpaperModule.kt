package com.lifegrid

import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Intent
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.lifegrid.wallpaper.SeasonalWallpaperService
import com.lifegrid.wallpaper.engine.WallpaperAppearanceMode
import com.lifegrid.wallpaper.engine.WallpaperConfigStore
import com.lifegrid.wallpaper.engine.WallpaperQualityPreset
import com.lifegrid.widget.LifeGridWidgetData
import com.lifegrid.widget.LifeGridWidgetRenderer
import java.util.Locale

class SeasonalWallpaperModule(
    private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {
    private val configStore = WallpaperConfigStore(reactContext)

    override fun getName(): String = "SeasonalWallpaperModule"

    @ReactMethod
    fun getQualityPreset(promise: Promise) {
        promise.resolve(configStore.qualityPreset().name.lowercase(Locale.ROOT))
    }

    @ReactMethod
    fun setQualityPreset(presetId: String, promise: Promise) {
        val preset = WallpaperQualityPreset.values().firstOrNull {
            it.name.lowercase(Locale.ROOT) == presetId
        }
        if (preset == null) {
            promise.reject("INVALID_WALLPAPER_PRESET", "Unknown wallpaper quality preset: $presetId")
            return
        }
        configStore.saveQualityPreset(preset)
        promise.resolve(true)
    }

    @ReactMethod
    fun setAppearanceMode(modeId: String, promise: Promise) {
        val mode = WallpaperAppearanceMode.values().firstOrNull {
            it.id.equals(modeId, ignoreCase = true)
        }
        if (mode == null) {
            promise.reject("INVALID_WALLPAPER_APPEARANCE", "Unknown wallpaper appearance mode: $modeId")
            return
        }
        configStore.saveAppearanceMode(mode)
        promise.resolve(true)
    }

    @ReactMethod
    fun updateLifeGridWidgetData(
        ageYears: Double,
        ageMonths: Double,
        daysLived: Double,
        yearProgressPercent: Double,
        lifeProgressPercent: Double,
        targetAgeYears: Double,
        birthDate: String,
        themeLabel: String,
        language: String,
        isDark: Boolean,
        hasProfile: Boolean,
        promise: Promise,
    ) {
        LifeGridWidgetData.save(
            reactContext,
            LifeGridWidgetData(
                ageYears = ageYears.toInt().coerceAtLeast(0),
                ageMonths = ageMonths.toInt().coerceIn(0, 11),
                daysLived = daysLived.toInt().coerceAtLeast(0),
                yearProgressPercent = yearProgressPercent.toInt().coerceIn(0, 100),
                lifeProgressPercent = lifeProgressPercent.toInt().coerceIn(0, 100),
                targetAgeYears = targetAgeYears.toInt().coerceAtLeast(1),
                birthDate = birthDate,
                themeLabel = themeLabel,
                language = language,
                isDark = isDark,
                hasProfile = hasProfile,
            ),
        )
        LifeGridWidgetRenderer.updateAll(reactContext)
        promise.resolve(true)
    }

    @ReactMethod
    fun openWallpaperPreview(promise: Promise) {
        try {
            configStore.saveThemeId(WINTER_THEME_ID)
            val intent = Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).apply {
                putExtra(
                    WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                    ComponentName(reactContext, SeasonalWallpaperService::class.java),
                )
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (error: Exception) {
            promise.reject("WALLPAPER_PREVIEW_FAILED", error.message, error)
        }
    }

    private companion object {
        const val WINTER_THEME_ID = "winter"
    }
}