/** Scenery pieces for the 3D worlds, all made from simple shapes. They stand on y = 0. */
import * as THREE from 'three';
import { bake } from './bake';
import type { DecorKind } from './themes3d';

const mat = (color: number, opts: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...opts });

function part(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

export function makeDeadTree(rand: () => number): THREE.Object3D {
  const g = new THREE.Group();
  const bark = mat(0x4a3c2a);
  const h = 3.5 + rand() * 2.5;
  const trunk = part(new THREE.CylinderGeometry(0.12, 0.32, h, 6), bark, 0, h / 2, 0);
  trunk.rotation.z = (rand() - 0.5) * 0.3;
  g.add(trunk);
  for (let i = 0; i < 4; i++) {
    const len = 1.2 + rand() * 1.2;
    const branch = part(new THREE.CylinderGeometry(0.04, 0.1, len, 5), bark, 0, 0, 0);
    const pivot = new THREE.Group();
    pivot.position.y = h * (0.45 + rand() * 0.5);
    branch.position.set(len / 2, 0, 0);
    pivot.add(branch);
    pivot.rotation.y = rand() * 6.28;
    pivot.rotation.z = -0.7 - rand() * 0.5;
    g.add(pivot);
  }
  // hanging moss
  const moss = part(new THREE.SphereGeometry(0.5, 8, 6), mat(0x6a8a3a), 0.3, h * 0.7, 0);
  moss.scale.set(1.2, 0.6, 1);
  g.add(moss);
  return bake(g);
}

export function makeRock(rand: () => number, color = 0x8a8478): THREE.Mesh {
  const r = 0.8 + rand() * 1.8;
  const m = part(new THREE.DodecahedronGeometry(r, 0), mat(color, { flatShading: true }), 0, r * 0.55, 0);
  m.scale.set(1 + rand() * 0.5, 0.7 + rand() * 0.8, 1 + rand() * 0.5);
  m.rotation.set(rand() * 3, rand() * 3, rand() * 3);
  return m;
}

export function makePine(rand: () => number, snow = false): THREE.Object3D {
  const g = new THREE.Group();
  const h = 4 + rand() * 3;
  g.add(part(new THREE.CylinderGeometry(0.15, 0.25, h * 0.35, 6), mat(0x5a3f26), 0, h * 0.17, 0));
  const leaf = mat(snow ? 0xe8f4fa : 0x2d6a3a);
  const leaf2 = mat(snow ? 0x9cc4d8 : 0x3f8348);
  for (let i = 0; i < 4; i++) {
    const r = (1.5 - i * 0.28) * (0.8 + h / 14);
    g.add(part(new THREE.ConeGeometry(r, h * 0.35, 9), i % 2 ? leaf2 : leaf, 0, h * 0.3 + i * h * 0.19, 0));
  }
  return bake(g, { flat: true });
}

export function makeCrystalCluster(rand: () => number, color: number): THREE.Group {
  const g = new THREE.Group();
  const m = mat(color, { emissive: color, emissiveIntensity: 0.6, roughness: 0.15, flatShading: true });
  const n = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const h = 1.2 + rand() * 2.6;
    const c = part(new THREE.ConeGeometry(0.28 + rand() * 0.2, h, 5), m, (rand() - 0.5) * 1.4, h / 2, (rand() - 0.5) * 1.4);
    c.rotation.z = (rand() - 0.5) * 0.5;
    c.rotation.x = (rand() - 0.5) * 0.5;
    c.castShadow = false;
    g.add(c);
  }
  return g;
}

export function makeCoral(rand: () => number, color: number): THREE.Object3D {
  const g = new THREE.Group();
  const m = mat(color, { roughness: 0.6 });
  const tip = mat(0xffe0ea, { roughness: 0.5 });
  const branches = 3 + Math.floor(rand() * 4);
  for (let i = 0; i < branches; i++) {
    const h = 1 + rand() * 2.4;
    const pivot = new THREE.Group();
    pivot.rotation.set((rand() - 0.5) * 0.9, rand() * 6, (rand() - 0.5) * 0.9);
    pivot.add(part(new THREE.CylinderGeometry(0.1, 0.2, h, 6), m, 0, h / 2, 0));
    pivot.add(part(new THREE.SphereGeometry(0.2, 8, 6), tip, 0, h, 0));
    g.add(pivot);
  }
  return bake(g);
}

export function makeCloud(rand: () => number): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 });
  const n = 4 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const r = 1.4 + rand() * 1.6;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m);
    puff.position.set((i - n / 2) * 1.8, rand() * 0.8, (rand() - 0.5) * 1.5);
    g.add(puff);
  }
  return g;
}

/** Picks and places one piece of scenery. `side` is -1 or 1; returns the object (already positioned in x/z). */
export function makeDecor(kind: DecorKind, rand: () => number, accent: number, side: number): THREE.Object3D | null {
  switch (kind) {
    case 'dead':
      return makeDeadTree(rand);
    case 'rocks':
      return makeRock(rand);
    case 'pines':
      return makePine(rand, accent === 0x9ad8ff);
    case 'crystals':
      return makeCrystalCluster(rand, accent);
    case 'coral':
      return makeCoral(rand, accent);
    case 'clouds': {
      const c = makeCloud(rand);
      c.position.y = 3 + rand() * 7;
      return c;
    }
    default:
      void side;
      return null;
  }
}
