package com.lifegrid.wallpaper.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class WallpaperAppearanceModeTest {
    @Test
    fun systemModeFollowsAndroidWhileExplicitModesOverrideIt() {
        assertTrue(WallpaperAppearanceMode.SYSTEM.isDark(systemIsDark = true))
        assertFalse(WallpaperAppearanceMode.SYSTEM.isDark(systemIsDark = false))
        assertFalse(WallpaperAppearanceMode.LIGHT.isDark(systemIsDark = true))
        assertTrue(WallpaperAppearanceMode.DARK.isDark(systemIsDark = false))
    }

    @Test
    fun unsupportedStoredValuesFallBackToSystemMode() {
        assertEquals(WallpaperAppearanceMode.SYSTEM, WallpaperAppearanceMode.fromId("unsupported"))
        assertEquals(WallpaperAppearanceMode.LIGHT, WallpaperAppearanceMode.fromId("light"))
    }
}