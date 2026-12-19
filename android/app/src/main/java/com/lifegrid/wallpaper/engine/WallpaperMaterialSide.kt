package com.lifegrid.wallpaper.engine

internal enum class WallpaperMaterialSide(val threeJsId: Int) {
    FRONT(0),
    BACK(1),
    DOUBLE(2);

    companion object {
        fun fromThreeJsId(value: Int): WallpaperMaterialSide =
            values().firstOrNull { it.threeJsId == value } ?: FRONT
    }
}