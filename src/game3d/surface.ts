/** Shader additions to the standard materials: worn ground, dappled leaf shade, wind and fur. */
import * as THREE from 'three';
import { bendShader } from './bend';

/** Seconds, shared by every material that moves in the wind. The engine advances it. */
export const windTime = { value: 0 };

export const NOISE_GLSL = /* glsl */ `
  float sHash(vec2 p) { vec3 q3 = fract(vec3(p.xyx) * 0.1031); q3 += dot(q3, q3.yzx + 33.33); return fract((q3.x + q3.y) * q3.z); }
  float sNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + vec2(1, 1)), f.x), f.y);
  }
`;

const WORLD_VARYING = (shader: { vertexShader: string }) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSurf;')
    .replace(
      '#include <project_vertex>',
      `#include <project_vertex>
       {
         vec4 sw = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           sw = instanceMatrix * sw;
         #endif
         vSurf = (modelMatrix * sw).xyz;
       }`
    );
};

/**
 * Large soft blotches so a tiled texture does not look tiled, a worn darker band along the
 * edges of the path (`half` = its half width, 0 = none), and moving shade from leaves above.
 */
type Lit = THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;

export function weathered<T extends Lit>(mat: T, o: { cx?: number; half?: number; edge?: number; shade?: number; blotch?: number }): T {
  const uniforms = {
    uWind: windTime,
    uCx: { value: o.cx ?? 0 },
    uHalf: { value: o.half ?? 0 },
    uEdge: { value: new THREE.Color(o.edge ?? 0) },
    uShade: { value: o.shade ?? 0 },
    uBlotch: { value: o.blotch ?? 0.35 },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    WORLD_VARYING(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSurf;
         uniform float uWind, uCx, uHalf, uShade, uBlotch;
         uniform vec3 uEdge;
         ${NOISE_GLSL}`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         {
           vec2 q = vSurf.xz;
           float n = sNoise(q * 0.45) * 0.6 + sNoise(q * 1.3 + 9.0) * 0.4;
           diffuseColor.rgb *= 1.0 + (n - 0.5) * 2.0 * uBlotch;
           if (uHalf > 0.0) {
             float inside = uHalf - abs(vSurf.x - uCx) + (sNoise(q * 1.7) - 0.5) * 0.9;
             float e = 1.0 - smoothstep(0.25, 1.35, inside);
             diffuseColor.rgb = mix(diffuseColor.rgb, uEdge * (0.75 + 0.5 * n), e * 0.8);
           }
           if (uShade > 0.0) {
             vec2 w = q + vec2(sin(uWind * 0.7 + q.y * 0.3), cos(uWind * 0.6 + q.x * 0.3)) * 0.18;
             float leaf = sNoise(w * 0.9) * 0.55 + sNoise(w * 2.6 + 4.0) * 0.45;
             diffuseColor.rgb *= mix(1.0, mix(0.5, 1.12, smoothstep(0.38, 0.56, leaf)), uShade);
           }
         }`
      );
    bendShader(shader);
  };
  mat.customProgramCacheKey = () => 'weathered';
  return mat;
}

/** Leaves and grass: the higher a point is on the plant, the more it sways. */
export function swaying<T extends Lit>(mat: T, amount: number): T {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = windTime;
    shader.uniforms.uSway = { value: amount };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWind, uSway;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         #ifdef USE_INSTANCING
           float ph = instanceMatrix[3].x * 0.9 + instanceMatrix[3].z * 0.6;
           transformed.x += (sin(uWind * 1.7 + ph) + 0.4 * sin(uWind * 4.1 + ph * 2.0)) * uSway * position.y;
           transformed.z += cos(uWind * 1.3 + ph) * uSway * 0.6 * position.y;
         #endif`
      );
    bendShader(shader);
  };
  mat.customProgramCacheKey = () => 'swaying';
  return mat;
}

const FUR_SHELLS = 6;

/** Covers a mesh with fur: copies of its surface, each a bit further out and with fewer hairs. */
export function addFur(mesh: THREE.Mesh, color: number, length: number, density: [number, number], light = 0xffc890): void {
  for (let i = 1; i <= FUR_SHELLS; i++) {
    const t = i / FUR_SHELLS;
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.55 + 0.75 * t), roughness: 0.95 });
    const uniforms = {
      uT: { value: t },
      uLen: { value: length },
      uDens: { value: new THREE.Vector2(...density) },
      uTip: { value: new THREE.Color(light) },
    };
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uT, uLen;\nvarying vec2 vFur;')
        .replace(
          '#include <begin_vertex>',
          // Hairs lean down a little towards their tips
          '#include <begin_vertex>\nvFur = uv;\ntransformed += normalize(normal) * uLen * uT + vec3(0.0, -uLen * 0.7 * uT * uT, 0.0);'
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uT;\nuniform vec2 uDens;\nuniform vec3 uTip;\nvarying vec2 vFur;\n${NOISE_GLSL}`)
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           {
             vec2 g = vFur * uDens;
             vec2 cell = floor(g);
             float len = sHash(cell);
             float r = length(fract(g) - 0.5);
             if (len < uT * 0.85 || r > 0.62 * (1.0 - uT * 0.75)) discard;
             diffuseColor.rgb = mix(diffuseColor.rgb, uTip * diffuseColor.rgb * 1.6, uT * uT * 0.5) * (0.8 + 0.4 * len);
           }`
        );
    };
    mat.customProgramCacheKey = () => 'fur';
    const shell = new THREE.Mesh(mesh.geometry, mat);
    shell.receiveShadow = false;
    mesh.add(shell);
  }
}
