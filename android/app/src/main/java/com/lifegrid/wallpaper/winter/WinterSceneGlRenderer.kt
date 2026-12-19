package com.lifegrid.wallpaper.winter

import android.app.ActivityManager
import android.content.Context
import android.opengl.GLES30
import android.opengl.Matrix
import android.util.Log
import android.view.SurfaceHolder
import com.lifegrid.wallpaper.engine.RendererCapabilities
import com.lifegrid.wallpaper.engine.SceneFrameContext
import com.lifegrid.wallpaper.engine.SceneColorMath
import com.lifegrid.wallpaper.engine.SceneObjectVisibility
import com.lifegrid.wallpaper.engine.SceneQualityBudget
import com.lifegrid.wallpaper.engine.ThemeSceneConfig
import com.lifegrid.wallpaper.engine.WallpaperSceneLighting
import com.lifegrid.wallpaper.engine.WallpaperBoundingSphere
import com.lifegrid.wallpaper.engine.WallpaperGeometryAttribute
import com.lifegrid.wallpaper.engine.WallpaperGeometryBounds
import com.lifegrid.wallpaper.engine.WallpaperSceneGeometry
import com.lifegrid.wallpaper.engine.WallpaperSceneGeometryMath
import com.lifegrid.wallpaper.engine.WallpaperMaterialSide
import com.lifegrid.wallpaper.engine.WallpaperQualityPreset
import com.lifegrid.wallpaper.engine.WallpaperOpaqueSortKey
import com.lifegrid.wallpaper.engine.WallpaperSceneOrdering
import com.lifegrid.wallpaper.engine.WallpaperSceneDrawPath
import com.lifegrid.wallpaper.engine.WallpaperSceneDrawPathResolver
import java.io.Closeable
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

internal class WinterSceneGlRenderer(
    context: Context,
    private val holder: SurfaceHolder,
    private val config: ThemeSceneConfig,
    initialQuality: WallpaperQualityPreset,
    private var isDark: Boolean,
    initialWidth: Int,
    initialHeight: Int,
) : Closeable {
    private val assetManager = WinterSceneAssetManager(context)
    private val egl = WinterEglSession(holder.surface)
    private val bundle: WinterSceneBundle
    private val materials = WinterSceneMaterialSystem()
    private val particles = WinterShaderParticleSystem()
    private val interactions = WinterInteractionSystem()
    private val geometries = mutableMapOf<String, WallpaperSceneGeometry>()
    private val sceneObjects = mutableListOf<GpuObject>()
    private val gpuMaterials = mutableMapOf<String, GpuMaterial>()
    private val uniformLocations = mutableMapOf<String, Int>()
    private var lighting: WallpaperSceneLighting? = null
    private var uploadStaging: ByteBuffer? = null
    private var opaqueObjects: List<GpuObject> = emptyList()
    private var transparentObjects: List<GpuObject> = emptyList()
    private var transparentNonIceObjects: List<GpuObject> = emptyList()
    private var iceObjects: List<GpuObject> = emptyList()
    private val view = FloatArray(16)
    private val projection = FloatArray(16)
    private val viewProjection = FloatArray(16)
    private val inverseViewProjection = FloatArray(16)
    private val reflectionView = FloatArray(16)
    private val reflectionViewProjection = FloatArray(16)
    private val inverseReflectionViewProjection = FloatArray(16)
    private val reflectionCameraPosition = FloatArray(3)
    private val cameraPosition: FloatArray
    private val cameraTarget: FloatArray
    private val frustumPlanes = Array(6) { FloatArray(4) }

    private var sceneProgram = 0
    private var skyProgram = 0
    private var blitProgram = 0
    private var quadBuffer = 0
    private var framebuffer = 0
    private var framebufferTexture = 0
    private var depthBuffer = 0
    private var reflectionFramebuffer = 0
    private var reflectionTexture = 0
    private var reflectionDepthBuffer = 0
    private var refractionTexture = 0
    private var surfaceWidth = 0
    private var surfaceHeight = 0
    private var renderWidth = 0
    private var renderHeight = 0
    private var reflectionWidth = 0
    private var reflectionHeight = 0
    private var refractionWidth = 0
    private var refractionHeight = 0
    private var quality = initialQuality
    private val frameContext = SceneFrameContext(0f, 0L, isDark, initialQuality)
    private val crackUniformValues = FloatArray(16)
    private var animationsEnabled = true
    private var isClosed = false
    private var hasLoggedFirstSwap = false
    private var hasLoggedTreeComposition = false
    private var reflectionDirty = true
    private val loggedSnowDrawRoles = mutableSetOf<String>()

    init {
        try {
            egl.makeCurrent()
            requireCapabilities(context)
            bundle = assetManager.load(config, initialQuality)
                ?: error("Winter scene bundle schema is not supported")
            lighting = WallpaperSceneLighting.fromManifest(bundle.manifest)
            cameraPosition = bundle.manifest.getJSONObject("camera").getJSONArray("position").toFloatArray()
            cameraTarget = bundle.manifest.getJSONObject("camera").getJSONArray("target").toFloatArray()
            materials.createMaterials(bundle, initialQuality)
            sceneProgram = createProgram(WinterGlesShaders.sceneVertex, WinterGlesShaders.sceneFragment)
            skyProgram = createProgram(WinterGlesShaders.skyVertex, WinterGlesShaders.skyFragment)
            blitProgram = createProgram(WinterGlesShaders.blitVertex, WinterGlesShaders.blitFragment)
            uploadScene()
            sortSceneObjects()
            createBlitQuad()
            resize(initialWidth, initialHeight)
            assetManager.release()
            uploadStaging = null
        } catch (error: Throwable) {
            releaseGlResources()
            assetManager.release()
            materials.release()
            particles.release()
            egl.close()
            throw error
        }
    }

    fun resize(width: Int, height: Int) {
        if (width <= 0 || height <= 0 || isClosed) return
        surfaceWidth = width
        surfaceHeight = height
        Matrix.setLookAtM(
            view,
            0,
            cameraPosition[0], cameraPosition[1], cameraPosition[2],
            cameraTarget[0], cameraTarget[1], cameraTarget[2],
            0f, 1f, 0f,
        )
        Matrix.perspectiveM(
            projection,
            0,
            bundle.manifest.getJSONObject("camera").getDouble("fov").toFloat(),
            width.toFloat() / height,
            bundle.manifest.getJSONObject("camera").getDouble("near").toFloat(),
            bundle.manifest.getJSONObject("camera").getDouble("far").toFloat(),
        )
        Matrix.multiplyMM(viewProjection, 0, projection, 0, view, 0)
        Matrix.invertM(inverseViewProjection, 0, viewProjection, 0)
        updateFrustumPlanes()
        recreateRenderTarget()
    }

    fun resize(preset: WallpaperQualityPreset) {
        if (quality == preset) return
        quality = preset
        resize(surfaceWidth, surfaceHeight)
    }

    fun setAnimationsEnabled(enabled: Boolean) {
        animationsEnabled = enabled
    }

    fun setDarkMode(value: Boolean) {
        if (isDark != value) reflectionDirty = true
        isDark = value
    }

    fun render(elapsedSeconds: Float, currentTimeMillis: Long = android.os.SystemClock.elapsedRealtime()) {
        if (isClosed || surfaceWidth <= 0 || surfaceHeight <= 0) return
        egl.makeCurrent()
        frameContext.elapsedSeconds = elapsedSeconds
        frameContext.currentTimeMillis = currentTimeMillis
        frameContext.isDark = isDark
        frameContext.quality = quality
        if (animationsEnabled) particles.update(frameContext)
        interactions.update(frameContext)
        if (reflectionDirty) drawReflection(currentTimeMillis)
        if (!hasLoggedTreeComposition) logTreeComposition()
        if (framebuffer != 0) {
            GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, framebuffer)
            GLES30.glViewport(0, 0, renderWidth, renderHeight)
        } else {
            GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, 0)
            GLES30.glViewport(0, 0, surfaceWidth, surfaceHeight)
        }
        GLES30.glEnable(GLES30.GL_DEPTH_TEST)
        GLES30.glDepthFunc(GLES30.GL_LEQUAL)
        GLES30.glDisable(GLES30.GL_CULL_FACE)
        GLES30.glDisable(GLES30.GL_BLEND)
        GLES30.glDepthMask(true)
        GLES30.glClearColor(if (isDark) 0.018f else 0.82f, if (isDark) 0.035f else 0.91f, if (isDark) 0.085f else 0.97f, 1f)
        GLES30.glClear(GLES30.GL_COLOR_BUFFER_BIT or GLES30.GL_DEPTH_BUFFER_BIT)
        drawSkyBackground(inverseViewProjection, cameraPosition)
        GLES30.glUseProgram(sceneProgram)
        setSceneFrameUniforms(currentTimeMillis)

        for (item in opaqueObjects) drawObject(item)
        for (item in transparentNonIceObjects) drawObject(item)
        copyRefractionTexture()
        bindEnvironmentTextures()
        for (item in iceObjects) drawObject(item)
        GLES30.glDepthMask(true)
        GLES30.glDisable(GLES30.GL_BLEND)
        GLES30.glDisable(GLES30.GL_CULL_FACE)
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0)
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, 0)

        val scenePixel = if (!hasLoggedFirstSwap) readRgbaPixel(renderWidth / 2, renderHeight / 2) else null
        if (framebuffer != 0) drawScaledFrame()
        if (!hasLoggedFirstSwap) {
            hasLoggedFirstSwap = true
            val surfacePixel = readRgbaPixel(surfaceWidth / 2, surfaceHeight / 2)
            val glError = GLES30.glGetError()
            val swapped = egl.swapBuffers()
            Log.i(TAG, "First EGL swap: success=$swapped, glError=0x${glError.toString(16)}, eglError=0x${egl.lastError().toString(16)}, fbo=$framebuffer, render=${renderWidth}x$renderHeight, scenePixel=$scenePixel, surfacePixel=$surfacePixel")
        } else {
            egl.swapBuffers()
        }
    }

    override fun close() {
        if (isClosed) return
        isClosed = true
        runCatching { egl.makeCurrent() }
        releaseGlResources()
        assetManager.release()
        materials.release()
        particles.release()
        interactions.release()
        egl.close()
    }

    fun onTouch(x: Float, y: Float, action: com.lifegrid.wallpaper.engine.SceneTouchEvent.Action, eventTimeMillis: Long) {
        val point = screenToLake(x, y)
        if (point == null) {
            interactions.onTouch(
                com.lifegrid.wallpaper.engine.SceneTouchEvent(0f, 0f, com.lifegrid.wallpaper.engine.SceneTouchEvent.Action.CANCEL, eventTimeMillis),
            )
            return
        }
        interactions.onTouch(
            com.lifegrid.wallpaper.engine.SceneTouchEvent(point[0], point[1], action, eventTimeMillis),
        )
    }

    private fun uploadScene() {
        val geometryDefinitions = bundle.manifest.getJSONArray("geometries")
        for (index in 0 until geometryDefinitions.length()) {
            val definition = geometryDefinitions.getJSONObject(index)
            val attributesJson = definition.getJSONObject("attributes")
            val attributes = mutableMapOf<String, WallpaperGeometryAttribute>()
            val names = attributesJson.keys()
            while (names.hasNext()) {
                val name = names.next()
                val attribute = attributesJson.getJSONObject(name)
                attributes[name] = uploadAttribute(attribute)
            }
            val indexData = definition.optJSONObject("index")
            val indexBuffer = indexData?.let { uploadBlock(it) } ?: 0
            val indexType = indexData?.let { glType(it.getString("type")) } ?: GLES30.GL_UNSIGNED_INT
            val indexCount = indexData?.let { it.getInt("byteLength") / componentSize(it.getString("type")) } ?: 0
            val bounds = definition.optJSONObject("bounds")?.let(::parseBounds) ?: WallpaperGeometryBounds.EMPTY
            geometries[definition.getString("id")] = WallpaperSceneGeometry(
                id = definition.getString("id"),
                attributes = attributes,
                indexBuffer = indexBuffer,
                indexType = indexType,
                indexCount = indexCount,
                vertexCount = attributes["position"]?.count ?: 0,
                bounds = bounds,
            )
        }

        val objectDefinitions = bundle.manifest.getJSONArray("objects")
        for (index in 0 until objectDefinitions.length()) {
            val definition = objectDefinitions.getJSONObject(index)
            if (!definition.optBoolean("visible", true)) continue
            val geometry = geometries[definition.getString("geometryId")] ?: continue
            val materialIds = definition.getJSONArray("materialIds").toStringList()
            val materialList = materialIds.map { id ->
                gpuMaterials[id] ?: parseMaterial(id, materials.material(id) ?: error("Missing Winter material $id"))
                    .also { gpuMaterials[id] = it }
            }
            if (materialList.isEmpty() || materialList.all { it.opacity <= 0.01f }) continue
            val model = definition.getJSONArray("matrixWorld").toFloatArray()
            val instanceMatrix = definition.optJSONObject("instanceMatrices")
            val instanceMatrixBuffer = instanceMatrix?.let(::uploadBlock) ?: 0
            val instanceColor = definition.optJSONObject("instanceColors")
            val instanceColorBuffer = instanceColor?.let(::uploadBlock) ?: 0
            val instanceCount = definition.optInt("instanceCount", 0)
            val groups = parseGroups(geometry, definition.getJSONArray("materialIds").length())
            val gpuObject = GpuObject(
                geometry = geometry,
                materials = materialList,
                model = model,
                instanceMatrixBuffer = instanceMatrixBuffer,
                instanceColorBuffer = instanceColorBuffer,
                instanceCount = instanceCount,
                groups = groups,
                isPoints = definition.getString("kind") == "points",
                renderOrder = definition.optInt("renderOrder", 0),
                frustumCulled = definition.optBoolean("frustumCulled", true),
                dayOnly = definition.optBoolean("dayOnly"),
                nightOnly = definition.optBoolean("nightOnly"),
                treeRole = definition.optString("treeRole").takeIf(String::isNotEmpty),
                particleCountByQuality = parseParticleCounts(definition),
            )
            gpuObject.instanceDescriptor = instanceMatrix
            gpuObject.particleKind = particleKind(gpuObject)
            updateBounds(gpuObject)
            sceneObjects += gpuObject
        }
    }

    private fun parseMaterial(id: String, definition: org.json.JSONObject): GpuMaterial {
        val role = when (definition.optString("role")) {
            "ice" -> 1
            "sky" -> 2
            "aurora" -> 3
            "underIce" -> 4
            else -> 0
        }
        return GpuMaterial(
            id = id,
            sourceOrder = definition.optInt("sourceOrder", 0),
            role = role,
            color = parseColor(definition.optString("color", "#ffffff")),
            vertexColors = definition.optBoolean("vertexColors"),
            unlit = definition.optString("type").contains("Basic"),
            opacity = definition.optDouble("opacity", 1.0).toFloat(),
            roughness = definition.optDouble("roughness", 0.7).toFloat(),
            metalness = definition.optDouble("metalness", 0.0).toFloat(),
            side = WallpaperMaterialSide.fromThreeJsId(definition.optInt("side", 0)),
            transparent = definition.optBoolean("transparent") || definition.optDouble("opacity", 1.0) < 0.999,
        )
    }

    private fun uploadAttribute(attribute: org.json.JSONObject): WallpaperGeometryAttribute {
        val buffer = uploadBlock(attribute)
        val decode = attribute.optJSONObject("decode")
        return WallpaperGeometryAttribute(
            buffer = buffer,
            type = glType(attribute.getString("type")),
            itemSize = attribute.getInt("itemSize"),
            count = attribute.getInt("count"),
            normalized = attribute.optBoolean("normalized", false),
            scale = decode?.optJSONArray("scale")?.toFloatArray() ?: floatArrayOf(1f, 1f, 1f),
            offset = decode?.optJSONArray("offset")?.toFloatArray() ?: floatArrayOf(0f, 0f, 0f),
        )
    }

    private fun uploadBlock(descriptor: org.json.JSONObject): Int {
        val block = bundle.binaryBlock(descriptor)
        val requiredBytes = block.remaining()
        var direct = uploadStaging
        if (direct == null || direct.capacity() < requiredBytes) {
            var capacity = 1024
            while (capacity < requiredBytes) capacity *= 2
            direct = ByteBuffer.allocateDirect(capacity).order(ByteOrder.LITTLE_ENDIAN)
            uploadStaging = direct
        }
        direct.clear()
        direct.put(block)
        direct.flip()
        val buffers = IntArray(1)
        GLES30.glGenBuffers(1, buffers, 0)
        check(buffers[0] != 0) { "Could not allocate a Winter scene GPU buffer" }
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, buffers[0])
        GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, direct.remaining(), direct, GLES30.GL_STATIC_DRAW)
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, 0)
        return buffers[0]
    }

    private fun requireCapabilities(context: Context) {
        val maxTextureSize = IntArray(1)
        val maxVertexAttributes = IntArray(1)
        GLES30.glGetIntegerv(GLES30.GL_MAX_TEXTURE_SIZE, maxTextureSize, 0)
        GLES30.glGetIntegerv(GLES30.GL_MAX_VERTEX_ATTRIBS, maxVertexAttributes, 0)
        val version = GLES30.glGetString(GLES30.GL_VERSION).orEmpty()
        val renderer = GLES30.glGetString(GLES30.GL_RENDERER).orEmpty()
        val activityManager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val capabilities = RendererCapabilities(
            supportsGles3 = version.contains("OpenGL ES 3"),
            maxTextureSize = maxTextureSize[0],
            maxVertexAttributes = maxVertexAttributes[0],
            memoryClassMb = activityManager.memoryClass,
            gpuRenderer = renderer,
        )
        check(config.minimumGlesVersion <= 3 && WinterSceneAdapter.supports(capabilities)) {
            "Device does not meet the minimum Winter wallpaper GPU requirements: $renderer / $version"
        }
    }

    private fun parseGroups(geometry: WallpaperSceneGeometry, materialCount: Int): List<DrawGroup> {
        val json = bundle.manifest.getJSONArray("geometries").let { array ->
            (0 until array.length()).asSequence().map { array.getJSONObject(it) }
                .firstOrNull { it.getString("id") == geometry.id }
                ?.optJSONArray("groups")
        }
        if (json == null || json.length() == 0) {
            return listOf(DrawGroup(0, if (geometry.indexCount > 0) geometry.indexCount else geometry.vertexCount, 0.coerceAtMost(materialCount - 1)))
        }
        return (0 until json.length()).map { index ->
            val group = json.getJSONObject(index)
            DrawGroup(group.getInt("start"), group.getInt("count"), group.optInt("materialIndex", 0).coerceIn(0, materialCount - 1))
        }
    }

    private fun particleKind(item: GpuObject): Int {
        if (!item.isPoints) return 0
        val bounds = item.geometry.bounds
        if (bounds.minimum.any { it < -900f }) return 0
        return if (bounds.maximum[1] > 10f) 1 else 2
    }

    private fun parseParticleCounts(definition: org.json.JSONObject): Map<WallpaperQualityPreset, Int> {
        val counts = definition.optJSONObject("particleCountByQuality") ?: return emptyMap()
        return mapOf(
            WallpaperQualityPreset.POWER_SAVING to counts.optInt("powerSaving", 0),
            WallpaperQualityPreset.BALANCED to counts.optInt("balanced", 0),
            WallpaperQualityPreset.HIGH to counts.optInt("high", 0),
        ).filterValues { it > 0 }
    }

    private fun logTreeComposition() {
        fun summary(role: String): String {
            val objects = sceneObjects.filter { it.treeRole == role }
            val inFrustum = objects.count { it.bounds.radius > 0f && !isOutsideFrustum(it.bounds) }
            val eligible = objects.count {
                SceneObjectVisibility.isVisible(it.dayOnly, it.nightOnly, isDark) &&
                    it.bounds.radius > 0f && (!it.frustumCulled || !isOutsideFrustum(it.bounds))
            }
            val materialColors = objects.flatMap { it.materials }.map { it.color.joinToString(",") }.distinct()
            return "$role=${objects.size}/$eligible eligible ($inFrustum in-frustum),instances=${objects.sumOf { it.instanceCount }},materials=$materialColors"
        }
        Log.i(
            TAG,
            "Native source objects: ${summary("tree-snow-boughs")}; ${summary("tree-needles")}; " +
                "${summary("tree-snow-clumps")}; ${summary("day-cloud")}",
        )
        hasLoggedTreeComposition = true
    }

    private fun isIceObject(item: GpuObject): Boolean = item.materials.any { it.role == 1 }

    private fun drawObject(item: GpuObject, reflectionPass: Boolean = false) {
        if (item.materials.firstOrNull()?.role == 2) return
        if (!SceneObjectVisibility.isVisible(item.dayOnly, item.nightOnly, isDark)) return
        if (reflectionPass && (item.isPoints || item.materials.any { it.role == 1 || it.role == 4 })) return
        if (item.bounds.radius <= 0f || (!reflectionPass && item.frustumCulled && isOutsideFrustum(item.bounds))) return
        val drawInstances = SceneQualityBudget.instanceCount(item.instanceCount, quality)
        val particleCount = if (item.isPoints) {
            SceneQualityBudget.particleCount(item.geometry.vertexCount, item.particleCountByQuality, quality)
        } else item.geometry.vertexCount
        val drawPath = WallpaperSceneDrawPathResolver.resolve(item.geometry.indexBuffer != 0, drawInstances)

        GLES30.glUniformMatrix4fv(uniform(sceneProgram, "uModel"), 1, false, item.model, 0)
        GLES30.glUniform1i(uniform(sceneProgram, "uInstanced"), if (drawInstances > 0) 1 else 0)
        GLES30.glUniform1i(uniform(sceneProgram, "uHasInstanceColor"), if (item.instanceColorBuffer != 0) 1 else 0)
        GLES30.glUniform1i(uniform(sceneProgram, "uParticleKind"), item.particleKind)
        val sourcePointScale = if (item.particleKind == 1) 0.10625f else 0.0625f
        GLES30.glUniform1f(uniform(sceneProgram, "uPointScale"), surfaceHeight * sourcePointScale)
        setGeometryUniforms(item.geometry)

        bindBaseAttributes(item.geometry)
        bindInstanceAttributes(item, drawInstances)

        val transparent = item.transparent || item.particleKind > 0
        val isSky = item.materials.firstOrNull()?.role == 2
        GLES30.glDepthMask(!transparent && !isSky)
        if (isSky) {
            GLES30.glEnable(GLES30.GL_CULL_FACE)
            GLES30.glCullFace(GLES30.GL_FRONT)
        } else if (transparent) {
            GLES30.glEnable(GLES30.GL_BLEND)
            GLES30.glBlendFunc(GLES30.GL_SRC_ALPHA, GLES30.GL_ONE_MINUS_SRC_ALPHA)
        } else {
            GLES30.glDisable(GLES30.GL_BLEND)
        }

        item.groups.forEach { group ->
            val material = item.materials.getOrNull(group.materialIndex) ?: return@forEach
            if (material.opacity <= 0.01f) return@forEach
            setMaterialUniforms(material)
            val drawCount = if (item.isPoints) particleCount else group.count
            if (drawCount <= 0) return@forEach
            if (item.isPoints) {
                GLES30.glDrawArrays(GLES30.GL_POINTS, 0, drawCount)
            } else {
                when (drawPath) {
                    WallpaperSceneDrawPath.ARRAYS -> GLES30.glDrawArrays(GLES30.GL_TRIANGLES, group.start, drawCount)
                    WallpaperSceneDrawPath.ARRAYS_INSTANCED ->
                        GLES30.glDrawArraysInstanced(GLES30.GL_TRIANGLES, group.start, drawCount, drawInstances)
                    WallpaperSceneDrawPath.ELEMENTS -> {
                        GLES30.glBindBuffer(GLES30.GL_ELEMENT_ARRAY_BUFFER, item.geometry.indexBuffer)
                        val offsetBytes = group.start * componentSizeForGlType(item.geometry.indexType)
                        GLES30.glDrawElements(GLES30.GL_TRIANGLES, drawCount, item.geometry.indexType, offsetBytes)
                    }
                    WallpaperSceneDrawPath.ELEMENTS_INSTANCED -> {
                        GLES30.glBindBuffer(GLES30.GL_ELEMENT_ARRAY_BUFFER, item.geometry.indexBuffer)
                        val offsetBytes = group.start * componentSizeForGlType(item.geometry.indexType)
                        GLES30.glDrawElementsInstanced(
                            GLES30.GL_TRIANGLES,
                            drawCount,
                            item.geometry.indexType,
                            offsetBytes,
                            drawInstances,
                        )
                    }
                }
            }
            if (item.treeRole != null && loggedSnowDrawRoles.add(item.treeRole)) {
                val glError = GLES30.glGetError()
                Log.i(
                    TAG,
                    "Snow draw role=${item.treeRole} vertices=${item.geometry.vertexCount} indices=${item.geometry.indexCount} " +
                        "group=$group path=$drawPath instances=$drawInstances instanceBuffer=${item.instanceMatrixBuffer} " +
                        "glError=0x${glError.toString(16)}",
                )
            }
        }
        GLES30.glBindBuffer(GLES30.GL_ELEMENT_ARRAY_BUFFER, 0)
        unbindAttributes(item)
        if (isSky) {
            GLES30.glCullFace(GLES30.GL_BACK)
            GLES30.glDisable(GLES30.GL_CULL_FACE)
            GLES30.glDepthMask(true)
        }
    }

    private fun bindBaseAttributes(geometry: WallpaperSceneGeometry) {
        bindAttribute(geometry.attributes["position"], 0, 3, 0f)
        bindAttribute(geometry.attributes["normal"], 1, 3, 0f, 1f, 0f)
        bindAttribute(geometry.attributes["color"], 2, 3, 1f, 1f, 1f)
        bindAttribute(geometry.attributes["uv"], 3, 2, 0f, 0f)
        bindAttribute(geometry.attributes["aSize"], 8, 1, 1f)
    }

    private fun bindAttribute(attribute: WallpaperGeometryAttribute?, location: Int, expectedSize: Int, vararg defaults: Float) {
        if (attribute == null) {
            GLES30.glDisableVertexAttribArray(location)
            GLES30.glVertexAttrib4f(
                location,
                defaults.getOrElse(0) { 0f },
                defaults.getOrElse(1) { 0f },
                defaults.getOrElse(2) { 0f },
                defaults.getOrElse(3) { 1f },
            )
            return
        }
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, attribute.buffer)
        GLES30.glEnableVertexAttribArray(location)
        GLES30.glVertexAttribPointer(location, min(attribute.itemSize, expectedSize), attribute.type, attribute.normalized, 0, 0)
    }

    private fun bindInstanceAttributes(item: GpuObject, instanceCount: Int) {
        if (instanceCount <= 0) {
            for (location in 4..7) GLES30.glDisableVertexAttribArray(location)
            GLES30.glVertexAttrib4f(4, 1f, 0f, 0f, 0f)
            GLES30.glVertexAttrib4f(5, 0f, 1f, 0f, 0f)
            GLES30.glVertexAttrib4f(6, 0f, 0f, 1f, 0f)
            GLES30.glVertexAttrib4f(7, 0f, 0f, 0f, 1f)
            GLES30.glDisableVertexAttribArray(9)
            GLES30.glVertexAttrib3f(9, 1f, 1f, 1f)
            return
        }

        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, item.instanceMatrixBuffer)
        for (column in 0..3) {
            val location = 4 + column
            GLES30.glEnableVertexAttribArray(location)
            GLES30.glVertexAttribPointer(location, 4, GLES30.GL_FLOAT, false, 64, column * 16)
            GLES30.glVertexAttribDivisor(location, 1)
        }
        if (item.instanceColorBuffer != 0) {
            GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, item.instanceColorBuffer)
            GLES30.glEnableVertexAttribArray(9)
            GLES30.glVertexAttribPointer(9, 3, GLES30.GL_FLOAT, false, 0, 0)
            GLES30.glVertexAttribDivisor(9, 1)
        } else {
            GLES30.glDisableVertexAttribArray(9)
            GLES30.glVertexAttrib3f(9, 1f, 1f, 1f)
        }
    }

    private fun setGeometryUniforms(geometry: WallpaperSceneGeometry) {
        val position = geometry.attributes["position"]
        GLES30.glUniform3f(
            uniform(sceneProgram, "uPositionScale"),
            position?.scale?.getOrElse(0) { 1f } ?: 1f,
            position?.scale?.getOrElse(1) { 1f } ?: 1f,
            position?.scale?.getOrElse(2) { 1f } ?: 1f,
        )
        GLES30.glUniform3f(
            uniform(sceneProgram, "uPositionOffset"),
            position?.offset?.getOrElse(0) { 0f } ?: 0f,
            position?.offset?.getOrElse(1) { 0f } ?: 0f,
            position?.offset?.getOrElse(2) { 0f } ?: 0f,
        )
    }

    private fun setMaterialUniforms(material: GpuMaterial) {
        when (material.side) {
            WallpaperMaterialSide.FRONT -> {
                GLES30.glEnable(GLES30.GL_CULL_FACE)
                GLES30.glCullFace(GLES30.GL_BACK)
            }
            WallpaperMaterialSide.BACK -> {
                GLES30.glEnable(GLES30.GL_CULL_FACE)
                GLES30.glCullFace(GLES30.GL_FRONT)
            }
            WallpaperMaterialSide.DOUBLE -> GLES30.glDisable(GLES30.GL_CULL_FACE)
        }
        GLES30.glUniform1i(uniform(sceneProgram, "uMaterialRole"), material.role)
        GLES30.glUniform1i(uniform(sceneProgram, "uMaterialSide"), material.side.threeJsId)
        GLES30.glUniform1i(uniform(sceneProgram, "uVertexColors"), if (material.vertexColors) 1 else 0)
        GLES30.glUniform1i(uniform(sceneProgram, "uUnlit"), if (material.unlit) 1 else 0)
        GLES30.glUniform1i(
            uniform(sceneProgram, "uSnowMaterial"),
            if (material.role == 0 && material.color.all { it >= 0.72f }) 1 else 0,
        )
        GLES30.glUniform1f(uniform(sceneProgram, "uOpacity"), material.opacity)
        GLES30.glUniform1f(uniform(sceneProgram, "uRoughness"), material.roughness)
        GLES30.glUniform1f(uniform(sceneProgram, "uMetalness"), material.metalness)
        GLES30.glUniform3f(uniform(sceneProgram, "uMaterialColor"), material.color[0], material.color[1], material.color[2])
    }

    private fun setSceneFrameUniforms(
        currentTimeMillis: Long,
        frameView: FloatArray = view,
        frameViewProjection: FloatArray = viewProjection,
        frameCameraPosition: FloatArray = cameraPosition,
    ) {
        val lightRig = requireNotNull(lighting)
        val sourceLights = lightRig.preset(isDark)
        GLES30.glUniformMatrix4fv(uniform(sceneProgram, "uView"), 1, false, frameView, 0)
        GLES30.glUniformMatrix4fv(uniform(sceneProgram, "uViewProjection"), 1, false, frameViewProjection, 0)
        GLES30.glUniformMatrix4fv(uniform(sceneProgram, "uReflectionViewProjection"), 1, false, reflectionViewProjection, 0)
        GLES30.glUniform3fv(uniform(sceneProgram, "uCameraPosition"), 1, frameCameraPosition, 0)
        GLES30.glUniform3fv(uniform(sceneProgram, "uLightDirection"), 1, sourceLights.sunPosition, 0)
        GLES30.glUniform3fv(uniform(sceneProgram, "uHemisphereSkyColor"), 1, sourceLights.hemisphereSkyColor, 0)
        GLES30.glUniform3fv(uniform(sceneProgram, "uHemisphereGroundColor"), 1, sourceLights.hemisphereGroundColor, 0)
        GLES30.glUniform3fv(uniform(sceneProgram, "uSunColor"), 1, sourceLights.sunColor, 0)
        GLES30.glUniform3fv(uniform(sceneProgram, "uFillDirection"), 1, sourceLights.fillPosition, 0)
        GLES30.glUniform3fv(uniform(sceneProgram, "uFillColor"), 1, sourceLights.fillColor, 0)
        GLES30.glUniform3fv(uniform(sceneProgram, "uPointLightPosition"), 1, sourceLights.pointLightPosition, 0)
        GLES30.glUniform3fv(uniform(sceneProgram, "uPointLightColor"), 1, sourceLights.pointLightColor, 0)
        GLES30.glUniform3fv(uniform(sceneProgram, "uFogColor"), 1, sourceLights.fogColor, 0)
        GLES30.glUniform1f(uniform(sceneProgram, "uSunIntensity"), sourceLights.sunIntensity)
        GLES30.glUniform1f(uniform(sceneProgram, "uHemisphereIntensity"), sourceLights.hemisphereIntensity)
        GLES30.glUniform1f(uniform(sceneProgram, "uFillIntensity"), sourceLights.fillIntensity)
        GLES30.glUniform1f(uniform(sceneProgram, "uPointLightIntensity"), sourceLights.pointLightIntensity)
        GLES30.glUniform1f(uniform(sceneProgram, "uPointLightDistance"), sourceLights.pointLightDistance)
        GLES30.glUniform1f(uniform(sceneProgram, "uFogDensity"), sourceLights.fogDensity)
        GLES30.glUniform1f(uniform(sceneProgram, "uExposure"), lightRig.exposure)
        GLES30.glUniform1i(uniform(sceneProgram, "uReflectionTexture"), 1)
        GLES30.glUniform1i(uniform(sceneProgram, "uRefractionTexture"), 2)
        GLES30.glUniform1i(uniform(sceneProgram, "uHasReflection"), if (reflectionTexture != 0) 1 else 0)
        GLES30.glUniform1i(uniform(sceneProgram, "uHasRefraction"), if (refractionTexture != 0) 1 else 0)
        val targetWidth = if (framebuffer != 0) renderWidth else surfaceWidth
        val targetHeight = if (framebuffer != 0) renderHeight else surfaceHeight
        GLES30.glUniform2f(uniform(sceneProgram, "uRenderResolution"), targetWidth.toFloat(), targetHeight.toFloat())
        GLES30.glUniform1f(uniform(sceneProgram, "uTime"), if (animationsEnabled) particles.elapsedSeconds else 0f)
        GLES30.glUniform1f(uniform(sceneProgram, "uIsDark"), if (isDark) 1f else 0f)
        val crackCount = interactions.writeShaderValues(currentTimeMillis, crackUniformValues)
        GLES30.glUniform1i(uniform(sceneProgram, "uCrackCount"), crackCount)
        GLES30.glUniform4fv(uniform(sceneProgram, "uCracks[0]"), 4, crackUniformValues, 0)
    }

    private fun screenToLake(x: Float, y: Float): FloatArray? {
        val inverse = FloatArray(16)
        if (!Matrix.invertM(inverse, 0, viewProjection, 0)) return null
        val clipX = x * 2f - 1f
        val clipY = 1f - y * 2f
        val near = FloatArray(4)
        val far = FloatArray(4)
        Matrix.multiplyMV(near, 0, inverse, 0, floatArrayOf(clipX, clipY, -1f, 1f), 0)
        Matrix.multiplyMV(far, 0, inverse, 0, floatArrayOf(clipX, clipY, 1f, 1f), 0)
        if (abs(near[3]) < 0.0001f || abs(far[3]) < 0.0001f) return null
        for (index in 0..2) {
            near[index] /= near[3]
            far[index] /= far[3]
        }
        val directionY = far[1] - near[1]
        if (abs(directionY) < 0.0001f) return null
        val distance = (-0.015f - near[1]) / directionY
        if (distance <= 0f) return null
        val worldX = near[0] + (far[0] - near[0]) * distance
        val worldZ = near[2] + (far[2] - near[2]) * distance
        val lake = bundle.manifest.getJSONObject("lake")
        val centerZ = lake.getDouble("cz").toFloat()
        val depth = (worldZ - centerZ) / lake.getDouble("az").toFloat()
        if (abs(depth) > 1f) return null
        val centerConfig = lake.getJSONObject("centerX")
        val t = ((centerConfig.getDouble("nearZ") - worldZ) /
            (centerConfig.getDouble("nearZ") - centerConfig.getDouble("farZ"))).toFloat().coerceIn(0f, 1f)
        val centerX = lake.getDouble("cx").toFloat() + centerConfig.getDouble("nearOffset").toFloat() +
            (centerConfig.getDouble("farOffset") - centerConfig.getDouble("nearOffset")).toFloat() * t
        val halfWidth = lake.getDouble("ax").toFloat() * sqrt(max(0f, 1f - depth * depth))
        if (abs(worldX - centerX) > halfWidth) return null
        return floatArrayOf(worldX, worldZ)
    }

    private fun updateFrustumPlanes() {
        val row0 = floatArrayOf(viewProjection[0], viewProjection[4], viewProjection[8], viewProjection[12])
        val row1 = floatArrayOf(viewProjection[1], viewProjection[5], viewProjection[9], viewProjection[13])
        val row2 = floatArrayOf(viewProjection[2], viewProjection[6], viewProjection[10], viewProjection[14])
        val row3 = floatArrayOf(viewProjection[3], viewProjection[7], viewProjection[11], viewProjection[15])
        val planes = arrayOf(
            floatArrayOf(row3[0] + row0[0], row3[1] + row0[1], row3[2] + row0[2], row3[3] + row0[3]),
            floatArrayOf(row3[0] - row0[0], row3[1] - row0[1], row3[2] - row0[2], row3[3] - row0[3]),
            floatArrayOf(row3[0] + row1[0], row3[1] + row1[1], row3[2] + row1[2], row3[3] + row1[3]),
            floatArrayOf(row3[0] - row1[0], row3[1] - row1[1], row3[2] - row1[2], row3[3] - row1[3]),
            floatArrayOf(row3[0] + row2[0], row3[1] + row2[1], row3[2] + row2[2], row3[3] + row2[3]),
            floatArrayOf(row3[0] - row2[0], row3[1] - row2[1], row3[2] - row2[2], row3[3] - row2[3]),
        )
        planes.forEachIndexed { index, plane ->
            val length = vectorLength(plane[0], plane[1], plane[2]).coerceAtLeast(0.0001f)
            for (component in 0..3) frustumPlanes[index][component] = plane[component] / length
        }
    }

    private fun isOutsideFrustum(sphere: WallpaperBoundingSphere): Boolean = frustumPlanes.any { plane ->
        plane[0] * sphere.center[0] + plane[1] * sphere.center[1] + plane[2] * sphere.center[2] + plane[3] < -sphere.radius
    }

    private fun drawReflection(currentTimeMillis: Long) {
        if (reflectionFramebuffer == 0) {
            reflectionDirty = false
            return
        }
        val directionX = cameraTarget[0] - cameraPosition[0]
        val directionY = cameraTarget[1] - cameraPosition[1]
        val directionZ = cameraTarget[2] - cameraPosition[2]
        val directionLength = vectorLength(directionX, directionY, directionZ).coerceAtLeast(0.0001f)
        reflectionCameraPosition[0] = cameraPosition[0]
        reflectionCameraPosition[1] = -cameraPosition[1]
        reflectionCameraPosition[2] = cameraPosition[2]
        val reflectedTarget = floatArrayOf(
            reflectionCameraPosition[0] + directionX / directionLength,
            reflectionCameraPosition[1] - directionY / directionLength,
            reflectionCameraPosition[2] + directionZ / directionLength,
        )
        Matrix.setLookAtM(
            reflectionView,
            0,
            reflectionCameraPosition[0], reflectionCameraPosition[1], reflectionCameraPosition[2],
            reflectedTarget[0], reflectedTarget[1], reflectedTarget[2],
            0f, -1f, 0f,
        )
        Matrix.multiplyMM(reflectionViewProjection, 0, projection, 0, reflectionView, 0)
        Matrix.invertM(inverseReflectionViewProjection, 0, reflectionViewProjection, 0)

        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, reflectionFramebuffer)
        GLES30.glViewport(0, 0, reflectionWidth, reflectionHeight)
        GLES30.glEnable(GLES30.GL_DEPTH_TEST)
        GLES30.glDepthFunc(GLES30.GL_LEQUAL)
        GLES30.glDisable(GLES30.GL_CULL_FACE)
        GLES30.glDisable(GLES30.GL_BLEND)
        GLES30.glDepthMask(true)
        GLES30.glClear(GLES30.GL_COLOR_BUFFER_BIT or GLES30.GL_DEPTH_BUFFER_BIT)
        drawSkyBackground(inverseReflectionViewProjection, reflectionCameraPosition)
        GLES30.glUseProgram(sceneProgram)
        setSceneFrameUniforms(currentTimeMillis, reflectionView, reflectionViewProjection, reflectionCameraPosition)
        opaqueObjects.forEach { drawObject(it, reflectionPass = true) }
        transparentNonIceObjects.forEach { drawObject(it, reflectionPass = true) }
        GLES30.glDepthMask(true)
        GLES30.glDisable(GLES30.GL_BLEND)
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, 0)
        reflectionDirty = false
    }

    private fun bindEnvironmentTextures() {
        GLES30.glActiveTexture(GLES30.GL_TEXTURE1)
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, reflectionTexture)
        GLES30.glActiveTexture(GLES30.GL_TEXTURE2)
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, refractionTexture)
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0)
    }

    private fun copyRefractionTexture() {
        if (refractionTexture == 0) return
        val width = if (framebuffer != 0) renderWidth else surfaceWidth
        val height = if (framebuffer != 0) renderHeight else surfaceHeight
        if (width != refractionWidth || height != refractionHeight) return
        GLES30.glActiveTexture(GLES30.GL_TEXTURE2)
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, refractionTexture)
        GLES30.glCopyTexSubImage2D(GLES30.GL_TEXTURE_2D, 0, 0, 0, 0, 0, width, height)
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0)
    }

    private fun createBlitQuad() {
        val vertices = floatArrayOf(
            -1f, -1f, 0f, 0f,
            1f, -1f, 1f, 0f,
            -1f, 1f, 0f, 1f,
            1f, 1f, 1f, 1f,
        )
        val direct = ByteBuffer.allocateDirect(vertices.size * Float.SIZE_BYTES).order(ByteOrder.nativeOrder()).asFloatBuffer()
        direct.put(vertices).position(0)
        val buffers = IntArray(1)
        GLES30.glGenBuffers(1, buffers, 0)
        quadBuffer = buffers[0]
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, quadBuffer)
        GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, vertices.size * Float.SIZE_BYTES, direct, GLES30.GL_STATIC_DRAW)
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, 0)
    }

    private fun recreateRenderTarget() {
        deleteRenderTarget()
        if (surfaceWidth <= 0 || surfaceHeight <= 0) return
        val scale = when (quality) {
            WallpaperQualityPreset.POWER_SAVING -> 0.68f
            WallpaperQualityPreset.BALANCED -> 0.84f
            WallpaperQualityPreset.HIGH -> 1f
        }
        renderWidth = (surfaceWidth * scale).toInt().coerceAtLeast(1)
        renderHeight = (surfaceHeight * scale).toInt().coerceAtLeast(1)
        val texture = IntArray(1)
        GLES30.glGenTextures(1, texture, 0)
        framebufferTexture = texture[0]
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, framebufferTexture)
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MIN_FILTER, GLES30.GL_LINEAR)
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MAG_FILTER, GLES30.GL_LINEAR)
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_S, GLES30.GL_CLAMP_TO_EDGE)
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_T, GLES30.GL_CLAMP_TO_EDGE)
        GLES30.glTexImage2D(
            GLES30.GL_TEXTURE_2D,
            0,
            GLES30.GL_RGBA8,
            renderWidth,
            renderHeight,
            0,
            GLES30.GL_RGBA,
            GLES30.GL_UNSIGNED_BYTE,
            null,
        )
        val depth = IntArray(1)
        GLES30.glGenRenderbuffers(1, depth, 0)
        depthBuffer = depth[0]
        GLES30.glBindRenderbuffer(GLES30.GL_RENDERBUFFER, depthBuffer)
        GLES30.glRenderbufferStorage(GLES30.GL_RENDERBUFFER, GLES30.GL_DEPTH_COMPONENT24, renderWidth, renderHeight)
        val framebufferId = IntArray(1)
        GLES30.glGenFramebuffers(1, framebufferId, 0)
        framebuffer = framebufferId[0]
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, framebuffer)
        GLES30.glFramebufferTexture2D(GLES30.GL_FRAMEBUFFER, GLES30.GL_COLOR_ATTACHMENT0, GLES30.GL_TEXTURE_2D, framebufferTexture, 0)
        GLES30.glFramebufferRenderbuffer(GLES30.GL_FRAMEBUFFER, GLES30.GL_DEPTH_ATTACHMENT, GLES30.GL_RENDERBUFFER, depthBuffer)
        if (GLES30.glCheckFramebufferStatus(GLES30.GL_FRAMEBUFFER) != GLES30.GL_FRAMEBUFFER_COMPLETE) {
            GLES30.glRenderbufferStorage(GLES30.GL_RENDERBUFFER, GLES30.GL_DEPTH_COMPONENT16, renderWidth, renderHeight)
            if (GLES30.glCheckFramebufferStatus(GLES30.GL_FRAMEBUFFER) == GLES30.GL_FRAMEBUFFER_COMPLETE) {
                Log.w(TAG, "24-bit scene depth is unavailable; using the GLES 16-bit depth fallback")
            } else {
                Log.w(TAG, "Scaled Winter framebuffer unavailable; rendering directly to the wallpaper surface")
                deleteRenderTarget()
            }
        }
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, 0)
        recreateReflectionTarget()
        recreateRefractionTexture()
    }

    private fun recreateReflectionTarget() {
        deleteReflectionTarget()
        if (surfaceWidth <= 0 || surfaceHeight <= 0) return
        val scale = min(0.5f, min(512f / surfaceWidth, 768f / surfaceHeight))
        reflectionWidth = (surfaceWidth * scale).toInt().coerceAtLeast(128)
        reflectionHeight = (surfaceHeight * scale).toInt().coerceAtLeast(128)
        val texture = IntArray(1)
        GLES30.glGenTextures(1, texture, 0)
        reflectionTexture = texture[0]
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, reflectionTexture)
        configureLinearTexture()
        GLES30.glTexImage2D(
            GLES30.GL_TEXTURE_2D,
            0,
            GLES30.GL_RGBA8,
            reflectionWidth,
            reflectionHeight,
            0,
            GLES30.GL_RGBA,
            GLES30.GL_UNSIGNED_BYTE,
            null,
        )
        val depth = IntArray(1)
        GLES30.glGenRenderbuffers(1, depth, 0)
        reflectionDepthBuffer = depth[0]
        GLES30.glBindRenderbuffer(GLES30.GL_RENDERBUFFER, reflectionDepthBuffer)
        GLES30.glRenderbufferStorage(
            GLES30.GL_RENDERBUFFER,
            GLES30.GL_DEPTH_COMPONENT24,
            reflectionWidth,
            reflectionHeight,
        )
        val framebufferId = IntArray(1)
        GLES30.glGenFramebuffers(1, framebufferId, 0)
        reflectionFramebuffer = framebufferId[0]
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, reflectionFramebuffer)
        GLES30.glFramebufferTexture2D(
            GLES30.GL_FRAMEBUFFER,
            GLES30.GL_COLOR_ATTACHMENT0,
            GLES30.GL_TEXTURE_2D,
            reflectionTexture,
            0,
        )
        GLES30.glFramebufferRenderbuffer(
            GLES30.GL_FRAMEBUFFER,
            GLES30.GL_DEPTH_ATTACHMENT,
            GLES30.GL_RENDERBUFFER,
            reflectionDepthBuffer,
        )
        if (GLES30.glCheckFramebufferStatus(GLES30.GL_FRAMEBUFFER) != GLES30.GL_FRAMEBUFFER_COMPLETE) {
            GLES30.glRenderbufferStorage(
                GLES30.GL_RENDERBUFFER,
                GLES30.GL_DEPTH_COMPONENT16,
                reflectionWidth,
                reflectionHeight,
            )
            if (GLES30.glCheckFramebufferStatus(GLES30.GL_FRAMEBUFFER) == GLES30.GL_FRAMEBUFFER_COMPLETE) {
                Log.w(TAG, "24-bit reflection depth is unavailable; using the GLES 16-bit depth fallback")
            } else {
                Log.w(TAG, "Winter reflection framebuffer unavailable; using the source sky reflection fallback")
                deleteReflectionTarget()
            }
        }
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, 0)
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, 0)
        reflectionDirty = true
    }

    private fun recreateRefractionTexture() {
        if (refractionTexture != 0) GLES30.glDeleteTextures(1, intArrayOf(refractionTexture), 0)
        refractionWidth = if (framebuffer != 0) renderWidth else surfaceWidth
        refractionHeight = if (framebuffer != 0) renderHeight else surfaceHeight
        if (refractionWidth <= 0 || refractionHeight <= 0) {
            refractionTexture = 0
            return
        }
        val texture = IntArray(1)
        GLES30.glGenTextures(1, texture, 0)
        refractionTexture = texture[0]
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, refractionTexture)
        configureLinearTexture()
        GLES30.glTexImage2D(
            GLES30.GL_TEXTURE_2D,
            0,
            GLES30.GL_RGBA8,
            refractionWidth,
            refractionHeight,
            0,
            GLES30.GL_RGBA,
            GLES30.GL_UNSIGNED_BYTE,
            null,
        )
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, 0)
    }

    private fun configureLinearTexture() {
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MIN_FILTER, GLES30.GL_LINEAR)
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_MAG_FILTER, GLES30.GL_LINEAR)
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_S, GLES30.GL_CLAMP_TO_EDGE)
        GLES30.glTexParameteri(GLES30.GL_TEXTURE_2D, GLES30.GL_TEXTURE_WRAP_T, GLES30.GL_CLAMP_TO_EDGE)
    }

    private fun drawScaledFrame() {
        GLES30.glBindFramebuffer(GLES30.GL_FRAMEBUFFER, 0)
        GLES30.glViewport(0, 0, surfaceWidth, surfaceHeight)
        GLES30.glDisable(GLES30.GL_DEPTH_TEST)
        GLES30.glDisable(GLES30.GL_BLEND)
        GLES30.glUseProgram(blitProgram)
        GLES30.glActiveTexture(GLES30.GL_TEXTURE0)
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, framebufferTexture)
        GLES30.glUniform1i(GLES30.glGetUniformLocation(blitProgram, "uScene"), 0)
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, quadBuffer)
        GLES30.glEnableVertexAttribArray(0)
        GLES30.glVertexAttribPointer(0, 2, GLES30.GL_FLOAT, false, 4 * Float.SIZE_BYTES, 0)
        GLES30.glEnableVertexAttribArray(1)
        GLES30.glVertexAttribPointer(1, 2, GLES30.GL_FLOAT, false, 4 * Float.SIZE_BYTES, 2 * Float.SIZE_BYTES)
        GLES30.glDrawArrays(GLES30.GL_TRIANGLE_STRIP, 0, 4)
        GLES30.glDisableVertexAttribArray(0)
        GLES30.glDisableVertexAttribArray(1)
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, 0)
        GLES30.glBindTexture(GLES30.GL_TEXTURE_2D, 0)
        GLES30.glEnable(GLES30.GL_DEPTH_TEST)
    }

    private fun drawSkyBackground(inverseViewProjection: FloatArray, cameraPosition: FloatArray) {
        GLES30.glDisable(GLES30.GL_DEPTH_TEST)
        GLES30.glDepthMask(false)
        GLES30.glUseProgram(skyProgram)
        GLES30.glUniform1f(GLES30.glGetUniformLocation(skyProgram, "uIsDark"), if (isDark) 1f else 0f)
        GLES30.glUniformMatrix4fv(
            GLES30.glGetUniformLocation(skyProgram, "uInverseViewProjection"),
            1,
            false,
            inverseViewProjection,
            0,
        )
        GLES30.glUniform3fv(GLES30.glGetUniformLocation(skyProgram, "uCameraPosition"), 1, cameraPosition, 0)
        GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, 3)
        GLES30.glDepthMask(true)
        GLES30.glEnable(GLES30.GL_DEPTH_TEST)
    }

    private fun readRgbaPixel(x: Int, y: Int): String {
        val pixel = ByteBuffer.allocateDirect(4).order(ByteOrder.nativeOrder())
        GLES30.glReadPixels(
            x.coerceIn(0, surfaceWidth.coerceAtLeast(1) - 1),
            y.coerceIn(0, surfaceHeight.coerceAtLeast(1) - 1),
            1,
            1,
            GLES30.GL_RGBA,
            GLES30.GL_UNSIGNED_BYTE,
            pixel,
        )
        return "${pixel.get(0).toInt() and 0xFF},${pixel.get(1).toInt() and 0xFF},${pixel.get(2).toInt() and 0xFF},${pixel.get(3).toInt() and 0xFF}"
    }

    private fun deleteRenderTarget() {
        if (framebuffer != 0) GLES30.glDeleteFramebuffers(1, intArrayOf(framebuffer), 0)
        if (framebufferTexture != 0) GLES30.glDeleteTextures(1, intArrayOf(framebufferTexture), 0)
        if (depthBuffer != 0) GLES30.glDeleteRenderbuffers(1, intArrayOf(depthBuffer), 0)
        deleteReflectionTarget()
        if (refractionTexture != 0) GLES30.glDeleteTextures(1, intArrayOf(refractionTexture), 0)
        framebuffer = 0
        framebufferTexture = 0
        depthBuffer = 0
        refractionTexture = 0
        refractionWidth = 0
        refractionHeight = 0
    }

    private fun deleteReflectionTarget() {
        if (reflectionFramebuffer != 0) GLES30.glDeleteFramebuffers(1, intArrayOf(reflectionFramebuffer), 0)
        if (reflectionTexture != 0) GLES30.glDeleteTextures(1, intArrayOf(reflectionTexture), 0)
        if (reflectionDepthBuffer != 0) GLES30.glDeleteRenderbuffers(1, intArrayOf(reflectionDepthBuffer), 0)
        reflectionFramebuffer = 0
        reflectionTexture = 0
        reflectionDepthBuffer = 0
        reflectionWidth = 0
        reflectionHeight = 0
        reflectionDirty = true
    }

    private fun releaseGlResources() {
        geometries.values.forEach { geometry ->
            geometry.attributes.values.forEach { GLES30.glDeleteBuffers(1, intArrayOf(it.buffer), 0) }
            if (geometry.indexBuffer != 0) GLES30.glDeleteBuffers(1, intArrayOf(geometry.indexBuffer), 0)
        }
        sceneObjects.forEach { item ->
            if (item.instanceMatrixBuffer != 0) GLES30.glDeleteBuffers(1, intArrayOf(item.instanceMatrixBuffer), 0)
            if (item.instanceColorBuffer != 0) GLES30.glDeleteBuffers(1, intArrayOf(item.instanceColorBuffer), 0)
        }
        if (quadBuffer != 0) GLES30.glDeleteBuffers(1, intArrayOf(quadBuffer), 0)
        deleteRenderTarget()
        if (sceneProgram != 0) GLES30.glDeleteProgram(sceneProgram)
        if (skyProgram != 0) GLES30.glDeleteProgram(skyProgram)
        if (blitProgram != 0) GLES30.glDeleteProgram(blitProgram)
        geometries.clear()
        sceneObjects.clear()
        uploadStaging = null
        gpuMaterials.clear()
        uniformLocations.clear()
        opaqueObjects = emptyList()
        transparentObjects = emptyList()
        transparentNonIceObjects = emptyList()
        iceObjects = emptyList()
        sceneProgram = 0
        skyProgram = 0
        blitProgram = 0
        quadBuffer = 0
    }

    private fun createProgram(vertexSource: String, fragmentSource: String): Int {
        val vertex = compileShader(GLES30.GL_VERTEX_SHADER, vertexSource)
        val fragment = compileShader(GLES30.GL_FRAGMENT_SHADER, fragmentSource)
        val program = GLES30.glCreateProgram()
        check(program != 0) { "Could not create an OpenGL program" }
        GLES30.glAttachShader(program, vertex)
        GLES30.glAttachShader(program, fragment)
        GLES30.glLinkProgram(program)
        GLES30.glDeleteShader(vertex)
        GLES30.glDeleteShader(fragment)
        val linked = IntArray(1)
        GLES30.glGetProgramiv(program, GLES30.GL_LINK_STATUS, linked, 0)
        if (linked[0] == 0) {
            val message = GLES30.glGetProgramInfoLog(program)
            GLES30.glDeleteProgram(program)
            error("Could not link Winter GLES shader: $message")
        }
        return program
    }

    private fun compileShader(type: Int, source: String): Int {
        val shader = GLES30.glCreateShader(type)
        check(shader != 0) { "Could not create a Winter GLES shader" }
        GLES30.glShaderSource(shader, source)
        GLES30.glCompileShader(shader)
        val compiled = IntArray(1)
        GLES30.glGetShaderiv(shader, GLES30.GL_COMPILE_STATUS, compiled, 0)
        if (compiled[0] == 0) {
            val message = GLES30.glGetShaderInfoLog(shader)
            GLES30.glDeleteShader(shader)
            error("Could not compile Winter GLES shader: $message")
        }
        return shader
    }

    private fun uniform(program: Int, name: String): Int = uniformLocations.getOrPut(name) {
        GLES30.glGetUniformLocation(program, name)
    }

    private fun sortSceneObjects() {
        val ordered = sceneObjects.sortedBy(::drawOrder)
        fun requiresBlending(item: GpuObject): Boolean =
            item.transparent || item.particleKind > 0 || item.materials.any { it.role == 1 || it.role == 4 }

        val opaqueSourceObjects = ordered.filterNot(::requiresBlending)
        val sourceOrder = opaqueSourceObjects.withIndex().associate { it.value to it.index }
        opaqueObjects = WallpaperSceneOrdering.sortOpaque(opaqueSourceObjects) { item ->
            WallpaperOpaqueSortKey(
                renderOrder = drawOrder(item),
                materialOrder = if (item.treeRole in SNOW_OVERLAY_ROLES) {
                    Int.MAX_VALUE
                } else {
                    item.materials.minOfOrNull { it.sourceOrder } ?: Int.MAX_VALUE
                },
                sourceOrder = sourceOrder[item] ?: Int.MAX_VALUE,
            )
        }
        transparentObjects = ordered.filter(::requiresBlending)
        transparentNonIceObjects = transparentObjects.filterNot(::isIceObject)
        iceObjects = transparentObjects.filter(::isIceObject)
    }

    private fun unbindAttributes(item: GpuObject) {
        for (location in intArrayOf(0, 1, 2, 3, 8, 9)) GLES30.glDisableVertexAttribArray(location)
        for (location in 4..7) {
            GLES30.glDisableVertexAttribArray(location)
            GLES30.glVertexAttribDivisor(location, 0)
        }
        GLES30.glVertexAttribDivisor(9, 0)
        GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, 0)
    }

    private fun updateBounds(item: GpuObject) {
        val geometryBounds = item.geometry.bounds
        if (item.instanceCount <= 0 || item.instanceMatrixBuffer == 0) {
            item.bounds = WallpaperSceneGeometryMath.transformedSphere(geometryBounds, item.model)
            return
        }
        val descriptor = item.instanceDescriptor ?: return
        val data = bundle.binaryBlock(descriptor).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer()
        item.bounds = WallpaperSceneGeometryMath.instancedSphere(geometryBounds, item.model, data, item.instanceCount)
    }


    private fun drawOrder(item: GpuObject): Int {
        val role = item.materials.firstOrNull()?.role
        return when (role) {
            2 -> Int.MIN_VALUE
            3 -> Int.MIN_VALUE + 1
            else -> item.renderOrder
        }
    }

    private fun glType(type: String): Int = when (type) {
        "Float32Array" -> GLES30.GL_FLOAT
        "Float16" -> GLES30.GL_HALF_FLOAT
        "Int8Array" -> GLES30.GL_BYTE
        "Int16Array" -> GLES30.GL_SHORT
        "Uint8Array" -> GLES30.GL_UNSIGNED_BYTE
        "Uint16Array" -> GLES30.GL_UNSIGNED_SHORT
        "Uint32Array" -> GLES30.GL_UNSIGNED_INT
        else -> error("Unsupported Winter vertex component type: $type")
    }

    private fun componentSize(type: String): Int = when (type) {
        "Float32Array", "Int32Array", "Uint32Array" -> 4
        "Float16", "Int16Array", "Uint16Array" -> 2
        "Int8Array", "Uint8Array" -> 1
        else -> error("Unsupported Winter index component type: $type")
    }

    private fun componentSizeForGlType(type: Int): Int = when (type) {
        GLES30.GL_UNSIGNED_INT -> 4
        GLES30.GL_UNSIGNED_SHORT -> 2
        GLES30.GL_UNSIGNED_BYTE -> 1
        else -> 4
    }

    private fun parseColor(value: String): FloatArray {
        return runCatching { SceneColorMath.linearRgb(value) }.getOrDefault(floatArrayOf(1f, 1f, 1f))
    }

    private fun parseBounds(json: org.json.JSONObject): WallpaperGeometryBounds {
        val minimum = json.getJSONArray("min").toFloatArray()
        val maximum = json.getJSONArray("max").toFloatArray()
        val center = FloatArray(3) { axis -> (minimum[axis] + maximum[axis]) * 0.5f }
        val radius = vectorLength(
            (maximum[0] - minimum[0]) * 0.5f,
            (maximum[1] - minimum[1]) * 0.5f,
            (maximum[2] - minimum[2]) * 0.5f,
        )
        return WallpaperGeometryBounds(minimum, maximum, center, radius)
    }

    private fun vectorLength(x: Float, y: Float, z: Float): Float = sqrt(x * x + y * y + z * z)

    private fun org.json.JSONArray.toFloatArray(): FloatArray = FloatArray(length()) { getDouble(it).toFloat() }

    private fun org.json.JSONArray.toStringList(): List<String> = List(length()) { getString(it) }

    private data class GpuObject(
        val geometry: WallpaperSceneGeometry,
        val materials: List<GpuMaterial>,
        val model: FloatArray,
        val instanceMatrixBuffer: Int,
        val instanceColorBuffer: Int,
        val instanceCount: Int,
        val groups: List<DrawGroup>,
        val isPoints: Boolean,
        val renderOrder: Int,
        val frustumCulled: Boolean,
        val dayOnly: Boolean,
        val nightOnly: Boolean,
        val treeRole: String?,
        val particleCountByQuality: Map<WallpaperQualityPreset, Int>,
        var bounds: WallpaperBoundingSphere = WallpaperBoundingSphere(floatArrayOf(0f, 0f, 0f), 0f),
        var particleKind: Int = 0,
    ) {
        var instanceDescriptor: org.json.JSONObject? = null
        val transparent: Boolean
            get() = materials.any { it.transparent }
    }

    private data class GpuMaterial(
        val id: String,
        val sourceOrder: Int,
        val role: Int,
        val color: FloatArray,
        val vertexColors: Boolean,
        val unlit: Boolean,
        val opacity: Float,
        val roughness: Float,
        val metalness: Float,
        val side: WallpaperMaterialSide,
        val transparent: Boolean,
    )

    private data class DrawGroup(val start: Int, val count: Int, val materialIndex: Int)

    private companion object {
        val SNOW_OVERLAY_ROLES = setOf("tree-snow-boughs", "tree-snow-clumps", "rock-snow-caps")
        const val TAG = "WinterWallpaperRenderer"
    }
}