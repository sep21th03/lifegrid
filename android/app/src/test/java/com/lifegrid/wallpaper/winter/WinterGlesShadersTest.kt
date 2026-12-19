package com.lifegrid.wallpaper.winter

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class WinterGlesShadersTest {
    @Test
    fun skyShaderUsesTheSourceScenePaletteAndViewDirection() {
        val shader = WinterGlesShaders.skyFragment

        assertTrue(shader.contains("uInverseViewProjection"))
        assertTrue(shader.contains("vec3(0.30, 0.58, 0.79)"))
        assertTrue(shader.contains("vec3(0.94, 0.91, 0.85)"))
    }

    @Test
    fun sourceCustomIceMaterialsAreNotToneMappedTwice() {
        val shader = WinterGlesShaders.sceneFragment

        assertTrue(shader.contains("if (uMaterialRole == 1)"))
        assertTrue(shader.contains("if (uMaterialRole == 4)"))
        assertTrue(shader.contains("toneMapACES"))
        assertFalse(shader.contains("color = color / (color + vec3(0.72))"))
    }

    @Test
    fun mountainsKeepTheirSourceVertexColors() {
        assertFalse(WinterGlesShaders.sceneFragment.contains("uMountain"))
    }

    @Test
    fun standardMaterialsUseTheSourceLightRigAndAcesCurve() {
        val shader = WinterGlesShaders.sceneFragment

        assertTrue(shader.contains("uHemisphereSkyColor"))
        assertTrue(shader.contains("uPointLightIntensity"))
        assertTrue(shader.contains("value + 0.0245786"))
        assertTrue(shader.contains("uFogDensity * uFogDensity"))
    }

    @Test
    fun snowMaterialsKeepAVisibleLightingFloorInBothThemes() {
        val shader = WinterGlesShaders.sceneFragment

        assertTrue(shader.contains("uniform int uSnowMaterial"))
        assertTrue(shader.contains("float snowLightingFloor = uIsDark > 0.5 ? 0.56 : 0.76"))
        assertTrue(shader.contains("max(materialLighting, vec3(snowLightingFloor))"))
    }

    @Test
    fun iceUsesCachedSceneReflectionAndItsSourceRoughness() {
        val shader = WinterGlesShaders.sceneFragment

        assertTrue(shader.contains("uniform sampler2D uReflectionTexture"))
        assertTrue(shader.contains("texture(uReflectionTexture"))
        assertTrue(shader.contains("uRoughness"))
    }

    @Test
    fun standardMaterialsUseTheSharedRoughnessMetalnessAndFresnelBrdf() {
        val shader = WinterGlesShaders.sceneFragment

        assertTrue(shader.contains("distributionGGX"))
        assertTrue(shader.contains("fresnelSchlick"))
        assertTrue(shader.contains("standardSpecular"))
        assertTrue(shader.contains("uniform float uMetalness"))
        assertTrue(shader.contains("uniform float uRoughness"))
    }

    @Test
    fun doubleSidedMaterialsFlipBackFaceNormalsLikeThreeJs() {
        val shader = WinterGlesShaders.sceneFragment

        assertTrue(shader.contains("uniform int uMaterialSide"))
        assertTrue(shader.contains("uMaterialSide == 2 && !gl_FrontFacing"))
    }


    @Test
    fun snowfallUsesSourceParticleMotionAndInstancedNormalsAreCorrected() {
        val vertexShader = WinterGlesShaders.sceneVertex

        assertTrue(vertexShader.contains("float snowFall = mix(0.8, 2.5, aColor.r)"))
        assertTrue(vertexShader.contains("float snowPhase = aColor.g * 6.2831853"))
        assertTrue(vertexShader.contains("float snowDepth = mix(0.4, 1.5, aColor.b)"))
        assertTrue(vertexShader.contains("transpose(inverse(mat3(uModel * instanceMatrix)))"))
    }

    @Test
    fun sourceSrgbMaterialColorsAreConvertedToLinearValues() {
        val color = WinterColorMath.linearRgb(128, 128, 128)

        assertEquals(0.21586f, color[0], 0.0001f)
        assertEquals(0.21586f, color[1], 0.0001f)
        assertEquals(0.21586f, color[2], 0.0001f)
    }
}