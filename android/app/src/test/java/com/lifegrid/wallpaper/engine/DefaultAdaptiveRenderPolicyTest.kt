package com.lifegrid.wallpaper.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class DefaultAdaptiveRenderPolicyTest {
    @Test
    fun usesInteractionAnimationAndIdleFrameTargets() {
        val policy = DefaultAdaptiveRenderPolicy()

        assertEquals(30, policy.decide(state(interactionActive = true)).targetFramesPerSecond)
        assertEquals(15, policy.decide(state()).targetFramesPerSecond)
        assertEquals(3, policy.decide(state(idleMillis = 10_000L)).targetFramesPerSecond)
        assertEquals(5, policy.decide(state(batterySaver = true)).targetFramesPerSecond)
    }

    @Test
    fun stopsWhenHiddenOrScreenIsOff() {
        val policy = DefaultAdaptiveRenderPolicy()

        assertFalse(policy.decide(state(visible = false)).shouldRender)
        assertFalse(policy.decide(state(screenOn = false)).shouldRender)
    }

    @Test
    fun moderateThermalDownshiftsQualityAndFrameRate() {
        val policy = DefaultAdaptiveRenderPolicy(WallpaperQualityPreset.HIGH)
        val decision = policy.decide(state(thermalStatus = 2, interactionActive = true))

        assertEquals(10, decision.targetFramesPerSecond)
        assertEquals(WallpaperQualityPreset.BALANCED, decision.quality)
        assertTrue(decision.animate)
    }

    @Test
    fun severeThermalDrawsOneStaticFrameAndRecoversAfterHysteresis() {
        val policy = DefaultAdaptiveRenderPolicy(WallpaperQualityPreset.HIGH)
        val firstSevere = policy.decide(state(thermalStatus = 3, nowMillis = 1_000L))
        val continuedSevere = policy.decide(state(thermalStatus = 3, nowMillis = 2_000L))

        assertTrue(firstSevere.shouldRender)
        assertEquals(0, firstSevere.targetFramesPerSecond)
        assertFalse(firstSevere.animate)
        assertFalse(continuedSevere.shouldRender)

        assertFalse(policy.decide(state(thermalStatus = 1, nowMillis = 3_000L)).shouldRender)
        assertFalse(policy.decide(state(thermalStatus = 1, nowMillis = 32_999L)).shouldRender)
        val recovered = policy.decide(state(thermalStatus = 1, nowMillis = 33_000L))
        assertTrue(recovered.shouldRender)
        assertEquals(15, recovered.targetFramesPerSecond)
        assertEquals(WallpaperQualityPreset.HIGH, recovered.quality)
    }

    @Test
    fun framePressureDownshiftsAndStableFramesRestoreQuality() {
        val policy = DefaultAdaptiveRenderPolicy(WallpaperQualityPreset.HIGH)
        repeat(3) { policy.decide(state(previousFrameTimeMillis = 160f, nowMillis = it * 100L)) }
        assertEquals(WallpaperQualityPreset.BALANCED, policy.decide(state(nowMillis = 500L)).quality)

        var decision = policy.decide(state(previousFrameTimeMillis = 1f, nowMillis = 1_000L))
        repeat(119) { decision = policy.decide(state(previousFrameTimeMillis = 1f, nowMillis = 1_001L + it)) }
        assertEquals(WallpaperQualityPreset.HIGH, decision.quality)
    }

    @Test
    fun thermalQualityRecoveryUsesASeparateStableWindow() {
        val policy = DefaultAdaptiveRenderPolicy(WallpaperQualityPreset.HIGH)
        assertEquals(WallpaperQualityPreset.BALANCED, policy.decide(state(thermalStatus = 2, nowMillis = 1_000L)).quality)
        assertEquals(WallpaperQualityPreset.BALANCED, policy.decide(state(nowMillis = 2_000L)).quality)
        assertEquals(WallpaperQualityPreset.HIGH, policy.decide(state(nowMillis = 22_000L)).quality)
    }

    private fun state(
        visible: Boolean = true,
        screenOn: Boolean = true,
        batterySaver: Boolean = false,
        interactionActive: Boolean = false,
        idleMillis: Long = 0L,
        thermalStatus: Int = 0,
        previousFrameTimeMillis: Float = 0f,
        nowMillis: Long = 1_000L,
    ) = WallpaperRuntimeState(
        visible = visible,
        screenOn = screenOn,
        batterySaver = batterySaver,
        interactionActive = interactionActive,
        idleMillis = idleMillis,
        thermalStatus = thermalStatus,
        previousFrameTimeMillis = previousFrameTimeMillis,
        nowMillis = nowMillis,
    )
}