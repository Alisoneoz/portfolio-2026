import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import type * as ThreeNamespace from 'three'

type ThreeModule = typeof ThreeNamespace

interface SunsetPearlCanvasProps {
  isDark: boolean
}

const BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/**
 * Full-view studio cyclorama backdrop rendered INSIDE the WebGL scene behind
 * the sculpture (zero text). Includes subtle architectural studio light bands
 * and luminous horizon curves so the solid glass wave visibly bends, magnifies,
 * and chromatically splits real background contrast through its volume.
 */
const BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uDarkMix;
  uniform float uTime;
  uniform vec2 uMouse;

  vec3 srgbToLinear(vec3 c) {
    return pow(max(c, vec3(0.0)), vec3(2.2));
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 uv = vUv;

    // Light Mode ("Sunset Pearl"): multi-tone pastel studio cyclorama echoing the portfolio's
    // lilac, periwinkle & cotton-candy blush palette (clean high-purity hues so tones stay silky
    // and never turn gray, giving the solid crystal wave rich color contrast to refract)
    vec3 lUpperLilac       = srgbToLinear(vec3(0.745, 0.610, 0.975));
    vec3 lBlush            = srgbToLinear(vec3(0.985, 0.725, 0.895)); // Clean sunset rose-blush
    vec3 lFloor            = srgbToLinear(vec3(0.845, 0.795, 0.990)); // Luminous lavender-mist floor
    vec3 lDeepLilac        = srgbToLinear(vec3(0.565, 0.415, 0.945)); // Rich portfolio lilac (#8b7cf6 family)
    vec3 lPeriwinkleSweep  = srgbToLinear(vec3(0.490, 0.625, 0.990)); // Cool sky-periwinkle right band
    vec3 lSunsetRose       = srgbToLinear(vec3(1.000, 0.765, 0.875)); // Luminous blush-pink horizon ribbon
    vec3 lPearlStageGlow   = srgbToLinear(vec3(1.000, 0.915, 0.980)); // Soft radiant blush-white stage halo
    vec3 lCornerFrame      = srgbToLinear(vec3(0.640, 0.545, 0.935)); // Soft lilac-periwinkle studio framing

    vec3 lightCol = mix(lFloor, lBlush, smoothstep(0.16, 0.52, uv.y));
    lightCol = mix(lightCol, lUpperLilac, smoothstep(0.50, 0.98, uv.y));

    // Subtle non-text architectural light beams & studio horizon curves behind the glass
    // so optical IOR refraction and RGB chromatic aberration have crisp features to bend
    float shift = uMouse.x * 0.048 + sin(uTime * 0.42) * 0.028;
    float beam1 = exp(-pow(((uv.x - 0.34 - shift) * 1.1 + (uv.y - 0.5) * 0.45) * 6.5, 2.0));
    float beam2 = exp(-pow(((uv.x - 0.66 - shift * 0.8) * 1.1 - (uv.y - 0.5) * 0.42) * 6.2, 2.0));
    float horizonRibbon = exp(-pow((uv.y - 0.36) * 8.0, 2.0));
    float floorCrease = exp(-pow((uv.y - 0.27) * 13.0, 2.0));

    // Soft studio radial framing + warm-blush center halo mirroring Dark Mode's multi-zone depth
    vec2 centeredUv = uv - vec2(0.50 + shift * 0.35, 0.50);
    float lightHalo = exp(-dot(centeredUv * vec2(1.4, 1.9), centeredUv * vec2(1.4, 1.9)) * 2.6);
    float leftPool = exp(-dot((uv - vec2(0.15, 0.72)) * vec2(1.35, 1.45), (uv - vec2(0.15, 0.72)) * vec2(1.35, 1.45)) * 2.0);
    float rightPool = exp(-dot((uv - vec2(0.85, 0.65)) * vec2(1.3, 1.45), (uv - vec2(0.85, 0.65)) * vec2(1.3, 1.45)) * 1.9);
    float cornerVignette = smoothstep(0.44, 1.05, length((uv - 0.5) * vec2(1.25, 1.35)));

    lightCol = mix(lightCol, lDeepLilac, leftPool * 0.60 + beam1 * 0.45);
    lightCol = mix(lightCol, lPeriwinkleSweep, rightPool * 0.62 + beam2 * 0.48);
    lightCol = mix(lightCol, lSunsetRose, horizonRibbon * 0.58);
    lightCol = mix(lightCol, lPearlStageGlow, lightHalo * 0.44);
    lightCol = mix(lightCol, lDeepLilac, floorCrease * 0.20);
    lightCol = mix(lightCol, lCornerFrame, cornerVignette * 0.26);
    lightCol *= 1.15;

    // Dark Mode ("Twilight Pearl"): deep plum-obsidian with luminous twilight architectural bands
    vec3 dPlum = srgbToLinear(vec3(0.082, 0.058, 0.128));
    vec3 dViolet = srgbToLinear(vec3(0.145, 0.092, 0.195));
    vec3 dObsidian = srgbToLinear(vec3(0.055, 0.043, 0.078));
    vec3 dDuskLilac = srgbToLinear(vec3(0.460, 0.310, 0.720));
    vec3 dDuskPeriwinkle = srgbToLinear(vec3(0.320, 0.420, 0.780));
    vec3 dDuskRose = srgbToLinear(vec3(0.560, 0.265, 0.480));

    vec3 darkCol = mix(dObsidian, dViolet, smoothstep(0.08, 0.54, uv.y));
    darkCol = mix(darkCol, dPlum, smoothstep(0.52, 0.98, uv.y));

    float darkHalo = exp(-dot((uv - vec2(0.49, 0.52)) * vec2(1.3, 1.8), (uv - vec2(0.49, 0.52)) * vec2(1.3, 1.8)) * 2.5);
    darkCol = mix(darkCol, dDuskLilac, darkHalo * 0.52 + beam1 * 0.34);
    darkCol = mix(darkCol, dDuskPeriwinkle, beam2 * 0.36);
    darkCol = mix(darkCol, dDuskRose, horizonRibbon * 0.26);
    darkCol *= 1.18;

    vec3 color = mix(lightCol, darkCol, uDarkMix);

    // Subtle editorial film grain
    float grain = (hash12(gl_FragCoord.xy + fract(uTime * 0.17) * 64.0) - 0.5) * mix(0.022, 0.010, uDarkMix);
    color = max(color + grain, vec3(0.0));

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const STUDIO_DOME_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;

  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const STUDIO_DOME_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec3 vWorldDir;

  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uBottomColor;

  void main() {
    float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uBottomColor, uMidColor, smoothstep(0.08, 0.52, h));
    col = mix(col, uTopColor, smoothstep(0.48, 0.96, h));
    gl_FragColor = vec4(col, 1.0);
  }
`

/**
 * Shared vertex shader for the rigid solid-crystal wave passes (backside FBO pass
 * and frontside refraction pass). Keeps the sculpted mesh rigid like real glass
 * rather than stretching like a rubber balloon.
 */
const CRYSTAL_GLASS_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;
  varying vec4 vScreenPos;

  void main() {
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 clipPos = projectionMatrix * viewMatrix * worldPos;
    vScreenPos = clipPos;
    gl_Position = clipPos;
  }
`

/**
 * True two-pass MeshTransmissionMaterial-style optical glass shader in pure Three.js:
 * - Pass 1 (uPass = 0, BackSide): renders into backsideFbo, refracting sceneFbo through
 *   the rear wall of the solid glass with RGB chromatic dispersion and internal bounce.
 * - Pass 2 (uPass = 1, FrontSide): samples backsideFbo (real double-wall refraction!) with
 *   multi-tap RGB chromatic aberration, sharp mirror-crisp CubeCamera studio reflections
 *   (roughness = 0 hard glass look, zero balloon blur), and physically-based Fresnel.
 */
const CRYSTAL_GLASS_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uSceneTex;
  uniform samplerCube uEnvCube;
  uniform float uPass; // 0.0 = BackSide pass, 1.0 = FrontSide pass
  uniform float uIor;
  uniform float uThickness;
  uniform float uChromaticAberration;
  uniform float uDarkMix;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uHover;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;
  varying vec4 vScreenPos;

  // Compute physical Schlick Fresnel reflectance for optical glass (IOR ~1.52)
  float schlickFresnel(float cosTheta, float f0) {
    return f0 + (1.0 - f0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 4.2);
  }

  // Refract a screen-space UV using view-space normal curvature and physical thickness
  vec2 refractScreenUv(vec2 baseUv, vec3 viewN, float ior, float thick) {
    vec3 I = vec3(0.0, 0.0, -1.0);
    vec3 R = refract(I, viewN, 1.0 / ior);
    return clamp(baseUv + R.xy * thick * 0.14, vec2(0.002), vec2(0.998));
  }

  void main() {
    vec2 screenUv = (vScreenPos.xy / vScreenPos.w) * 0.5 + 0.5;
    vec3 V = normalize(cameraPosition - vWorldPos);

    // Flip normal on BackSide pass so inner wall refraction bends accurately
    vec3 N = normalize(vWorldNormal) * (uPass < 0.5 ? -1.0 : 1.0);

    // Transform normal to view space for screen-space refraction offset
    vec3 viewN = normalize(mat3(viewMatrix) * N);
    float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);

    // Multi-tap RGB chromatic aberration (real spectral dispersion like MeshTransmissionMaterial)
    float spread = uChromaticAberration * (0.045 + 0.055 * (1.0 - ndv));
    float passThick = uPass < 0.5 ? uThickness * 0.65 : uThickness;

    vec2 uvR = refractScreenUv(screenUv, viewN, uIor - spread, passThick);
    vec2 uvG = refractScreenUv(screenUv, viewN, uIor, passThick);
    vec2 uvB = refractScreenUv(screenUv, viewN, uIor + spread, passThick);

    // Sample refracted buffer with clean 3-tap micro-dispersion per channel for silky anti-aliased crystal
    vec2 ortho = vec2(-viewN.y, viewN.x) * 0.0022;
    float r = (
      texture2D(uSceneTex, uvR).r * 0.5 +
      texture2D(uSceneTex, clamp(uvR + ortho, 0.002, 0.998)).r * 0.25 +
      texture2D(uSceneTex, clamp(uvR - ortho, 0.002, 0.998)).r * 0.25
    );
    float g = (
      texture2D(uSceneTex, uvG).g * 0.5 +
      texture2D(uSceneTex, clamp(uvG + ortho, 0.002, 0.998)).g * 0.25 +
      texture2D(uSceneTex, clamp(uvG - ortho, 0.002, 0.998)).g * 0.25
    );
    float b = (
      texture2D(uSceneTex, uvB).b * 0.5 +
      texture2D(uSceneTex, clamp(uvB + ortho, 0.002, 0.998)).b * 0.25 +
      texture2D(uSceneTex, clamp(uvB - ortho, 0.002, 0.998)).b * 0.25
    );
    vec3 refracted = vec3(r, g, b);

    // Mirror-crisp studio reflection sampled from the high-contrast CubeCamera environment
    // (roughness = 0 hard optical reflection — key to reading as solid rigid glass, not a soft balloon)
    vec3 reflectDir = reflect(-V, N);
    vec3 envRefl = textureCube(uEnvCube, reflectDir).rgb;

    // Subtle internal reflection ray for second-bounce crystal sparkle
    vec3 internalReflDir = reflect(-V, normalize(N + vec3(0.08, -0.12, 0.0)));
    vec3 internalRefl = textureCube(uEnvCube, internalReflDir).rgb;

    // Optical Beer-Lambert glass absorption:
    // - Dark Mode (uDarkMix = 1): kept completely unchanged.
    // - Light Mode (uDarkMix = 0): calibrated in linear HDR space using the portfolio's
    //   lilac-purple (#8b7cf6 / #a878f8) -> periwinkle (#6f96ff) palette so ACES tone mapping
    //   renders rich, glowing translucent color through the solid crystal instead of washing white.
    float lightOnly = 1.0 - uDarkMix;
    float lr = smoothstep(-1.55, 1.45, vLocalPos.x);
    float leftArch = smoothstep(0.25, -1.45, vLocalPos.x) * smoothstep(-0.35, 0.55, N.y);
    float rightAscent = smoothstep(0.15, 1.45, vLocalPos.x);
    float lowerBelly = smoothstep(0.10, -0.75, vLocalPos.y);

    // Light Mode linear absorption tints matching portfolio palette (#8b7cf6 periwinkle & lilac-violet),
    // calibrated for strong 3D glass presence against the multi-tone sunset backdrop
    vec3 lAbsorbLilac      = vec3(0.48, 0.26, 0.95); // Rich luminous lilac-purple crystal
    vec3 lAbsorbPeriwinkle = vec3(0.24, 0.42, 0.99); // Vivid crystal periwinkle-blue
    vec3 lAbsorbDeepViolet = vec3(0.34, 0.20, 0.88); // Portfolio #705ed5 / #8b7cf6 optical thickness
    vec3 lAbsorbBlush      = vec3(0.84, 0.48, 0.92); // Soft blush-lavender kiss in the lower belly

    vec3 lGradient = mix(lAbsorbLilac, lAbsorbPeriwinkle, clamp(lr * 0.82 + rightAscent * 0.22, 0.0, 1.0));
    lGradient = mix(lGradient, lAbsorbLilac, leftArch * 0.55);
    lGradient = mix(lGradient, lAbsorbBlush, lowerBelly * 0.24);

    // Dark Mode absorption tints (100% preserved)
    vec3 dAbsorbTint = mix(vec3(0.86, 0.74, 1.00), vec3(0.76, 0.86, 1.00), lr);
    vec3 absorbTint = mix(lGradient, dAbsorbTint, uDarkMix);

    float opticalPath = mix(0.48, 0.22, uDarkMix) + mix(0.52, 0.78, uDarkMix) * pow(1.0 - ndv, 1.15);
    vec3 transmitted = refracted * mix(vec3(1.0), absorbTint, clamp(opticalPath * mix(0.88, 0.48, uDarkMix), 0.0, 0.93));
    transmitted *= mix(1.04, 1.0, uDarkMix);

    // Subtle deeper periwinkle-violet internal volume along the left arch and right curve in Light Mode
    transmitted *= mix(vec3(1.0), lAbsorbDeepViolet, (leftArch * 0.22 + rightAscent * 0.16) * lightOnly);

    if (uPass < 0.5) {
      // PASS 1 (BackSide into backsideFbo): rear wall total internal reflection + chromatic tint
      float innerF = schlickFresnel(ndv, mix(0.11, 0.06, uDarkMix));
      vec3 innerCol = mix(transmitted, envRefl * absorbTint, innerF * mix(0.82, 0.72, uDarkMix));
      innerCol += internalRefl * absorbTint * (pow(1.0 - ndv, 2.5) * mix(0.55, 0.0, uDarkMix));
      innerCol += internalRefl * (pow(1.0 - ndv, 2.7) * mix(0.0, 0.42, uDarkMix));
      gl_FragColor = vec4(innerCol, 1.0);
      return;
    }

    // PASS 2 (FrontSide to screen): combine double-wall refracted buffer + mirror-sharp Fresnel reflections
    float fresnel = schlickFresnel(ndv, mix(0.075, 0.045, uDarkMix));

    // Crisp cool refraction rim + sharp specular glass silhouette (gives real rigid optical thickness)
    float sharpEdge = pow(1.0 - ndv, mix(2.3, 3.2, uDarkMix));
    vec3 edgeGlassCol = mix(vec3(0.36, 0.20, 0.85), vec3(0.68, 0.56, 1.00), uDarkMix); // #705ed5 / #8b7cf6 lilac-violet
    vec3 edgeSkyCol   = mix(vec3(0.18, 0.40, 0.98), vec3(0.52, 0.70, 1.00), uDarkMix); // Vivid crystal periwinkle
    vec3 rimRefractCol = mix(edgeGlassCol, edgeSkyCol, lr);

    // Blend double-wall refraction with crisp mirror reflection from high-contrast studio CubeMap
    vec3 tintedEnvRefl = mix(envRefl * mix(vec3(1.0), mix(vec3(0.92, 0.80, 1.0), vec3(0.82, 0.90, 1.0), lr), 0.35), envRefl, uDarkMix);
    vec3 glassColor = mix(transmitted, tintedEnvRefl, clamp(fresnel * 0.94, 0.0, 0.95));

    // Add prismatic periwinkle-to-lilac dispersion tint along grazing edges + sharp interior bounce
    glassColor = mix(glassColor, rimRefractCol, sharpEdge * mix(0.60, 0.26, uDarkMix));
    glassColor += internalRefl * mix(absorbTint, vec3(1.0), uDarkMix) * (pow(1.0 - ndv, 2.2) * mix(0.34, 0.28, uDarkMix));

    // Razor-sharp hard-glass specular highlights from two studio key lights (follows cursor on hover)
    vec3 L1 = normalize(vec3(-0.48 + uMouse.x * 0.45, 0.74 - uMouse.y * 0.35, 0.78));
    vec3 L2 = normalize(vec3(0.62 - uMouse.x * 0.35, 0.42 + uMouse.y * 0.25, 0.68));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);

    float hardSpec1 = pow(clamp(dot(N, H1), 0.0, 1.0), 180.0);
    float hardSpec2 = pow(clamp(dot(N, H2), 0.0, 1.0), 120.0);
    float glassSheen = pow(clamp(dot(N, H1), 0.0, 1.0), 28.0);

    glassColor += vec3(1.0, 0.996, 1.0) * (hardSpec1 * (mix(1.55, 1.25, uDarkMix) + 0.25 * uHover) + hardSpec2 * mix(1.05, 0.85, uDarkMix));
    glassColor += mix(vec3(0.84, 0.74, 1.0), vec3(0.74, 0.86, 1.0), lr) * (glassSheen * mix(0.24, 0.16, uDarkMix));

    gl_FragColor = vec4(glassColor, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

/**
 * Animated crystal floor caustics shader: crisp intersecting white/lilac/periwinkle
 * light filaments beneath the wave that react to cursor movement and pulse on click.
 */
const CAUSTIC_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const CAUSTIC_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform float uDarkMix;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uClickPulse;

  void main() {
    float lightOnly = 1.0 - uDarkMix;
    vec2 p = (vUv - 0.5) * 2.0;
    vec2 shifted = p - vec2(uMouse.x * (0.14 + 0.10 * uHover), -uMouse.y * (0.08 + 0.06 * uHover));

    // Wider horizontal reach in Light Mode so floor reflections sweep gracefully under both wings
    float ellipseDist = length(shifted * vec2(mix(0.94, 1.08, uDarkMix), mix(1.55, 1.75, uDarkMix)));
    float softMask = smoothstep(0.97, 0.15, ellipseDist);
    float coreMask = smoothstep(mix(0.86, 0.72, uDarkMix), 0.05, ellipseDist);

    float t = uTime * 1.24;
    vec2 c = shifted * vec2(3.6, 5.2);
    float w1 = sin(c.x * 1.4 + sin(c.y * 1.6 + t) * (1.22 + 0.25 * uHover) - t * 0.78 + uMouse.x * 0.75);
    float w2 = sin(c.y * 2.1 - cos(c.x * 1.5 - t * 0.96) * (1.12 + 0.25 * uHover) + t * 0.64 - uMouse.y * 0.58);
    float w3 = cos((c.x - c.y) * 1.35 + sin(c.x * 0.9 + t * 0.78));

    float ridgeA = pow(1.0 - abs(w1), mix(5.2, 7.5, uDarkMix));
    float ridgeB = pow(1.0 - abs(w2), mix(5.8, 8.5, uDarkMix));
    float ridgeC = pow(1.0 - abs(w3), mix(4.6, 6.5, uDarkMix));
    float filaments = clamp((ridgeA * 0.72 + ridgeB * 0.72 + ridgeC * 0.48) * coreMask, 0.0, 1.65);

    // Extra luminous glossy floor-reflection ribbons & specular water arcs for Light Mode only
    float wideRibbonA = pow(1.0 - abs(w1), 2.8);
    float wideRibbonB = pow(1.0 - abs(w2), 3.1);
    float lightBroadGlow = clamp((wideRibbonA * 0.48 + wideRibbonB * 0.48) * coreMask, 0.0, 1.0) * lightOnly;
    float lightMirrorSheen = exp(-dot(shifted * vec2(1.45, 3.2), shifted * vec2(1.45, 3.2)) * 2.4) * lightOnly;

    // Deeper lilac-periwinkle contact shadow in Light Mode makes pure-white caustic ribbons pop vividly
    vec3 shadowCol = mix(vec3(0.54, 0.44, 0.90), vec3(0.48, 0.36, 0.78), uDarkMix);
    vec3 causticTint = mix(vec3(0.78, 0.64, 1.00), vec3(0.62, 0.78, 1.00), smoothstep(-0.5, 0.5, shifted.x));
    vec3 causticHot = vec3(1.0, 0.995, 1.0);

    float pulseBoost = 1.0 + uHover * 0.24 + uClickPulse * 0.68;
    vec3 color = mix(shadowCol, causticTint, clamp((filaments * 0.85 + lightBroadGlow * 0.55), 0.0, 1.0));
    color = mix(color, causticHot, clamp((pow(filaments, mix(1.12, 1.45, uDarkMix)) * mix(1.22, 0.96, uDarkMix) + lightMirrorSheen * 0.52) * pulseBoost, 0.0, 1.0));

    float shadowAlpha = softMask * mix(0.40, 0.22, uDarkMix);
    float filamentAlpha = (filaments * mix(1.08, 0.68, uDarkMix) + lightBroadGlow * 0.36 + lightMirrorSheen * 0.26) * pulseBoost;
    float alpha = clamp(shadowAlpha + filamentAlpha, 0.0, 0.96) * smoothstep(1.0, 0.72, ellipseDist);

    gl_FragColor = vec4(color, alpha);
  }
`

/**
 * Soft atmospheric pearl halo behind the pearl sphere for editorial bloom
 * without post-processing overhead.
 */
const PEARL_HALO_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const PEARL_HALO_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uDarkMix;
  uniform float uClickPulse;

  void main() {
    float d = length((vUv - 0.5) * 2.0);
    float glow = exp(-d * d * 4.2) * smoothstep(1.0, 0.35, d);
    float inner = exp(-d * d * 11.0);

    vec3 lightTint = mix(vec3(1.0, 0.85, 0.94), vec3(1.0, 0.98, 0.97), inner);
    vec3 darkTint = mix(vec3(0.84, 0.66, 1.0), vec3(1.0, 0.92, 0.96), inner);
    vec3 col = mix(lightTint, darkTint, uDarkMix);

    float alpha = glow * (mix(0.32, 0.28, uDarkMix) + uClickPulse * 0.14);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.52));
  }
`

/**
 * Builds a high-contrast architectural studio scene and captures TWO textures:
 * 1) A razor-sharp CubeCamera CubeTexture (zero blur!) for hard solid-glass mirror reflections,
 *    combining crisp dark plum/indigo negative-fill architecture with bright HDR studio windows,
 *    sunset lilac & sky-periwinkle softboxes (like <Environment preset="sunset" / "studio">).
 * 2) A smooth PMREM texture for the nacreous pearl's soft mother-of-pearl sheen.
 */
function buildStudioEnvironments(
  THREE: ThreeModule,
  renderer: ThreeNamespace.WebGLRenderer,
  pmremGenerator: ThreeNamespace.PMREMGenerator,
  isDark: boolean,
): {
  cubeRT: ThreeNamespace.WebGLCubeRenderTarget
  pmremRT: ThreeNamespace.WebGLRenderTarget
} {
  const disposableGeometries: ThreeNamespace.BufferGeometry[] = []
  const disposableMaterials: ThreeNamespace.Material[] = []

  // --- A. Sharp High-Contrast Architectural Studio for Solid Glass Mirror Reflections ---
  const glassStudio = new THREE.Scene()

  // Contrasted sunset-studio dome (rich deep violet/indigo bands alternating with luminous pastel sky)
  const glassDomeGeo = new THREE.SphereGeometry(24, 32, 24)
  const glassDomeMat = new THREE.ShaderMaterial({
    vertexShader: STUDIO_DOME_VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vWorldDir;
      uniform float uDark;

      void main() {
        vec3 d = normalize(vWorldDir);
        float y = d.y;

        // Sharp studio horizon separates bright upper skylight from deeper grounded studio floor
        // (essential for rigid solid-glass mirror reflections instead of soft balloon shading)
        vec3 skyTop   = mix(vec3(0.34, 0.22, 0.68), vec3(0.16, 0.10, 0.32), uDark);
        vec3 skyHoriz = mix(vec3(0.96, 0.76, 1.00), vec3(0.55, 0.34, 0.74), uDark);
        vec3 floorCol = mix(vec3(0.18, 0.16, 0.40), vec3(0.06, 0.04, 0.12), uDark);
        vec3 floorRim = mix(vec3(0.42, 0.60, 1.00), vec3(0.28, 0.38, 0.78), uDark);

        vec3 col = y > 0.0
          ? mix(skyHoriz, skyTop, pow(y, 0.65))
          : mix(floorRim, floorCol, pow(-y, 0.5));

        // Crisp architectural horizon line band
        float horizLine = exp(-abs(y) * 18.0);
        col += mix(vec3(1.1, 0.95, 1.25), vec3(0.95, 0.72, 1.15), uDark) * horizLine * 0.85;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    uniforms: { uDark: { value: isDark ? 1.0 : 0.0 } },
  })
  disposableGeometries.push(glassDomeGeo)
  disposableMaterials.push(glassDomeMat)
  glassStudio.add(new THREE.Mesh(glassDomeGeo, glassDomeMat))

  const panelGeo = new THREE.PlaneGeometry(1, 1)
  disposableGeometries.push(panelGeo)

  // Architectural studio windows (razor-sharp bright white + pastel windows beside dark contrast pillars)
  const glassPanels: Array<{
    color: string
    boost: number
    pos: [number, number, number]
    scale: [number, number]
  }> = [
    // Razor-sharp bright white studio window strips
    { color: '#FFFDF9', boost: isDark ? 4.8 : 4.2, pos: [-9.0, 7.5, 7.0], scale: [4.2, 8.5] },
    { color: '#FFFDF9', boost: isDark ? 4.2 : 3.8, pos: [8.5, 8.0, 6.5], scale: [3.2, 7.0] },
    { color: '#FFFDF9', boost: isDark ? 3.5 : 3.2, pos: [0.0, 13.0, 2.0], scale: [14.0, 2.2] },
    // Vivid sunset lilac & sky-periwinkle studio reflectors
    { color: '#D8B4FE', boost: isDark ? 2.6 : 2.3, pos: [-11.5, 2.5, -2.0], scale: [8.0, 9.0] },
    { color: '#8BB4FF', boost: isDark ? 2.8 : 2.6, pos: [11.5, 2.5, -1.5], scale: [8.0, 9.0] },
    { color: '#FBCFE8', boost: isDark ? 2.0 : 1.9, pos: [0.0, 4.0, -12.0], scale: [12.0, 5.5] },
    // High-contrast dark violet/indigo architectural pillars (carves hard crystalline edges in glass!)
    { color: '#1E1138', boost: 0.7, pos: [-4.5, 3.0, 10.5], scale: [3.6, 12.0] },
    { color: '#191438', boost: 0.7, pos: [4.8, 2.5, 10.5], scale: [3.2, 12.0] },
    { color: '#241442', boost: 0.75, pos: [0.0, -7.5, 6.5], scale: [16.0, 5.0] },
  ]

  for (const p of glassPanels) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color).multiplyScalar(p.boost),
      side: THREE.DoubleSide,
      toneMapped: false,
    })
    disposableMaterials.push(mat)
    const mesh = new THREE.Mesh(panelGeo, mat)
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2])
    mesh.lookAt(0, 0, 0)
    mesh.scale.set(p.scale[0], p.scale[1], 1)
    glassStudio.add(mesh)
  }

  const cubeRT = new THREE.WebGLCubeRenderTarget(256, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  })
  const cubeCamera = new THREE.CubeCamera(0.1, 40, cubeRT)
  cubeCamera.update(renderer, glassStudio)

  // --- B. Soft Pastel Studio PMREM for the Nacreous Pearl (keeps pearl exquisite!) ---
  const pearlStudio = new THREE.Scene()
  const pearlDomeGeo = new THREE.SphereGeometry(24, 32, 24)
  const pearlDomeMat = new THREE.ShaderMaterial({
    vertexShader: STUDIO_DOME_VERTEX_SHADER,
    fragmentShader: STUDIO_DOME_FRAGMENT_SHADER,
    side: THREE.BackSide,
    uniforms: {
      uTopColor: {
        value: new THREE.Color(isDark ? '#321F54' : '#B28FF5').multiplyScalar(isDark ? 0.88 : 0.74),
      },
      uMidColor: {
        value: new THREE.Color(isDark ? '#24163C' : '#D5B0FA').multiplyScalar(isDark ? 0.78 : 0.68),
      },
      uBottomColor: {
        value: new THREE.Color(isDark ? '#421F50' : '#F8C0E0').multiplyScalar(isDark ? 0.85 : 0.9),
      },
    },
  })
  disposableGeometries.push(pearlDomeGeo)
  disposableMaterials.push(pearlDomeMat)
  pearlStudio.add(new THREE.Mesh(pearlDomeGeo, pearlDomeMat))

  const pearlPanels: Array<{
    color: string
    boost: number
    pos: [number, number, number]
    scale: [number, number]
  }> = [
    { color: '#D8B4FE', boost: isDark ? 2.3 : 2.5, pos: [-9.5, 7.5, 6.0], scale: [11.0, 8.0] },
    { color: '#94B0FF', boost: isDark ? 2.5 : 2.8, pos: [10.5, 3.2, 4.5], scale: [10.0, 8.8] },
    { color: '#FBCFE8', boost: isDark ? 1.5 : 1.6, pos: [0.0, -9.5, 3.5], scale: [19.0, 13.0] },
    { color: '#FFFDF9', boost: isDark ? 4.4 : 5.0, pos: [-6.5, 9.5, 8.5], scale: [4.8, 1.5] },
    { color: '#FFFDF9', boost: isDark ? 3.8 : 4.2, pos: [5.5, 8.2, 9.0], scale: [4.2, 1.3] },
  ]

  for (const p of pearlPanels) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(p.color).multiplyScalar(p.boost),
      side: THREE.DoubleSide,
      toneMapped: false,
    })
    disposableMaterials.push(mat)
    const mesh = new THREE.Mesh(panelGeo, mat)
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2])
    mesh.lookAt(0, 0, 0)
    mesh.scale.set(p.scale[0], p.scale[1], 1)
    pearlStudio.add(mesh)
  }

  const pmremRT = pmremGenerator.fromScene(pearlStudio, 0.02)

  for (const geo of disposableGeometries) geo.dispose()
  for (const mat of disposableMaterials) mat.dispose()

  return { cubeRT, pmremRT }
}

/**
 * Lightweight static CSS/SVG sunset-pearl visual rendered on mobile (< 768px)
 * so Three.js and wave.glb are never downloaded on smaller viewports.
 */
function MobileSunsetPearlFallback({ isDark }: { isDark: boolean }) {
  const waveId = useId()
  const sheenId = useId()
  const pearlId = useId()
  const glowId = useId()

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden"
    >
      <svg
        viewBox="0 0 640 320"
        preserveAspectRatio="xMidYMid meet"
        className="size-full max-w-[600px]"
        fill="none"
      >
        <defs>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={isDark ? '#E9D5FF' : '#C4B5FD'}
              stopOpacity={isDark ? '0.32' : '0.36'}
            />
            <stop offset="55%" stopColor="#FBCFE8" stopOpacity={isDark ? '0.14' : '0.20'} />
            <stop offset="100%" stopColor="#D8B4FE" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={waveId} x1="8%" y1="22%" x2="92%" y2="75%">
            <stop offset="0%" stopColor={isDark ? '#C4B5FD' : '#D8B4FE'} stopOpacity="0.52" />
            <stop offset="35%" stopColor={isDark ? '#E9D5FF' : '#A5B4FC'} stopOpacity="0.62" />
            <stop offset="65%" stopColor={isDark ? '#D8B4FE' : '#C4B5FD'} stopOpacity="0.58" />
            <stop offset="100%" stopColor={isDark ? '#FBCFE8' : '#DBEAFE'} stopOpacity="0.55" />
          </linearGradient>

          <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="30%" stopColor="#FFFDF9" stopOpacity="0.92" />
            <stop offset="60%" stopColor="#FBCFE8" stopOpacity="0.68" />
            <stop offset="86%" stopColor="#FFFDF9" stopOpacity="0.90" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <radialGradient id={pearlId} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="28%" stopColor="#FFF8F5" />
            <stop offset="62%" stopColor="#FDE2F0" />
            <stop offset="86%" stopColor="#F4C7E6" />
            <stop offset="100%" stopColor={isDark ? '#B987D6' : '#DFB8EA'} />
          </radialGradient>
        </defs>

        <ellipse cx="320" cy="248" rx="185" ry="26" fill={`url(#${glowId})`} />

        <path
          d="M 88 198 C 142 152, 188 124, 244 150 C 296 174, 336 218, 396 188 C 446 164, 466 86, 536 74 C 492 98, 480 184, 412 218 C 344 252, 286 218, 232 184 C 182 152, 134 190, 88 198 Z"
          fill={`url(#${waveId})`}
          stroke={isDark ? 'rgba(243,232,255,0.62)' : 'rgba(255,255,255,0.92)'}
          strokeWidth="1.4"
        />

        <path
          d="M 106 188 C 154 148, 198 134, 248 160 C 298 186, 342 222, 400 192 C 448 166, 468 96, 522 80"
          stroke={`url(#${sheenId})`}
          strokeWidth="3"
          strokeLinecap="round"
        />

        <circle
          cx="350"
          cy="148"
          r="42"
          fill={`url(#${pearlId})`}
          stroke={isDark ? 'rgba(255,248,245,0.55)' : 'rgba(255,255,255,0.92)'}
          strokeWidth="1.2"
        />
        <ellipse
          cx="336"
          cy="132"
          rx="13"
          ry="8"
          transform="rotate(-28 336 132)"
          fill="#FFFFFF"
          fillOpacity="0.88"
        />
      </svg>
    </div>
  )
}

interface ThemeSceneRefs {
  renderer: ThreeNamespace.WebGLRenderer
  scene: ThreeNamespace.Scene
  lightCube: ThreeNamespace.WebGLCubeRenderTarget
  darkCube: ThreeNamespace.WebGLCubeRenderTarget
  lightPmrem: ThreeNamespace.WebGLRenderTarget
  darkPmrem: ThreeNamespace.WebGLRenderTarget
  glassUniforms: {
    uEnvCube: { value: ThreeNamespace.Texture }
  }
  pearlMaterial: ThreeNamespace.MeshPhysicalMaterial
  hemiLight: ThreeNamespace.HemisphereLight
  keyLight: ThreeNamespace.DirectionalLight
  lilacLight: ThreeNamespace.PointLight
  periwinkleLight: ThreeNamespace.PointLight
  pearlUnderLight: ThreeNamespace.PointLight
}

function applyThemeToScene(refs: ThemeSceneRefs, isDark: boolean) {
  refs.scene.environment = isDark ? refs.darkPmrem.texture : refs.lightPmrem.texture
  refs.glassUniforms.uEnvCube.value = isDark ? refs.darkCube.texture : refs.lightCube.texture
  refs.renderer.toneMappingExposure = isDark ? 0.98 : 0.94

  if (isDark) {
    refs.pearlMaterial.envMapIntensity = 1.1
    refs.pearlMaterial.sheenColor.set('#F9A8D4')

    refs.hemiLight.color.set('#F3E8FF')
    refs.hemiLight.groundColor.set('#6E3572')
    refs.hemiLight.intensity = 0.5

    refs.keyLight.color.set('#FFF8F2')
    refs.keyLight.intensity = 1.38

    refs.lilacLight.color.set('#D8B4FE')
    refs.lilacLight.intensity = 4.6

    refs.periwinkleLight.color.set('#A5B4FC')
    refs.periwinkleLight.intensity = 4.5

    refs.pearlUnderLight.color.set('#FBCFE8')
    refs.pearlUnderLight.intensity = 0.95
  } else {
    refs.pearlMaterial.envMapIntensity = 1.12
    refs.pearlMaterial.sheenColor.set('#F472B6')

    refs.hemiLight.color.set('#FFFFFF')
    refs.hemiLight.groundColor.set('#FBCFE8')
    refs.hemiLight.intensity = 0.62

    refs.keyLight.color.set('#FFFFFF')
    refs.keyLight.intensity = 1.55

    refs.lilacLight.color.set('#D8B4FE')
    refs.lilacLight.intensity = 4.2

    refs.periwinkleLight.color.set('#93B4FF')
    refs.periwinkleLight.intensity = 4.6

    refs.pearlUnderLight.color.set('#FBCFE8')
    refs.pearlUnderLight.intensity = 1.05
  }
}

export default function SunsetPearlCanvas({ isDark }: SunsetPearlCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef<HTMLDivElement>(null)
  const themeRefsRef = useRef<ThemeSceneRefs | null>(null)
  const renderOnceRef = useRef<(() => void) | null>(null)
  const isDarkRef = useRef(isDark)
  isDarkRef.current = isDark

  // Smooth magnetic cursor targets, hover state & dual spring impulse state kept in refs
  const pointerTargetRef = useRef({ x: 0, y: 0 })
  const isHoveredRef = useRef(false)
  const pearlSpringRef = useRef({ pos: 0, vel: 0 })
  const waveRippleRef = useRef({ pos: 0, vel: 0 })
  const clickTriggerPendingRef = useRef(false)

  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : false,
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches)
    setIsDesktop(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (themeRefsRef.current) {
      applyThemeToScene(themeRefsRef.current, isDark)
      renderOnceRef.current?.()
    }
  }, [isDark])

  // Lazy-load pure Three.js + GLTFLoader only on desktop viewports (>= 768px)
  useEffect(() => {
    if (!isDesktop) return
    const container = containerRef.current
    const mount = mountRef.current
    if (!container || !mount) return

    let disposed = false
    let cleanupScene: (() => void) | null = null

    void Promise.all([
      import('three'),
      import('three/examples/jsm/loaders/GLTFLoader.js'),
    ]).then(([THREE, { GLTFLoader }]) => {
      if (disposed) return

      let renderer: ThreeNamespace.WebGLRenderer
      try {
        renderer = new THREE.WebGLRenderer({
          alpha: false,
          antialias: true,
          powerPreference: 'high-performance',
        })
      } catch {
        return
      }

      const dpr = Math.min(window.devicePixelRatio, 2)
      renderer.setPixelRatio(dpr)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = isDarkRef.current ? 0.98 : 0.94
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.domElement.style.display = 'block'
      renderer.domElement.style.width = '100%'
      renderer.domElement.style.height = '100%'
      mount.appendChild(renderer.domElement)

      const scene = new THREE.Scene()

      const initialWidth = Math.max(1, container.clientWidth)
      const initialHeight = Math.max(1, container.clientHeight)
      const camera = new THREE.PerspectiveCamera(32, initialWidth / initialHeight, 0.1, 40)
      camera.position.set(0, 0.22, 6.15)
      camera.lookAt(0, -0.02, 0)
      renderer.setSize(initialWidth, initialHeight, false)

      // Offscreen FBOs for genuine two-pass MeshTransmissionMaterial backside refraction
      const fboScale = 0.75
      const createTransmissionFbo = (w: number, h: number) =>
        new THREE.WebGLRenderTarget(
          Math.max(2, Math.round(w * dpr * fboScale)),
          Math.max(2, Math.round(h * dpr * fboScale)),
          {
            type: THREE.HalfFloatType,
            minFilter: THREE.LinearFilter,
            magFilter: THREE.LinearFilter,
            depthBuffer: true,
            stencilBuffer: false,
          },
        )
      const sceneFbo = createTransmissionFbo(initialWidth, initialHeight)
      const backsideFbo = createTransmissionFbo(initialWidth, initialHeight)

      // Shared reactive shader uniforms updated smoothly in the render loop
      const sharedUniforms = {
        uTime: { value: 0 },
        uDarkMix: { value: isDarkRef.current ? 1.0 : 0.0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uHover: { value: 0.0 },
        uClickPulse: { value: 0.0 },
      }

      // 1. In-scene linear HDR pastel studio cyclorama backdrop (no text; subtle architectural light bands)
      const backdropZ = -6.0
      const backdropGeometry = new THREE.PlaneGeometry(1, 1)
      const backdropMaterial = new THREE.ShaderMaterial({
        vertexShader: BACKDROP_VERTEX_SHADER,
        fragmentShader: BACKDROP_FRAGMENT_SHADER,
        uniforms: {
          uDarkMix: sharedUniforms.uDarkMix,
          uTime: sharedUniforms.uTime,
          uMouse: sharedUniforms.uMouse,
        },
        depthWrite: false,
      })
      const backdropMesh = new THREE.Mesh(backdropGeometry, backdropMaterial)
      backdropMesh.position.set(0, 0, backdropZ)
      backdropMesh.renderOrder = -10
      scene.add(backdropMesh)

      const syncBackdropSize = () => {
        const dist = camera.position.z - backdropZ
        const visHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist
        const visWidth = visHeight * camera.aspect
        backdropMesh.scale.set(visWidth * 1.15, visHeight * 1.15, 1)
      }
      syncBackdropSize()

      // 2. Bake sharp CubeCamera studio reflections (solid glass) + soft PMREM (pearl)
      const pmremGenerator = new THREE.PMREMGenerator(renderer)
      pmremGenerator.compileEquirectangularShader()
      const lightEnv = buildStudioEnvironments(THREE, renderer, pmremGenerator, false)
      const darkEnv = buildStudioEnvironments(THREE, renderer, pmremGenerator, true)

      // 3. Solid Crystal Glass Material (two-pass backside FBO + RGB chromatic aberration + mirror CubeMap)
      const glassUniforms = {
        uSceneTex: { value: sceneFbo.texture as ThreeNamespace.Texture },
        uEnvCube: {
          value: (isDarkRef.current ? darkEnv.cubeRT.texture : lightEnv.cubeRT.texture) as ThreeNamespace.Texture,
        },
        uPass: { value: 1.0 },
        uIor: { value: 1.52 },
        uThickness: { value: 2.2 },
        uChromaticAberration: { value: 0.85 },
        uDarkMix: sharedUniforms.uDarkMix,
        uTime: sharedUniforms.uTime,
        uMouse: sharedUniforms.uMouse,
        uHover: sharedUniforms.uHover,
      }

      const crystalGlassMaterial = new THREE.ShaderMaterial({
        vertexShader: CRYSTAL_GLASS_VERTEX_SHADER,
        fragmentShader: CRYSTAL_GLASS_FRAGMENT_SHADER,
        uniforms: glassUniforms,
        side: THREE.FrontSide,
        depthWrite: true,
        depthTest: true,
      })

      // 4. Iridescent Nacreous Pearl Material (kept exquisite & completely intact!)
      const pearlMaterial = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#FFF8F2'),
        roughness: 0.14,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        sheen: 1.0,
        sheenColor: new THREE.Color('#F472B6'),
        sheenRoughness: 0.24,
        iridescence: 1.0,
        iridescenceIOR: 1.32,
        iridescenceThicknessRange: [180, 520],
        envMapIntensity: 1.12,
      })

      pearlMaterial.onBeforeCompile = (shader) => {
        shader.uniforms.uPearlTime = sharedUniforms.uTime
        shader.uniforms.uPearlMouse = sharedUniforms.uMouse
        shader.uniforms.uPearlDarkMix = sharedUniforms.uDarkMix

        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vPearlLocalPos;`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            vPearlLocalPos = position;`,
          )

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform float uPearlTime;
            uniform vec2 uPearlMouse;
            uniform float uPearlDarkMix;
            varying vec3 vPearlLocalPos;`,
          )
          .replace(
            '#include <dithering_fragment>',
            `{
              vec3 pN = normalize(vNormal);
              vec3 pV = normalize(vViewPosition);
              float ndv = clamp(dot(pN, pV), 0.0, 1.0);
              float fresnel = pow(1.0 - ndv, 2.2);
              float midBand = smoothstep(0.08, 0.56, 1.0 - ndv) * smoothstep(0.98, 0.38, 1.0 - ndv);

              vec3 keyDir = normalize(vec3(-0.46 + uPearlMouse.x * 0.35, 0.64 - uPearlMouse.y * 0.25, 0.82));
              vec3 rimDir = normalize(vec3(0.58 - uPearlMouse.x * 0.25, -0.52, 0.62));
              float ndl = clamp(dot(pN, keyDir), 0.0, 1.0);

              float nacreWave = sin(vPearlLocalPos.x * 5.2 + vPearlLocalPos.y * 4.4 + uPearlTime * 0.45) * 0.14
                + cos(vPearlLocalPos.z * 4.8 - vPearlLocalPos.y * 3.6 - uPearlTime * 0.32) * 0.10;
              float iridT = clamp((1.0 - ndv) * 1.15 + nacreWave + uPearlMouse.x * 0.14 - pN.x * 0.22, 0.0, 1.0);

              vec3 cChampagne = vec3(1.00, 0.91, 0.84);
              vec3 cRose      = vec3(0.98, 0.72, 0.86);
              vec3 cLilac     = vec3(0.79, 0.63, 1.00);
              vec3 cOpalBlue  = vec3(0.68, 0.82, 1.00);
              vec3 cMauveTerm = mix(vec3(0.84, 0.69, 0.82), vec3(0.64, 0.48, 0.76), uPearlDarkMix);

              vec3 orientColor = mix(cChampagne, cRose, smoothstep(0.05, 0.38, iridT));
              orientColor = mix(orientColor, cLilac, smoothstep(0.36, 0.70, iridT));
              orientColor = mix(orientColor, cOpalBlue, smoothstep(0.68, 0.98, iridT));

              float terminator = smoothstep(0.76, 0.12, ndl);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, cMauveTerm, terminator * mix(0.30, 0.28, uPearlDarkMix));

              float orientMask = clamp(midBand * 0.44 + fresnel * 0.62, 0.0, 0.76);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, orientColor, orientMask * mix(0.50, 0.64, uPearlDarkMix));

              float underBounce = smoothstep(-0.15, -0.78, pN.y) * (0.45 + 0.55 * (1.0 - ndv));
              vec3 waveBounceCol = mix(vec3(0.99, 0.95, 1.00), vec3(0.78, 0.68, 1.00), uPearlDarkMix);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, waveBounceCol, underBounce * mix(0.52, 0.38, uPearlDarkMix));

              gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.985, 0.995), fresnel * mix(0.28, 0.0, uPearlDarkMix));

              vec3 H1 = normalize(keyDir + pV);
              vec3 H2 = normalize(rimDir + pV);
              float lusterBroad = pow(clamp(dot(pN, H1), 0.0, 1.0), 14.0);
              float lusterSharp = pow(clamp(dot(pN, H1), 0.0, 1.0), 92.0);
              float lusterRim   = pow(clamp(dot(pN, H2), 0.0, 1.0), 20.0);

              gl_FragColor.rgb += cChampagne * (lusterBroad * mix(0.30, 0.20, uPearlDarkMix))
                + orientColor * (lusterRim * 0.26)
                + vec3(1.0, 0.996, 0.992) * (lusterSharp * mix(1.05, 0.85, uPearlDarkMix));
            }
            #include <dithering_fragment>`,
          )
      }
      pearlMaterial.customProgramCacheKey = () => 'sunset-pearl-nacre-v1'

      // Sculptural stage hierarchy
      const stageGroup = new THREE.Group()
      stageGroup.position.set(0, 0.02, 0)
      scene.add(stageGroup)

      const modelPivot = new THREE.Group()
      stageGroup.add(modelPivot)

      // High-segment nacreous pearl nestled cleanly inside the wave's central cradle
      const pearlGeometry = new THREE.SphereGeometry(0.52, 64, 64)
      const pearlMesh = new THREE.Mesh(pearlGeometry, pearlMaterial)
      const pearlBasePosition = new THREE.Vector3(0.24, 0.31, 0.02)
      pearlMesh.position.copy(pearlBasePosition)
      pearlMesh.renderOrder = 3
      modelPivot.add(pearlMesh)

      // Soft atmospheric halo behind the pearl
      const pearlHaloGeometry = new THREE.PlaneGeometry(2.02, 2.02)
      const pearlHaloMaterial = new THREE.ShaderMaterial({
        vertexShader: PEARL_HALO_VERTEX_SHADER,
        fragmentShader: PEARL_HALO_FRAGMENT_SHADER,
        uniforms: {
          uDarkMix: sharedUniforms.uDarkMix,
          uClickPulse: sharedUniforms.uClickPulse,
        },
        transparent: true,
        depthWrite: false,
      })
      const pearlHaloMesh = new THREE.Mesh(pearlHaloGeometry, pearlHaloMaterial)
      pearlHaloMesh.position.set(pearlBasePosition.x, pearlBasePosition.y, -0.34)
      pearlHaloMesh.renderOrder = 0
      modelPivot.add(pearlHaloMesh)

      const pearlUnderLight = new THREE.PointLight('#FBCFE8', 1.05, 4.5, 1.8)
      pearlUnderLight.position.set(0.24, -0.62, 0.72)
      modelPivot.add(pearlUnderLight)

      // 5. Animated crystal floor caustics plane beneath the wave
      const causticGeometry = new THREE.PlaneGeometry(8.2, 4.6)
      const causticMaterial = new THREE.ShaderMaterial({
        vertexShader: CAUSTIC_VERTEX_SHADER,
        fragmentShader: CAUSTIC_FRAGMENT_SHADER,
        uniforms: {
          uTime: sharedUniforms.uTime,
          uDarkMix: sharedUniforms.uDarkMix,
          uMouse: sharedUniforms.uMouse,
          uHover: sharedUniforms.uHover,
          uClickPulse: sharedUniforms.uClickPulse,
        },
        transparent: true,
        depthWrite: false,
      })
      const causticPlane = new THREE.Mesh(causticGeometry, causticMaterial)
      causticPlane.rotation.x = -Math.PI / 2
      causticPlane.position.set(0, -1.24, -0.06)
      causticPlane.renderOrder = -2
      stageGroup.add(causticPlane)

      // 6. Studio accent lights illuminating the nacreous pearl
      const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#FBCFE8', 0.62)
      scene.add(hemiLight)

      const keyLight = new THREE.DirectionalLight('#FFFFFF', 1.55)
      keyLight.position.set(-2.6, 5.0, 4.8)
      scene.add(keyLight)

      const lilacLight = new THREE.PointLight('#D8B4FE', 4.2, 16, 1.8)
      lilacLight.position.set(-4.2, 2.2, 2.6)
      scene.add(lilacLight)

      const periwinkleLight = new THREE.PointLight('#93B4FF', 4.6, 16, 1.8)
      periwinkleLight.position.set(4.2, 0.6, 2.8)
      scene.add(periwinkleLight)

      const themeRefs: ThemeSceneRefs = {
        renderer,
        scene,
        lightCube: lightEnv.cubeRT,
        darkCube: darkEnv.cubeRT,
        lightPmrem: lightEnv.pmremRT,
        darkPmrem: darkEnv.pmremRT,
        glassUniforms,
        pearlMaterial,
        hemiLight,
        keyLight,
        lilacLight,
        periwinkleLight,
        pearlUnderLight,
      }
      themeRefsRef.current = themeRefs
      applyThemeToScene(themeRefs, isDarkRef.current)

      // Track loaded GLB meshes & resources for clean two-pass FBO rendering and GPU disposal
      const loadedGeometries: ThreeNamespace.BufferGeometry[] = []
      const loadedMaterials: ThreeNamespace.Material[] = []
      let waveGroup: ThreeNamespace.Object3D | null = null

      const renderSceneWithBacksideTransmission = () => {
        if (!waveGroup) {
          renderer.setRenderTarget(null)
          renderer.render(scene, camera)
          return
        }

        const prevToneMapping = renderer.toneMapping

        // Pass 1: Capture opaque/background scene + pearl into linear HDR sceneFbo (hide wave)
        waveGroup.visible = false
        renderer.toneMapping = THREE.NoToneMapping
        renderer.setRenderTarget(sceneFbo)
        renderer.clear()
        renderer.render(scene, camera)

        // Pass 2: Render wave BackSide into linear HDR backsideFbo refracting sceneFbo
        waveGroup.visible = true
        crystalGlassMaterial.side = THREE.BackSide
        glassUniforms.uPass.value = 0.0
        glassUniforms.uSceneTex.value = sceneFbo.texture
        renderer.setRenderTarget(backsideFbo)
        renderer.clear()
        renderer.render(scene, camera)

        // Pass 3: Render final scene to screen with wave FrontSide refracting backsideFbo
        crystalGlassMaterial.side = THREE.FrontSide
        glassUniforms.uPass.value = 1.0
        glassUniforms.uSceneTex.value = backsideFbo.texture
        renderer.toneMapping = prevToneMapping
        renderer.setRenderTarget(null)
        renderer.render(scene, camera)
      }

      // 7. Load sculpted wave.glb, bake centering/orientation/scale into geometry
      const loader = new GLTFLoader()
      const modelUrl = `${import.meta.env.BASE_URL}models/wave.glb`

      loader.load(
        modelUrl,
        (gltf) => {
          if (disposed) {
            gltf.scene.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.geometry.dispose()
              }
            })
            return
          }

          const root = gltf.scene
          const rawBox = new THREE.Box3().setFromObject(root)
          const rawSize = rawBox.getSize(new THREE.Vector3())
          const rawCenter = rawBox.getCenter(new THREE.Vector3())

          const targetWidth = 4.65
          const targetMaxHeight = 2.28
          const scaleByWidth = rawSize.x > 0 ? targetWidth / rawSize.x : 1
          const scaleByHeight = rawSize.y > 0 ? targetMaxHeight / rawSize.y : 1
          const uniformScale = Math.min(scaleByWidth, scaleByHeight)

          root.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.geometry.translate(-rawCenter.x, -rawCenter.y, -rawCenter.z)
              child.geometry.rotateY(Math.PI)
              child.geometry.scale(uniformScale, uniformScale, uniformScale)
              child.geometry.computeVertexNormals()
              child.geometry.computeBoundingBox()
              child.geometry.computeBoundingSphere()
              loadedGeometries.push(child.geometry)

              const prevMat = child.material
              if (Array.isArray(prevMat)) {
                prevMat.forEach((m) => loadedMaterials.push(m))
              } else if (prevMat) {
                loadedMaterials.push(prevMat)
              }

              child.material = crystalGlassMaterial
              child.renderOrder = 2
              child.castShadow = false
              child.receiveShadow = false
            }
          })

          waveGroup = root
          modelPivot.add(root)

          const scaledHalfHeight = rawSize.y * uniformScale * 0.5
          causticPlane.position.y = -scaledHalfHeight - 0.26

          renderSceneWithBacksideTransmission()
        },
        undefined,
        (error) => {
          console.error('Failed to load wave.glb:', error)
        },
      )

      // Animation & lifecycle controls
      const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      let rafId: number | null = null
      let isVisible = true
      let elapsed = 0
      let clickStartTime = -10
      let lastTimestamp = performance.now()

      const wavePointer = { x: 0, y: 0 }
      const prevWavePointer = { x: 0, y: 0 }
      const pointerVel = { x: 0, y: 0 }
      const pearlPointer = { x: 0, y: 0 }
      let hoverMix = 0
      let pearlSpinAccum = 0

      const maxYawRad = THREE.MathUtils.degToRad(22) // Front-facing clamped horizontal rotation
      const maxPitchRad = THREE.MathUtils.degToRad(16)
      const maxRollRad = THREE.MathUtils.degToRad(8.5)

      const renderStaticFrame = () => {
        sharedUniforms.uDarkMix.value = isDarkRef.current ? 1.0 : 0.0
        renderSceneWithBacksideTransmission()
      }
      renderOnceRef.current = () => {
        if (reducedMotionQuery.matches) {
          renderStaticFrame()
        }
      }

      const renderFrame = (now: number) => {
        rafId = null
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000))
        lastTimestamp = now

        if (!reducedMotionQuery.matches) {
          elapsed += dt
          sharedUniforms.uTime.value = elapsed

          if (clickTriggerPendingRef.current) {
            clickStartTime = elapsed
            clickTriggerPendingRef.current = false
          }

          const clickAge = elapsed - clickStartTime
          sharedUniforms.uClickPulse.value =
            clickAge > 0 && clickAge < 3.2
              ? Math.sin(Math.min(clickAge / 0.22, 1) * (Math.PI / 2)) * Math.exp(-clickAge * 1.9)
              : 0

          // Smooth hover ramp for lively magnetic responsiveness
          const targetHover = isHoveredRef.current ? 1.0 : 0.0
          hoverMix += (targetHover - hoverMix) * (1 - Math.exp(-4.4 * dt))
          sharedUniforms.uHover.value = hoverMix

          // Smooth cursor tracking + lively velocity momentum
          const waveAlpha = 1 - Math.exp(-(6.2 + hoverMix * 2.0) * dt)
          prevWavePointer.x = wavePointer.x
          prevWavePointer.y = wavePointer.y
          wavePointer.x += (pointerTargetRef.current.x - wavePointer.x) * waveAlpha
          wavePointer.y += (pointerTargetRef.current.y - wavePointer.y) * waveAlpha

          const instVx = THREE.MathUtils.clamp((wavePointer.x - prevWavePointer.x) / dt, -4.2, 4.2)
          const instVy = THREE.MathUtils.clamp((wavePointer.y - prevWavePointer.y) / dt, -4.2, 4.2)
          const velAlpha = 1 - Math.exp(-7.2 * dt)
          pointerVel.x += (instVx - pointerVel.x) * velAlpha
          pointerVel.y += (instVy - pointerVel.y) * velAlpha

          const pearlAlpha = 1 - Math.exp(-2.8 * dt)
          pearlPointer.x += (pointerTargetRef.current.x - pearlPointer.x) * pearlAlpha
          pearlPointer.y += (pointerTargetRef.current.y - pearlPointer.y) * pearlAlpha

          sharedUniforms.uMouse.value.set(wavePointer.x, wavePointer.y)

          const targetDark = isDarkRef.current ? 1.0 : 0.0
          sharedUniforms.uDarkMix.value +=
            (targetDark - sharedUniforms.uDarkMix.value) * (1 - Math.exp(-6.5 * dt))

          // Elastic springs on click (buoyant pearl bounce + sculptural crystal tilt)
          const pSpring = pearlSpringRef.current
          const pAccel = -18 * pSpring.pos - 2.6 * pSpring.vel
          pSpring.vel += pAccel * dt
          pSpring.pos += pSpring.vel * dt

          const wSpring = waveRippleRef.current
          const wAccel = -22 * wSpring.pos - 3.4 * wSpring.vel
          wSpring.vel += wAccel * dt
          wSpring.pos += wSpring.vel * dt

          // Expressive fluid rigid-body 3D motion (sweeping idle float + magnetic hover tilt & glide)
          const idleEnergy = 1.0 + hoverMix * 0.55
          const idleFloatY =
            (Math.sin(elapsed * 1.38) * 0.125 + Math.cos(elapsed * 0.68) * 0.032) * idleEnergy
          const idleGlideX = Math.sin(elapsed * 0.66) * 0.145 * idleEnergy
          const idleYaw =
            (Math.sin(elapsed * 0.86) * 0.155 + Math.cos(elapsed * 0.43) * 0.035) * idleEnergy
          const idlePitch = Math.cos(elapsed * 0.78) * 0.068 * idleEnergy
          const idleRoll = Math.sin(elapsed * 1.02 + 0.5) * 0.082 * idleEnergy

          modelPivot.rotation.y = THREE.MathUtils.clamp(
            wavePointer.x * maxYawRad + pointerVel.x * 0.075 + idleYaw + wSpring.pos * 0.18,
            -maxYawRad * 1.18,
            maxYawRad * 1.18,
          )
          modelPivot.rotation.x = THREE.MathUtils.clamp(
            wavePointer.y * maxPitchRad + pointerVel.y * 0.055 + idlePitch - wSpring.pos * 0.14,
            -maxPitchRad * 1.25,
            maxPitchRad * 1.25,
          )
          modelPivot.rotation.z =
            -wavePointer.x * maxRollRad - pointerVel.x * 0.046 + idleRoll + wSpring.pos * 0.10

          modelPivot.position.x = idleGlideX + wavePointer.x * (0.14 + hoverMix * 0.16)
          modelPivot.position.y = idleFloatY + hoverMix * 0.08 + wSpring.pos * 0.14
          modelPivot.position.z = hoverMix * 0.40 + Math.sin(elapsed * 0.96) * 0.095

          // Expressive weightless pearl rising & falling freely while strictly respecting the
          // asymmetric U-contour of the wave cradle (steeper ascent on the right crest, zero clipping)
          const idleDriftX = Math.sin(elapsed * 0.92) * 0.145 * (1.0 + hoverMix * 0.2)
          const driftX = THREE.MathUtils.clamp(
            pearlPointer.x * (0.25 + hoverMix * 0.05) + pointerVel.x * 0.04 + idleDriftX,
            -0.27,
            0.21,
          )
          // Exact safe contour clearance curve above the inner cradle walls (calibrated for 0.52 radius)
          const contourFloorY =
            driftX < 0 ? driftX * driftX * 2.15 : driftX * driftX * 3.45 + driftX * 0.34

          // Buoyant non-negative float cycle: descends softly near the wave curve, then rises high
          const primaryLift = (0.5 - 0.5 * Math.cos(elapsed * 2.15 + 0.4)) * (0.34 + hoverMix * 0.14)
          const secondaryLift = (0.5 + 0.5 * Math.sin(elapsed * 1.12 + 1.2)) * 0.095
          const hoverLevitateY = hoverMix * 0.11
          const cursorLiftY = Math.max(0, -pearlPointer.y) * 0.22
          const clickLiftY = Math.max(0, pSpring.pos * 0.54)

          // Never drop below the wave's local contour height
          const safeOffsetY = Math.max(
            contourFloorY - 0.015,
            contourFloorY + primaryLift + secondaryLift + hoverLevitateY + cursorLiftY + clickLiftY,
          )

          pearlMesh.position.x = pearlBasePosition.x + driftX
          pearlMesh.position.y = pearlBasePosition.y + safeOffsetY
          pearlMesh.position.z = pearlBasePosition.z + pearlPointer.y * 0.07 + hoverMix * 0.06

          const spinRate =
            0.68 + hoverMix * 0.68 + Math.abs(pointerVel.x) * 0.72 + Math.abs(pSpring.vel) * 0.42
          pearlSpinAccum += spinRate * dt
          pearlMesh.rotation.y = pearlSpinAccum + pearlPointer.x * 0.72
          pearlMesh.rotation.x = pearlPointer.y * 0.36 + Math.sin(elapsed * 1.45) * 0.18
          pearlMesh.rotation.z = -driftX * 2.35

          pearlHaloMesh.position.set(pearlMesh.position.x, pearlMesh.position.y, -0.34)
          const haloScale =
            1.0 + hoverMix * 0.10 + sharedUniforms.uClickPulse.value * 0.25 + primaryLift * 0.22
          pearlHaloMesh.scale.setScalar(haloScale)

          pearlUnderLight.position.x = pearlMesh.position.x
          pearlUnderLight.position.y = pearlMesh.position.y - 0.85

          lilacLight.position.x = -4.2 + Math.sin(elapsed * 0.92) * 1.35 + wavePointer.x * 1.65
          lilacLight.position.y = 2.2 + Math.cos(elapsed * 0.76) * 0.75 - wavePointer.y * 0.95
          periwinkleLight.position.y = 0.6 + Math.cos(elapsed * 0.98) * 0.95 - wavePointer.y * 1.25
          periwinkleLight.position.x = 4.2 + Math.sin(elapsed * 0.82) * 1.05 + wavePointer.x * 1.15

          const causticScale = 1 + (idleFloatY + hoverMix * 0.08 + wSpring.pos * 0.14) * 0.34
          causticPlane.position.x = modelPivot.position.x * 0.65
          causticPlane.scale.set(causticScale, causticScale, 1)
        } else {
          sharedUniforms.uDarkMix.value = isDarkRef.current ? 1.0 : 0.0
        }

        renderSceneWithBacksideTransmission()

        if (isVisible && !document.hidden && !reducedMotionQuery.matches) {
          rafId = window.requestAnimationFrame(renderFrame)
        }
      }

      const startLoop = () => {
        if (rafId !== null) return
        lastTimestamp = performance.now()
        if (reducedMotionQuery.matches) {
          renderStaticFrame()
          return
        }
        rafId = window.requestAnimationFrame(renderFrame)
      }

      const stopLoop = () => {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId)
          rafId = null
        }
      }

      const intersectionObserver = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting)
          if (isVisible && !document.hidden) {
            startLoop()
          } else {
            stopLoop()
          }
        },
        { threshold: 0.01 },
      )
      intersectionObserver.observe(container)

      const onVisibilityChange = () => {
        if (document.hidden) {
          stopLoop()
        } else if (isVisible) {
          startLoop()
        }
      }
      document.addEventListener('visibilitychange', onVisibilityChange)

      const onReducedMotionChange = () => {
        if (reducedMotionQuery.matches) {
          stopLoop()
          renderStaticFrame()
        } else if (isVisible && !document.hidden) {
          startLoop()
        }
      }
      reducedMotionQuery.addEventListener('change', onReducedMotionChange)

      const resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (!entry) return
        const width = Math.max(1, Math.round(entry.contentRect.width))
        const height = Math.max(1, Math.round(entry.contentRect.height))
        const currentDpr = Math.min(window.devicePixelRatio, 2)
        renderer.setPixelRatio(currentDpr)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        syncBackdropSize()
        renderer.setSize(width, height, false)

        const fboW = Math.max(2, Math.round(width * currentDpr * fboScale))
        const fboH = Math.max(2, Math.round(height * currentDpr * fboScale))
        sceneFbo.setSize(fboW, fboH)
        backsideFbo.setSize(fboW, fboH)

        renderSceneWithBacksideTransmission()
      })
      resizeObserver.observe(container)

      startLoop()

      // Full GPU resource cleanup on unmount
      cleanupScene = () => {
        stopLoop()
        renderOnceRef.current = null
        intersectionObserver.disconnect()
        resizeObserver.disconnect()
        document.removeEventListener('visibilitychange', onVisibilityChange)
        reducedMotionQuery.removeEventListener('change', onReducedMotionChange)

        themeRefsRef.current = null

        for (const geo of loadedGeometries) geo.dispose()
        for (const mat of loadedMaterials) mat.dispose()
        crystalGlassMaterial.dispose()
        pearlGeometry.dispose()
        pearlMaterial.dispose()
        pearlHaloGeometry.dispose()
        pearlHaloMaterial.dispose()
        backdropGeometry.dispose()
        backdropMaterial.dispose()
        causticGeometry.dispose()
        causticMaterial.dispose()
        sceneFbo.dispose()
        backsideFbo.dispose()
        lightEnv.cubeRT.dispose()
        lightEnv.pmremRT.dispose()
        darkEnv.cubeRT.dispose()
        darkEnv.pmremRT.dispose()
        pmremGenerator.dispose()
        renderer.dispose()

        if (renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement)
        }
      }
    })

    return () => {
      disposed = true
      cleanupScene?.()
    }
  }, [isDesktop])

  const handlePointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return
    isHoveredRef.current = true
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return
    isHoveredRef.current = true
    const rect = event.currentTarget.getBoundingClientRect()
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1
    pointerTargetRef.current.x = Math.max(-1, Math.min(1, nx))
    pointerTargetRef.current.y = Math.max(-1, Math.min(1, ny))
  }

  const handlePointerLeave = () => {
    isHoveredRef.current = false
    pointerTargetRef.current.x = 0
    pointerTargetRef.current.y = 0
  }

  const triggerElasticImpulse = () => {
    pearlSpringRef.current.vel = Math.min(pearlSpringRef.current.vel + 4.3, 5.8)
    waveRippleRef.current.vel = Math.min(waveRippleRef.current.vel + 3.2, 4.5)
    clickTriggerPendingRef.current = true
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      triggerElasticImpulse()
    }
  }

  const fallbackBackgroundStyle = isDark
    ? {
        backgroundImage: 'linear-gradient(135deg, #161021 0%, #241730 52%, #0F0C14 100%)',
      }
    : {
        backgroundImage: 'linear-gradient(135deg, #E9D5FF 0%, #FCE7F3 52%, #DBEAFE 100%)',
      }

  return (
    <div
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label="Interactive solid crystal wave and nacreous pearl playground. Move cursor to tilt or click to bounce."
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      onClick={triggerElasticImpulse}
      onKeyDown={handleKeyDown}
      style={fallbackBackgroundStyle}
      className={`relative isolate grid min-h-[290px] w-full cursor-pointer select-none items-end overflow-hidden rounded-[22px] border p-5 transition-[border-color,box-shadow] duration-500 sm:min-h-[360px] sm:p-7 lg:min-h-[390px] ${
        isDark
          ? 'border-[#7a5fb3]/35 shadow-[0_18px_48px_-22px_rgba(12,6,24,0.85),inset_0_1px_0_rgba(233,213,255,0.12)]'
          : 'border-[#dfd2f5] shadow-[0_18px_48px_-24px_rgba(122,90,192,0.28),inset_0_1px_0_rgba(255,255,255,0.8)]'
      }`}
    >
      {/* Desktop-only Three.js WebGL scene */}
      {isDesktop ? (
        <div ref={mountRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />
      ) : (
        <MobileSunsetPearlFallback isDark={isDark} />
      )}
    </div>
  )
}
