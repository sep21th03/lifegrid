package com.lifegrid.wallpaper.winter

import android.content.Context
import android.content.res.AssetManager
import com.lifegrid.wallpaper.engine.SceneAssetBundle
import com.lifegrid.wallpaper.engine.SceneAssetManager
import com.lifegrid.wallpaper.engine.ThemeSceneConfig
import com.lifegrid.wallpaper.engine.WallpaperQualityPreset
import org.json.JSONObject
import java.io.Closeable
import java.io.DataInputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder

class WinterSceneBundle internal constructor(
    val manifest: JSONObject,
    private var payload: ByteArray,
) : SceneAssetBundle, Closeable {
    override val schemaVersion: Int = manifest.getInt("schemaVersion")
    override val geometryCount: Int = manifest.getJSONArray("geometries").length()
    override val materialCount: Int = manifest.getJSONArray("materials").length()
    override val instanceCount: Int = manifest.getJSONObject("metrics").getInt("instances")
    override val payloadBytes: Long = payload.size.toLong()

    fun binaryBlock(descriptor: JSONObject): ByteBuffer {
        check(payload.isNotEmpty()) { "Winter scene payload has already been released" }
        val offset = descriptor.getInt("dataOffset")
        val length = descriptor.getInt("byteLength")
        require(offset >= 0 && length >= 0 && offset + length <= payload.size) {
            "Winter scene binary block is outside the payload"
        }
        return ByteBuffer.wrap(payload, offset, length).slice().order(ByteOrder.LITTLE_ENDIAN)
    }

    override fun close() {
        payload = ByteArray(0)
    }
}

class WinterSceneAssetManager(context: Context) : SceneAssetManager<WinterSceneBundle> {
    private val androidAssets = context.applicationContext.assets
    private var cachedBundle: WinterSceneBundle? = null

    override fun load(config: ThemeSceneConfig, quality: WallpaperQualityPreset): WinterSceneBundle? {
        cachedBundle?.let { return it }
        if (config.sceneBundleSchemaVersion != SCHEMA_VERSION) return null
        val bundle = androidAssets.open(config.sceneBundleAssetPath, AssetManager.ACCESS_STREAMING).use { stream ->
            DataInputStream(stream).use { input ->
                val header = ByteArray(HEADER_BYTES)
                input.readFully(header)
                require(String(header, 0, MAGIC_BYTES, Charsets.US_ASCII) == MAGIC) { "Unknown Winter bundle magic" }
                val manifestLength = ByteBuffer.wrap(header, MAGIC_BYTES, Int.SIZE_BYTES)
                    .order(ByteOrder.LITTLE_ENDIAN)
                    .int
                require(manifestLength in MIN_MANIFEST_BYTES..MAX_MANIFEST_BYTES) { "Invalid Winter manifest length" }
                val manifestBytes = ByteArray(manifestLength)
                input.readFully(manifestBytes)
                val manifest = JSONObject(String(manifestBytes, Charsets.UTF_8))
                val payloadLength = input.available()
                require(payloadLength.toLong() == manifest.getJSONObject("binaryFormat").getLong("payloadByteLength")) {
                    "Winter scene payload length does not match the manifest"
                }
                val payload = ByteArray(payloadLength)
                input.readFully(payload)
                WinterSceneBundle(manifest, payload)
            }
        }
        require(bundle.schemaVersion == SCHEMA_VERSION) { "Unsupported Winter scene schema" }
        cachedBundle = bundle
        return bundle
    }

    override fun release() {
        cachedBundle?.close()
        cachedBundle = null
    }

    private companion object {
        const val MAGIC = "LGWLP001"
        const val MAGIC_BYTES = 8
        const val HEADER_BYTES = 12
        const val MIN_MANIFEST_BYTES = 2
        const val MAX_MANIFEST_BYTES = 4 * 1024 * 1024
        const val SCHEMA_VERSION = 1
    }
}