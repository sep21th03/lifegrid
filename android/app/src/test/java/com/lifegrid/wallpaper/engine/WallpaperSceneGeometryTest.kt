package com.lifegrid.wallpaper.engine

import java.nio.FloatBuffer
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test

class WallpaperSceneGeometryTest {
    @Test
    fun instanceBoundsRetainEverySourceTransformAndScale() {
        val model = identityMatrix().also { it[12] = 1f }
        val instances = FloatBuffer.wrap(
            identityMatrix().also { it[12] = -2f } + identityMatrix().also {
                it[0] = 2f
                it[5] = 2f
                it[10] = 2f
                it[12] = 2f
            },
        )
        val bounds = WallpaperGeometryBounds(
            minimum = floatArrayOf(-0.5f, -0.5f, -0.5f),
            maximum = floatArrayOf(0.5f, 0.5f, 0.5f),
            center = floatArrayOf(0f, 0f, 0f),
            radius = 0.8660254f,
        )

        val sphere = WallpaperSceneGeometryMath.instancedSphere(bounds, model, instances, instanceCount = 2)

        assertArrayEquals(floatArrayOf(1f, 0f, 0f), sphere.center, 0.0001f)
        assertEquals(3.7321f, sphere.radius, 0.001f)
    }

    private fun identityMatrix(): FloatArray = floatArrayOf(
        1f, 0f, 0f, 0f,
        0f, 1f, 0f, 0f,
        0f, 0f, 1f, 0f,
        0f, 0f, 0f, 1f,
    )
}