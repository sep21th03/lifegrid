package com.lifegrid.wallpaper.engine

import kotlin.math.pow

internal object SceneColorMath {
    fun linearRgb(red: Int, green: Int, blue: Int): FloatArray = floatArrayOf(
        linearChannel(red),
        linearChannel(green),
        linearChannel(blue),
    )

    fun linearRgb(hex: String): FloatArray {
        val value = hex.removePrefix("#")
        require(value.length == 6) { "Expected an sRGB color in #RRGGBB format" }
        return linearRgb(
            value.substring(0, 2).toInt(16),
            value.substring(2, 4).toInt(16),
            value.substring(4, 6).toInt(16),
        )
    }

    private fun linearChannel(value: Int): Float {
        val srgb = value.coerceIn(0, 255) / 255f
        return if (srgb <= 0.04045f) {
            srgb / 12.92f
        } else {
            (((srgb + 0.055f) / 1.055f).toDouble().pow(2.4)).toFloat()
        }
    }
}