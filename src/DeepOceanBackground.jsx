import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const MANTA_VERTEX_COMMON = /* glsl */ `
  uniform float uTime;
  uniform float uReduced;

  float flapOffset(float absU, float v, float t) {
    float motion = mix(1.0, 0.18, uReduced);
    float wave = sin(t * 1.75 - absU * 2.55 - v * 1.15);
    float wing = pow(absU, 1.38) * 0.92 * wave;
    float spine = sin(t * 1.75 - v * 2.8) * 0.08 * (1.0 - absU);
    float tailMask = smoothstep(0.58, 0.98, v);
    float tailWave = sin(t * 2.4 - v * 9.0) * 0.24 * tailMask;
    return (wing + spine + tailWave) * motion;
  }

  vec3 deformManta(vec3 pos, vec2 uv) {
    float absU = abs(uv.x);
    float v = uv.y;
    float yOff = flapOffset(absU, v, uTime);
    float tailMask = smoothstep(0.58, 0.98, v);
    float lateral = sin(uTime * 2.0 - v * 8.0) * 0.16 * tailMask * mix(1.0, 0.18, uReduced);
    vec3 p = pos;
    p.y += yOff;
    p.x += lateral;
    // Slight wingtip sweep back as wings peak
    p.z -= pow(absU, 1.6) * 0.14 * cos(uTime * 1.75 - absU * 2.2);
    return p;
  }
`;

const MANTA_SKIN_VS = /* glsl */ `
  attribute vec2 aMantaUv;
  varying vec2 vMantaUv;
  varying vec3 vWorldPos;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;

  ${MANTA_VERTEX_COMMON}

  void main() {
    vMantaUv = aMantaUv;
    vec3 p = deformManta(position, aMantaUv);
    // Finite-difference normal so Fresnel tracks the wing flap accurately
    float eps = 0.02;
    vec3 px = deformManta(position + vec3(eps, 0.0, 0.0), vec2(clamp(aMantaUv.x + 0.015, -1.0, 1.0), aMantaUv.y));
    vec3 pz = deformManta(position + vec3(0.0, 0.0, eps), vec2(aMantaUv.x, clamp(aMantaUv.y + 0.015, 0.0, 1.0)));
    vec3 n = normalize(cross(pz - p, px - p));
    if (dot(n, normal) < 0.0) n = -n;

    vec4 wp = modelMatrix * vec4(p, 1.0);
    vec4 mv = viewMatrix * wp;
    vWorldPos = wp.xyz;
    vViewNormal = normalize(normalMatrix * n);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const MANTA_SKIN_FS = /* glsl */ `
  uniform float uTime;
  uniform float uDark;
  uniform vec3 uAccent;
  uniform vec3 uIvory;
  uniform vec3 uDeep;

  varying vec2 vMantaUv;
  varying vec3 vWorldPos;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.45);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // Distance to glowing diamond/hex lattice lines
  float latticeMask(vec2 p) {
    vec2 q = vec2(p.x * 18.0, p.y * 16.0);
    vec2 a = abs(fract(vec2(q.x + q.y, q.x - q.y)) - 0.5);
    float d = min(a.x, a.y);
    return 1.0 - smoothstep(0.035, 0.11, d);
  }

  void main() {
    float absU = abs(vMantaUv.x);
    float v = vMantaUv.y;

    float n = vnoise(vec2(vMantaUv.x * 5.2, v * 6.5 - uTime * 0.42)) * 0.65
            + vnoise(vec2(vMantaUv.x * 11.0 + 3.1, v * 12.0 - uTime * 0.7)) * 0.35;

    // Dissolve sweeps from solid head/core toward trailing wing edges and tail
    float front = v * 0.78 + absU * 0.36 + 0.12 * sin(uTime * 0.55 + absU * 3.0);
    float threshold = 0.54 + 0.12 * sin(uTime * 0.45);
    float dissolveMetric = front + (n - 0.5) * 0.46;

    // Solid skin dissolves into lattice, then lattice fades out at trailing tips
    float skinMask = 1.0 - smoothstep(threshold - 0.1, threshold + 0.08, dissolveMetric);
    float latticeZone = smoothstep(threshold - 0.28, threshold - 0.02, dissolveMetric)
                      * (1.0 - smoothstep(threshold + 0.14, threshold + 0.38, dissolveMetric));
    float lattice = latticeMask(vec2(vMantaUv.x, v));

    if (skinMask < 0.02 && latticeZone * lattice < 0.03) discard;

    vec3 N = normalize(vViewNormal);
    vec3 V = normalize(vViewDir);
    float fresnel = pow(1.0 - abs(dot(N, V)), 2.2);

    // Subtle holographic rib lines & dorsal spine glow
    float ribs = smoothstep(0.86, 0.98, sin(v * 52.0 - absU * 14.0));
    float spine = exp(-pow(absU * 6.5, 2.0)) * (1.0 - smoothstep(0.55, 0.9, v));

    vec3 hi = mix(vec3(0.14, 0.07, 0.05), uIvory, uDark);
    vec3 coreColor = mix(uDeep, hi, 0.35 + 0.45 * fresnel + 0.3 * spine);
    vec3 rimColor = mix(uAccent, hi, 0.35 * fresnel);
    vec3 skinColor = mix(coreColor, rimColor, 0.52 * fresnel + 0.28 * ribs);

    // Burned-orange & ivory lattice edge where skin dissolves
    vec3 latticeColor = mix(uAccent * mix(1.05, 1.45, uDark), hi * mix(1.0, 1.35, uDark), lattice * 0.58 + (1.0 - absU) * 0.22);

    float skinAlpha = skinMask * (0.24 + 0.56 * fresnel + 0.2 * spine + 0.16 * ribs);
    float latAlpha = latticeZone * lattice * mix(0.85, 0.95, uDark);
    float edgeFlare = smoothstep(threshold - 0.08, threshold, dissolveMetric) * (1.0 - smoothstep(threshold, threshold + 0.12, dissolveMetric));

    vec3 finalColor = mix(skinColor, latticeColor, clamp(latticeZone * 0.9 + edgeFlare, 0.0, 1.0));
    float alpha = clamp(skinAlpha + latAlpha + edgeFlare * 0.45, 0.0, 0.95);
    alpha *= mix(0.72, 1.0, uDark);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const MANTA_LATTICE_VS = /* glsl */ `
  attribute vec2 aMantaUv;
  varying vec2 vMantaUv;
  ${MANTA_VERTEX_COMMON}
  void main() {
    vMantaUv = aMantaUv;
    vec3 p = deformManta(position, aMantaUv);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const MANTA_LATTICE_FS = /* glsl */ `
  uniform float uTime;
  uniform float uDark;
  uniform vec3 uAccent;
  uniform vec3 uIvory;
  varying vec2 vMantaUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.45);
    return fract(p.x * p.y);
  }

  void main() {
    float absU = abs(vMantaUv.x);
    float v = vMantaUv.y;
    float front = v * 0.78 + absU * 0.36;
    float threshold = 0.54 + 0.12 * sin(uTime * 0.45);
    float glowBand = smoothstep(threshold - 0.45, threshold - 0.02, front)
                   * (1.0 - smoothstep(threshold + 0.18, threshold + 0.46, front));
    float baseWire = 0.16 * (1.0 - smoothstep(0.65, 1.0, front));
    float shimmer = 0.75 + 0.25 * sin(uTime * 3.0 + absU * 10.0 - v * 12.0);
    float alpha = (baseWire + glowBand * 0.72) * shimmer * mix(0.75, 0.9, uDark);
    if (alpha < 0.02) discard;

    vec3 hi = mix(vec3(0.14, 0.07, 0.05), uIvory, uDark);
    vec3 col = mix(uAccent, hi, glowBand * 0.55);
    gl_FragColor = vec4(col, alpha);
  }
`;

const WATER_LIGHT_VS = /* glsl */ `
  uniform float uTime;
  uniform float uReduced;
  varying vec2 vUv;
  varying float vElev;

  void main() {
    vUv = uv;
    vec3 p = position;
    float t = uTime * mix(1.0, 0.2, uReduced);
    float w1 = sin(p.x * 0.45 + t * 0.7) * cos(p.y * 0.38 - t * 0.55);
    float w2 = sin((p.x + p.y) * 0.75 - t * 0.9) * 0.45;
    p.z += (w1 + w2) * 0.42;
    vElev = w1 + w2;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const WATER_LIGHT_FS = /* glsl */ `
  uniform float uTime;
  uniform float uDark;
  uniform vec3 uAccent;
  uniform vec3 uIvory;
  varying vec2 vUv;
  varying float vElev;

  void main() {
    // Caustic light ribbons across the deep water plane
    vec2 p = vUv * vec2(12.0, 10.0);
    float c1 = sin(p.x * 1.4 + uTime * 0.55 + sin(p.y * 1.2 - uTime * 0.4));
    float c2 = cos(p.y * 1.6 - uTime * 0.48 + cos(p.x * 1.1 + uTime * 0.35));
    float caustic = pow(1.0 - abs(c1 + c2) * 0.5, 5.0);

    // Subtle holographic grid lines drawn in light
    vec2 g = abs(fract(vUv * vec2(26.0, 22.0)) - 0.5);
    float grid = 1.0 - smoothstep(0.015, 0.055, min(g.x, g.y));

    float edgeFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x)
                   * smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);

    float light = (caustic * 0.55 + grid * 0.28 + max(vElev, 0.0) * 0.14) * edgeFade;
    vec3 hi = mix(vec3(0.22, 0.1, 0.06), uIvory, uDark);
    vec3 col = mix(uAccent, hi, clamp(caustic * 0.75 + 0.25, 0.0, 1.0));
    float alpha = light * mix(0.24, 0.44, uDark);
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const GODRAY_FS = /* glsl */ `
  uniform float uTime;
  uniform float uDark;
  uniform vec3 uAccent;
  uniform vec3 uIvory;
  varying vec2 vUv;

  void main() {
    float beam = sin(vUv.x * 18.0 + uTime * 0.32) * 0.5 + 0.5;
    float beam2 = sin(vUv.x * 31.0 - uTime * 0.45 + 1.4) * 0.5 + 0.5;
    float shaft = pow(beam * 0.65 + beam2 * 0.35, 2.4);
    float vFade = smoothstep(0.0, 0.68, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
    float hFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float alpha = shaft * vFade * hFade * mix(0.14, 0.2, uDark);
    vec3 hi = mix(vec3(0.22, 0.1, 0.06), uIvory, uDark);
    vec3 col = mix(uAccent, hi, 0.62 * beam + 0.2);
    gl_FragColor = vec4(col, alpha);
  }
`;

const GODRAY_VS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PARTICLE_VS = /* glsl */ `
  attribute float aSize;
  attribute float aLife;
  attribute float aSeed;
  uniform float uPixelRatio;
  varying float vLife;
  varying float vSeed;

  void main() {
    vLife = aLife;
    vSeed = aSeed;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(-mv.z, 1.0)), 1.5, 26.0);
    gl_Position = projectionMatrix * mv;
  }
`;

const PARTICLE_FS = /* glsl */ `
  uniform float uDark;
  uniform vec3 uAccent;
  uniform vec3 uIvory;
  varying float vLife;
  varying float vSeed;

  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = length(d);
    if (r > 0.5) discard;
    float halo = pow(1.0 - r * 2.0, 1.9);
    vec3 hi = mix(vec3(0.18, 0.08, 0.05), uIvory, uDark);
    vec3 col = mix(uAccent, hi, clamp(vLife * 0.65 + vSeed * 0.35, 0.0, 1.0));
    float alpha = halo * vLife * mix(0.55, 0.88, uDark);
    gl_FragColor = vec4(col, alpha);
  }
`;

function smoothstepJS(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates a procedural manta ray surface geometry and a sparse lattice wireframe
 * directly in code. `u` spans wingtip-to-wingtip (-1..1), `v` spans snout-to-tail (0..1).
 */
function createMantaGeometries() {
  const NU = 64;
  const NV = 48;
  const count = (NU + 1) * (NV + 1);
  const positions = new Float32Array(count * 3);
  const mantaUvs = new Float32Array(count * 2);

  // Store rest-state coordinates for wingtip/trailing-edge particle emitters
  const wingEmitters = [];

  let ptr = 0;
  let uvPtr = 0;
  for (let j = 0; j <= NV; j++) {
    const v = j / NV;
    for (let i = 0; i <= NU; i++) {
      const u = (i / NU) * 2 - 1;
      const a = Math.abs(u);

      // Wingspan narrows to torso and long whip tail after v > 0.6
      const wingT = 1 - smoothstepJS(0.55, 0.72, v);
      const tailT = smoothstepJS(0.58, 1.0, v);
      const span = 2.65 * Math.sin(Math.pow(smoothstepJS(0.02, 0.56, v), 0.78) * Math.PI * 0.92) * wingT + 0.045 * (1 - tailT * 0.88);

      // Leading edge sweeps back toward wingtips; trailing edge curves cleanly into torso
      const x = u * span;
      const leadingSweep = Math.pow(a, 1.45) * 0.95 * wingT;
      // Cephalic lobes (two forward horns near the mouth)
      const lobe = Math.exp(-Math.pow((a - 0.14) / 0.055, 2)) * (1 - smoothstepJS(0.02, 0.18, v)) * 0.24;
      const z = (v - 0.34) * 3.1 + leadingSweep - lobe;

      // Dorsal ridge thickness & wing contour
      const bodyProfile = Math.exp(-Math.pow(a / 0.22, 2)) * Math.sin(smoothstepJS(0.0, 0.68, v) * Math.PI);
      const y = bodyProfile * 0.28 + Math.exp(-Math.pow((a - 0.38) / 0.24, 2)) * wingT * 0.04;

      positions[ptr++] = x;
      positions[ptr++] = y;
      positions[ptr++] = z;
      mantaUvs[uvPtr++] = u;
      mantaUvs[uvPtr++] = v;

      // Collect points along the dissolving trailing wing edges & tail as wake emitters
      if ((v > 0.42 && v < 0.72 && a > 0.32) || (v >= 0.72 && i === NU / 2)) {
        wingEmitters.push({ x, y, z, u, v });
      }
    }
  }

  const indices = [];
  const lineIndices = [];
  const stride = NU + 1;
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);

      // Lattice wireframe ribs (skip ultra-dense lines for crisp readability)
      if (i % 2 === 0) lineIndices.push(a, c);
      if (j % 2 === 0) lineIndices.push(a, b);
      if ((i + j) % 2 === 0) lineIndices.push(a, d);
    }
  }

  const surface = new THREE.BufferGeometry();
  surface.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  surface.setAttribute('aMantaUv', new THREE.BufferAttribute(mantaUvs, 2));
  surface.setIndex(indices);
  surface.computeVertexNormals();

  const lattice = new THREE.BufferGeometry();
  lattice.setAttribute('position', surface.getAttribute('position'));
  lattice.setAttribute('aMantaUv', surface.getAttribute('aMantaUv'));
  lattice.setIndex(lineIndices);

  return { surface, lattice, wingEmitters };
}

function evalFlapY(absU, v, t, reduced) {
  const motion = reduced ? 0.18 : 1.0;
  const wave = Math.sin(t * 1.75 - absU * 2.55 - v * 1.15);
  const wing = Math.pow(absU, 1.38) * 0.92 * wave;
  const spine = Math.sin(t * 1.75 - v * 2.8) * 0.08 * (1 - absU);
  const tailMask = smoothstepJS(0.58, 0.98, v);
  const tailWave = Math.sin(t * 2.4 - v * 9.0) * 0.24 * tailMask;
  return (wing + spine + tailWave) * motion;
}

const JELLY_BELL_COMMON = /* glsl */ `
  uniform float uTime;
  uniform float uReduced;

  vec3 deformJellyBell(vec3 pos, vec2 uv) {
    float v = uv.y;
    float motion = mix(1.0, 0.18, uReduced);
    float pulse = sin(uTime * 1.95 - v * 2.6);
    float margin = smoothstep(0.18, 1.0, v);
    float radialScale = 1.0 + 0.19 * pulse * margin * motion;
    float lift = -0.09 * cos(uTime * 1.95 - v * 1.4) * margin * motion;
    vec3 p = pos;
    p.x *= radialScale;
    p.z *= radialScale;
    p.y += lift;
    return p;
  }
`;

const JELLY_SKIN_VS = /* glsl */ `
  attribute vec2 aJellyUv;
  varying vec2 vJellyUv;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;

  ${JELLY_BELL_COMMON}

  void main() {
    vJellyUv = aJellyUv;
    vec3 p = deformJellyBell(position, aJellyUv);
    vec3 radial = normalize(vec3(p.x, 0.28 + (1.0 - aJellyUv.y) * 0.65, p.z) + vec3(1e-4));
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vec4 mv = viewMatrix * wp;
    vViewNormal = normalize(normalMatrix * radial);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const JELLY_SKIN_FS = /* glsl */ `
  uniform float uTime;
  uniform float uDark;
  uniform vec3 uAccent;
  uniform vec3 uIvory;
  uniform vec3 uDeep;

  varying vec2 vJellyUv;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.45);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float jellyLattice(vec2 uv) {
    vec2 q = vec2(uv.x * 20.0, uv.y * 12.0);
    vec2 a = abs(fract(vec2(q.x + q.y, q.x - q.y)) - 0.5);
    return 1.0 - smoothstep(0.04, 0.12, min(a.x, a.y));
  }

  void main() {
    float theta = vJellyUv.x * 6.2831853;
    float v = vJellyUv.y;
    float n = vnoise(vec2(vJellyUv.x * 8.0, v * 5.0 - uTime * 0.45)) * 0.65
            + vnoise(vec2(vJellyUv.x * 16.0 + 2.7, v * 10.0 - uTime * 0.75)) * 0.35;

    float threshold = 0.58 + 0.12 * sin(uTime * 0.6 + 1.2);
    float metric = v * 0.92 + (n - 0.5) * 0.45;
    float skinMask = 1.0 - smoothstep(threshold - 0.12, threshold + 0.1, metric);
    float latticeZone = smoothstep(threshold - 0.3, threshold - 0.02, metric)
                      * (1.0 - smoothstep(threshold + 0.16, threshold + 0.42, metric));
    float lattice = jellyLattice(vJellyUv);

    if (skinMask < 0.02 && latticeZone * lattice < 0.03) discard;

    vec3 N = normalize(vViewNormal);
    vec3 V = normalize(vViewDir);
    float fresnel = pow(1.0 - abs(dot(N, V)), 1.9);

    float canals = smoothstep(0.84, 0.98, cos(theta * 8.0));
    float crown = exp(-pow(v * 3.2, 2.0));

    vec3 hi = mix(vec3(0.14, 0.07, 0.05), uIvory, uDark);
    vec3 coreColor = mix(uDeep, hi, 0.38 + 0.45 * fresnel + 0.32 * crown);
    vec3 rimColor = mix(uAccent, hi, 0.4 * fresnel);
    vec3 skinColor = mix(coreColor, rimColor, 0.55 * fresnel + 0.35 * canals);
    vec3 latticeColor = mix(uAccent * mix(1.05, 1.45, uDark), hi * mix(1.0, 1.35, uDark), lattice * 0.62);

    float skinAlpha = skinMask * (0.22 + 0.58 * fresnel + 0.25 * canals + 0.18 * crown);
    float latAlpha = latticeZone * lattice * mix(0.85, 0.96, uDark);
    float edgeFlare = smoothstep(threshold - 0.08, threshold, metric) * (1.0 - smoothstep(threshold, threshold + 0.12, metric));

    vec3 finalColor = mix(skinColor, latticeColor, clamp(latticeZone * 0.9 + edgeFlare, 0.0, 1.0));
    float alpha = clamp(skinAlpha + latAlpha + edgeFlare * 0.42, 0.0, 0.95) * mix(0.74, 1.0, uDark);
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const JELLY_LATTICE_VS = /* glsl */ `
  attribute vec2 aJellyUv;
  varying vec2 vJellyUv;
  ${JELLY_BELL_COMMON}
  void main() {
    vJellyUv = aJellyUv;
    vec3 p = deformJellyBell(position, aJellyUv);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const JELLY_LATTICE_FS = /* glsl */ `
  uniform float uTime;
  uniform float uDark;
  uniform vec3 uAccent;
  uniform vec3 uIvory;
  varying vec2 vJellyUv;

  void main() {
    float v = vJellyUv.y;
    float threshold = 0.58 + 0.12 * sin(uTime * 0.6 + 1.2);
    float glowBand = smoothstep(threshold - 0.48, threshold - 0.04, v)
                   * (1.0 - smoothstep(threshold + 0.2, threshold + 0.48, v));
    float baseWire = 0.18 * (1.0 - smoothstep(0.75, 1.0, v));
    float shimmer = 0.72 + 0.28 * sin(uTime * 2.8 + vJellyUv.x * 12.0 - v * 10.0);
    float alpha = (baseWire + glowBand * 0.74) * shimmer * mix(0.75, 0.92, uDark);
    if (alpha < 0.02) discard;

    vec3 hi = mix(vec3(0.14, 0.07, 0.05), uIvory, uDark);
    vec3 col = mix(uAccent, hi, glowBand * 0.58);
    gl_FragColor = vec4(col, alpha);
  }
`;

const JELLY_TENTACLE_VS = /* glsl */ `
  attribute vec3 aTentData; // t (0..1), seed, radialPulse
  uniform float uTime;
  uniform float uReduced;
  varying float vT;
  varying float vSeed;

  void main() {
    float t = aTentData.x;
    float seed = aTentData.y;
    float rimScale = aTentData.z;
    vT = t;
    vSeed = seed;

    float motion = mix(1.0, 0.2, uReduced);
    float pulse = sin(uTime * 1.95 - 2.6);
    float rootExpand = 1.0 + 0.19 * pulse * rimScale * motion;

    vec3 p = position;
    p.x *= mix(rootExpand, 1.0, smoothstep(0.0, 0.35, t));
    p.z *= mix(rootExpand, 1.0, smoothstep(0.0, 0.35, t));

    float sway = pow(t, 1.35) * 0.42 * motion;
    p.x += sin(uTime * 2.1 - t * 5.2 + seed * 6.283) * sway;
    p.z += cos(uTime * 1.75 - t * 4.6 + seed * 4.1) * sway * 0.85;
    p.y += -0.09 * cos(uTime * 1.95 - 1.4) * rimScale * (1.0 - t * 0.4) * motion;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const JELLY_TENTACLE_FS = /* glsl */ `
  uniform float uTime;
  uniform float uDark;
  uniform vec3 uAccent;
  uniform vec3 uIvory;
  varying float vT;
  varying float vSeed;

  void main() {
    float fade = (1.0 - smoothstep(0.35, 1.0, vT));
    float pulse = 0.65 + 0.35 * sin(uTime * 3.2 - vT * 9.0 + vSeed * 6.28);
    float alpha = fade * pulse * mix(0.65, 0.88, uDark);
    if (alpha < 0.02) discard;

    vec3 hi = mix(vec3(0.14, 0.07, 0.05), uIvory, uDark);
    vec3 col = mix(uAccent, hi, (1.0 - vT) * 0.55);
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Generates a procedural holographic jellyfish: scalloped bell + lattice ribs +
 * 4 oral arms + 16 margin tentacles + trailing rim emitters for particles.
 */
function createJellyGeometries() {
  const NT = 44;
  const NV = 24;
  const count = (NT + 1) * (NV + 1);
  const positions = new Float32Array(count * 3);
  const jellyUvs = new Float32Array(count * 2);
  const jellyEmitters = [];

  let ptr = 0;
  let uvPtr = 0;
  for (let j = 0; j <= NV; j++) {
    const v = j / NV;
    for (let i = 0; i <= NT; i++) {
      const u = i / NT;
      const theta = u * Math.PI * 2;
      const scallop = 1 + 0.045 * Math.cos(theta * 8) * smoothstepJS(0.55, 1.0, v);
      const r = Math.pow(Math.sin(v * Math.PI * 0.58), 0.85) * 0.86 * scallop;
      const y = Math.cos(v * Math.PI * 0.64) * 0.66 - 0.14;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      positions[ptr++] = x;
      positions[ptr++] = y;
      positions[ptr++] = z;
      jellyUvs[uvPtr++] = u;
      jellyUvs[uvPtr++] = v;

      if (j === NV && i % 2 === 0 && i < NT) {
        jellyEmitters.push({ x, y, z, v });
      }
    }
  }

  const indices = [];
  const lineIndices = [];
  const stride = NT + 1;
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NT; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
      if (i % 2 === 0) lineIndices.push(a, c);
      if (j % 2 === 0) lineIndices.push(a, b);
      if ((i + j) % 2 === 0) lineIndices.push(a, d);
    }
  }

  const bellSurface = new THREE.BufferGeometry();
  bellSurface.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  bellSurface.setAttribute('aJellyUv', new THREE.BufferAttribute(jellyUvs, 2));
  bellSurface.setIndex(indices);

  const bellLattice = new THREE.BufferGeometry();
  bellLattice.setAttribute('position', bellSurface.getAttribute('position'));
  bellLattice.setAttribute('aJellyUv', bellSurface.getAttribute('aJellyUv'));
  bellLattice.setIndex(lineIndices);

  // Oral arms + outer tentacles as segmented LineSegments
  const tentPos = [];
  const tentData = [];
  const tentIndices = [];
  const addStrand = (baseRadius, baseY, length, angle, segs, seed, rimScale, spiralAmp) => {
    const startIdx = tentPos.length / 3;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const a = angle + spiralAmp * Math.sin(t * 6.0 + seed * 6.28) * t;
      const r = baseRadius * (1 - 0.18 * t) + spiralAmp * 0.12 * Math.sin(t * 8.0) * t;
      tentPos.push(Math.cos(a) * r, baseY - t * length, Math.sin(a) * r);
      tentData.push(t, seed, rimScale);
      if (s < segs) tentIndices.push(startIdx + s, startIdx + s + 1);
    }
    jellyEmitters.push({
      x: Math.cos(angle) * baseRadius * 0.86,
      y: baseY - length * 0.72,
      z: Math.sin(angle) * baseRadius * 0.86,
      v: 1,
    });
  };

  const rimR = Math.pow(Math.sin(Math.PI * 0.58), 0.85) * 0.84;
  const rimY = Math.cos(Math.PI * 0.64) * 0.66 - 0.14;
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    addStrand(rimR, rimY, 1.55 + (i % 3) * 0.32, angle, 18, i / 16, 1.0, 0.08);
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + 0.4;
    addStrand(0.18, rimY + 0.08, 1.95, angle, 22, 0.25 * i + 0.1, 0.35, 0.26);
  }

  const tentacles = new THREE.BufferGeometry();
  tentacles.setAttribute('position', new THREE.Float32BufferAttribute(tentPos, 3));
  tentacles.setAttribute('aTentData', new THREE.Float32BufferAttribute(tentData, 3));
  tentacles.setIndex(tentIndices);

  return { bellSurface, bellLattice, tentacles, jellyEmitters };
}

export default function DeepOceanBackground({ dark = true, reduced = false }) {
  const hostRef = useRef(null);
  const stateRef = useRef({ dark, reduced });
  stateRef.current = { dark, reduced };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      return undefined;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 80);
    camera.position.set(0, 1.4, 9.5);
    camera.lookAt(0, 0, 0);

    const accent = new THREE.Color('#D5360C');
    const ivory = new THREE.Color('#E6D5BD');
    const deep = new THREE.Color('#101010');

    // 1. Water drawn in light: upper & lower caustic light planes + volumetric rays
    const waterGeo = new THREE.PlaneGeometry(26, 20, 48, 36);
    const waterUniforms = {
      uTime: { value: 0 },
      uReduced: { value: reduced ? 1 : 0 },
      uDark: { value: dark ? 1 : 0 },
      uAccent: { value: accent },
      uIvory: { value: ivory },
    };
    const waterMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      vertexShader: WATER_LIGHT_VS,
      fragmentShader: WATER_LIGHT_FS,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    const upperWater = new THREE.Mesh(waterGeo, waterMat);
    upperWater.rotation.x = -Math.PI * 0.44;
    upperWater.position.set(0, 3.8, -2.5);
    scene.add(upperWater);

    const lowerWater = new THREE.Mesh(waterGeo, waterMat);
    lowerWater.rotation.x = -Math.PI * 0.48;
    lowerWater.position.set(0, -4.4, -3.5);
    scene.add(lowerWater);

    // Volumetric light shafts
    const rayGeo = new THREE.PlaneGeometry(20, 11, 1, 1);
    const rayUniforms = {
      uTime: { value: 0 },
      uDark: { value: dark ? 1 : 0 },
      uAccent: { value: accent },
      uIvory: { value: ivory },
    };
    const rayMat = new THREE.ShaderMaterial({
      uniforms: rayUniforms,
      vertexShader: GODRAY_VS,
      fragmentShader: GODRAY_FS,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const godRays = new THREE.Mesh(rayGeo, rayMat);
    godRays.position.set(0, 1.1, -4.5);
    godRays.rotation.z = -0.18;
    scene.add(godRays);

    // 2. Procedural Holographic Manta Ray (skin + glowing lattice)
    const { surface, lattice, wingEmitters } = createMantaGeometries();
    const mantaUniforms = {
      uTime: { value: 0 },
      uReduced: { value: reduced ? 1 : 0 },
      uDark: { value: dark ? 1 : 0 },
      uAccent: { value: accent },
      uIvory: { value: ivory },
      uDeep: { value: deep },
    };

    const skinMat = new THREE.ShaderMaterial({
      uniforms: mantaUniforms,
      vertexShader: MANTA_SKIN_VS,
      fragmentShader: MANTA_SKIN_FS,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    const latticeMat = new THREE.ShaderMaterial({
      uniforms: mantaUniforms,
      vertexShader: MANTA_LATTICE_VS,
      fragmentShader: MANTA_LATTICE_FS,
      transparent: true,
      depthWrite: false,
      blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    const mantaGroup = new THREE.Group();
    const skinMesh = new THREE.Mesh(surface, skinMat);
    const latticeMesh = new THREE.LineSegments(lattice, latticeMat);
    latticeMesh.scale.setScalar(1.003);
    mantaGroup.add(skinMesh);
    mantaGroup.add(latticeMesh);
    scene.add(mantaGroup);

    // 2b. Procedural Holographic Jellyfish (dissolving bell + lattice + tentacles)
    const { bellSurface, bellLattice, tentacles, jellyEmitters } = createJellyGeometries();
    const jellySkinMat = new THREE.ShaderMaterial({
      uniforms: mantaUniforms,
      vertexShader: JELLY_SKIN_VS,
      fragmentShader: JELLY_SKIN_FS,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const jellyLatticeMat = new THREE.ShaderMaterial({
      uniforms: mantaUniforms,
      vertexShader: JELLY_LATTICE_VS,
      fragmentShader: JELLY_LATTICE_FS,
      transparent: true,
      depthWrite: false,
      blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const jellyTentMat = new THREE.ShaderMaterial({
      uniforms: mantaUniforms,
      vertexShader: JELLY_TENTACLE_VS,
      fragmentShader: JELLY_TENTACLE_FS,
      transparent: true,
      depthWrite: false,
      blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    const jellyGroup = new THREE.Group();
    const jellySkinMesh = new THREE.Mesh(bellSurface, jellySkinMat);
    const jellyLatticeMesh = new THREE.LineSegments(bellLattice, jellyLatticeMat);
    jellyLatticeMesh.scale.setScalar(1.004);
    const jellyTentMesh = new THREE.LineSegments(tentacles, jellyTentMat);
    jellyGroup.add(jellySkinMesh);
    jellyGroup.add(jellyLatticeMesh);
    jellyGroup.add(jellyTentMesh);
    jellyGroup.scale.setScalar(0.88);
    scene.add(jellyGroup);

    // 3. Wake particles shed from the dissolving manta wings, tail & jellyfish
    const WAKE_COUNT = 1080;
    const wakePos = new Float32Array(WAKE_COUNT * 3);
    const wakeVel = new Float32Array(WAKE_COUNT * 3);
    const wakeLife = new Float32Array(WAKE_COUNT);
    const wakeSize = new Float32Array(WAKE_COUNT);
    const wakeSeed = new Float32Array(WAKE_COUNT);
    for (let i = 0; i < WAKE_COUNT; i++) {
      wakeLife[i] = Math.random();
      wakeSize[i] = 1.1 + Math.random() * 2.4;
      wakeSeed[i] = Math.random();
      wakePos[i * 3] = (Math.random() - 0.5) * 8;
      wakePos[i * 3 + 1] = (Math.random() - 0.5) * 4;
      wakePos[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }

    const wakeGeo = new THREE.BufferGeometry();
    const wakePosAttr = new THREE.BufferAttribute(wakePos, 3);
    const wakeLifeAttr = new THREE.BufferAttribute(wakeLife, 1);
    wakeGeo.setAttribute('position', wakePosAttr);
    wakeGeo.setAttribute('aLife', wakeLifeAttr);
    wakeGeo.setAttribute('aSize', new THREE.BufferAttribute(wakeSize, 1));
    wakeGeo.setAttribute('aSeed', new THREE.BufferAttribute(wakeSeed, 1));

    const particleUniforms = {
      uPixelRatio: { value: dpr },
      uDark: { value: dark ? 1 : 0 },
      uAccent: { value: accent },
      uIvory: { value: ivory },
    };
    const wakeMat = new THREE.ShaderMaterial({
      uniforms: particleUniforms,
      vertexShader: PARTICLE_VS,
      fragmentShader: PARTICLE_FS,
      transparent: true,
      depthWrite: false,
      blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const wakePoints = new THREE.Points(wakeGeo, wakeMat);
    scene.add(wakePoints);

    // 4. Deep ocean bioluminescent plankton motes
    const MOTE_COUNT = 320;
    const motePos = new Float32Array(MOTE_COUNT * 3);
    const moteLife = new Float32Array(MOTE_COUNT);
    const moteSize = new Float32Array(MOTE_COUNT);
    const moteSeed = new Float32Array(MOTE_COUNT);
    for (let i = 0; i < MOTE_COUNT; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 20;
      motePos[i * 3 + 1] = (Math.random() - 0.5) * 11;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
      moteLife[i] = 0.25 + Math.random() * 0.55;
      moteSize[i] = 0.9 + Math.random() * 1.9;
      moteSeed[i] = Math.random();
    }
    const moteGeo = new THREE.BufferGeometry();
    const motePosAttr = new THREE.BufferAttribute(motePos, 3);
    moteGeo.setAttribute('position', motePosAttr);
    moteGeo.setAttribute('aLife', new THREE.BufferAttribute(moteLife, 1));
    moteGeo.setAttribute('aSize', new THREE.BufferAttribute(moteSize, 1));
    moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeed, 1));
    const motePoints = new THREE.Points(moteGeo, wakeMat);
    scene.add(motePoints);

    // Resize, visibility & input tracking
    const resize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e) => {
      pointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let pageVisible = !document.hidden;
    const onVis = () => {
      pageVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVis);

    const localVec = new THREE.Vector3();
    let emitCursor = 0;
    let prevTime = performance.now();
    let elapsed = 0;
    let rafId = 0;
    let lost = false;

    const onContextLost = (e) => {
      e.preventDefault();
      lost = true;
      cancelAnimationFrame(rafId);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      if (lost || !pageVisible) {
        prevTime = now;
        return;
      }

      const rawDt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const { dark: isDark, reduced: isReduced } = stateRef.current;
      elapsed += isReduced ? rawDt * 0.15 : rawDt;

      // Sync theme & reduced-motion uniforms
      const darkFloat = isDark ? 1 : 0;
      const blendMode = isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
      if (skinMat.blending !== blendMode) {
        skinMat.blending = blendMode;
        latticeMat.blending = blendMode;
        jellySkinMat.blending = blendMode;
        jellyLatticeMat.blending = blendMode;
        jellyTentMat.blending = blendMode;
        waterMat.blending = blendMode;
        rayMat.blending = blendMode;
        wakeMat.blending = blendMode;
      }
      mantaUniforms.uTime.value = elapsed;
      mantaUniforms.uReduced.value = isReduced ? 1 : 0;
      mantaUniforms.uDark.value = darkFloat;
      waterUniforms.uTime.value = elapsed;
      waterUniforms.uReduced.value = isReduced ? 1 : 0;
      waterUniforms.uDark.value = darkFloat;
      rayUniforms.uTime.value = elapsed;
      rayUniforms.uDark.value = darkFloat;
      particleUniforms.uDark.value = darkFloat;

      // Scroll-aware deep-ocean glide path (figure-8 banking)
      const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollRatio = Math.min(1, Math.max(0, window.scrollY / docMax));

      const glideX = Math.sin(elapsed * 0.34) * 2.5 + pointerX * 0.55;
      const glideY = Math.sin(elapsed * 0.68) * 0.55 - 0.15 - (scrollRatio - 0.5) * 1.15 - pointerY * 0.35;
      const glideZ = Math.cos(elapsed * 0.34) * 1.25 - 0.8;

      const velX = Math.cos(elapsed * 0.34) * 2.5 * 0.34;
      const velZ = -Math.sin(elapsed * 0.34) * 1.25 * 0.34;
      const heading = Math.atan2(velX, velZ);

      mantaGroup.position.set(glideX, glideY, glideZ);
      mantaGroup.rotation.y = heading + Math.PI;
      mantaGroup.rotation.z = -velX * 0.28;
      mantaGroup.rotation.x = Math.cos(elapsed * 0.68) * 0.12 + 0.14;
      mantaGroup.updateMatrixWorld(true);

      // Complementary pulsing glide for the holographic jellyfish
      const jMotion = isReduced ? 0.18 : 1.0;
      const jPulseStep = Math.sin(elapsed * 1.95) * 0.16 * jMotion;
      const jellyX = -Math.sin(elapsed * 0.28 + 1.1) * 2.85 - pointerX * 0.42;
      const jellyY = Math.cos(elapsed * 0.46) * 0.68 + 0.55 + jPulseStep - (scrollRatio - 0.5) * 0.9 - pointerY * 0.25;
      const jellyZ = Math.sin(elapsed * 0.22 + 2.4) * 1.15 - 1.5;
      const jVelX = -Math.cos(elapsed * 0.28 + 1.1) * 2.85 * 0.28;
      jellyGroup.position.set(jellyX, jellyY, jellyZ);
      jellyGroup.rotation.z = -jVelX * 0.34;
      jellyGroup.rotation.x = Math.sin(elapsed * 0.46) * 0.18 - 0.12;
      jellyGroup.rotation.y = elapsed * 0.18;
      jellyGroup.updateMatrixWorld(true);

      // Subtle camera drift with scroll & mouse
      camera.position.x += (pointerX * 0.45 - camera.position.x) * 0.04;
      camera.position.y += (1.3 - scrollRatio * 0.9 - pointerY * 0.35 - camera.position.y) * 0.04;
      camera.lookAt(0, -scrollRatio * 0.4, -0.5);

      // Emit & advance wake particles from the dissolving manta & jellyfish edges
      const emitCount = isReduced ? 1 : 5;
      if (wingEmitters.length > 0) {
        for (let k = 0; k < emitCount; k++) {
          const idx = emitCursor % WAKE_COUNT;
          emitCursor++;
          const em = wingEmitters[(Math.random() * wingEmitters.length) | 0];
          const fy = evalFlapY(Math.abs(em.u), em.v, elapsed, isReduced);
          localVec.set(em.x, em.y + fy, em.z).applyMatrix4(mantaGroup.matrixWorld);
          const o = idx * 3;
          wakePos[o] = localVec.x + (Math.random() - 0.5) * 0.08;
          wakePos[o + 1] = localVec.y + (Math.random() - 0.5) * 0.08;
          wakePos[o + 2] = localVec.z + (Math.random() - 0.5) * 0.08;
          wakeVel[o] = (Math.random() - 0.5) * 0.35 - velX * 0.25;
          wakeVel[o + 1] = 0.08 + Math.random() * 0.24;
          wakeVel[o + 2] = (Math.random() - 0.5) * 0.35 - velZ * 0.25;
          wakeLife[idx] = 1.0;
        }
      }
      if (jellyEmitters.length > 0) {
        const jEmit = isReduced ? 1 : 3;
        for (let k = 0; k < jEmit; k++) {
          const idx = emitCursor % WAKE_COUNT;
          emitCursor++;
          const em = jellyEmitters[(Math.random() * jellyEmitters.length) | 0];
          localVec.set(em.x, em.y, em.z).applyMatrix4(jellyGroup.matrixWorld);
          const o = idx * 3;
          wakePos[o] = localVec.x + (Math.random() - 0.5) * 0.06;
          wakePos[o + 1] = localVec.y + (Math.random() - 0.5) * 0.06;
          wakePos[o + 2] = localVec.z + (Math.random() - 0.5) * 0.06;
          wakeVel[o] = (Math.random() - 0.5) * 0.22 - jVelX * 0.18;
          wakeVel[o + 1] = -0.18 - Math.random() * 0.22;
          wakeVel[o + 2] = (Math.random() - 0.5) * 0.22;
          wakeLife[idx] = 0.95;
        }
      }

      const step = isReduced ? rawDt * 0.2 : rawDt;
      for (let i = 0; i < WAKE_COUNT; i++) {
        if (wakeLife[i] <= 0) continue;
        wakeLife[i] = Math.max(0, wakeLife[i] - step * 0.42);
        const o = i * 3;
        wakePos[o] += wakeVel[o] * step + Math.sin(elapsed * 1.4 + i) * 0.0025;
        wakePos[o + 1] += wakeVel[o + 1] * step;
        wakePos[o + 2] += wakeVel[o + 2] * step;
      }
      wakePosAttr.needsUpdate = true;
      wakeLifeAttr.needsUpdate = true;

      // Drift ambient deep-ocean plankton motes
      for (let i = 0; i < MOTE_COUNT; i++) {
        const o = i * 3;
        motePos[o + 1] += step * (0.14 + 0.1 * moteSeed[i]);
        motePos[o] += Math.sin(elapsed * 0.5 + i * 0.3) * 0.002;
        if (motePos[o + 1] > 5.8) motePos[o + 1] = -5.8;
      }
      motePosAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVis);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      surface.dispose();
      lattice.dispose();
      bellSurface.dispose();
      bellLattice.dispose();
      tentacles.dispose();
      waterGeo.dispose();
      rayGeo.dispose();
      wakeGeo.dispose();
      moteGeo.dispose();
      skinMat.dispose();
      latticeMat.dispose();
      jellySkinMat.dispose();
      jellyLatticeMat.dispose();
      jellyTentMat.dispose();
      waterMat.dispose();
      rayMat.dispose();
      wakeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className="deep-ocean-bg"
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}
    />
  );
}
