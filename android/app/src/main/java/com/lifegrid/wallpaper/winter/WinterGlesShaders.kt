package com.lifegrid.wallpaper.winter

import com.lifegrid.wallpaper.engine.SceneGlesShaderLibrary

internal object WinterGlesShaders {
    val skyVertex = """
        #version 300 es
        precision highp float;
        out vec2 vUv;
        void main() {
            vec2 position = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
            vUv = position;
            gl_Position = vec4(position * 2.0 - 1.0, 1.0, 1.0);
        }
    """.trimIndent()

    val skyFragment = """
        #version 300 es
        precision highp float;
        in vec2 vUv;
        uniform mat4 uInverseViewProjection;
        uniform vec3 uCameraPosition;
        uniform float uIsDark;
        out vec4 fragColor;
        float hash(vec3 point) {
            point = fract(point * 0.3183099 + 0.1);
            point *= 17.0;
            return fract(point.x * point.y * point.z * (point.x + point.y + point.z));
        }
        float noise(vec3 point) {
            vec3 cell = floor(point);
            vec3 fraction = fract(point);
            fraction = fraction * fraction * (3.0 - 2.0 * fraction);
            return mix(
                mix(mix(hash(cell), hash(cell + vec3(1.0, 0.0, 0.0)), fraction.x),
                    mix(hash(cell + vec3(0.0, 1.0, 0.0)), hash(cell + vec3(1.0, 1.0, 0.0)), fraction.x), fraction.y),
                mix(mix(hash(cell + vec3(0.0, 0.0, 1.0)), hash(cell + vec3(1.0, 0.0, 1.0)), fraction.x),
                    mix(hash(cell + vec3(0.0, 1.0, 1.0)), hash(cell + vec3(1.0, 1.0, 1.0)), fraction.x), fraction.y),
                fraction.z
            );
        }
        void main() {
            vec2 clipPosition = vUv * 2.0 - 1.0;
            vec4 farPoint = uInverseViewProjection * vec4(clipPosition, 1.0, 1.0);
            vec3 direction = normalize(farPoint.xyz / farPoint.w - uCameraPosition);
            float height = clamp(direction.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 daySky = mix(vec3(0.82, 0.91, 0.98), vec3(0.30, 0.58, 0.79), smoothstep(0.15, 0.95, height));
            daySky = mix(daySky, vec3(0.94, 0.91, 0.85), pow(1.0 - height, 8.0) * 0.48);
            float stars = smoothstep(0.997, 0.9994, noise(direction * 430.0)) * smoothstep(0.12, 0.45, height);
            vec3 nightSky = mix(vec3(0.035, 0.07, 0.15), vec3(0.10, 0.18, 0.34), smoothstep(0.03, 0.9, height));
            nightSky += stars * vec3(0.60, 0.78, 1.0);
            fragColor = vec4(mix(daySky, nightSky, uIsDark), 1.0);
        }
    """.trimIndent()

    val sceneVertex = """
        #version 300 es
        precision highp float;
        precision highp int;
        layout(location=0) in vec3 aPosition;
        layout(location=1) in vec3 aNormal;
        layout(location=2) in vec3 aColor;
        layout(location=3) in vec2 aUv;
        layout(location=4) in vec4 aInstance0;
        layout(location=5) in vec4 aInstance1;
        layout(location=6) in vec4 aInstance2;
        layout(location=7) in vec4 aInstance3;
        layout(location=8) in float aSize;
        layout(location=9) in vec3 aInstanceColor;
        uniform mat4 uViewProjection;
        uniform mat4 uView;
        uniform mat4 uModel;
        uniform vec3 uPositionScale;
        uniform vec3 uPositionOffset;
        uniform float uTime;
        uniform float uPointScale;
        uniform int uInstanced;
        uniform int uHasInstanceColor;
        uniform int uVertexColors;
        uniform int uMaterialRole;
        uniform int uParticleKind;
        out vec3 vWorldPosition;
        out vec3 vWorldNormal;
        out vec3 vVertexColor;
        out vec3 vLocalPosition;
        out vec2 vUv;
        out float vParticleAlpha;
        out vec3 vParticleData;
        void main() {
            vec3 position = aPosition * uPositionScale + uPositionOffset;
            mat4 instanceMatrix = mat4(aInstance0, aInstance1, aInstance2, aInstance3);
            vec4 localPosition = vec4(position, 1.0);
            vec4 worldPosition = uModel * (uInstanced == 1 ? instanceMatrix * localPosition : localPosition);
            vec3 normal = aNormal;
            if (uInstanced == 1) normal = ${SceneGlesShaderLibrary.NORMAL_MATRIX} * normal;
            else normal = transpose(inverse(mat3(uModel))) * normal;
            if (uMaterialRole == 1) worldPosition.y += 0.025;
            vWorldPosition = worldPosition.xyz;
            vWorldNormal = normalize(normal);
            vVertexColor = (uVertexColors == 1 ? aColor : vec3(1.0))
                * (uHasInstanceColor == 1 ? aInstanceColor : vec3(1.0));
            vLocalPosition = position;
            vUv = aUv;
            vParticleAlpha = 1.0;
            vParticleData = aColor;
            if (uParticleKind == 1) {
                float snowFall = mix(0.8, 2.5, aColor.r);
                float snowPhase = aColor.g * 6.2831853;
                float snowDepth = mix(0.4, 1.5, aColor.b);
                worldPosition.y += mod(aPosition.y - uTime * snowFall * snowDepth + 28.1, 28.1) - aPosition.y;
                worldPosition.x += sin(uTime * 0.7 + snowPhase) * 0.28 * snowDepth;
                worldPosition.z += cos(uTime * 0.33 + snowPhase) * 0.12 * snowDepth;
                vParticleAlpha = 0.54 + 0.46 * sin(uTime * 1.3 + aPosition.x);
            } else if (uParticleKind == 2) {
                vParticleAlpha = 0.18 + 0.16 * sin(uTime * 1.5 + aPosition.x * 5.0);
            }
            gl_Position = uViewProjection * worldPosition;
            if (uParticleKind > 0) {
                float depth = max(1.0, -(uView * worldPosition).z);
                float maximumSize = uParticleKind == 1 ? 9.0 : 7.0;
                gl_PointSize = clamp(aSize * uPointScale / depth, 1.0, maximumSize);
            }
        }
    """.trimIndent()

    val sceneFragment = """
        #version 300 es
        precision highp float;
        precision highp int;
        in vec3 vWorldPosition;
        in vec3 vWorldNormal;
        in vec3 vVertexColor;
        in vec3 vLocalPosition;
        in vec2 vUv;
        in float vParticleAlpha;
        in vec3 vParticleData;
        uniform vec3 uMaterialColor;
        uniform vec3 uCameraPosition;
        uniform vec3 uLightDirection;
        uniform vec3 uSunColor;
        uniform vec3 uHemisphereSkyColor;
        uniform vec3 uHemisphereGroundColor;
        uniform vec3 uFillDirection;
        uniform vec3 uFillColor;
        uniform vec3 uPointLightPosition;
        uniform vec3 uPointLightColor;
        uniform vec3 uFogColor;
        uniform sampler2D uReflectionTexture;
        uniform sampler2D uRefractionTexture;
        uniform mat4 uReflectionViewProjection;
        uniform vec2 uRenderResolution;
        uniform float uSunIntensity;
        uniform float uHemisphereIntensity;
        uniform float uFillIntensity;
        uniform float uPointLightIntensity;
        uniform float uPointLightDistance;
        uniform float uExposure;
        uniform float uMetalness;
        uniform float uOpacity;
        uniform float uRoughness;
        uniform float uFogDensity;
        uniform float uTime;
        uniform float uIsDark;
        uniform int uHasReflection;
        uniform int uHasRefraction;
        uniform int uMaterialRole;
        uniform int uMaterialSide;
        uniform int uVertexColors;
        uniform int uHasInstanceColor;
        uniform int uUnlit;
        uniform int uSnowMaterial;
        uniform int uParticleKind;
        uniform int uCrackCount;
        uniform vec4 uCracks[4];
        out vec4 fragColor;

        float hash(vec2 point) {
            return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 point) {
            vec2 cell = floor(point);
            vec2 fraction = fract(point);
            fraction = fraction * fraction * (3.0 - 2.0 * fraction);
            return mix(
                mix(hash(cell), hash(cell + vec2(1.0, 0.0)), fraction.x),
                mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), fraction.x),
                fraction.y
            );
        }
        ${SceneGlesShaderLibrary.standardMaterialBrdf}
        ${SceneGlesShaderLibrary.colorTransforms}

        void main() {
            if (uParticleKind > 0) {
                float distanceFromCenter = length(gl_PointCoord - vec2(0.5));
                float edge = 1.0 - smoothstep(uParticleKind == 2 ? 0.22 : 0.18, 0.5, distanceFromCenter);
                vec3 particleColor = uParticleKind == 2 ? vec3(0.80, 0.96, 1.0) : vec3(0.91, 0.97, 1.0);
                float particleAlpha = uParticleKind == 2 ? 1.0 : 0.72;
                fragColor = vec4(particleColor, edge * particleAlpha * vParticleAlpha * uOpacity);
                return;
            }

            if (uMaterialRole == 2) {
                vec3 direction = normalize(vLocalPosition);
                float height = clamp(direction.y * 0.5 + 0.5, 0.0, 1.0);
                vec3 daySky = mix(vec3(0.82, 0.91, 0.98), vec3(0.30, 0.58, 0.79), smoothstep(0.15, 0.95, height));
                daySky = mix(daySky, vec3(0.94, 0.91, 0.85), pow(1.0 - height, 8.0) * 0.42);
                vec3 nightSky = mix(vec3(0.035, 0.07, 0.15), vec3(0.10, 0.18, 0.34), smoothstep(0.03, 0.9, height));
                fragColor = vec4(mix(daySky, nightSky, uIsDark), 1.0);
                return;
            }

            if (uMaterialRole == 3) {
                float x = vUv.x;
                float wave = 0.48 + 0.11 * sin(x * 8.0 + uTime * 0.22) + 0.045 * sin(x * 17.0 - uTime * 0.31);
                float curtain = exp(-pow((vUv.y - wave) * 8.0, 2.0));
                float veil = exp(-pow((vUv.y - wave - 0.13) * 5.0, 2.0));
                float alpha = (curtain * 0.30 + veil * 0.10) * uIsDark * uOpacity;
                vec3 auroraColor = mix(vec3(0.29, 0.83, 0.68), vec3(0.61, 0.49, 0.89), smoothstep(0.2, 0.82, x));
                fragColor = vec4(auroraColor, alpha);
                return;
            }

            if (uMaterialRole == 4) {
                vec2 point = vWorldPosition.xz;
                float wave = sin(point.x * 1.2 + uTime * 0.8) * 0.5
                    + sin(point.y * 0.42 - uTime * 0.46) * 0.5;
                float caustic = pow(max(0.0, sin(point.x * 2.7 + sin(point.y * 0.5 + uTime) * 0.7 + uTime * 1.3)), 8.0);
                vec3 underWaterColor = mix(vec3(0.10, 0.36, 0.53), vec3(0.157, 0.341, 0.459), uIsDark);
                underWaterColor += vec3(0.13, 0.35, 0.47) * (0.15 + wave * 0.12 + caustic * 0.12);
                fragColor = vec4(underWaterColor, 0.34);
                return;
            }

            vec3 normal = normalize(vWorldNormal);
            if (length(normal) < 0.1) normal = vec3(0.0, 1.0, 0.0);
            if (uMaterialSide == 1 || (uMaterialSide == 2 && !gl_FrontFacing)) normal = -normal;
            vec3 viewDirection = normalize(uCameraPosition - vWorldPosition);
            vec3 color = uMaterialColor * vVertexColor;
            if (uMaterialRole == 1) {
                vec2 point = vWorldPosition.xz;
                float flow = sin(point.x * 0.62 + sin(point.y * 0.24 + uTime * 0.28) * 0.8) * 0.5
                    + sin(point.y * 0.83 - uTime * 0.34 + point.x * 0.18) * 0.5;
                float grain = noise(point * 0.48 + vec2(uTime * 0.025, -uTime * 0.018));
                float veins = 1.0 - smoothstep(0.018, 0.075, abs(sin(point.x * 0.77 + point.y * 0.34 + grain * 2.6)
                    * sin(point.y * 0.58 - point.x * 0.21 + grain * 2.0)));
                float hair = 1.0 - smoothstep(0.012, 0.036, abs(sin(point.x * 1.8 - point.y * 0.48 + noise(point * 0.7) * 3.0)));
                float bubbles = 1.0 - smoothstep(0.02, 0.09, abs(fract(noise(point * 2.4 + floor(uTime * 0.02)) * 13.0) - 0.5));
                vec3 iceNormal = normalize(normal + vec3(0.07 * sin(point.y * 0.62 + uTime * 0.35) + 0.035 * flow,
                    0.0, 0.06 * cos(point.x * 0.5 - uTime * 0.22)));
                vec3 viewDirection = normalize(uCameraPosition - vWorldPosition);
                float fresnel = 0.09 + 0.68 * pow(1.0 - max(dot(iceNormal, viewDirection), 0.0), 4.0);
                vec3 deepIce = vec3(0.10, 0.36, 0.53);
                vec3 shallowIce = vec3(0.525, 0.749, 0.851);
                vec3 underIce = mix(deepIce, shallowIce, 0.48 + flow * 0.1 + grain * 0.08);
                underIce = mix(underIce, vec3(0.063, 0.11, 0.208), uIsDark * 0.45);
                vec3 reflectedSky = mix(vec3(0.70, 0.83, 0.91), vec3(0.16, 0.29, 0.46), uIsDark);
                vec4 reflectionClip = uReflectionViewProjection * vec4(vWorldPosition, 1.0);
                vec2 reflectionUv = reflectionClip.xy / max(reflectionClip.w, 0.0001) * 0.5 + 0.5;
                vec2 roughnessGrain = vec2(noise(point * 0.13), noise(point.yx * 0.13)) - 0.5;
                vec2 reflectionOffset = iceNormal.xz * (0.016 + uRoughness * 0.009)
                    + vec2(flow * 0.002, -flow * 0.003) + roughnessGrain * uRoughness * 0.003;
                vec3 reflected = reflectedSky;
                if (uHasReflection == 1 && reflectionClip.w > 0.0
                    && all(greaterThanEqual(reflectionUv, vec2(0.0)))
                    && all(lessThanEqual(reflectionUv, vec2(1.0)))) {
                    reflected = texture(uReflectionTexture, clamp(reflectionUv + reflectionOffset, 0.002, 0.998)).rgb;
                }
                vec2 screenUv = gl_FragCoord.xy / max(uRenderResolution, vec2(1.0));
                vec3 refracted = underIce;
                if (uHasRefraction == 1) {
                    refracted = texture(uRefractionTexture, clamp(screenUv + iceNormal.xz * 0.024
                        + vec2(flow * 0.002, -flow * 0.003), 0.002, 0.998)).rgb;
                }
                vec3 base = mix(underIce, refracted, 0.27);
                color = mix(base, reflected, 0.33 + fresnel * 0.48);
                float glint = pow(max(dot(reflect(-normalize(vec3(-0.5, 0.8, 0.42)), iceNormal), viewDirection), 0.0), 46.0);
                color += vec3(0.55, 0.78, 0.9) * glint * 0.25;
                color += vec3(0.32, 0.68, 0.83) * (veins * 0.12 + hair * 0.06 + bubbles * 0.035);
                color += vec3(0.3, 0.72, 0.63) * pow(max(0.0, sin(point.x * 1.7 + point.y * 0.37 + uTime * 0.2)), 20.0) * (0.018 + uIsDark * 0.045);
                color = mix(color, vec3(0.86, 0.95, 1.0), fresnel * 0.2);
                float farIce = smoothstep(20.0, 57.0, -point.y);
                color = mix(color, uIsDark > 0.5 ? vec3(0.063, 0.11, 0.208) : vec3(0.62, 0.78, 0.87), farIce * 0.42);
                float crackGlow = 0.0;
                for (int crackIndex = 0; crackIndex < 4; crackIndex++) {
                    if (crackIndex >= uCrackCount) break;
                    vec2 offset = vWorldPosition.xz - uCracks[crackIndex].xy;
                    float reach = mix(0.65, 2.45, uCracks[crackIndex].z);
                    float fade = uCracks[crackIndex].w;
                    for (int ray = 0; ray < 6; ray++) {
                        float angle = float(ray) * 1.04719755 + sin(float(crackIndex) * 5.13) * 0.21;
                        vec2 direction = vec2(cos(angle), sin(angle));
                        float along = dot(offset, direction);
                        float side = abs(offset.x * direction.y - offset.y * direction.x);
                        if (along >= 0.0 && along <= reach) {
                            float width = mix(0.025, 0.009, along / reach);
                            float mainLine = (1.0 - smoothstep(width, width + 0.025, side))
                                * (1.0 - smoothstep(reach * 0.82, reach, along));
                            crackGlow = max(crackGlow, mainLine * fade);
                            for (int branch = 0; branch < 2; branch++) {
                                float branchStart = reach * (0.32 + float(branch) * 0.18);
                                float branchAlong = along - branchStart;
                                float branchAngle = angle + (branch == 0 ? -0.62 : 0.68);
                                vec2 branchDirection = vec2(cos(branchAngle), sin(branchAngle));
                                float branchSide = abs(offset.x * branchDirection.y - offset.y * branchDirection.x);
                                float branchLength = reach * (0.32 - float(branch) * 0.07);
                                if (branchAlong >= 0.0 && branchAlong <= branchLength) {
                                    float branchLine = 1.0 - smoothstep(0.008, 0.025, branchSide);
                                    crackGlow = max(crackGlow, branchLine * fade * 0.72);
                                }
                            }
                        }
                    }
                }
                color += mix(vec3(0.70, 0.88, 0.96), vec3(0.38, 0.77, 0.93), uIsDark) * crackGlow * 0.9;
            } else if (uUnlit == 0) {
                vec3 hemisphere = mix(uHemisphereGroundColor, uHemisphereSkyColor, normal.y * 0.5 + 0.5)
                    * uHemisphereIntensity;
                float roughness = clamp(uRoughness, 0.045, 1.0);
                float metalness = clamp(uMetalness, 0.0, 1.0);
                vec3 f0 = mix(vec3(0.04), color, metalness);
                vec3 diffuseColor = color * (1.0 - metalness);
                vec3 directDiffuse = vec3(0.0);
                vec3 directSpecular = vec3(0.0);
                vec3 sunDirection = normalize(uLightDirection);
                float sunDiffuse = max(dot(normal, sunDirection), 0.0);
                vec3 sunRadiance = uSunColor * uSunIntensity;
                vec3 sunFresnel = fresnelSchlick(max(dot(viewDirection, normalize(viewDirection + sunDirection)), 0.0), f0);
                directDiffuse += sunRadiance * sunDiffuse * (vec3(1.0) - sunFresnel) * diffuseColor / 3.14159265;
                directSpecular += standardSpecular(normal, viewDirection, sunDirection, roughness, f0, sunRadiance);
                vec3 fillDirection = normalize(uFillDirection);
                float fillDiffuse = max(dot(normal, fillDirection), 0.0);
                vec3 fillRadiance = uFillColor * uFillIntensity;
                vec3 fillFresnel = fresnelSchlick(max(dot(viewDirection, normalize(viewDirection + fillDirection)), 0.0), f0);
                directDiffuse += fillRadiance * fillDiffuse * (vec3(1.0) - fillFresnel) * diffuseColor / 3.14159265;
                directSpecular += standardSpecular(normal, viewDirection, fillDirection, roughness, f0, fillRadiance);
                float pointDistance = distance(uPointLightPosition, vWorldPosition);
                float pointDistanceRatio = pointDistance / max(uPointLightDistance, 0.001);
                float pointFalloff = pow(clamp(1.0 - pow(pointDistanceRatio, 4.0), 0.0, 1.0), 2.0);
                vec3 pointRadiance = uPointLightColor * uPointLightIntensity * pointFalloff
                    / max(pointDistance * pointDistance, 0.01);
                vec3 pointDirection = normalize(uPointLightPosition - vWorldPosition);
                float pointDiffuse = max(dot(normal, pointDirection), 0.0);
                vec3 pointFresnel = fresnelSchlick(max(dot(viewDirection, normalize(viewDirection + pointDirection)), 0.0), f0);
                directDiffuse += pointRadiance * pointDiffuse * (vec3(1.0) - pointFresnel) * diffuseColor / 3.14159265;
                directSpecular += standardSpecular(normal, viewDirection, pointDirection, roughness, f0, pointRadiance);
                vec3 materialLighting = hemisphere / 3.14159265;
                if (uSnowMaterial == 1) {
                    float snowMask = smoothstep(0.55, 0.82, min(vVertexColor.r, min(vVertexColor.g, vVertexColor.b)));
                    float snowLightingFloor = uIsDark > 0.5 ? 0.56 : 0.76;
                    materialLighting = mix(
                        materialLighting,
                        max(materialLighting, vec3(snowLightingFloor)),
                        snowMask
                    );
                }
                color = color * materialLighting * (1.0 - metalness) + directDiffuse + directSpecular;
            }

            if (uMaterialRole != 1 && uMaterialRole != 4) {
                float fogDepth = distance(uCameraPosition, vWorldPosition);
                float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * fogDepth * fogDepth);
                color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));
            }
            if (uMaterialRole == 1) {
                fragColor = vec4(color, uOpacity);
                return;
            }
            fragColor = vec4(linearToSRGB(toneMapACES(color, uExposure)), uOpacity);
        }
    """.trimIndent()

    val blitVertex = """
        #version 300 es
        precision highp float;
        layout(location=0) in vec2 aPosition;
        layout(location=1) in vec2 aUv;
        out vec2 vUv;
        void main() {
            vUv = aUv;
            gl_Position = vec4(aPosition, 0.0, 1.0);
        }
    """.trimIndent()

    val blitFragment = """
        #version 300 es
        precision highp float;
        in vec2 vUv;
        uniform sampler2D uScene;
        out vec4 fragColor;
        void main() {
            fragColor = texture(uScene, vUv);
        }
    """.trimIndent()
}