/**
 * Procedural models of the nine bosses (same style as the rest of the 3D game: simple
 * shapes, no model files). Every boss faces -z, stands on y = 0 and is built from a
 * body, a head, two arms (or paws or claws) and optional wings, so one animation
 * routine in the engine can move them all.
 */
import * as THREE from 'three';
import type { BossSpecies } from './boss';
import { addFur } from './surface';

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A tube along a curve that gets thinner (or thicker) towards its end. */
export function taper(points: THREE.Vector3[], r0: number, r1: number, mat: THREE.Material, segs = 28): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segs, 1, 12);
  const pos = geo.getAttribute('position');
  const c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.floor(i / 13) / segs;
    curve.getPointAt(Math.min(1, t), c);
    const r = r0 + (r1 - r0) * t;
    pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * r, c.y + (pos.getY(i) - c.y) * r, c.z + (pos.getZ(i) - c.z) * r);
  }
  geo.computeVertexNormals();
  return mesh(geo, mat);
}

/** A thin wing from an outline in the x-z plane, `side` mirrors it. */
export function outline(points: [number, number][], side: number, mat: THREE.Material, thick = 0.05): THREE.Mesh {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x * side, z)));
  const m = mesh(new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }), mat);
  m.rotation.x = Math.PI / 2;
  return m;
}

export const std = (color: number, opts: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...opts });

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

export interface BossRig {
  root: THREE.Group;
  /** Leans and squashes with the fight. */
  body: THREE.Group;
  arms: THREE.Group[];
  wings: THREE.Group[];
  /** Materials that flash white when the boss is hit. */
  flash: THREE.MeshStandardMaterial[];
}

interface Look {
  skin: number;
  belly: number;
  accent: number;
}

const LOOKS: Record<BossSpecies, Look> = {
  gorilla: { skin: 0x3a3a42, belly: 0x6a6a74, accent: 0xd9a066 },
  croc: { skin: 0x4f8a3a, belly: 0xc9d87a, accent: 0xf0f0e0 },
  eagle: { skin: 0x6b4a2b, belly: 0xf0e6d0, accent: 0xf2b630 },
  golem: { skin: 0x8a8478, belly: 0x6a655a, accent: 0xffa030 },
  serpent: { skin: 0xc8381c, belly: 0xffb347, accent: 0xffe070 },
  mammoth: { skin: 0x6b4e3a, belly: 0x8a6a52, accent: 0xf4efe0 },
  bee: { skin: 0xf2c230, belly: 0x2a2a2a, accent: 0xbfe8ff },
  bigbat: { skin: 0x3a2a55, belly: 0x5a4580, accent: 0xff4060 },
  octopus: { skin: 0xc0407a, belly: 0xe890b8, accent: 0xffffff },
};

function eyes(g: THREE.Group, y: number, z: number, spread: number, size: number, color = 0xffffff): void {
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.SphereGeometry(size, 10, 8), std(color, { roughness: 0.3 }), s * spread, y, z));
    g.add(mesh(new THREE.SphereGeometry(size * 0.5, 8, 6), std(0x111111, { roughness: 0.3 }), s * spread, y, z - size * 0.6));
  }
}

export function makeBoss(species: BossSpecies, fluffy = true): BossRig {
  const look = LOOKS[species];
  const skin = std(look.skin);
  const belly = std(look.belly);
  const accent = std(look.accent, { roughness: 0.5 });
  const flash = [skin, belly];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const arms: THREE.Group[] = [];
  const wings: THREE.Group[] = [];

  const arm = (x: number, y: number, len: number, thick: number, mat = skin, paw = true): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, y, -0.1);
    g.add(mesh(new THREE.CylinderGeometry(thick, thick * 0.85, len, 8), mat, 0, -len / 2, 0));
    if (paw) g.add(mesh(new THREE.SphereGeometry(thick * 1.3, 10, 8), mat, 0, -len, 0));
    body.add(g);
    arms.push(g);
    return g;
  };
  const joint = (s: number, y: number, z = 0.1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(s * 0.5, y, z);
    body.add(g);
    wings.push(g);
    return g;
  };
  const wing = (s: number, y: number, span: number, depth: number, mat = skin): void => {
    const g = new THREE.Group();
    g.position.set(s * 0.6, y, 0.1);
    const w = mesh(new THREE.BoxGeometry(span, 0.08, depth), mat, s * span * 0.5, 0, 0.2);
    g.add(w);
    body.add(g);
    wings.push(g);
  };

  switch (species) {
    case 'gorilla': {
      const chestFur = mesh(new THREE.SphereGeometry(1.0, 24, 18), skin, 0, 1.3, 0.05);
      chestFur.scale.set(1.25, 1.05, 0.95);
      const hips = mesh(new THREE.SphereGeometry(0.72, 20, 14), skin, 0, 0.75, 0.15);
      body.add(chestFur, hips);
      for (const s of [-1, 1]) {
        const pec = mesh(new THREE.SphereGeometry(0.46, 16, 12), belly, s * 0.36, 1.5, -0.68);
        pec.scale.set(1, 0.8, 0.55);
        body.add(pec);
      }
      const abs = mesh(new THREE.SphereGeometry(0.5, 16, 12), belly, 0, 1.0, -0.62);
      abs.scale.set(1.05, 0.9, 0.5);
      body.add(abs);
      const head = new THREE.Group();
      head.position.set(0, 2.25, -0.4);
      const skull = mesh(new THREE.SphereGeometry(0.52, 20, 16), skin, 0, 0.05, 0.05);
      skull.scale.set(0.95, 1.12, 1);
      const brow = mesh(new THREE.CapsuleGeometry(0.1, 0.5, 6, 10), skin, 0, 0.2, -0.44);
      brow.rotation.z = Math.PI / 2;
      const muzzle = mesh(new THREE.SphereGeometry(0.33, 16, 12), belly, 0, -0.16, -0.42);
      muzzle.scale.set(1.15, 0.8, 0.8);
      head.add(skull, brow, muzzle);
      eyes(head, 0.08, -0.47, 0.18, 0.075, 0xffd050);
      for (const s of [-1, 1]) {
        head.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), std(0x111111), s * 0.08, -0.1, -0.69));
        head.add(mesh(new THREE.ConeGeometry(0.045, 0.14, 6), std(0xffffff), s * 0.13, -0.24, -0.66));
      }
      body.add(head);
      for (const s of [-1, 1]) {
        const a = arm(s * 1.28, 1.95, 1.35, 0.34);
        const shoulder = mesh(new THREE.SphereGeometry(0.5, 16, 12), skin, 0, 0, 0);
        a.add(shoulder);
        for (let i = 0; i < 4; i++) a.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), belly, (i - 1.5) * 0.17, -1.62, -0.28));
        if (fluffy) addFur(shoulder, 0x4a4a55, 0.1, [90, 60], 0xb0b8d0);
        body.add(mesh(new THREE.CapsuleGeometry(0.3, 0.3, 6, 12), skin, s * 0.5, 0.42, 0.1));
      }
      if (fluffy) {
        addFur(chestFur, 0x4a4a55, 0.11, [150, 100], 0xb0b8d0);
        addFur(skull, 0x4a4a55, 0.07, [120, 80], 0xb0b8d0);
      }
      break;
    }
    case 'croc': {
      const trunk = mesh(new THREE.SphereGeometry(1, 24, 16), skin, 0, 0.62, 0.3);
      trunk.scale.set(0.95, 0.5, 1.6);
      const under = mesh(new THREE.SphereGeometry(1, 20, 12), belly, 0, 0.5, 0.3);
      under.scale.set(0.88, 0.42, 1.55);
      body.add(trunk, under);
      body.add(taper([v3(0, 0.6, 1.5), v3(0.15, 0.5, 2.3), v3(0.5, 0.35, 2.9), v3(0.3, 0.3, 3.5)], 0.55, 0.05, skin, 24));
      const head = new THREE.Group();
      head.position.set(0, 0.75, -1.3);
      const skull = mesh(new THREE.SphereGeometry(0.62, 20, 14), skin, 0, 0, 0);
      skull.scale.set(1.05, 0.65, 1);
      const snout = mesh(new THREE.CapsuleGeometry(0.33, 1.0, 8, 16), skin, 0, 0.0, -0.95);
      snout.rotation.x = Math.PI / 2;
      snout.scale.set(1.15, 1, 0.55);
      const jaw = mesh(new THREE.CapsuleGeometry(0.3, 1.0, 8, 16), belly, 0, -0.34, -0.85);
      jaw.rotation.x = Math.PI / 2 - 0.22;
      jaw.scale.set(1.1, 1, 0.45);
      head.add(skull, snout, jaw);
      const tooth = std(0xfffbe8, { roughness: 0.4 });
      for (const s of [-1, 1]) {
        head.add(mesh(new THREE.SphereGeometry(0.2, 12, 10), skin, s * 0.32, 0.38, -0.15));
        head.add(mesh(new THREE.SphereGeometry(0.08, 8, 6), skin, s * 0.13, 0.2, -1.6));
        for (let k = 0; k < 6; k++) {
          const t = mesh(new THREE.ConeGeometry(0.05, 0.2, 6), tooth, s * 0.34, -0.14, -0.5 - k * 0.19);
          t.rotation.x = Math.PI;
          head.add(t);
          if (k < 5) head.add(mesh(new THREE.ConeGeometry(0.045, 0.17, 6), tooth, s * 0.3, -0.24 - k * 0.03, -0.58 - k * 0.19));
        }
      }
      eyes(head, 0.42, -0.26, 0.32, 0.13, 0xf2d050);
      body.add(head);
      // Two rows of ridges down the back and the tail
      for (let k = 0; k < 11; k++) {
        const z = -0.9 + k * 0.36;
        const back = z < 1.5 ? 0.62 + 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow((z - 0.3) / 1.6, 2))) : 0.85 - (z - 1.5) * 0.25;
        for (const s of [-1, 1]) body.add(mesh(new THREE.ConeGeometry(0.11, 0.26, 4), skin, s * (z < 1.5 ? 0.24 : 0.1), back + 0.06, z));
      }
      for (const s of [-1, 1]) {
        arm(s * 0.95, 0.7, 0.45, 0.2).position.z = -0.6;
        const hind = mesh(new THREE.CapsuleGeometry(0.24, 0.35, 6, 12), skin, s * 0.95, 0.35, 1.2);
        hind.rotation.z = s * 0.35;
        body.add(hind);
      }
      break;
    }
    case 'eagle': {
      const chest = mesh(new THREE.SphereGeometry(0.8, 20, 14), skin, 0, 1.0, 0.1);
      chest.scale.set(0.95, 1, 1.35);
      body.add(chest);
      const bib = mesh(new THREE.SphereGeometry(0.55, 16, 12), belly, 0, 1.05, -0.55);
      bib.scale.set(1, 1.15, 0.8);
      body.add(bib);
      const head = new THREE.Group();
      head.position.set(0, 1.95, -0.55);
      const white = std(0xf6f2ea);
      head.add(mesh(new THREE.SphereGeometry(0.44, 18, 14), white));
      // Ruff of feathers around the neck
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const f = mesh(new THREE.ConeGeometry(0.13, 0.55, 5), white, Math.cos(a) * 0.36, -0.42, Math.sin(a) * 0.36);
        f.rotation.set(Math.PI - Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45);
        head.add(f);
      }
      head.add(taper([v3(0, 0.02, -0.34), v3(0, 0.02, -0.62), v3(0, -0.12, -0.8), v3(0, -0.3, -0.78)], 0.17, 0.02, accent, 12));
      eyes(head, 0.12, -0.35, 0.2, 0.085, 0xffc820);
      for (const s of [-1, 1]) {
        const lid = mesh(new THREE.BoxGeometry(0.24, 0.05, 0.16), white, s * 0.2, 0.22, -0.38);
        lid.rotation.z = s * 0.4;
        head.add(lid);
      }
      body.add(head);
      const tip = std(0x3d2816);
      for (const s of [-1, 1]) {
        const w = joint(s, 1.3);
        w.add(outline([[0, -0.45], [1.3, -0.62], [2.4, -0.4], [2.5, 0.0], [1.2, 0.35], [0, 0.55]], s, skin, 0.1));
        // Long flight feathers fan out from the trailing edge
        for (let i = 0; i < 9; i++) {
          const f = mesh(new THREE.SphereGeometry(0.5, 8, 6), i % 2 ? tip : skin, s * (0.35 + i * 0.27), -0.06 + i * 0.004, 0.6 - i * 0.03);
          f.scale.set(0.3, 0.06, 1.15 + i * 0.05);
          f.rotation.y = s * (0.05 + i * 0.12);
          w.add(f);
        }
        const leg = arm(s * 0.32, 0.5, 0.42, 0.09, accent, false);
        for (let i = -1; i <= 1; i++) {
          const claw = mesh(new THREE.ConeGeometry(0.05, 0.3, 6), accent, i * 0.1, -0.45, -0.12);
          claw.rotation.x = -1.9;
          leg.add(claw);
        }
      }
      for (let i = -2; i <= 2; i++) {
        const f = mesh(new THREE.SphereGeometry(0.5, 8, 6), i % 2 ? tip : skin, i * 0.16, 0.95, 1.5);
        f.scale.set(0.32, 0.07, 1.2);
        f.rotation.y = i * 0.18;
        body.add(f);
      }
      break;
    }
    case 'golem': {
      body.add(mesh(new THREE.BoxGeometry(1.9, 1.7, 1.3), skin, 0, 1.6, 0));
      body.add(mesh(new THREE.BoxGeometry(1.2, 1.0, 0.2), belly, 0, 1.6, -0.7));
      body.add(mesh(new THREE.SphereGeometry(0.22, 10, 8), accent, 0, 1.6, -0.85));
      body.add(mesh(new THREE.BoxGeometry(1.0, 0.9, 0.9), skin, 0, 2.9, -0.05));
      const head = new THREE.Group();
      head.position.set(0, 2.95, -0.05);
      for (const s of [-1, 1]) head.add(mesh(new THREE.BoxGeometry(0.28, 0.14, 0.1), accent, s * 0.25, 0.1, -0.47));
      body.add(head);
      arm(-1.35, 2.3, 1.5, 0.38);
      arm(1.35, 2.3, 1.5, 0.38);
      const glow = std(0xffa030, { emissive: 0xff7010, emissiveIntensity: 1.8 });
      for (const [x, y, w2, rot] of [[-0.55, 1.9, 0.6, 0.6], [0.55, 1.25, 0.7, -0.5], [0.6, 2.05, 0.4, 0.9], [-0.6, 1.2, 0.4, -1]]) {
        const crack = mesh(new THREE.BoxGeometry(w2, 0.05, 0.05), glow, x, y, -0.66);
        crack.rotation.z = rot;
        body.add(crack);
      }
      const moss = std(0x5f8a3a);
      for (let i = 0; i < 7; i++) {
        const m = mesh(new THREE.SphereGeometry(0.22, 8, 6), moss, -0.8 + i * 0.27, 2.45, -0.3 + (i % 3) * 0.25);
        m.scale.y = 0.4;
        body.add(m);
      }
      for (const s of [-1, 1]) body.add(mesh(new THREE.BoxGeometry(0.7, 0.9, 0.8), skin, s * 0.55, 0.45, 0));
      break;
    }
    case 'serpent': {
      // A coiled body, a raised neck and a horned head
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 16; i++) {
        const a = i * 0.62;
        const r = 1.35 - i * 0.035;
        pts.push(v3(Math.cos(a) * r, 0.36 + i * 0.045, Math.sin(a) * r));
      }
      body.add(taper(pts, 0.12, 0.46, skin, 70));
      const neck = [v3(-0.75, 0.95, -0.45), v3(-0.3, 1.25, 0.25), v3(0.1, 1.75, 0.45), v3(0.05, 2.15, 0), v3(0, 2.2, -0.5)];
      body.add(taper(neck, 0.46, 0.36, skin, 30));
      body.add(taper(neck.map((p) => p.clone().add(v3(0, -0.06, -0.14))), 0.38, 0.28, belly, 30));
      const lava = std(0xffb030, { emissive: 0xff6a10, emissiveIntensity: 1.6 });
      const curve = new THREE.CatmullRomCurve3(pts);
      for (let i = 3; i < 22; i++) {
        const p = curve.getPointAt(i / 22);
        body.add(mesh(new THREE.ConeGeometry(0.11, 0.4, 5), lava, p.x, p.y + 0.3 + i * 0.012, p.z));
      }
      const head = new THREE.Group();
      head.position.set(0, 2.2, -0.75);
      const skull = mesh(new THREE.SphereGeometry(0.5, 18, 14), skin, 0, 0.05, 0);
      skull.scale.set(1.05, 0.72, 1.2);
      const snout = mesh(new THREE.SphereGeometry(0.36, 16, 12), skin, 0, 0, -0.55);
      snout.scale.set(1, 0.6, 1.2);
      const jaw = mesh(new THREE.SphereGeometry(0.36, 16, 12), belly, 0, -0.24, -0.42);
      jaw.scale.set(0.95, 0.35, 1.35);
      jaw.rotation.x = 0.25;
      head.add(skull, snout, jaw);
      eyes(head, 0.2, -0.42, 0.28, 0.12, 0xffee40);
      for (const s of [-1, 1]) {
        head.add(taper([v3(s * 0.25, 0.3, 0.05), v3(s * 0.45, 0.6, 0.3), v3(s * 0.42, 0.85, 0.7)], 0.12, 0.01, lava, 10));
        const fang = mesh(new THREE.ConeGeometry(0.05, 0.28, 6), std(0xffffff), s * 0.18, -0.2, -0.82);
        fang.rotation.x = Math.PI;
        head.add(fang);
        const fin = outline([[0, -0.3], [0.7, -0.5], [0.55, 0], [0.75, 0.4], [0, 0.35]], s, belly, 0.04);
        fin.position.set(s * 0.4, 0, 0.25);
        fin.rotation.x = 0.3;
        head.add(fin);
      }
      body.add(head);
      break;
    }
    case 'mammoth': {
      const barrel = mesh(new THREE.SphereGeometry(1.35, 26, 18), skin, 0, 1.75, 0.45);
      barrel.scale.set(1, 0.95, 1.25);
      const hump = mesh(new THREE.SphereGeometry(0.85, 20, 14), skin, 0, 2.5, -0.35);
      const head = new THREE.Group();
      head.position.set(0, 2.2, -1.25);
      const skull = mesh(new THREE.SphereGeometry(0.85, 22, 16), skin);
      skull.scale.set(1, 1.1, 0.95);
      head.add(skull);
      eyes(head, 0.15, -0.74, 0.4, 0.1);
      const trunk = arm(0, 2.0, 0.1, 0.1, skin, false);
      trunk.position.z = -1.95;
      trunk.add(taper([v3(0, 0.1, 0.1), v3(0, -0.5, -0.25), v3(0, -1.15, -0.25), v3(0, -1.5, -0.6), v3(0, -1.3, -0.95)], 0.34, 0.13, skin, 26));
      for (const s of [-1, 1]) {
        head.add(taper([v3(s * 0.42, -0.35, -0.55), v3(s * 0.75, -0.95, -1.0), v3(s * 0.7, -1.05, -1.65), v3(s * 0.35, -0.6, -2.0)], 0.17, 0.02, accent, 26));
        const ear = mesh(new THREE.SphereGeometry(0.55, 14, 10), skin, s * 0.95, 0.05, 0.1);
        ear.scale.set(0.22, 1.05, 0.8);
        ear.rotation.z = s * 0.35;
        head.add(ear);
        for (const z of [-0.5, 1.4]) {
          body.add(mesh(new THREE.CylinderGeometry(0.42, 0.46, 1.2, 14), skin, s * 0.75, 0.6, z));
          for (let i = -1; i <= 1; i++) body.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), accent, s * 0.75 + i * 0.22, 0.1, z - 0.4));
        }
      }
      body.add(barrel, hump, head);
      if (fluffy) {
        addFur(barrel, 0x7a5236, 0.26, [150, 90], 0xe0a870);
        addFur(hump, 0x7a5236, 0.24, [100, 70], 0xe0a870);
        addFur(skull, 0x7a5236, 0.16, [110, 80], 0xe0a870);
      }
      break;
    }
    case 'bee': {
      body.add(mesh(new THREE.SphereGeometry(0.8, 14, 10), skin, 0, 1.2, 0.5)).scale.set(1, 0.9, 1.4);
      for (let i = 0; i < 3; i++) {
        const band = mesh(new THREE.TorusGeometry(0.72 - i * 0.12, 0.09, 8, 16), belly, 0, 1.2, 0.2 + i * 0.5);
        band.scale.set(1, 0.9, 1);
        body.add(band);
      }
      body.add(mesh(new THREE.ConeGeometry(0.16, 0.6, 6), std(0x222222), 0, 1.1, 1.9)).rotation.x = Math.PI / 2;
      body.add(mesh(new THREE.SphereGeometry(0.55, 12, 10), skin, 0, 1.35, -0.7));
      const head = new THREE.Group();
      head.position.set(0, 1.4, -0.7);
      eyes(head, 0.1, -0.45, 0.25, 0.14, 0x222222);
      for (const s of [-1, 1]) {
        const feeler = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 5), std(0x222222), s * 0.15, 0.5, -0.3);
        feeler.rotation.x = -0.5;
        head.add(feeler);
      }
      body.add(head);
      const wm = std(look.accent, { transparent: true, opacity: 0.55, roughness: 0.3 });
      wing(-1, 1.9, 1.5, 1.1, wm);
      wing(1, 1.9, 1.5, 1.1, wm);
      arm(-0.3, 0.7, 0.5, 0.06, std(0x222222), false);
      arm(0.3, 0.7, 0.5, 0.06, std(0x222222), false);
      break;
    }
    case 'bigbat': {
      const trunk = mesh(new THREE.SphereGeometry(0.68, 20, 16), skin, 0, 1.2, 0);
      trunk.scale.set(1, 1.15, 0.9);
      const chest = mesh(new THREE.SphereGeometry(0.5, 16, 12), belly, 0, 1.2, -0.3);
      const head = new THREE.Group();
      head.position.set(0, 2.0, -0.25);
      const skull = mesh(new THREE.SphereGeometry(0.5, 18, 14), skin);
      head.add(skull);
      const muzzle = mesh(new THREE.SphereGeometry(0.24, 14, 10), belly, 0, -0.14, -0.4);
      muzzle.scale.set(1.1, 0.8, 0.8);
      head.add(muzzle);
      const glowEye = std(0xff3050, { emissive: 0xff2040, emissiveIntensity: 2.2 });
      for (const s of [-1, 1]) {
        const eye = mesh(new THREE.SphereGeometry(0.1, 12, 10), glowEye, s * 0.2, 0.1, -0.42);
        eye.scale.set(1.3, 0.7, 0.6);
        eye.rotation.z = s * 0.45;
        const ear = mesh(new THREE.ConeGeometry(0.24, 0.85, 8), skin, s * 0.34, 0.6, 0.05);
        const inner = mesh(new THREE.ConeGeometry(0.15, 0.62, 8), belly, s * 0.335, 0.56, -0.08);
        ear.rotation.z = inner.rotation.z = -s * 0.28;
        const fang = mesh(new THREE.ConeGeometry(0.045, 0.24, 6), std(0xffffff), s * 0.1, -0.32, -0.52);
        fang.rotation.x = Math.PI;
        head.add(eye, ear, inner, fang);
        // Skin stretched between long finger bones, scalloped at the back
        const w = joint(s, 1.55, 0);
        const membrane = std(0x5a2f6e, { side: THREE.DoubleSide, roughness: 0.6 });
        w.add(outline([[0, -0.15], [1.0, -0.75], [1.9, -0.6], [3.0, 0.1], [2.5, 0.35], [2.35, 0.9], [1.8, 0.65], [1.45, 1.15], [0.95, 0.75], [0.45, 1.0], [0, 0.6]], s, membrane, 0.03));
        const elbow: [number, number] = [1.0, -0.7];
        for (const [x, z] of [[3.0, 0.1], [2.35, 0.9], [1.45, 1.15]] as const) w.add(taper([v3(s * elbow[0], 0.02, elbow[1]), v3(s * ((elbow[0] + x) / 2 + 0.12), 0.05, (elbow[1] + z) / 2 - 0.1), v3(s * x, 0, z)], 0.06, 0.02, skin, 10));
        w.add(taper([v3(0, 0, 0), v3(s * 0.5, 0.05, -0.45), v3(s * elbow[0], 0, elbow[1])], 0.12, 0.07, skin, 10));
        const foot = mesh(new THREE.ConeGeometry(0.1, 0.35, 6), belly, s * 0.25, 0.35, 0);
        foot.rotation.x = Math.PI;
        body.add(foot);
      }
      body.add(trunk, chest, head);
      if (fluffy) {
        addFur(trunk, 0x54407a, 0.1, [110, 80], 0xb09ae0);
        addFur(skull, 0x54407a, 0.07, [100, 70], 0xb09ae0);
      }
      break;
    }
    case 'octopus': {
      const skinWet = std(look.skin, { roughness: 0.25 });
      flash.push(skinWet);
      const dome = mesh(new THREE.SphereGeometry(1.1, 26, 20), skinWet, 0, 1.75, 0.15);
      dome.scale.set(1, 1.2, 1.1);
      const skirt = mesh(new THREE.SphereGeometry(0.95, 22, 14), skinWet, 0, 0.95, 0);
      skirt.scale.set(1.1, 0.6, 1.1);
      body.add(dome, skirt);
      const head = new THREE.Group();
      head.position.set(0, 1.55, 0);
      eyes(head, 0.1, -0.98, 0.42, 0.27, 0xfff0a0);
      for (const s of [-1, 1]) {
        const lid = mesh(new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), skinWet, s * 0.42, 0.14, -0.97);
        lid.rotation.set(-0.3, 0, s * 0.5);
        head.add(lid);
      }
      body.add(head);
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        const g = new THREE.Group();
        g.position.set(Math.cos(a) * 0.7, 0.8, Math.sin(a) * 0.7);
        const turn = new THREE.Group();
        turn.rotation.y = -a;
        const curl = i % 2 ? 0.55 : 0.2;
        const path = [v3(0, 0, 0), v3(0.55, 0.02, 0), v3(0.95, -0.55, 0.1), v3(1.35, -0.68, 0.25), v3(1.7, -0.62 + curl * 0.5, 0.2), v3(1.65, -0.45 + curl, 0)];
        turn.add(taper(path, 0.3, 0.05, skinWet, 26));
        const under = new THREE.CatmullRomCurve3(path);
        for (let k = 2; k < 9; k++) {
          const p = under.getPointAt(k / 10);
          turn.add(mesh(new THREE.SphereGeometry(0.1 - k * 0.007, 8, 6), belly, p.x, p.y - 0.2 + k * 0.016, p.z + 0.12));
        }
        g.add(turn);
        body.add(g);
        arms.push(g);
      }
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        const y = 2.2 + (i % 4) * 0.2;
        const rr = Math.sqrt(Math.max(0.05, 1 - Math.pow((y - 1.75) / 1.32, 2)));
        body.add(mesh(new THREE.SphereGeometry(0.1 + (i % 3) * 0.04, 8, 6), belly, Math.cos(a) * rr * 1.08, y, 0.15 + Math.sin(a) * rr * 1.18));
      }
      break;
    }
  }
  return { root, body, arms, wings, flash };
}

/** Animates a rig for the current moment of the fight. */
export function poseBoss(
  rig: BossRig,
  t: number,
  phase: string,
  attack: string | null,
  hover: number,
  hurtFlash: number
): void {
  const windup = phase === 'windup' ? 1 : 0;
  const moving = phase === 'attack' && attack === 'charge';
  rig.body.position.y = hover + Math.sin(t * 2.2) * 0.05 + (hover > 0 ? Math.sin(t * 3) * 0.15 : 0);
  rig.body.rotation.x = moving ? -0.18 : windup * 0.15;
  rig.body.scale.y = phase === 'hurt' ? 0.8 : 1 + Math.sin(t * 2.2) * 0.02;
  rig.arms.forEach((a, i) => {
    const s = i % 2 ? 1 : -1;
    const many = rig.arms.length > 4 || rig.arms.length === 1; // tentacles and the trunk only swing a little
    a.rotation.x = many ? Math.sin(t * 2 + i) * (windup ? 0.35 : 0.12) : windup ? -2.6 : phase === 'recover' ? 0.5 : Math.sin(t * 3 + i) * 0.15;
    a.rotation.z = many ? 0 : s * (phase === 'hurt' ? 0.9 : 0.1);
  });
  rig.wings.forEach((w, i) => {
    const s = i % 2 ? 1 : -1;
    w.rotation.z = s * Math.sin(t * (phase === 'attack' ? 14 : 7)) * 0.6;
  });
  for (const m of rig.flash) m.emissive.setScalar(hurtFlash);
}
