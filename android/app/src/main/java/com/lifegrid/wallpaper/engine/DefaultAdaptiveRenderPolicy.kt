package com.lifegrid.wallpaper.engine

class DefaultAdaptiveRenderPolicy(
    initialQuality: WallpaperQualityPreset = WallpaperQualityPreset.BALANCED,
) : AdaptiveRenderPolicy {
    private var requestedQuality = initialQuality
    private var currentQuality = initialQuality
    private var severeThermalPaused = false
    private var severeStaticFrameSubmitted = false
    private var thermalStableSinceMillis = 0L
    private var slowFrameCount = 0
    private var stableFrameCount = 0

    fun setQualityPreset(preset: WallpaperQualityPreset) {
        requestedQuality = preset
        if (!severeThermalPaused) currentQuality = preset
        slowFrameCount = 0
        stableFrameCount = 0
    }

    override fun decide(state: WallpaperRuntimeState): RenderDecision {
        if (!state.visible || !state.screenOn) {
            return RenderDecision(false, 0, currentQuality, false)
        }

        if (state.thermalStatus >= ThermalStatus.SEVERE) {
            thermalStableSinceMillis = 0L
            severeThermalPaused = true
            currentQuality = lowerQuality(lowerQuality(requestedQuality))
            if (!severeStaticFrameSubmitted) {
                severeStaticFrameSubmitted = true
                return RenderDecision(true, 0, currentQuality, false)
            }
            return RenderDecision(false, 0, currentQuality, false)
        }

        if (severeThermalPaused) {
            if (state.thermalStatus > ThermalStatus.LIGHT) {
                thermalStableSinceMillis = 0L
                return RenderDecision(false, 0, currentQuality, false)
            }
            if (thermalStableSinceMillis == 0L) thermalStableSinceMillis = state.nowMillis
            if (state.nowMillis - thermalStableSinceMillis < THERMAL_RECOVERY_MILLIS) {
                return RenderDecision(false, 0, currentQuality, false)
            }
            severeThermalPaused = false
            severeStaticFrameSubmitted = false
            thermalStableSinceMillis = 0L
            currentQuality = requestedQuality
        }

        val thermalLimited = state.thermalStatus >= ThermalStatus.MODERATE
        if (thermalLimited) {
            thermalStableSinceMillis = 0L
            currentQuality = lowerQuality(requestedQuality)
        } else if (currentQuality != requestedQuality) {
            if (thermalStableSinceMillis == 0L) thermalStableSinceMillis = state.nowMillis
            if (state.nowMillis - thermalStableSinceMillis >= QUALITY_RECOVERY_MILLIS) {
                currentQuality = requestedQuality
                thermalStableSinceMillis = 0L
            }
        }

        val targetFramesPerSecond = when {
            state.batterySaver -> 5
            state.interactionActive -> 30
            state.idleMillis >= IDLE_FRAME_DROP_MILLIS -> IDLE_FRAMES_PER_SECOND
            else -> 15
        }.let { requested ->
            when {
                state.thermalStatus >= ThermalStatus.MODERATE -> minOf(requested, 10)
                state.previousFrameTimeMillis > 1000f / requested * FRAME_PRESSURE_RATIO -> minOf(requested, 10)
                else -> requested
            }
        }

        updateFrameQuality(state, targetFramesPerSecond, thermalLimited)
        return RenderDecision(true, targetFramesPerSecond, currentQuality, true)
    }

    private fun updateFrameQuality(state: WallpaperRuntimeState, targetFramesPerSecond: Int, thermalLimited: Boolean) {
        if (thermalLimited || state.batterySaver) {
            slowFrameCount = 0
            stableFrameCount = 0
            return
        }
        val frameBudgetMillis = 1000f / targetFramesPerSecond
        when {
            state.previousFrameTimeMillis > frameBudgetMillis * FRAME_PRESSURE_RATIO -> {
                slowFrameCount++
                stableFrameCount = 0
                if (slowFrameCount >= SLOW_FRAME_THRESHOLD) {
                    currentQuality = lowerQuality(currentQuality)
                    slowFrameCount = 0
                }
            }
            state.previousFrameTimeMillis in 0f..(frameBudgetMillis * FRAME_STABLE_RATIO) -> {
                stableFrameCount++
                slowFrameCount = 0
                if (stableFrameCount >= STABLE_FRAME_THRESHOLD && currentQuality.level < requestedQuality.level) {
                    currentQuality = WallpaperQualityPreset.values().first { it.level == currentQuality.level + 1 }
                    stableFrameCount = 0
                }
            }
            else -> {
                slowFrameCount = 0
                stableFrameCount = 0
            }
        }
    }

    private fun lowerQuality(preset: WallpaperQualityPreset): WallpaperQualityPreset =
        WallpaperQualityPreset.values().firstOrNull { it.level == preset.level - 1 } ?: WallpaperQualityPreset.POWER_SAVING

    private object ThermalStatus {
        const val LIGHT = 1
        const val MODERATE = 2
        const val SEVERE = 3
    }

    private companion object {
        const val IDLE_FRAME_DROP_MILLIS = 10_000L
        const val IDLE_FRAMES_PER_SECOND = 3
        const val FRAME_PRESSURE_RATIO = 1.25f
        const val FRAME_STABLE_RATIO = 0.75f
        const val SLOW_FRAME_THRESHOLD = 3
        const val STABLE_FRAME_THRESHOLD = 120
        const val THERMAL_RECOVERY_MILLIS = 30_000L
        const val QUALITY_RECOVERY_MILLIS = 20_000L
    }
}