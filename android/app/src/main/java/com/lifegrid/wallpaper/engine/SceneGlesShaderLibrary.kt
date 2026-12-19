package com.lifegrid.wallpaper.engine

internal object SceneGlesShaderLibrary {
    const val NORMAL_MATRIX = "transpose(inverse(mat3(uModel * instanceMatrix)))"

    val standardMaterialBrdf = """
        vec3 fresnelSchlick(float viewHalfAngle, vec3 f0) {
            float factor = pow(1.0 - clamp(viewHalfAngle, 0.0, 1.0), 5.0);
            return f0 + (vec3(1.0) - f0) * factor;
        }
        float distributionGGX(float normalHalfAngle, float alphaRoughness) {
            float alphaSquared = alphaRoughness * alphaRoughness;
            float term = normalHalfAngle * normalHalfAngle * (alphaSquared - 1.0) + 1.0;
            return alphaSquared / max(3.14159265 * term * term, 0.0001);
        }
        float visibilitySmithCorrelatedGGX(float normalView, float normalLight, float alphaRoughness) {
            float alphaSquared = alphaRoughness * alphaRoughness;
            float viewTerm = normalLight * sqrt(alphaSquared + (1.0 - alphaSquared) * normalView * normalView);
            float lightTerm = normalView * sqrt(alphaSquared + (1.0 - alphaSquared) * normalLight * normalLight);
            return 0.5 / max(viewTerm + lightTerm, 0.0001);
        }
        vec3 standardSpecular(
            vec3 normal,
            vec3 viewDirection,
            vec3 lightDirection,
            float roughness,
            vec3 f0,
            vec3 radiance
        ) {
            float normalView = max(dot(normal, viewDirection), 0.0);
            float normalLight = max(dot(normal, lightDirection), 0.0);
            if (normalView <= 0.0 || normalLight <= 0.0) return vec3(0.0);
            vec3 halfDirection = normalize(viewDirection + lightDirection);
            float normalHalf = max(dot(normal, halfDirection), 0.0);
            float viewHalf = max(dot(viewDirection, halfDirection), 0.0);
            float alphaRoughness = max(roughness * roughness, 0.0025);
            float distribution = distributionGGX(normalHalf, alphaRoughness);
            float visibility = visibilitySmithCorrelatedGGX(normalView, normalLight, alphaRoughness);
            vec3 fresnel = fresnelSchlick(viewHalf, f0);
            return distribution * visibility * fresnel * radiance * normalLight;
        }
    """.trimIndent()

    val colorTransforms = """
        vec3 toneMapACES(vec3 value, float exposure) {
            const mat3 inputMatrix = mat3(
                vec3(0.59719, 0.07600, 0.02840),
                vec3(0.35458, 0.90834, 0.13383),
                vec3(0.04823, 0.01566, 0.83777)
            );
            const mat3 outputMatrix = mat3(
                vec3(1.60475, -0.10208, -0.00327),
                vec3(-0.53108, 1.10813, -0.07276),
                vec3(-0.07367, -0.00605, 1.07602)
            );
            value = inputMatrix * max(value * exposure, vec3(0.0));
            vec3 numerator = value * (value + 0.0245786) - 0.000090537;
            vec3 denominator = value * (0.983729 * value + 0.4329510) + 0.238081;
            return clamp(outputMatrix * (numerator / denominator), 0.0, 1.0);
        }
        vec3 linearToSRGB(vec3 value) {
            vec3 low = value * 12.92;
            vec3 high = 1.055 * pow(max(value, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
            return mix(high, low, lessThanEqual(value, vec3(0.0031308)));
        }
    """.trimIndent()
}