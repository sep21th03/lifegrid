package com.lifegrid.wallpaper.winter

import com.lifegrid.wallpaper.engine.SceneColorMath

internal object WinterColorMath {
    fun linearRgb(red: Int, green: Int, blue: Int): FloatArray = SceneColorMath.linearRgb(red, green, blue)
}