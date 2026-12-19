package com.lifegrid.wallpaper.engine

internal data class WallpaperOpaqueSortKey(
    val renderOrder: Int,
    val materialOrder: Int,
    val sourceOrder: Int,
)

internal object WallpaperSceneOrdering {
    fun <T> sortOpaque(objects: List<T>, key: (T) -> WallpaperOpaqueSortKey): List<T> =
        objects.sortedWith(
            compareBy<T>({ key(it).renderOrder }, { key(it).materialOrder }, { key(it).sourceOrder }),
        )
}