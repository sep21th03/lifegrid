package com.lifegrid.wallpaper.engine

import org.junit.Assert.assertEquals
import org.junit.Test

class WallpaperMaterialSideTest {
    @Test
    fun keepsThreeJsFrontBackAndDoubleSideSemantics() {
        assertEquals(WallpaperMaterialSide.FRONT, WallpaperMaterialSide.fromThreeJsId(0))
        assertEquals(WallpaperMaterialSide.BACK, WallpaperMaterialSide.fromThreeJsId(1))
        assertEquals(WallpaperMaterialSide.DOUBLE, WallpaperMaterialSide.fromThreeJsId(2))
        assertEquals(WallpaperMaterialSide.FRONT, WallpaperMaterialSide.fromThreeJsId(-1))
    }
}