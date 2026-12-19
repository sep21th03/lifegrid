package com.lifegrid.wallpaper.engine

enum class WallpaperQualityPreset(val level: Int) {
    POWER_SAVING(0),
    BALANCED(1),
    HIGH(2),
}

data class ThemeSceneConfig(
    val themeId: String,
    val sceneBundleAssetPath: String,
    val sceneBundleSchemaVersion: Int,
    val staticFallbackAssetPath: String?,
    val minimumGlesVersion: Int,
    val defaultQuality: WallpaperQualityPreset,
    val palette: Map<String, Int>,
)

data class RendererCapabilities(
    val supportsGles3: Boolean,
    val maxTextureSize: Int,
    val maxVertexAttributes: Int,
    val memoryClassMb: Int,
    val gpuRenderer: String,
)

interface ThemeSceneAdapter {
    val config: ThemeSceneConfig

    fun supports(capabilities: RendererCapabilities): Boolean =
        capabilities.supportsGles3 &&
            capabilities.maxVertexAttributes >= 10 &&
            capabilities.maxTextureSize >= 1024 &&
            capabilities.memoryClassMb >= 128
}