package com.lifegrid.wallpaper.engine

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test

class WallpaperSceneLightingTest {
    @Test
    fun readsTheSourceLightRigForBothAppearancesAndUsesLinearSrgbColors() {
        val lighting = WallpaperSceneLighting(
            day = sourcePreset(
                sky = SceneColorMath.linearRgb("#eaf5ff"),
                sunColor = SceneColorMath.linearRgb("#ffedcf"),
                sunIntensity = 1.75f,
                sunPosition = floatArrayOf(-16f, 26f, 19f),
                fogColor = SceneColorMath.linearRgb("#cfe3f2"),
            ),
            night = sourcePreset(
                sky = SceneColorMath.linearRgb("#8297bd"),
                sunColor = SceneColorMath.linearRgb("#b8c9f1"),
                sunIntensity = 0.48f,
                sunPosition = floatArrayOf(-16f, 26f, 19f),
                fogColor = SceneColorMath.linearRgb("#172744"),
            ),
            exposure = 1.08f,
        )

        assertEquals(1.08f, lighting.exposure, 0.0001f)
        assertEquals(1.75f, lighting.preset(isDark = false).sunIntensity, 0.0001f)
        assertEquals(0.48f, lighting.preset(isDark = true).sunIntensity, 0.0001f)
        assertArrayEquals(SceneColorMath.linearRgb(234, 245, 255), lighting.preset(false).hemisphereSkyColor, 0.0001f)
        assertArrayEquals(floatArrayOf(-16f, 26f, 19f), lighting.preset(false).sunPosition, 0.0001f)
        assertEquals(0.009f, lighting.preset(true).fogDensity, 0.0001f)
    }

    private fun sourcePreset(
        sky: FloatArray,
        sunColor: FloatArray,
        sunIntensity: Float,
        sunPosition: FloatArray,
        fogColor: FloatArray,
    ) = WallpaperSceneLighting.Preset(
        hemisphereSkyColor = sky,
        hemisphereGroundColor = SceneColorMath.linearRgb("#66869a"),
        hemisphereIntensity = 1.35f,
        sunColor = sunColor,
        sunIntensity = sunIntensity,
        sunPosition = sunPosition,
        fillColor = SceneColorMath.linearRgb("#a6d7f0"),
        fillIntensity = 0.66f,
        fillPosition = floatArrayOf(15f, 11f, -25f),
        pointLightColor = SceneColorMath.linearRgb("#b5eaff"),
        pointLightIntensity = 0.35f,
        pointLightPosition = floatArrayOf(0f, 8f, -16f),
        pointLightDistance = 75f,
        fogColor = fogColor,
        fogDensity = 0.009f,
    )
}