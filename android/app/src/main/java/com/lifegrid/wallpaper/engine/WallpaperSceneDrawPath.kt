package com.lifegrid.wallpaper.engine

internal enum class WallpaperSceneDrawPath {
    ARRAYS,
    ARRAYS_INSTANCED,
    ELEMENTS,
    ELEMENTS_INSTANCED,
}

internal object WallpaperSceneDrawPathResolver {
    fun resolve(hasIndexBuffer: Boolean, instanceCount: Int): WallpaperSceneDrawPath = when {
        hasIndexBuffer && instanceCount > 0 -> WallpaperSceneDrawPath.ELEMENTS_INSTANCED
        hasIndexBuffer -> WallpaperSceneDrawPath.ELEMENTS
        instanceCount > 0 -> WallpaperSceneDrawPath.ARRAYS_INSTANCED
        else -> WallpaperSceneDrawPath.ARRAYS
    }
}