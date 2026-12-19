package com.lifegrid.wallpaper.engine

internal object SceneObjectVisibility {
    fun isVisible(dayOnly: Boolean, nightOnly: Boolean, isDark: Boolean): Boolean =
        !(dayOnly && isDark) && !(nightOnly && !isDark)
}