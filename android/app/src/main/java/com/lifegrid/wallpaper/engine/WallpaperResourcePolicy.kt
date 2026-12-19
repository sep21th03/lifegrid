package com.lifegrid.wallpaper.engine

internal object WallpaperResourcePolicy {
    const val HIDDEN_RENDERER_RELEASE_DELAY_MILLIS = 3_000L

    fun shouldReleaseRenderer(isRenderVisible: Boolean, isPreview: Boolean): Boolean =
        !isRenderVisible && !isPreview
}