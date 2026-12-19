package com.lifegrid.wallpaper.winter

import com.lifegrid.wallpaper.engine.SceneFrameContext
import com.lifegrid.wallpaper.engine.SceneTouchEvent
import com.lifegrid.wallpaper.engine.WallpaperQualityPreset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class WinterInteractionSystemTest {
    @Test
    fun tapCreatesAProceduralCrackAndItFadesAfterTheLifetime() {
        val system = WinterInteractionSystem()
        val shaderValues = FloatArray(16)
        system.onTouch(SceneTouchEvent(1.25f, -8f, SceneTouchEvent.Action.DOWN, 1_000L))

        val count = system.writeShaderValues(1_200L, shaderValues)
        assertEquals(1, count)
        assertEquals(1.25f, shaderValues[0], 0f)
        assertEquals(-8f, shaderValues[1], 0f)
        assertTrue(shaderValues[2] in 0f..1f)
        assertTrue(shaderValues[3] in 0f..1f)

        system.update(SceneFrameContext(4.5f, 5_500L, false, WallpaperQualityPreset.BALANCED))
        assertEquals(0, system.writeShaderValues(5_500L, shaderValues))
        assertEquals(0f, shaderValues[0], 0f)
    }

    @Test
    fun dragAddsCracksAtSpacedPointsAndCapsThePool() {
        val system = WinterInteractionSystem()
        system.onTouch(SceneTouchEvent(0f, -8f, SceneTouchEvent.Action.DOWN, 1_000L))
        system.onTouch(SceneTouchEvent(0.5f, -8f, SceneTouchEvent.Action.MOVE, 1_100L))
        system.onTouch(SceneTouchEvent(1.0f, -8f, SceneTouchEvent.Action.MOVE, 1_200L))
        system.onTouch(SceneTouchEvent(1.5f, -8f, SceneTouchEvent.Action.MOVE, 1_300L))
        system.onTouch(SceneTouchEvent(2.0f, -8f, SceneTouchEvent.Action.MOVE, 1_400L))

        val values = FloatArray(16)
        val count = system.writeShaderValues(1_400L, values)
        assertEquals(4, count)
        system.onTouch(SceneTouchEvent(2f, -8f, SceneTouchEvent.Action.UP, 1_500L))
        system.onTouch(SceneTouchEvent(3f, -8f, SceneTouchEvent.Action.MOVE, 1_600L))
        assertEquals(4, system.writeShaderValues(1_600L, values))
    }
}