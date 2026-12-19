package com.lifegrid.wallpaper.engine

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class WallpaperResourcePolicyTest {
    @Test
    fun releasesGpuResourcesOnlyWhenTheAppliedWallpaperIsHidden() {
        assertTrue(WallpaperResourcePolicy.shouldReleaseRenderer(isRenderVisible = false, isPreview = false))
        assertFalse(WallpaperResourcePolicy.shouldReleaseRenderer(isRenderVisible = true, isPreview = false))
        assertFalse(WallpaperResourcePolicy.shouldReleaseRenderer(isRenderVisible = false, isPreview = true))
    }
}