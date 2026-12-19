package com.lifegrid.wallpaper.winter

import com.lifegrid.wallpaper.engine.SceneAssetBundle
import com.lifegrid.wallpaper.engine.SceneFrameContext
import com.lifegrid.wallpaper.engine.SceneInteractionSystem
import com.lifegrid.wallpaper.engine.SceneMaterialSystem
import com.lifegrid.wallpaper.engine.SceneParticleSystem
import com.lifegrid.wallpaper.engine.SceneTouchEvent
import com.lifegrid.wallpaper.engine.WallpaperQualityPreset
import org.json.JSONObject
import kotlin.math.hypot

internal class WinterSceneMaterialSystem : SceneMaterialSystem {
    private val materials = mutableMapOf<String, JSONObject>()

    override fun createMaterials(bundle: SceneAssetBundle, quality: WallpaperQualityPreset) {
        val winterBundle = bundle as? WinterSceneBundle ?: return
        val definitions = winterBundle.manifest.getJSONArray("materials")
        for (index in 0 until definitions.length()) {
            val material = definitions.getJSONObject(index)
            materials[material.getString("id")] = material
        }
    }

    fun material(id: String): JSONObject? = materials[id]

    override fun release() {
        materials.clear()
    }
}

internal class WinterShaderParticleSystem : SceneParticleSystem {
    var elapsedSeconds: Float = 0f
        private set

    override fun update(context: SceneFrameContext) {
        elapsedSeconds = context.elapsedSeconds
    }

    override fun release() {
        elapsedSeconds = 0f
    }
}

internal class WinterInteractionSystem(private val maxCracks: Int = 4) : SceneInteractionSystem {
    private val cracks = mutableListOf<Crack>()
    private var dragging = false
    private var lastX = 0f
    private var lastZ = 0f

    override fun onTouch(event: SceneTouchEvent) {
        when (event.action) {
            SceneTouchEvent.Action.DOWN -> {
                dragging = true
                addCrack(event.x, event.y, event.eventTimeMillis)
            }
            SceneTouchEvent.Action.MOVE -> {
                if (!dragging) return
                if (hypot(event.x - lastX, event.y - lastZ) >= DRAG_CRACK_DISTANCE) {
                    addCrack(event.x, event.y, event.eventTimeMillis)
                }
            }
            SceneTouchEvent.Action.UP, SceneTouchEvent.Action.CANCEL -> dragging = false
        }
    }

    override fun update(context: SceneFrameContext) {
        var index = cracks.lastIndex
        while (index >= 0) {
            if (context.currentTimeMillis - cracks[index].createdAtMillis >= CRACK_LIFETIME_MILLIS) {
                cracks.removeAt(index)
            }
            index--
        }
    }

    fun writeShaderValues(nowMillis: Long, values: FloatArray): Int {
        require(values.size >= maxCracks * 4) { "Crack uniform buffer is too small" }
        values.fill(0f, 0, maxCracks * 4)
        val firstCrack = (cracks.size - maxCracks).coerceAtLeast(0)
        val activeCrackCount = cracks.size - firstCrack
        for (index in 0 until activeCrackCount) {
            val crack = cracks[firstCrack + index]
            val age = (nowMillis - crack.createdAtMillis).coerceAtLeast(0L)
            val progress = (age.toFloat() / CRACK_GROW_MILLIS).coerceIn(0f, 1f)
            val refreeze = ((CRACK_LIFETIME_MILLIS - age).toFloat() / REFREEZE_MILLIS).coerceIn(0f, 1f)
            val offset = index * 4
            values[offset] = crack.x
            values[offset + 1] = crack.z
            values[offset + 2] = progress
            values[offset + 3] = refreeze
        }
        return activeCrackCount
    }

    override fun release() {
        cracks.clear()
        dragging = false
        lastX = 0f
        lastZ = 0f
    }

    private fun addCrack(x: Float, z: Float, eventTimeMillis: Long) {
        cracks += Crack(x, z, eventTimeMillis)
        if (cracks.size > maxCracks) cracks.removeAt(0)
        lastX = x
        lastZ = z
    }

    private data class Crack(val x: Float, val z: Float, val createdAtMillis: Long)

    private companion object {
        const val DRAG_CRACK_DISTANCE = 0.45f
        const val CRACK_GROW_MILLIS = 450L
        const val REFREEZE_MILLIS = 950L
        const val CRACK_LIFETIME_MILLIS = 4500L
    }
}