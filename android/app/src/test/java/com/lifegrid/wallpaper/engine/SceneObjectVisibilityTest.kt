package com.lifegrid.wallpaper.engine

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SceneObjectVisibilityTest {
    @Test
    fun dayAndNightOnlyObjectsFollowTheSelectedAppearance() {
        assertTrue(SceneObjectVisibility.isVisible(dayOnly = true, nightOnly = false, isDark = false))
        assertFalse(SceneObjectVisibility.isVisible(dayOnly = true, nightOnly = false, isDark = true))
        assertFalse(SceneObjectVisibility.isVisible(dayOnly = false, nightOnly = true, isDark = false))
        assertTrue(SceneObjectVisibility.isVisible(dayOnly = false, nightOnly = true, isDark = true))
        assertTrue(SceneObjectVisibility.isVisible(dayOnly = false, nightOnly = false, isDark = false))
    }
}