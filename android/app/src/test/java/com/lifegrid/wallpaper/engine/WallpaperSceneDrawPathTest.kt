package com.lifegrid.wallpaper.engine

import org.junit.Assert.assertEquals
import org.junit.Test

class WallpaperSceneDrawPathTest {
    @Test
    fun selectsInstancedArrayAndElementDrawsFromTheGeometryStorage() {
        assertEquals(WallpaperSceneDrawPath.ARRAYS, WallpaperSceneDrawPathResolver.resolve(false, 0))
        assertEquals(WallpaperSceneDrawPath.ARRAYS_INSTANCED, WallpaperSceneDrawPathResolver.resolve(false, 1_618))
        assertEquals(WallpaperSceneDrawPath.ELEMENTS, WallpaperSceneDrawPathResolver.resolve(true, 0))
        assertEquals(WallpaperSceneDrawPath.ELEMENTS_INSTANCED, WallpaperSceneDrawPathResolver.resolve(true, 1_618))
    }
}