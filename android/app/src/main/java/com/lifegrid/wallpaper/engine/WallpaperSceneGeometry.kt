package com.lifegrid.wallpaper.engine

import java.nio.FloatBuffer
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

internal data class WallpaperGeometryAttribute(
    val buffer: Int,
    val type: Int,
    val itemSize: Int,
    val count: Int,
    val normalized: Boolean,
    val scale: FloatArray,
    val offset: FloatArray,
)

internal data class WallpaperSceneGeometry(
    val id: String,
    val attributes: Map<String, WallpaperGeometryAttribute>,
    val indexBuffer: Int,
    val indexType: Int,
    val indexCount: Int,
    val vertexCount: Int,
    val bounds: WallpaperGeometryBounds,
)

internal data class WallpaperGeometryBounds(
    val minimum: FloatArray,
    val maximum: FloatArray,
    val center: FloatArray,
    val radius: Float,
) {
    companion object {
        val EMPTY = WallpaperGeometryBounds(
            minimum = floatArrayOf(0f, 0f, 0f),
            maximum = floatArrayOf(0f, 0f, 0f),
            center = floatArrayOf(0f, 0f, 0f),
            radius = 0f,
        )
    }
}

internal data class WallpaperBoundingSphere(val center: FloatArray, val radius: Float)

internal object WallpaperSceneGeometryMath {
    fun transformedSphere(bounds: WallpaperGeometryBounds, model: FloatArray): WallpaperBoundingSphere =
        WallpaperBoundingSphere(transformPoint(model, bounds.center), bounds.radius * maximumScale(model))

    fun instancedSphere(
        bounds: WallpaperGeometryBounds,
        model: FloatArray,
        instanceMatrices: FloatBuffer,
        instanceCount: Int,
    ): WallpaperBoundingSphere {
        require(instanceCount > 0) { "Instanced geometry requires at least one source transform" }
        require(instanceMatrices.remaining() >= instanceCount * 16) { "Instance matrix data is incomplete" }
        val data = instanceMatrices.duplicate()
        val minimum = floatArrayOf(Float.POSITIVE_INFINITY, Float.POSITIVE_INFINITY, Float.POSITIVE_INFINITY)
        val maximum = floatArrayOf(Float.NEGATIVE_INFINITY, Float.NEGATIVE_INFINITY, Float.NEGATIVE_INFINITY)
        var maximumRadius = 0f
        for (index in 0 until instanceCount) {
            val base = data.position() + index * 16
            val center = transformPoint(model, floatArrayOf(data.get(base + 12), data.get(base + 13), data.get(base + 14)))
            for (axis in 0..2) {
                minimum[axis] = min(minimum[axis], center[axis])
                maximum[axis] = max(maximum[axis], center[axis])
            }
            val instanceScale = max(
                vectorLength(data.get(base), data.get(base + 1), data.get(base + 2)),
                max(
                    vectorLength(data.get(base + 4), data.get(base + 5), data.get(base + 6)),
                    vectorLength(data.get(base + 8), data.get(base + 9), data.get(base + 10)),
                ),
            )
            maximumRadius = max(maximumRadius, bounds.radius * instanceScale * maximumScale(model))
        }
        val center = FloatArray(3) { axis -> (minimum[axis] + maximum[axis]) * 0.5f }
        val halfDiagonal = vectorLength(
            (maximum[0] - minimum[0]) * 0.5f,
            (maximum[1] - minimum[1]) * 0.5f,
            (maximum[2] - minimum[2]) * 0.5f,
        )
        return WallpaperBoundingSphere(center, halfDiagonal + maximumRadius)
    }

    private fun transformPoint(matrix: FloatArray, position: FloatArray): FloatArray = floatArrayOf(
        matrix[0] * position[0] + matrix[4] * position[1] + matrix[8] * position[2] + matrix[12],
        matrix[1] * position[0] + matrix[5] * position[1] + matrix[9] * position[2] + matrix[13],
        matrix[2] * position[0] + matrix[6] * position[1] + matrix[10] * position[2] + matrix[14],
    )

    private fun maximumScale(matrix: FloatArray): Float = max(
        vectorLength(matrix[0], matrix[1], matrix[2]),
        max(vectorLength(matrix[4], matrix[5], matrix[6]), vectorLength(matrix[8], matrix[9], matrix[10])),
    )

    private fun vectorLength(x: Float, y: Float, z: Float): Float = sqrt(x * x + y * y + z * z)
}