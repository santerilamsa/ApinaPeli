/** Models of the small animals. Like everything else they face -z and stand on y = 0. */
import * as THREE from 'three';
import type { Animal, AnimalKind } from './animals';
import { bake } from './bake';
import { mesh, outline, std, taper, v3 } from './bossmodel';
import { makeBlobShadow } from './fx';
import { CrabRig, makeCrab } from './models';

type PartName = 'legA' | 'legB' | 'wingL' | 'wingR' | 'head' | 'clawL' | 'clawR';

export interface AnimalRig {
  root: THREE.Group;
  parts: Partial<Record<PartName, THREE.Object3D>>;
  /** Exclamation mark shown while the animal gets ready to strike. */
  warn: THREE.Object3D | null;
  /** Dark spot on the ground under animals that fly or jump. */
  shadow: THREE.Mesh | null;
}

const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
const jelly = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.2, transparent: true, opacity: 0.78, emissive: 0xff70b8, emissiveIntensity: 0.25,
});

const ball = (r: number, c: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 18, 12), std(c), x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
};
const cone = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0) => {
  const m = mesh(new THREE.ConeGeometry(r, h, 8), std(c), x, y, z);
  m.rotation.set(rx, 0, rz);
  return m;
};
const stick = (r: number, h: number, c: number, x: number, y: number, z: number, rx = 0, rz = 0) => {
  const m = mesh(new THREE.CapsuleGeometry(r, h, 4, 8), std(c), x, y, z);
  m.rotation.set(rx, 0, rz);
  return m;
};
const eyes = (g: THREE.Group, y: number, z: number, spread: number, r: number, white = 0xffffff) => {
  for (const s of [-1, 1]) {
    g.add(ball(r, white, s * spread, y, z));
    g.add(ball(r * 0.55, 0x140e0a, s * spread * 0.96, y, z - r * 0.65));
  }
};

type Parts = Partial<Record<PartName, THREE.Group>>;

/** A moving part: its own group with the joint at the given point. */
const part = (x: number, y: number, z: number, ...children: THREE.Object3D[]) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(...children);
  return g;
};

function beetleLike(b: THREE.Group, shell: number, dark: number, trim: number, scarab: boolean): Parts {
  b.add(ball(0.42, shell, 0, 0.36, 0.08, 1.05, 0.75, 1.25));
  b.add(ball(0.3, dark, 0, 0.32, -0.38, 1.15, 0.7, 0.8));
  b.add(ball(0.2, dark, 0, 0.3, -0.58));
  // Seam between the wing cases and spots on them
  b.add(taper([v3(0, 0.5, -0.32), v3(0, 0.69, 0.1), v3(0, 0.42, 0.58)], 0.022, 0.022, std(dark), 14));
  eyes(b, 0.4, -0.7, 0.12, 0.07);
  if (scarab) {
    // Golden sun disc on its back and a shovel-shaped brow
    b.add(ball(0.17, trim, 0, 0.66, 0.1, 1, 0.35, 1));
    for (let i = -2; i <= 2; i++) b.add(cone(0.045, 0.2, trim, i * 0.09, 0.3, -0.78, -Math.PI / 2, i * 0.12));
    for (const s of [-1, 1]) b.add(ball(0.08, trim, s * 0.3, 0.5, 0.25, 1, 0.5, 1));
  } else {
    b.add(taper([v3(0, 0.4, -0.66), v3(0, 0.62, -0.84), v3(0, 0.86, -0.78)], 0.075, 0.02, std(dark), 12));
    for (const [x, z] of [[0.22, -0.08], [-0.22, -0.08], [0.25, 0.28], [-0.25, 0.28]]) b.add(ball(0.09, trim, x, 0.6, z, 1, 0.45, 1));
  }
  const legs = (set: [number, number][]) =>
    part(0, 0.28, 0, ...set.flatMap(([s, z]) => [
      stick(0.04, 0.2, dark, s * 0.45, 0, z, 0, s * 1.1),
      cone(0.035, 0.28, dark, s * 0.58, -0.14, z, Math.PI),
    ]));
  return { legA: legs([[-1, -0.25], [1, 0.08], [-1, 0.38]]), legB: legs([[1, -0.25], [-1, 0.08], [1, 0.38]]) };
}

function wings(points: [number, number][], y: number, z: number, color: number, thick = 0.04, x = 0.12): Parts {
  const w = (s: number) => part(s * x, y, z, outline(points, s, std(color, { side: THREE.DoubleSide }), thick));
  return { wingL: w(-1), wingR: w(1) };
}

function build(kind: Exclude<AnimalKind, 'crab'>, b: THREE.Group): Parts {
  switch (kind) {
    case 'beetle':
      return beetleLike(b, 0x2f9440, 0x1a2a20, 0xf2d050, false);
    case 'scarab':
      return beetleLike(b, 0x2a6fd8, 0x14264e, 0xf2b830, true);
    case 'salamander': {
      const skin = 0xf0581a;
      const dark = 0x2a1410;
      b.add(taper([v3(0, 0.26, -0.5), v3(0, 0.28, 0), v3(0, 0.24, 0.4), v3(0.18, 0.14, 0.8), v3(-0.02, 0.1, 1.05)], 0.24, 0.03, std(skin), 26));
      b.add(ball(0.24, skin, 0, 0.3, -0.62, 1.15, 0.7, 1.15));
      b.add(ball(0.2, 0xffc060, 0, 0.22, -0.66, 1.15, 0.5, 1.15));
      for (const [x, z] of [[0.1, -0.28], [-0.12, -0.05], [0.09, 0.18], [-0.05, 0.42]]) b.add(ball(0.09, dark, x, 0.44 - Math.max(0, z) * 0.2, z, 1, 0.5, 1));
      for (let i = 0; i < 5; i++) b.add(cone(0.05, 0.16, 0xffd040, 0, 0.5 - Math.max(0, i - 2) * 0.05, -0.35 + i * 0.18));
      eyes(b, 0.44, -0.68, 0.14, 0.075, 0xffe860);
      const legs = (set: [number, number][]) =>
        part(0, 0.18, 0, ...set.flatMap(([s, z]) => [stick(0.055, 0.2, skin, s * 0.3, 0, z, 0, s * 1.2), ball(0.09, dark, s * 0.44, -0.12, z - 0.04, 1, 0.5, 1.3)]));
      return { legA: legs([[-1, -0.35], [1, 0.25]]), legB: legs([[1, -0.35], [-1, 0.25]]) };
    }
    case 'snail': {
      b.add(taper([v3(0, 0.34, -0.55), v3(0, 0.16, -0.3), v3(0, 0.13, 0.2), v3(0, 0.05, 0.75)], 0.17, 0.05, std(0xf2c890), 20));
      b.add(ball(0.19, 0xf2c890, 0, 0.42, -0.56));
      // Spiral shell: a coil that shrinks towards its middle, on both sides
      const coil: THREE.Vector3[] = [];
      for (let i = 0; i <= 22; i++) {
        const a = i * 0.5;
        const r = 0.36 * (1 - i / 25);
        coil.push(v3(0, 0.56 + Math.sin(a) * r, 0.14 + Math.cos(a) * r));
      }
      const shell = taper(coil, 0.2, 0.09, std(0xe0608a), 60);
      shell.scale.x = 1.25;
      b.add(shell);
      for (const s of [-1, 1]) b.add(ball(0.12, 0xffd0dc, s * 0.17, 0.56, 0.14, 0.6, 1, 1));
      for (const s of [-1, 1]) {
        b.add(stick(0.03, 0.2, 0xf2c890, s * 0.1, 0.66, -0.6, -0.15, -s * 0.2));
        b.add(ball(0.08, 0xffffff, s * 0.13, 0.82, -0.63));
        b.add(ball(0.042, 0x140e0a, s * 0.13, 0.82, -0.7));
      }
      return {};
    }
    case 'hedgehog': {
      b.add(ball(0.4, 0x5a4030, 0, 0.38, 0.08, 1, 0.85, 1.15));
      b.add(ball(0.24, 0xe8c8a0, 0, 0.3, -0.38, 1.05, 0.9, 1.1));
      b.add(cone(0.12, 0.26, 0xe8c8a0, 0, 0.28, -0.66, -Math.PI / 2));
      b.add(ball(0.06, 0x140e0a, 0, 0.29, -0.8));
      eyes(b, 0.4, -0.56, 0.12, 0.055);
      for (const s of [-1, 1]) b.add(ball(0.08, 0xc89a70, s * 0.2, 0.52, -0.34, 1, 1, 0.5));
      // Spikes in rings all over the back
      const up = v3(0, 1, 0);
      for (let ring = 0; ring < 5; ring++) {
        const tilt = 0.12 + ring * 0.33;
        const n = 5 + ring * 3;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + ring * 0.4;
          const d = v3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a) + 0.12).normalize();
          if (d.z < -0.62) continue;
          const spike = mesh(new THREE.ConeGeometry(0.05, 0.3, 5), std(ring % 2 ? 0xd8b890 : 0x8a6244));
          spike.position.set(d.x * 0.48, 0.38 + d.y * 0.42, 0.08 + d.z * 0.54);
          spike.quaternion.setFromUnitVectors(up, d);
          b.add(spike);
        }
      }
      const feet = (set: [number, number][]) => part(0, 0.14, 0, ...set.map(([s, z]) => ball(0.1, 0xc89a70, s * 0.22, -0.06, z, 1, 0.7, 1.3)));
      return { legA: feet([[-1, -0.25], [1, 0.3]]), legB: feet([[1, -0.25], [-1, 0.3]]) };
    }
    case 'penguin': {
      // Slides on its belly
      b.add(ball(0.34, 0x24344e, 0, 0.36, 0.1, 1.05, 0.85, 1.5));
      b.add(ball(0.32, 0xf4f6fa, 0, 0.29, 0.06, 1, 0.8, 1.45));
      b.add(ball(0.25, 0x24344e, 0, 0.52, -0.48));
      for (const s of [-1, 1]) b.add(ball(0.12, 0xf4f6fa, s * 0.1, 0.52, -0.64, 1, 1.1, 0.7));
      b.add(cone(0.09, 0.26, 0xffa020, 0, 0.45, -0.82, -Math.PI / 2));
      eyes(b, 0.58, -0.7, 0.1, 0.05);
      for (const s of [-1, 1]) b.add(ball(0.11, 0xffa020, s * 0.17, 0.26, 0.66, 1, 0.4, 1.5));
      b.add(cone(0.1, 0.2, 0x24344e, 0, 0.42, 0.66, Math.PI / 2));
      const flipper = (s: number) => part(s * 0.3, 0.38, -0.08, ball(0.12, 0x24344e, s * 0.22, 0, 0.06, 2.1, 0.35, 1));
      return { wingL: flipper(-1), wingR: flipper(1) };
    }
    case 'frog': {
      const skin = 0x5cb83c;
      b.add(ball(0.36, skin, 0, 0.32, 0.05, 1.05, 0.78, 1.15));
      b.add(ball(0.32, 0xe8f0b0, 0, 0.25, -0.02, 1.05, 0.7, 1.15));
      b.add(ball(0.28, skin, 0, 0.44, -0.28, 1.2, 0.75, 1));
      for (const s of [-1, 1]) {
        b.add(ball(0.13, skin, s * 0.18, 0.63, -0.3));
        b.add(ball(0.055, 0x2f7a24, s * 0.16, 0.56, 0.16 + s * 0.05, 1.3, 0.5, 1.3));
      }
      eyes(b, 0.65, -0.39, 0.18, 0.085, 0xffe060);
      b.add(taper([v3(-0.24, 0.4, -0.44), v3(0, 0.34, -0.57), v3(0.24, 0.4, -0.44)], 0.018, 0.018, std(0x2a4a1a), 12));
      const leg = (s: number) =>
        part(s * 0.32, 0.26, 0.2, ball(0.17, skin, s * 0.06, 0, 0.04, 0.8, 0.8, 1.35), ball(0.13, 0x3f9028, s * 0.12, -0.2, -0.12, 1.1, 0.35, 1.7));
      for (const s of [-1, 1]) {
        b.add(stick(0.06, 0.16, skin, s * 0.3, 0.15, -0.26, 0, s * 0.35));
        b.add(ball(0.09, 0x3f9028, s * 0.34, 0.04, -0.32, 1.1, 0.4, 1.4));
      }
      return { legA: leg(-1), legB: leg(1) };
    }
    case 'goat': {
      const wool = 0xe4dccc;
      const horn = 0x7a6248;
      const body = mesh(new THREE.CapsuleGeometry(0.3, 0.45, 8, 16), std(wool), 0, 0.72, 0.12);
      body.rotation.x = Math.PI / 2;
      b.add(body);
      for (let i = 0; i < 10; i++) b.add(ball(0.14, i % 2 ? wool : 0xf4eee2, Math.sin(i * 2.4) * 0.24, 0.8 + Math.cos(i * 2.4) * 0.15, -0.18 + i * 0.075));
      b.add(cone(0.08, 0.22, wool, 0, 0.92, 0.6, 0.9));
      const head = part(0, 0.92, -0.32,
        ball(0.2, wool, 0, 0.08, -0.12, 0.9, 1, 1.15),
        ball(0.14, 0xc8b49a, 0, -0.01, -0.32, 0.9, 0.8, 1.1),
        cone(0.06, 0.24, 0xf4eee2, 0, -0.2, -0.32, Math.PI),
        ball(0.035, 0x2a1c14, 0, 0.03, -0.46));
      eyes(head, 0.15, -0.28, 0.12, 0.05, 0xffe89a);
      for (const s of [-1, 1]) {
        head.add(taper([v3(s * 0.09, 0.22, -0.1), v3(s * 0.15, 0.48, 0.02), v3(s * 0.22, 0.46, 0.26), v3(s * 0.27, 0.28, 0.3)], 0.075, 0.015, std(horn), 16));
        head.add(ball(0.08, wool, s * 0.24, 0.1, -0.06, 1.4, 0.5, 0.7));
      }
      const legs = (set: [number, number][]) =>
        part(0, 0.5, 0, ...set.flatMap(([s, z]) => [stick(0.065, 0.28, wool, s * 0.18, -0.2, z), ball(0.08, 0x3a2c22, s * 0.18, -0.44, z - 0.02, 1, 0.7, 1.15)]));
      return { head, legA: legs([[-1, -0.16], [1, 0.42]]), legB: legs([[1, -0.16], [-1, 0.42]]) };
    }
    case 'toucan': {
      const black = 0x1c1c26;
      b.add(ball(0.27, black, 0, 0.3, 0.05, 1, 1, 1.35));
      b.add(ball(0.21, 0xfff4d8, 0, 0.32, -0.17, 1, 1, 0.9));
      b.add(ball(0.2, black, 0, 0.5, -0.24));
      b.add(taper([v3(0, 0.5, -0.38), v3(0, 0.55, -0.66), v3(0, 0.4, -0.94)], 0.13, 0.03, std(0xff8a1a), 16));
      b.add(ball(0.06, 0x2a1408, 0, 0.42, -0.92));
      b.add(ball(0.14, 0xffd040, 0, 0.5, -0.38, 1, 1, 0.4));
      eyes(b, 0.6, -0.37, 0.12, 0.065);
      b.add(ball(0.13, 0xd8302a, 0, 0.27, 0.45, 1.1, 0.35, 1.6));
      return wings([[0, -0.2], [0.55, -0.16], [0.82, 0.08], [0.6, 0.26], [0.3, 0.3], [0, 0.26]], 0.42, 0.02, 0x2c3a6a);
    }
    case 'dragonfly': {
      b.add(taper([v3(0, 0.25, -0.1), v3(0, 0.27, 0.4), v3(0, 0.22, 0.95)], 0.1, 0.04, std(0x1fb8a8), 18));
      for (let i = 0; i < 4; i++) b.add(ball(0.095, 0x0f6a78, 0, 0.27 - i * 0.008, 0.15 + i * 0.2, 1, 1, 0.35));
      b.add(ball(0.17, 0x1fb8a8, 0, 0.27, -0.16, 1, 1, 1.2));
      b.add(ball(0.13, 0x0f6a78, 0, 0.27, -0.4));
      for (const s of [-1, 1]) {
        b.add(ball(0.12, 0xe03a5a, s * 0.12, 0.31, -0.45));
        b.add(ball(0.035, 0xffffff, s * 0.13, 0.37, -0.54));
      }
      const w = wings([[0, -0.1], [0.7, -0.3], [0.95, -0.2], [0.8, -0.06], [0.12, 0.02], [0.75, 0.12], [0.86, 0.26], [0.65, 0.3], [0, 0.14]], 0.38, -0.12, 0xc8f4ff, 0.015, 0.06);
      return w;
    }
    case 'bat': {
      const furC = 0x6a48a0;
      b.add(ball(0.27, furC, 0, 0.3, 0, 1, 1.05, 0.95));
      b.add(ball(0.19, 0xb89ad8, 0, 0.25, -0.12, 1, 1, 0.85));
      b.add(ball(0.21, furC, 0, 0.52, -0.1));
      for (const s of [-1, 1]) {
        b.add(cone(0.1, 0.3, furC, s * 0.14, 0.75, -0.06, 0, -s * 0.25));
        b.add(cone(0.055, 0.2, 0xf0a8c8, s * 0.14, 0.74, -0.12, 0, -s * 0.25));
        b.add(cone(0.022, 0.09, 0xffffff, s * 0.06, 0.42, -0.3, Math.PI));
        b.add(stick(0.03, 0.06, 0x3a2560, s * 0.1, 0.03, 0.02));
      }
      eyes(b, 0.56, -0.27, 0.09, 0.06, 0xffe040);
      return wings([[0, -0.12], [0.45, -0.32], [0.95, -0.1], [0.78, 0.08], [0.72, 0.28], [0.5, 0.14], [0.38, 0.34], [0.2, 0.18], [0, 0.26]], 0.42, 0.02, 0x8a5ac8, 0.03, 0.18);
    }
    case 'spider': {
      const dark = 0x3a2a4a;
      b.add(ball(0.34, dark, 0, 0.42, 0.2, 1, 0.9, 1.1));
      b.add(ball(0.22, 0x4e3a66, 0, 0.36, -0.22));
      for (const [x, z, r] of [[0, 0.1, 0.1], [0.15, 0.3, 0.07], [-0.15, 0.3, 0.07]]) b.add(ball(r, 0xe83a5a, x, 0.7, z, 1, 0.4, 1));
      eyes(b, 0.44, -0.4, 0.09, 0.07, 0xffe860);
      eyes(b, 0.54, -0.33, 0.16, 0.04, 0xffe860);
      for (const s of [-1, 1]) b.add(cone(0.035, 0.14, 0xf4e8d0, s * 0.07, 0.22, -0.38, Math.PI));
      const legs = (s: number) =>
        part(s * 0.16, 0.38, -0.1, ...[0, 1, 2, 3].map((i) => {
          const z = -0.3 + i * 0.2;
          return taper([v3(0, 0, z * 0.4), v3(s * 0.34, 0.26, z), v3(s * 0.55, -0.04, z * 1.4), v3(s * 0.62, -0.34, z * 1.5)], 0.045, 0.018, std(0x2a1e38), 12);
        }));
      // The thread it hangs from
      const thread = mesh(new THREE.CylinderGeometry(0.012, 0.012, 9, 4), std(0xe8e8f0), 0, 5.2, 0.2);
      b.add(thread);
      return { legA: legs(-1), legB: legs(1) };
    }
    case 'jellyfish': {
      const dome = mesh(new THREE.SphereGeometry(0.42, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), std(0xff8ac8), 0, 0.42, 0);
      b.add(dome);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        b.add(ball(0.085, 0xffc0e4, Math.cos(a) * 0.38, 0.38, Math.sin(a) * 0.38));
      }
      for (let i = 0; i < 4; i++) b.add(ball(0.07, 0xfff0a8, Math.cos(i * 1.57 + 0.6) * 0.2, 0.75, Math.sin(i * 1.57 + 0.6) * 0.2, 1, 0.5, 1));
      eyes(b, 0.52, -0.37, 0.13, 0.065);
      const arms = (odd: number) =>
        part(0, 0.36, 0, ...[0, 1, 2].map((i) => {
          const a = ((i * 2 + odd) / 6) * Math.PI * 2;
          const x = Math.cos(a) * 0.22;
          const z = Math.sin(a) * 0.22;
          return taper([v3(x, 0, z), v3(x * 1.4, -0.2, z), v3(x * 0.9, -0.42, z * 1.3), v3(x * 1.3, -0.66, z)], 0.05, 0.014, std(0xffb0dc), 14);
        }));
      return { legA: arms(0), legB: arms(1) };
    }
  }
}

/** One finished model per kind; the copies in a level share its geometry. */
const templates = new Map<AnimalKind, { body: THREE.Mesh; parts: [PartName, THREE.Mesh, THREE.Vector3][] }>();

function template(kind: Exclude<AnimalKind, 'crab'>) {
  let t = templates.get(kind);
  if (!t) {
    const material = kind === 'jellyfish' ? jelly : matte;
    const body = new THREE.Group();
    const parts = build(kind, body);
    t = {
      body: bake(body, { material }),
      parts: (Object.entries(parts) as [PartName, THREE.Group][]).map(([name, g]) => {
        const at = g.position.clone();
        g.position.set(0, 0, 0);
        return [name, bake(g, { material }), at];
      }),
    };
    templates.set(kind, t);
  }
  return t;
}

const warnMat = new THREE.MeshBasicMaterial({ color: 0xff3020 });

function makeWarning(height: number): THREE.Object3D {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.05, 0.42, 8), warnMat);
  bar.position.y = 0.36;
  g.add(bar, new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), warnMat));
  g.position.y = height + 0.35;
  g.visible = false;
  return g;
}

export function makeAnimal(a: Animal): AnimalRig {
  const parts: AnimalRig['parts'] = {};
  let root: THREE.Group;
  if (a.kind === 'crab') {
    const crab: CrabRig = makeCrab(0xff8a3d, 0xc0561a);
    root = crab.root;
    parts.clawL = crab.clawL;
    parts.clawR = crab.clawR;
  } else {
    root = new THREE.Group();
    const t = template(a.kind);
    root.add(t.body.clone());
    for (const [name, m, at] of t.parts) {
      const copy = m.clone();
      copy.position.copy(at);
      root.add(copy);
      parts[name] = copy;
    }
  }
  const habit = a.spec.habit;
  const strikes = habit === 'charge' || habit === 'swoop';
  const warn = strikes ? makeWarning(a.spec.height) : null;
  if (warn) root.add(warn);
  const airy = habit === 'swoop' || habit === 'drop' || habit === 'float' || habit === 'hop';
  const shadow = airy ? makeBlobShadow() : null;
  return { root, parts, warn, shadow };
}

export function poseAnimal(rig: AnimalRig, a: Animal, clock: number): void {
  const { root, parts } = rig;
  root.position.set(a.x, a.y, a.z);
  root.rotation.set(0, a.facing, 0);
  const t = clock + a.def.phase;
  const striking = a.mode === 'strike';
  if (rig.warn) {
    rig.warn.visible = a.mode === 'windup';
    rig.warn.scale.setScalar(1 + Math.sin(clock * 20) * 0.12);
  }
  if (rig.shadow) {
    const up = a.y - a.def.y;
    rig.shadow.position.set(a.x, a.def.y + 0.05, a.z);
    rig.shadow.scale.setScalar(Math.max(0.55, 0.95 - up * 0.1));
  }

  switch (a.kind) {
    case 'crab': {
      root.rotation.y += Math.sin(t * 2) * 0.15;
      root.position.y += Math.abs(Math.sin(t * 10)) * 0.04;
      const snap = Math.sin(t * 7) * 0.35;
      parts.clawL!.rotation.z = snap;
      parts.clawR!.rotation.z = -snap;
      return;
    }
    case 'snail':
      // Stretches and bunches up as it creeps
      root.scale.set(1, 1, 1 + Math.sin(t * 4) * 0.07);
      return;
    case 'penguin': {
      const flap = Math.sin(t * 9) * 0.35;
      parts.wingL!.rotation.z = flap;
      parts.wingR!.rotation.z = -flap;
      root.rotation.z = Math.sin(t * 5) * 0.08;
      return;
    }
    case 'toucan':
    case 'dragonfly':
    case 'bat': {
      const speed = a.kind === 'dragonfly' ? 55 : striking ? 26 : 13;
      const flap = Math.sin(t * speed) * (a.kind === 'dragonfly' ? 0.35 : 0.7) + 0.1;
      parts.wingL!.rotation.z = -flap;
      parts.wingR!.rotation.z = flap;
      root.rotation.x = striking ? -0.35 : 0;
      return;
    }
    case 'frog': {
      const up = a.y - a.def.y;
      const k = Math.min(1, up * 2);
      parts.legA!.rotation.x = parts.legB!.rotation.x = k * 1.1;
      root.scale.set(1 - k * 0.08, 1 + k * 0.12, 1);
      return;
    }
    case 'spider':
    case 'jellyfish': {
      const w = Math.sin(t * (a.kind === 'spider' ? 6 : 2.5)) * 0.16;
      parts.legA!.rotation.z = w;
      parts.legB!.rotation.z = -w;
      if (a.kind === 'jellyfish') {
        const pulse = Math.sin(t * 2.8) * 0.08;
        root.scale.set(1 + pulse, 1 - pulse, 1 + pulse);
      }
      return;
    }
    default: {
      // Walkers with two sets of legs; the goat scrapes the ground before it charges
      const goat = a.kind === 'goat';
      const still = goat && a.mode === 'rest';
      const pace = striking ? 26 : goat ? (a.mode === 'windup' ? 30 : 9) : 14;
      const swing = still ? 0 : Math.sin(t * pace) * (goat ? 0.55 : 0.3);
      parts.legA!.rotation.x = swing;
      parts.legB!.rotation.x = a.mode === 'windup' ? 0 : -swing;
      if (parts.head) parts.head.rotation.x = striking || a.mode === 'windup' ? -0.6 : Math.sin(t * 2) * 0.08;
    }
  }
}
