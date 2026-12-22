/** Models for the moving things of gadgets.ts. */
import * as THREE from 'three';
import { bake } from './bake';
import { mesh, std, taper, v3 } from './bossmodel';
import { softDotTexture } from './fx';
import type { MaceDef, VineDef } from './gadgets';
import { blade } from './nature';
import type { ThemeId } from './themes3d';

const WOOD = 0x6b4424;
const DARK_WOOD = 0x4a2e18;

/** Colours of rock-like things per world. */
const ROCK: Record<ThemeId, number> = {
  jungle: 0x8a7a62, swamp: 0x5e5c40, mountain: 0x8f8a80, temple: 0xb08a50, volcano: 0x3a2a28, ice: 0xf0f8ff, garden: 0xb8a888, dark: 0x4a5270, reef: 0x7a6a8a,
};

/** Two trunks with a branch across, or only the branch where there are walls to hold it. */
function gate(b: THREE.Group, height: number, walled: boolean): void {
  const wood = std(WOOD);
  const cross = mesh(new THREE.CylinderGeometry(0.28, 0.34, walled ? 8.4 : 13, 10), wood, 0, 0, 0);
  cross.rotation.z = Math.PI / 2;
  b.add(cross);
  if (walled) return;
  for (const s of [-1, 1]) {
    b.add(taper([v3(s * 6.6, -height, 0.3), v3(s * 6.3, -height * 0.5, -0.1), v3(s * 6, 0, 0), v3(s * 6.3, 2.2, 0.2)], 0.85, 0.35, wood, 12));
    for (let i = 0; i < 9; i++) {
      const leafy = mesh(new THREE.IcosahedronGeometry(1 + (i % 3) * 0.3, 1), std(i % 2 ? 0x3f8a34 : 0x5aa840), s * (6.2 + Math.sin(i * 2.3) * 1.5), 1.6 + (i % 4) * 0.7, Math.cos(i * 2.3) * 1.5);
      leafy.scale.y = 0.7;
      b.add(leafy);
    }
  }
}

const VINE_GREEN: Partial<Record<ThemeId, number>> = { dark: 0x8a7ad0, swamp: 0x6a7a34 };

/** `swing` turns around the point it hangs from. */
export function makeVine(v: VineDef, theme: ThemeId, walled: boolean): { root: THREE.Group; swing: THREE.Group } {
  const frame = new THREE.Group();
  gate(frame, 17, walled);
  const root = new THREE.Group();
  root.add(bake(frame));
  root.position.set(v.x, v.y, v.z);

  const rope = new THREE.Group();
  const green = VINE_GREEN[theme] ?? 0x4f8f2c;
  rope.add(taper([v3(0, 0, 0), v3(0.07, -v.len * 0.33, 0.05), v3(-0.07, -v.len * 0.66, -0.05), v3(0, -v.len, 0)], 0.09, 0.075, std(green), 20));
  // A second strand winds round it, a knot marks where to hold
  const coil: THREE.Vector3[] = [];
  for (let i = 0; i <= 26; i++) coil.push(v3(Math.cos(i * 0.9) * 0.1, (-v.len * i) / 26, Math.sin(i * 0.9) * 0.1));
  rope.add(taper(coil, 0.035, 0.035, std(0x7ab83a), 70));
  rope.add(mesh(new THREE.SphereGeometry(0.2, 10, 8), std(0xf2c230), 0, -v.len, 0));
  for (let i = 0; i < 12; i++) {
    const l = new THREE.Mesh(blade(0.42, 0.1, 0.05, 0.25, 3, 0x3a7a20, 0x8ad04a), std(i % 2 ? 0x5aa838 : 0x7ac04a, { side: THREE.DoubleSide }));
    l.position.y = -0.6 - i * ((v.len - 1.4) / 12);
    l.rotation.y = i * 2.4;
    rope.add(l);
  }
  const swing = new THREE.Group();
  swing.add(bake(rope, { material: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) }));
  root.add(swing);
  return { root, swing };
}

/** Bouncy mushroom, or a sea anemone under water. Origin on the ground. */
export function makePad(theme: ThemeId, r: number): THREE.Group {
  const b = new THREE.Group();
  if (theme === 'reef') {
    b.add(mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.9, 0.3, 18), std(0xb03a8a), 0, 0.15, 0));
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const d = r * 0.95 * Math.sqrt(i / 26);
      const arm = mesh(new THREE.CapsuleGeometry(0.09, 0.22, 4, 8), std(i % 2 ? 0xff8ac8 : 0xffb0dc), Math.cos(a) * d, 0.4, Math.sin(a) * d);
      arm.rotation.set(Math.sin(a) * d * 0.4, 0, -Math.cos(a) * d * 0.4);
      b.add(arm);
    }
  } else {
    const cap = theme === 'mountain' ? 0x3a8ad0 : 0xd8322a;
    b.add(mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.6, 0.35, 16), std(0xf4e6c8), 0, 0.12, 0));
    const top = mesh(new THREE.SphereGeometry(r, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(cap), 0, 0.12, 0);
    top.scale.y = 0.42;
    b.add(top);
    const rim = mesh(new THREE.TorusGeometry(r * 0.97, 0.09, 8, 28), std(0xfff0d8), 0, 0.14, 0);
    rim.rotation.x = Math.PI / 2;
    b.add(rim);
    for (const [x, z, s] of [[0, 0, 0.26], [0.5, 0.25, 0.18], [-0.48, 0.3, 0.2], [0.2, -0.55, 0.19], [-0.4, -0.4, 0.15]]) {
      const d = Math.hypot(x, z);
      const dot = mesh(new THREE.SphereGeometry(s * r, 12, 8), std(0xffffff), x * r, 0.12 + 0.42 * r * Math.sqrt(Math.max(0, 1 - d * d)), z * r);
      dot.scale.y = 0.25;
      b.add(dot);
    }
  }
  const g = new THREE.Group();
  g.add(bake(b));
  return g;
}

/** A cracked plate that is about to fall. Origin at the centre of its top face. */
export function makeCrumble(w: number, d: number, theme: ThemeId): THREE.Group {
  const b = new THREE.Group();
  const base = theme === 'swamp' ? 0x7a6238 : ROCK[theme];
  const parts = 4;
  for (let i = 0; i < parts; i++) {
    for (let k = 0; k < 2; k++) {
      const m = mesh(new THREE.BoxGeometry(w / 2 - 0.07, 0.42 + ((i + k) % 3) * 0.08, d / parts - 0.07), std(new THREE.Color(base).multiplyScalar(0.95 + ((i * 2 + k) % 3) * 0.16).getHex()), (k - 0.5) * (w / 2), -0.24, -d / 2 + (i + 0.5) * (d / parts));
      m.rotation.y = ((i + k) % 2 ? 1 : -1) * 0.03;
      b.add(m);
    }
  }
  // A warm red glows through the cracks: do not stay here
  b.add(mesh(new THREE.BoxGeometry(w - 0.2, 0.3, d - 0.2), std(0xe04a1a), 0, -0.24, 0));
  const g = new THREE.Group();
  g.add(bake(b, { flat: true }));
  return g;
}

export function makeBoulder(theme: ThemeId, r: number): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(r, 2);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const k = 1 + (theme === 'ice' ? 0.03 : 0.09) * (Math.sin(x * 4.1 + y * 2.3) + Math.sin(z * 3.7 - y * 3.1)) * 0.7;
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  geo.computeVertexNormals();
  const hot = theme === 'volcano';
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: ROCK[theme], roughness: 0.9, flatShading: theme !== 'ice', emissive: hot ? 0xff3a00 : 0, emissiveIntensity: hot ? 0.1 : 0 }));
  m.castShadow = true;
  return m;
}

/** A vent with a column of fire (bubbles in the reef). */
export function makeJet(theme: ThemeId, height: number): { root: THREE.Group; flame: THREE.Group; glow: THREE.Sprite } {
  const wet = theme === 'reef';
  const root = new THREE.Group();
  const ring = mesh(new THREE.TorusGeometry(0.62, 0.16, 8, 22), std(wet ? 0x3a6a8a : 0x4a3a34, { roughness: 0.6 }), 0, 0.06, 0);
  ring.rotation.x = Math.PI / 2;
  const hole = mesh(new THREE.CircleGeometry(0.58, 20), new THREE.MeshBasicMaterial({ color: wet ? 0x1a5a80 : 0x701800 }), 0, 0.05, 0);
  hole.rotation.x = -Math.PI / 2;
  hole.castShadow = false;
  root.add(ring, hole);
  const flame = new THREE.Group();
  const layer = (color: number, boost: number, r0: number, r1: number, h: number, opacity: number) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(r1, r0, h, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(boost), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    m.position.y = h / 2;
    flame.add(m);
  };
  layer(wet ? 0x40b0ff : 0xff3a04, 1, 0.6, 0.3, height, 0.4);
  layer(wet ? 0xa0f0ff : 0xff8a10, 1, 0.42, 0.16, height * 0.8, 0.45);
  layer(wet ? 0xffffff : 0xffd050, 1, 0.24, 0.06, height * 0.55, 0.5);
  root.add(flame);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: softDotTexture(), color: wet ? 0x60d0ff : 0xff6a10, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  glow.position.y = 0.4;
  root.add(glow);
  return { root, flame, glow };
}

/** Spiked ball on a pole; `swing` turns around the pivot. */
export function makeMace(m: MaceDef, walled: boolean): { root: THREE.Group; swing: THREE.Group } {
  const root = new THREE.Group();
  root.position.set(m.x, m.y, m.z);
  const frame = new THREE.Group();
  gate(frame, 14, walled);
  root.add(bake(frame));
  const b = new THREE.Group();
  b.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, m.len, 8), std(DARK_WOOD), 0, -m.len / 2, 0));
  b.add(mesh(new THREE.SphereGeometry(0.62, 18, 14), std(0x5a5a66), 0, -m.len, 0));
  const up = v3(0, 1, 0);
  for (let i = 0; i < 18; i++) {
    const y = 1 - (i / 17) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const d = v3(Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r);
    const spike = mesh(new THREE.ConeGeometry(0.12, 0.4, 6), std(0xd8d4c8), d.x * 0.75, -m.len + d.y * 0.75, d.z * 0.75);
    spike.quaternion.setFromUnitVectors(up, d);
    b.add(spike);
  }
  const swing = new THREE.Group();
  swing.add(bake(b));
  root.add(swing);
  return { root, swing };
}

/** Hangs point down; origin at the tip. */
export function makeIcicle(theme: ThemeId): THREE.Group {
  const icy = theme === 'ice';
  const b = new THREE.Group();
  const mat = std(icy ? 0xbfe8ff : ROCK[theme]);
  for (const [x, z, h, r] of [[0, 0, 1.9, 0.36], [0.28, 0.1, 1.2, 0.2], [-0.24, 0.16, 1, 0.18], [0.02, -0.28, 1.3, 0.2]]) {
    const c = mesh(new THREE.ConeGeometry(r, h, 7), mat, x, 1.9 - h / 2, z);
    c.rotation.x = Math.PI;
    b.add(c);
  }
  const g = new THREE.Group();
  g.add(bake(b, { flat: !icy }));
  return g;
}

/** A fallen trunk (a bar of ice in the cold) to walk on. Origin at the centre of its top. */
export function makeBeam(w: number, len: number, theme: ThemeId): THREE.Group {
  const icy = theme === 'ice';
  const b = new THREE.Group();
  const r = w / 2 + 0.08;
  const trunk = mesh(new THREE.CylinderGeometry(r, r, len, 16, Math.ceil(len / 2)), std(icy ? 0xa8dcf4 : WOOD), 0, -r * 0.82, 0);
  trunk.rotation.x = Math.PI / 2;
  b.add(trunk);
  // Flattened, lighter top so it reads as a path
  b.add(mesh(new THREE.BoxGeometry(w * 0.86, 0.12, len, 1, 1, Math.ceil(len / 2)), std(icy ? 0xe8f8ff : 0xa87a48), 0, -0.06, 0));
  for (const s of [-1, 1]) {
    const cut = mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.06, 16), std(icy ? 0xffffff : 0xd8b078), 0, -r * 0.82, s * (len / 2 + 0.01));
    cut.rotation.x = Math.PI / 2;
    b.add(cut);
  }
  if (!icy) {
    for (let i = 0; i < 6; i++) b.add(mesh(new THREE.SphereGeometry(0.24, 8, 6), std(i % 2 ? 0x5a8a34 : 0x76a040), (i % 2 ? 1 : -1) * w * 0.52, -0.25, -len / 2 + 0.8 + i * ((len - 1.6) / 5)));
    const stub = mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.9, 8), std(DARK_WOOD), r + 0.2, -0.5, len * 0.2);
    stub.rotation.z = -1;
    b.add(stub);
  }
  const g = new THREE.Group();
  g.add(bake(b));
  return g;
}

/** Red ring on the ground where something is about to land. */
export function makeMark(r: number): THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial> {
  const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.7, r, 28), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.7, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** Streaks of rain that follow the camera. */
export class Rain {
  readonly lines: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  private seeds: number[] = [];

  constructor(count: number) {
    for (let i = 0; i < count * 3; i++) this.seeds.push(Math.random());
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 6), 3));
    this.lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc8dcec, transparent: true, opacity: 0.35, depthWrite: false }));
    this.lines.frustumCulled = false;
  }

  update(time: number, x: number, y: number, z: number): void {
    const pos = this.lines.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count / 2; i++) {
      const [a, b, c] = [this.seeds[i * 3], this.seeds[i * 3 + 1], this.seeds[i * 3 + 2]];
      const px = x + (a - 0.5) * 26;
      const py = y + 11 - ((b * 14 + time * (17 + c * 5)) % 14);
      const pz = z + 2 - c * 26;
      pos.setXYZ(i * 2, px, py, pz);
      pos.setXYZ(i * 2 + 1, px + 0.06, py + 0.55, pz);
    }
    pos.needsUpdate = true;
  }
}
