package com.lifegrid.wallpaper.engine

import org.json.JSONArray
import org.json.JSONObject

internal class WallpaperSceneLighting internal constructor(
    private val day: Preset,
    private val night: Preset,
    val exposure: Float,
) {
    fun preset(isDark: Boolean): Preset = if (isDark) night else day

    companion object {
        fun fromManifest(manifest: JSONObject): WallpaperSceneLighting {
            val rendering = manifest.getJSONObject("rendering")
            require(rendering.getString("colorSpace") == "srgb") { "Unsupported wallpaper output color space" }
            require(rendering.getString("toneMapping") == "aces-filmic") { "Unsupported wallpaper tone mapping" }
            val presets = manifest.getJSONObject("lighting").getJSONObject("presets")
            return WallpaperSceneLighting(
                day = Preset.fromJson(presets.getJSONObject("day")),
                night = Preset.fromJson(presets.getJSONObject("night")),
                exposure = rendering.getDouble("exposure").toFloat(),
            )
        }
    }

    internal data class Preset(
        val hemisphereSkyColor: FloatArray,
        val hemisphereGroundColor: FloatArray,
        val hemisphereIntensity: Float,
        val sunColor: FloatArray,
        val sunIntensity: Float,
        val sunPosition: FloatArray,
        val fillColor: FloatArray,
        val fillIntensity: Float,
        val fillPosition: FloatArray,
        val pointLightColor: FloatArray,
        val pointLightIntensity: Float,
        val pointLightPosition: FloatArray,
        val pointLightDistance: Float,
        val fogColor: FloatArray,
        val fogDensity: Float,
    ) {
        companion object {
            fun fromJson(json: JSONObject): Preset {
                val hemisphere = json.getJSONObject("hemisphere")
                val directional = json.getJSONArray("directional")
                require(directional.length() >= 2) { "Expected source sun and fill directional lights" }
                val sun = directional.getJSONObject(0)
                val fill = directional.getJSONObject(1)
                val point = json.getJSONObject("point")
                val fog = json.getJSONObject("fog")
                return Preset(
                    hemisphereSkyColor = SceneColorMath.linearRgb(hemisphere.getString("color")),
                    hemisphereGroundColor = SceneColorMath.linearRgb(hemisphere.getString("groundColor")),
                    hemisphereIntensity = hemisphere.getDouble("intensity").toFloat(),
                    sunColor = SceneColorMath.linearRgb(sun.getString("color")),
                    sunIntensity = sun.getDouble("intensity").toFloat(),
                    sunPosition = sun.getJSONArray("position").toFloatArray(),
                    fillColor = SceneColorMath.linearRgb(fill.getString("color")),
                    fillIntensity = fill.getDouble("intensity").toFloat(),
                    fillPosition = fill.getJSONArray("position").toFloatArray(),
                    pointLightColor = SceneColorMath.linearRgb(point.getString("color")),
                    pointLightIntensity = point.getDouble("intensity").toFloat(),
                    pointLightPosition = point.getJSONArray("position").toFloatArray(),
                    pointLightDistance = point.getDouble("distance").toFloat(),
                    fogColor = SceneColorMath.linearRgb(fog.getString("color")),
                    fogDensity = fog.getDouble("density").toFloat(),
                )
            }
        }
    }
}

private fun JSONArray.toFloatArray(): FloatArray = FloatArray(length()) { getDouble(it).toFloat() }