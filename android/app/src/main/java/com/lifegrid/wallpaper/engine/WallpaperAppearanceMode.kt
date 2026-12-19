package com.lifegrid.wallpaper.engine

enum class WallpaperAppearanceMode(val id: String) {
    SYSTEM("system"),
    LIGHT("light"),
    DARK("dark");

    fun isDark(systemIsDark: Boolean): Boolean = when (this) {
        SYSTEM -> systemIsDark
        LIGHT -> false
        DARK -> true
    }

    companion object {
        fun fromId(value: String?): WallpaperAppearanceMode =
            values().firstOrNull { it.id.equals(value, ignoreCase = true) } ?: SYSTEM
    }
}