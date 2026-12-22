/** Sky, liquid pit floors, drifting particles, puffs and the blob shadow of the 3D worlds. */
import * as THREE from 'three';
import { BEND_GLSL, bendLine, bendUniform } from './bend';
import type { Theme3D, ThemeId } from './themes3d';

const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q3 = fract(vec3(p.xyx) * 0.1031); q3 += dot(q3, q3.yzx + 33.33); return fract((q3.x + q3.y) * q3.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
`;

interface SkyLook {
  clouds: number;
  stars: number;
  /** Colour and height of the far hills; height 0 leaves them out. */
  ridge: number;
  ridgeHeight: number;
  /** Jagged peaks (1) or round hills (0). */
  jagged: number;
  sun: number;
}

const SKIES: Record<ThemeId, SkyLook> = {
  jungle: { clouds: 0.8, stars: 0, ridge: 0x2f7a52, ridgeHeight: 0.13, jagged: 0.15, sun: 1 },
  swamp: { clouds: 0.7, stars: 0, ridge: 0x4a5c46, ridgeHeight: 0.08, jagged: 0.3, sun: 0.35 },
  mountain: { clouds: 0.8, stars: 0, ridge: 0x5a7ca0, ridgeHeight: 0.24, jagged: 1, sun: 1 },
  temple: { clouds: 0.5, stars: 0.5, ridge: 0x5a3020, ridgeHeight: 0.1, jagged: 0.6, sun: 0.8 },
  volcano: { clouds: 0.6, stars: 0, ridge: 0x240c0a, ridgeHeight: 0.22, jagged: 1, sun: 0.5 },
  ice: { clouds: 0.5, stars: 0, ridge: 0x9cc6e0, ridgeHeight: 0.2, jagged: 1, sun: 0.8 },
  garden: { clouds: 1, stars: 0, ridge: 0xffffff, ridgeHeight: 0.07, jagged: 0, sun: 1.2 },
  dark: { clouds: 0, stars: 0.6, ridge: 0x0a0d18, ridgeHeight: 0.15, jagged: 1, sun: 0 },
  reef: { clouds: 0.35, stars: 0, ridge: 0x1c6f92, ridgeHeight: 0.12, jagged: 0.4, sun: 0.7 },
};

/** A dome that follows the camera. Drawn last at the far end of the depth range, so hidden sky costs nothing. */
export function makeSky(t: Theme3D): THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  const look = SKIES[t.id];
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTop: { value: new THREE.Color(t.sky[0]) },
      uMid: { value: new THREE.Color(t.sky[1]) },
      uLow: { value: new THREE.Color(t.sky[2]) },
      uFog: { value: new THREE.Color(t.fog) },
      uSun: { value: new THREE.Color(t.sun) },
      uSunAmount: { value: look.sun },
      uClouds: { value: look.clouds },
      uStars: { value: look.stars },
      uRidge: { value: new THREE.Color(look.ridge) },
      uRidgeH: { value: look.ridgeHeight },
      uJagged: { value: look.jagged },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform float uTime, uSunAmount, uClouds, uStars, uRidgeH, uJagged;
      uniform vec3 uTop, uMid, uLow, uFog, uSun, uRidge;
      ${NOISE}
      float ridge(float a, float seed, float f) {
        // Built from whole turns so the horizon has no seam
        float r = 0.5 + 0.22 * sin(a * f + seed) + 0.16 * sin(a * f * 2.0 + seed * 2.3) + 0.1 * sin(a * f * 5.0 + seed * 1.7);
        float peaks = abs(fract(a * f * 0.95493 + seed) - 0.5) * 2.0;
        return mix(r, 0.25 + 0.6 * peaks * r + 0.25 * r, uJagged);
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 c = mix(uLow, uMid, smoothstep(0.02, 0.24, h));
        c = mix(c, uTop, smoothstep(0.2, 0.75, h));
        vec3 sunDir = normalize(vec3(0.42, 0.34, -0.84));
        float s = max(dot(d, sunDir), 0.0);
        c += uSun * uSunAmount * (0.22 * pow(s, 8.0) + 0.5 * pow(s, 60.0) + 1.6 * smoothstep(0.9975, 0.9985, s));
        if (h > 0.02) {
          vec2 q = d.xz / (h + 0.12);
          float n = fbm(q * 1.3 + vec2(uTime * 0.012, 0.0));
          float cl = smoothstep(0.5, 0.78, n) * uClouds * smoothstep(0.03, 0.22, h);
          vec3 lit = mix(uMid, vec3(1.0), 0.65) * mix(0.35, 1.0, min(1.0, uSunAmount + 0.2));
          c = mix(c, lit, cl * 0.85);
          vec2 g = floor(q * 38.0);
          float st = step(0.985, hash(g)) * smoothstep(0.35, 0.1, length(fract(q * 38.0) - 0.5));
          c += st * uStars * (0.6 + 0.4 * sin(uTime * 2.0 + hash(g + 3.0) * 20.0));
        }
        if (uRidgeH > 0.0) {
          float a = atan(d.x, -d.z);
          float far = ridge(a, 1.7, 5.0) * uRidgeH;
          float near = ridge(a, 4.1, 8.0) * uRidgeH * 0.62;
          c = mix(c, mix(uFog, uRidge, 0.45), smoothstep(0.004, -0.004, h - far));
          c = mix(c, mix(uFog, uRidge, 0.75), smoothstep(0.004, -0.004, h - near));
        }
        c = mix(uFog, c, smoothstep(-0.01, 0.09, h));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), material);
  m.renderOrder = 1000;
  m.frustumCulled = false;
  return m;
}

/** What lies at the bottom of the pits: deep colour, light colour, crest colour, wave size, speed. */
const LIQUIDS: Record<ThemeId, { deep: number; light: number; crest: number; boost: number; scale: number; speed: number }> = {
  jungle: { deep: 0x0f5a5a, light: 0x2a9a8a, crest: 0xc8fff0, boost: 1, scale: 0.35, speed: 0.5 },
  swamp: { deep: 0x26331a, light: 0x5a7030, crest: 0xa8c060, boost: 0.8, scale: 0.25, speed: 0.15 },
  mountain: { deep: 0x8fa8bc, light: 0xc8dae6, crest: 0xffffff, boost: 0.7, scale: 0.09, speed: 0.25 },
  temple: { deep: 0x140a08, light: 0x4a2410, crest: 0xc07030, boost: 0.5, scale: 0.12, speed: 0.2 },
  volcano: { deep: 0x5a0c02, light: 0xff4a08, crest: 0xffc040, boost: 2.2, scale: 0.28, speed: 0.22 },
  ice: { deep: 0x2a6a9a, light: 0x6ab4da, crest: 0xffffff, boost: 1, scale: 0.3, speed: 0.3 },
  garden: { deep: 0xb4d8ee, light: 0xf0f8ff, crest: 0xffffff, boost: 0.8, scale: 0.08, speed: 0.25 },
  dark: { deep: 0x020308, light: 0x0c1230, crest: 0x4060d0, boost: 0.8, scale: 0.2, speed: 0.15 },
  reef: { deep: 0x0a3f5e, light: 0x1f86a4, crest: 0xa8fff4, boost: 0.9, scale: 0.4, speed: 0.4 },
};

export function makeLiquid(t: Theme3D): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const l = LIQUIDS[t.id];
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...bendUniform,
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(l.deep) },
      uLight: { value: new THREE.Color(l.light) },
      uCrest: { value: new THREE.Color(l.crest).multiplyScalar(l.boost) },
      uScale: { value: l.scale },
      uSpeed: { value: l.speed },
      uFog: { value: new THREE.Color(t.fog) },
      uNear: { value: t.fogNear },
      uFar: { value: t.fogFar },
    },
    vertexShader: /* glsl */ `
      ${BEND_GLSL}
      varying vec3 vWorld; varying float vDist;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vec4 v = viewMatrix * w;
        vDist = -v.z;
        ${bendLine('v')}
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld; varying float vDist;
      uniform float uTime, uScale, uSpeed, uNear, uFar;
      uniform vec3 uDeep, uLight, uCrest, uFog;
      ${NOISE}
      void main() {
        vec2 p = vWorld.xz * uScale;
        float t = uTime * uSpeed;
        float warp = fbm(p + vec2(t * 0.6, t * 0.3));
        float n = fbm(p * 1.4 + warp * 1.6 - vec2(0.0, t));
        vec3 c = mix(uDeep, uLight, smoothstep(0.3, 0.7, n));
        float vein = 1.0 - smoothstep(0.0, 0.045, abs(n - 0.5));
        c = mix(c, uCrest, vein * 0.55);
        c = mix(c, uFog, smoothstep(uNear, uFar, vDist));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 560, 24, 140), material);
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 999; // after everything that may cover it
  return m;
}

let softDot: THREE.CanvasTexture | null = null;

/** A round white blob that fades out towards its edge. */
export function softDotTexture(): THREE.CanvasTexture {
  if (softDot) return softDot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.7)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  softDot = new THREE.CanvasTexture(c);
  return softDot;
}

interface AirLook {
  color: number;
  boost: number;
  size: number;
  count: number;
  /** Drift per second and how much each speck sways. */
  vx: number;
  vy: number;
  sway: number;
  glow: boolean;
}

const AIR: Record<ThemeId, AirLook> = {
  jungle: { color: 0xfff0a0, boost: 1.2, size: 0.13, count: 70, vx: 0.3, vy: 0.12, sway: 0.6, glow: true },
  swamp: { color: 0xc8ff5a, boost: 2, size: 0.2, count: 60, vx: 0.1, vy: 0.05, sway: 1.1, glow: true },
  mountain: { color: 0xffffff, boost: 1, size: 0.12, count: 110, vx: 1.4, vy: -1.1, sway: 0.4, glow: false },
  temple: { color: 0xffd080, boost: 1.1, size: 0.1, count: 80, vx: 0.1, vy: 0.08, sway: 0.4, glow: true },
  volcano: { color: 0xff7a28, boost: 2.4, size: 0.14, count: 120, vx: 0.4, vy: 1.5, sway: 0.7, glow: true },
  ice: { color: 0xffffff, boost: 1, size: 0.14, count: 170, vx: 0.3, vy: -1.3, sway: 0.5, glow: false },
  garden: { color: 0xffa8cc, boost: 1, size: 0.18, count: 80, vx: 0.8, vy: -0.6, sway: 0.9, glow: false },
  dark: { color: 0x7a9cff, boost: 1.8, size: 0.12, count: 60, vx: 0.05, vy: 0.1, sway: 0.7, glow: true },
  reef: { color: 0xd8ffff, boost: 1, size: 0.17, count: 110, vx: 0, vy: 1.1, sway: 0.35, glow: false },
};

/** Specks that fill a box around the camera and wrap round as it moves. */
export class Air {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private base: Float32Array;
  private look: AirLook;

  constructor(theme: ThemeId, share: number) {
    this.look = AIR[theme];
    const n = Math.round(this.look.count * share);
    this.base = new Float32Array(n * 3);
    for (let i = 0; i < this.base.length; i++) this.base[i] = Math.random();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: new THREE.Color(this.look.color).multiplyScalar(this.look.boost),
        size: this.look.size,
        map: softDotTexture(),
        transparent: true,
        depthWrite: false,
        blending: this.look.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      })
    );
    this.points.frustumCulled = false;
  }

  update(time: number, cx: number, cy: number, cz: number): void {
    const pos = this.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const wrap = (v: number, size: number, centre: number) => centre + ((((v - centre) % size) + size * 1.5) % size) - size / 2;
    for (let i = 0; i < pos.count; i++) {
      const a = this.base[i * 3];
      const b = this.base[i * 3 + 1];
      const c = this.base[i * 3 + 2];
      const l = this.look;
      pos.setXYZ(
        i,
        wrap(a * 24 + time * l.vx * (0.6 + b) + Math.sin(time * (0.5 + c) + a * 9) * l.sway, 24, cx),
        wrap(b * 13 + time * l.vy * (0.6 + c), 13, cy + 3),
        wrap(c * 30 + Math.cos(time * (0.4 + a) + b * 9) * l.sway, 30, cz - 17)
      );
    }
    pos.needsUpdate = true;
  }
}

const MAX_PUFFS = 160;

/** Short-lived soft particles: landing dust, running dust, sparkles. */
export class Puffs {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private items = Array.from({ length: MAX_PUFFS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 0, grow: 0, fall: 0 }));
  private next = 0;

  constructor() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_PUFFS * 3), 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(MAX_PUFFS * 3), 3));
    geo.setAttribute('aLook', new THREE.BufferAttribute(new Float32Array(MAX_PUFFS * 2), 2));
    this.points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uMap: { value: softDotTexture() }, uScale: { value: 500 } },
        vertexShader: /* glsl */ `
          attribute vec3 aColor; attribute vec2 aLook; varying vec4 vColor; uniform float uScale;
          void main() {
            vColor = vec4(aColor, aLook.y);
            vec4 v = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aLook.x * uScale / max(0.1, -v.z);
            gl_Position = projectionMatrix * v;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap; varying vec4 vColor;
          void main() {
            gl_FragColor = vec4(vColor.rgb, vColor.a * texture2D(uMap, gl_PointCoord).a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      })
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  /** `kind` dust spreads along the ground and grows; sparks fly out and shrink. */
  emit(kind: 'dust' | 'spark', x: number, y: number, z: number, color: THREE.Color, count: number, power = 1): void {
    const col = this.points.geometry.getAttribute('aColor') as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const p = this.items[this.next];
      const a = Math.random() * Math.PI * 2;
      const dust = kind === 'dust';
      const v = (dust ? 1.6 : 3) * power * (0.5 + Math.random() * 0.5);
      p.x = x + Math.cos(a) * 0.15;
      p.y = y + (dust ? 0.12 : 0);
      p.z = z + Math.sin(a) * 0.15;
      p.vx = Math.cos(a) * v;
      p.vz = Math.sin(a) * v;
      p.vy = dust ? 0.5 + Math.random() * 0.5 : (Math.random() - 0.2) * 4 * power;
      p.max = p.life = dust ? 0.45 + Math.random() * 0.25 : 0.35 + Math.random() * 0.3;
      p.size = dust ? 0.4 : 0.24;
      p.grow = dust ? 0.9 : -0.3;
      p.fall = dust ? 0 : 5;
      col.setXYZ(this.next, color.r, color.g, color.b);
      this.next = (this.next + 1) % MAX_PUFFS;
    }
    col.needsUpdate = true;
  }

  update(dt: number, pixelScale: number): void {
    const pos = this.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const look = this.points.geometry.getAttribute('aLook') as THREE.BufferAttribute;
    this.points.material.uniforms.uScale.value = pixelScale;
    this.items.forEach((p, i) => {
      if (p.life <= 0) {
        look.setXY(i, 0, 0);
        return;
      }
      p.life -= dt;
      const drag = Math.max(0, 1 - dt * 3);
      p.vx *= drag;
      p.vz *= drag;
      p.vy = p.vy * drag - p.fall * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.size = Math.max(0.02, p.size + p.grow * dt);
      const k = Math.max(0, p.life / p.max);
      pos.setXYZ(i, p.x, p.y, p.z);
      look.setXY(i, p.size, p.fall ? k : k * 0.55);
    });
    pos.needsUpdate = true;
    look.needsUpdate = true;
  }
}

/** The round shadow straight below the monkey: shows where a jump will land. */
export function makeBlobShadow(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ color: 0x000000, map: softDotTexture(), transparent: true, opacity: 0.5, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
