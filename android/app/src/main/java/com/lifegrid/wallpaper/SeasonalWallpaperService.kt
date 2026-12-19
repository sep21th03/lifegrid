package com.lifegrid.wallpaper

import android.graphics.Canvas
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.LightingColorFilter
import android.service.wallpaper.WallpaperService
import android.os.Handler
import android.os.HandlerThread
import android.os.PowerManager
import android.view.MotionEvent
import android.os.SystemClock
import android.util.Log
import android.view.SurfaceHolder
import android.content.SharedPreferences
import android.os.Build
import com.lifegrid.wallpaper.engine.DefaultAdaptiveRenderPolicy
import com.lifegrid.wallpaper.engine.WallpaperConfigStore
import com.lifegrid.wallpaper.engine.WallpaperResourcePolicy
import com.lifegrid.wallpaper.engine.WallpaperRuntimeState
import com.lifegrid.wallpaper.engine.SceneTouchEvent
import com.lifegrid.wallpaper.winter.WinterSceneAdapter
import com.lifegrid.wallpaper.winter.WinterSceneGlRenderer

class SeasonalWallpaperService : WallpaperService() {
    override fun onCreateEngine(): Engine {
        Log.i(TAG, "Creating Winter wallpaper engine")
        return SeasonalWallpaperEngine()
    }

    private inner class SeasonalWallpaperEngine : Engine() {
        private val renderThread = HandlerThread("LifeGridWallpaperGL").apply { start() }
        private val renderHandler = Handler(renderThread.looper)
        private val configStore = WallpaperConfigStore(this@SeasonalWallpaperService)
        private val powerManager = getSystemService(POWER_SERVICE) as PowerManager
        private val renderPolicy = DefaultAdaptiveRenderPolicy(configStore.qualityPreset())
        private val preferences = getSharedPreferences("seasonal_wallpaper", MODE_PRIVATE)
        @Volatile
        private var visible = false
        @Volatile
        private var surfaceAvailable = false
        @Volatile
        private var surfaceWidth = 0
        @Volatile
        private var surfaceHeight = 0
        @Volatile
        private var surfaceGeneration = 0L
        private var rendererFailedForSurface = false
        @Volatile
        private var renderer: WinterSceneGlRenderer? = null
        private var fallbackBitmap: Bitmap? = null
        private var fallbackBitmapLoaded = false
        private var startedAtMillis = 0L
        private var previousFrameTimeMillis = 0f
        private var hasLoggedFirstFrame = false
        @Volatile
        private var lastInteractionAtMillis = 0L
        @Volatile
        private var thermalStatus = 0
        private val thermalListener = PowerManager.OnThermalStatusChangedListener { status ->
            thermalStatus = status
            renderHandler.post {
                renderHandler.removeCallbacks(frameTask)
                if (visible && surfaceAvailable) frameTask.run()
            }
        }
        private val preferenceListener = SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
            if (key == "quality_preset" || key == "appearance_mode") {
                renderHandler.post {
                    if (key == "quality_preset") renderPolicy.setQualityPreset(configStore.qualityPreset())
                    if (isRenderVisible() && surfaceAvailable && renderer != null) {
                        renderHandler.removeCallbacks(frameTask)
                        frameTask.run()
                    }
                }
            }
        }
        private val startTask = Runnable { startRendering() }
        private val releaseHiddenRendererTask = Runnable {
            if (!WallpaperResourcePolicy.shouldReleaseRenderer(isRenderVisible(), isPreview)) return@Runnable
            renderHandler.removeCallbacks(frameTask)
            releaseRenderer()
            Log.i(TAG, "Released hidden wallpaper renderer")
        }
        private val surfaceTask = Runnable {
            val generation = surfaceGeneration
            if (!surfaceAvailable || !isRenderVisible()) return@Runnable
            releaseRenderer()
            rendererFailedForSurface = false
            initializeRenderer(generation)
            if (isRenderVisible() && generation == surfaceGeneration) frameTask.run()
        }
        private val frameTask = object : Runnable {
            override fun run() {
                if (!isRenderVisible()) return
                drawFrame()
            }
        }

        init {
            preferences.registerOnSharedPreferenceChangeListener(preferenceListener)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                thermalStatus = powerManager.currentThermalStatus
                powerManager.addThermalStatusListener(thermalListener)
            }
        }

        override fun onVisibilityChanged(visible: Boolean) {
            this.visible = visible
            Log.i(TAG, "Wallpaper visibility changed: $visible, preview=$isPreview")
            renderHandler.removeCallbacks(frameTask)
            if (isRenderVisible()) {
                renderHandler.removeCallbacks(releaseHiddenRendererTask)
                renderHandler.removeCallbacks(startTask)
                renderHandler.post(startTask)
            } else if (WallpaperResourcePolicy.shouldReleaseRenderer(isRenderVisible(), isPreview)) {
                renderHandler.removeCallbacks(startTask)
                renderHandler.removeCallbacks(surfaceTask)
                renderHandler.removeCallbacks(releaseHiddenRendererTask)
                renderHandler.postDelayed(
                    releaseHiddenRendererTask,
                    WallpaperResourcePolicy.HIDDEN_RENDERER_RELEASE_DELAY_MILLIS,
                )
            }
        }

        override fun onCreate(surfaceHolder: SurfaceHolder) {
            super.onCreate(surfaceHolder)
            setTouchEventsEnabled(true)
            Log.i(TAG, "Wallpaper engine created")
        }

        override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
            super.onSurfaceChanged(holder, format, width, height)
            val unchangedSize = width == surfaceWidth && height == surfaceHeight
            surfaceAvailable = true
            surfaceWidth = width
            surfaceHeight = height
            Log.i(TAG, "Wallpaper surface changed: ${width}x$height, preview=$isPreview")
            if (unchangedSize && renderer != null) {
                if (isRenderVisible()) {
                    renderHandler.removeCallbacks(frameTask)
                    renderHandler.post(frameTask)
                }
                return
            }
            surfaceGeneration++
            renderHandler.removeCallbacks(surfaceTask)
            renderHandler.removeCallbacks(startTask)
            renderHandler.post(surfaceTask)
        }

        override fun onSurfaceDestroyed(holder: SurfaceHolder) {
            surfaceAvailable = false
            surfaceGeneration++
            renderHandler.removeCallbacks(frameTask)
            renderHandler.removeCallbacks(startTask)
            renderHandler.removeCallbacks(surfaceTask)
            renderHandler.removeCallbacks(releaseHiddenRendererTask)
            renderHandler.post { releaseRenderer() }
            super.onSurfaceDestroyed(holder)
        }

        override fun onTouchEvent(event: MotionEvent) {
            if (!isRenderVisible()) return
            val action = when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> SceneTouchEvent.Action.DOWN
                MotionEvent.ACTION_MOVE -> SceneTouchEvent.Action.MOVE
                MotionEvent.ACTION_UP -> SceneTouchEvent.Action.UP
                MotionEvent.ACTION_CANCEL -> SceneTouchEvent.Action.CANCEL
                else -> return
            }
            val width = surfaceHolder.surfaceFrame.width().coerceAtLeast(1)
            val height = surfaceHolder.surfaceFrame.height().coerceAtLeast(1)
            val normalizedX = event.x / width
            val normalizedY = event.y / height
            val eventTimeMillis = SystemClock.elapsedRealtime()
            lastInteractionAtMillis = eventTimeMillis
            renderHandler.post {
                if (isRenderVisible()) {
                    renderer?.onTouch(normalizedX, normalizedY, action, eventTimeMillis)
                }
            }
        }

        override fun onDestroy() {
            visible = false
            surfaceAvailable = false
            renderHandler.removeCallbacksAndMessages(null)
            preferences.unregisterOnSharedPreferenceChangeListener(preferenceListener)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                powerManager.removeThermalStatusListener(thermalListener)
            }
            renderHandler.post {
                releaseRenderer()
                fallbackBitmap?.recycle()
                fallbackBitmap = null
                renderThread.quitSafely()
            }
            super.onDestroy()
        }

        private fun startRendering() {
            if (!isRenderVisible() || !surfaceHolder.surface.isValid) return
            if (rendererFailedForSurface) {
                drawFallbackFrame()
                return
            }
            if (configStore.themeId() != WinterSceneAdapter.config.themeId) {
                drawFallbackFrame()
                return
            }
            initializeRenderer()
            if (renderer != null) {
                renderHandler.removeCallbacks(frameTask)
                if (!hasLoggedFirstFrame) Log.i(TAG, "Winter GLES renderer initialized for ${surfaceWidth}x$surfaceHeight")
                frameTask.run()
            }
        }

        private fun initializeRenderer(expectedGeneration: Long = surfaceGeneration) {
            if (expectedGeneration != surfaceGeneration || !surfaceAvailable || !surfaceHolder.surface.isValid || renderer != null || rendererFailedForSurface) return
            if (configStore.themeId() != WinterSceneAdapter.config.themeId) return
            val creation = runCatching {
                WinterSceneGlRenderer(
                    this@SeasonalWallpaperService,
                    surfaceHolder,
                    WinterSceneAdapter.config,
                    configStore.qualityPreset(),
                    isWallpaperInDarkMode(),
                    surfaceWidth,
                    surfaceHeight,
                )
            }
            val createdRenderer = creation.getOrNull()
            if (expectedGeneration != surfaceGeneration) {
                createdRenderer?.close()
                return
            }
            if (createdRenderer == null) {
                rendererFailedForSurface = true
                Log.e(TAG, "Could not initialize the Winter GLES scene; displaying a static fallback", creation.exceptionOrNull())
                if (visible) drawFallbackFrame()
                return
            }
            renderer = createdRenderer
            startedAtMillis = SystemClock.elapsedRealtime()
            renderPolicy.setQualityPreset(configStore.qualityPreset())
            Log.i(TAG, "Winter GLES renderer initialized for ${surfaceWidth}x$surfaceHeight")
        }

        private fun drawFrame() {
            renderHandler.removeCallbacks(frameTask)
            val renderVisible = isRenderVisible()
            if (!renderVisible || renderer == null) return
            val now = SystemClock.elapsedRealtime()
            val interactionActive = lastInteractionAtMillis > 0L && now - lastInteractionAtMillis < INTERACTION_ACTIVE_MILLIS
            val idleSince = if (lastInteractionAtMillis > 0L) lastInteractionAtMillis else startedAtMillis
            val decision = renderPolicy.decide(
                WallpaperRuntimeState(
                    visible = renderVisible,
                    screenOn = powerManager.isInteractive,
                    batterySaver = powerManager.isPowerSaveMode,
                    interactionActive = interactionActive,
                    idleMillis = (now - idleSince).coerceAtLeast(0L),
                    thermalStatus = thermalStatus,
                    previousFrameTimeMillis = previousFrameTimeMillis,
                    nowMillis = now,
                ),
            )
            if (!decision.shouldRender) {
                if (!hasLoggedFirstFrame) {
                    Log.i(TAG, "Initial render deferred: ${decision.targetFramesPerSecond} FPS, thermal=$thermalStatus, screen=${powerManager.isInteractive}")
                }
                if (powerManager.isInteractive && thermalStatus <= PowerManager.THERMAL_STATUS_LIGHT) {
                    renderHandler.postDelayed(frameTask, THERMAL_RECOVERY_CHECK_MILLIS)
                }
                return
            }
            val currentRenderer = renderer ?: return
            currentRenderer.resize(decision.quality)
            currentRenderer.setAnimationsEnabled(decision.animate)
            currentRenderer.setDarkMode(isWallpaperInDarkMode())
            val renderStartedAtNanos = SystemClock.elapsedRealtimeNanos()
            val elapsed = (now - startedAtMillis) / 1000f
            runCatching {
                currentRenderer.render(elapsed, now)
            }.onFailure { error ->
                rendererFailedForSurface = true
                Log.e(TAG, "Winter wallpaper render failed", error)
                renderHandler.removeCallbacks(frameTask)
                releaseRenderer()
                drawFallbackFrame()
            }.onSuccess {
                if (!hasLoggedFirstFrame) {
                    hasLoggedFirstFrame = true
                    Log.i(TAG, "First Winter GLES frame rendered at ${surfaceWidth}x$surfaceHeight")
                }
                previousFrameTimeMillis = (SystemClock.elapsedRealtimeNanos() - renderStartedAtNanos) / 1_000_000f
                if (visible && decision.targetFramesPerSecond > 0) {
                    val targetIntervalMillis = 1000f / decision.targetFramesPerSecond
                    val delay = (targetIntervalMillis - previousFrameTimeMillis).toLong().coerceAtLeast(0L)
                    renderHandler.postDelayed(frameTask, delay)
                }
            }
        }

        private fun isSystemInDarkMode(): Boolean =
            (resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) ==
                android.content.res.Configuration.UI_MODE_NIGHT_YES

        private fun isWallpaperInDarkMode(): Boolean =
            configStore.appearanceMode().isDark(isSystemInDarkMode())

        private fun isRenderVisible(): Boolean =
            surfaceAvailable && powerManager.isInteractive && (visible || isPreview)

        private fun releaseRenderer() {
            renderer?.close()
            renderer = null
            previousFrameTimeMillis = 0f
        }

        private fun drawFallbackFrame() {
            if (!visible || !surfaceHolder.surface.isValid) return
            val canvas: Canvas = try {
                surfaceHolder.lockCanvas()
            } catch (_: RuntimeException) {
                null
            } ?: return

            try {
                val width = canvas.width.toFloat()
                val height = canvas.height.toFloat()
                val dark = isWallpaperInDarkMode()
                canvas.drawColor(if (dark) 0xFF101C35.toInt() else 0xFF9ACAE1.toInt())
                val bitmap = loadFallbackBitmap()
                val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
                val imageHeight = if (bitmap == null) 0f else minOf(height * 0.52f, width * bitmap.height / bitmap.width)
                if (bitmap != null && imageHeight > 0f) {
                    if (dark) paint.colorFilter = LightingColorFilter(Color.rgb(0x72, 0x82, 0xB0), Color.BLACK)
                    canvas.drawBitmap(bitmap, null, RectF(0f, 0f, width, imageHeight), paint)
                    paint.colorFilter = null
                }

                val waterTop = (imageHeight * 0.82f).coerceAtLeast(height * 0.34f)
                paint.shader = LinearGradient(
                    0f,
                    waterTop,
                    0f,
                    height,
                    if (dark) intArrayOf(0xFF315D78.toInt(), 0xFF101C35.toInt())
                    else intArrayOf(0xFF83B9D4.toInt(), 0xFF4E89A7.toInt()),
                    null,
                    Shader.TileMode.CLAMP,
                )
                canvas.drawRect(0f, waterTop, width, height, paint)
                paint.shader = null
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 1.5f
                paint.color = if (dark) 0x507CB7D4 else 0x88E4F6FF.toInt()
                for (line in 0..7) {
                    val startX = width * (line + 0.5f) / 8f
                    val path = Path().apply {
                        moveTo(startX, waterTop + height * 0.08f)
                        cubicTo(
                            startX - width * 0.12f,
                            height * 0.63f,
                            startX + width * 0.16f,
                            height * 0.77f,
                            startX - width * 0.04f,
                            height,
                        )
                    }
                    canvas.drawPath(path, paint)
                }
            } finally {
                surfaceHolder.unlockCanvasAndPost(canvas)
            }
        }

        private fun loadFallbackBitmap(): Bitmap? {
            if (fallbackBitmapLoaded) return fallbackBitmap
            fallbackBitmapLoaded = true
            val assetPath = WinterSceneAdapter.config.staticFallbackAssetPath ?: return null
            fallbackBitmap = runCatching {
                assets.open(assetPath).use { stream ->
                    BitmapFactory.decodeStream(
                        stream,
                        null,
                        BitmapFactory.Options().apply { inPreferredConfig = Bitmap.Config.RGB_565 },
                    )
                }
            }.getOrNull()
            return fallbackBitmap
        }

    }

    private companion object {
        const val TAG = "LifeGridWallpaper"
        const val INTERACTION_ACTIVE_MILLIS = 900L
        const val THERMAL_RECOVERY_CHECK_MILLIS = 30_000L
    }
}