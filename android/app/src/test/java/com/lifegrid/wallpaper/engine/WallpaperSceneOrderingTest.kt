package com.lifegrid.wallpaper.engine

import org.junit.Assert.assertEquals
import org.junit.Test

class WallpaperSceneOrderingTest {
    @Test
    fun opaqueObjectsFollowSourceRenderOrderThenMaterialAllocationOrder() {
        val source = listOf(
            DrawObject("snow", renderOrder = 0, materialOrder = 18),
            DrawObject("needles", renderOrder = 0, materialOrder = 12),
            DrawObject("foreground", renderOrder = -1, materialOrder = 40),
        )

        val ordered = WallpaperSceneOrdering.sortOpaque(source) {
            WallpaperOpaqueSortKey(it.renderOrder, it.materialOrder, it.sourceOrder)
        }

        assertEquals(listOf("foreground", "needles", "snow"), ordered.map { it.name })
    }

    private data class DrawObject(
        val name: String,
        val renderOrder: Int,
        val materialOrder: Int,
        val sourceOrder: Int = 0,
    )
}