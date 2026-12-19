package com.lifegrid.wallpaper.engine

interface SceneAssetBundle {
    val schemaVersion: Int
    val geometryCount: Int
    val materialCount: Int
    val instanceCount: Int
    val payloadBytes: Long
}

interface SceneAssetManager<T : SceneAssetBundle> {
    fun load(config: ThemeSceneConfig, quality: WallpaperQualityPreset): T?
    fun release()
}

interface SceneMaterialSystem {
    fun createMaterials(bundle: SceneAssetBundle, quality: WallpaperQualityPreset)
    fun release()
}

data class SceneFrameContext(
    var elapsedSeconds: Float,
    var currentTimeMillis: Long,
    var isDark: Boolean,
    var quality: WallpaperQualityPreset,
)

interface SceneParticleSystem {
    fun update(context: SceneFrameContext)
    fun release()
}

data class SceneTouchEvent(
    val x: Float,
    val y: Float,
    val action: Action,
    val eventTimeMillis: Long,
) {
    enum class Action {
        DOWN,
        MOVE,
        UP,
        CANCEL,
    }
}

interface SceneInteractionSystem {
    fun onTouch(event: SceneTouchEvent)
    fun update(context: SceneFrameContext)
    fun release()
}

data class WallpaperRuntimeState(
    val visible: Boolean,
    val screenOn: Boolean,
    val batterySaver: Boolean,
    val interactionActive: Boolean,
    val idleMillis: Long,
    val thermalStatus: Int,
    val previousFrameTimeMillis: Float,
    val nowMillis: Long,
)

data class RenderDecision(
    val shouldRender: Boolean,
    val targetFramesPerSecond: Int,
    val quality: WallpaperQualityPreset,
    val animate: Boolean,
)

interface AdaptiveRenderPolicy {
    fun decide(state: WallpaperRuntimeState): RenderDecision
}