/**
 * Outfits on the 3D monkey: hats and other things for the head and the back.
 * The camera is behind the monkey, so each of them must be easy to tell from there.
 * Head: a ball of radius 0.3 at the origin, the face towards -z. Body: neck at y 0.95.
 */
import * as THREE from 'three';
import type { Accessory, Outfit } from '../game/outfits';
import { mesh, outline, std, taper, v3 } from './bossmodel';

const hex = (c: string) => parseInt(c.slice(1), 16);
const cyl = (r1: number, r0: number, h: number) => new THREE.CylinderGeometry(r1, r0, h, 24);
const ball = (r: number) => new THREE.SphereGeometry(r, 18, 12);
const dome = (r: number) => new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const two = (color: number) => std(color, { side: THREE.DoubleSide });
const gold = () => std(0xffc52e, { metalness: 0.45, roughness: 0.3, emissive: 0x6a4000, emissiveIntensity: 0.5 });

function flatRing(r: number, thick: number, mat: THREE.Material, y: number): THREE.Mesh {
  const m = mesh(new THREE.TorusGeometry(r, thick, 10, 32), mat, 0, y, 0);
  m.rotation.x = Math.PI / 2;
  return m;
}

function brim(r: number, mat: THREE.Material, y: number, curl = 0): THREE.Mesh {
  const g = new THREE.CylinderGeometry(r, r, 0.035, 36, 1);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setY(i, pos.getY(i) + curl * (x / r) ** 2);
  }
  g.computeVertexNormals();
  return mesh(g, mat, 0, y, 0);
}

function cape(color: number, edge: number): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(0.62, 0.72, 10, 10);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const down = 0.5 - pos.getY(i) / 0.72;
    const x = pos.getX(i) * (0.75 + down * 0.6);
    pos.setXYZ(i, x, pos.getY(i), down * 0.26 + Math.cos(x * 16) * 0.03 * down);
  }
  geo.computeVertexNormals();
  g.add(mesh(geo, two(color), 0, 0.56, 0.28));
  g.add(mesh(new THREE.CapsuleGeometry(0.035, 0.44, 4, 8).rotateZ(Math.PI / 2), std(edge), 0, 0.92, 0.25));
  return g;
}

function wings(color: number, long: number): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const f = mesh(new THREE.SphereGeometry(0.1, 12, 8), std(color, { emissive: color, emissiveIntensity: 0.15 }), s * (0.24 + i * 0.075) * long, 0.86 + i * 0.05 - (i === 3 ? 0.05 : 0), 0.3);
      f.scale.set(0.75, 2.1 - i * 0.3, 0.3);
      f.rotation.z = -s * (0.5 + i * 0.12);
      g.add(f);
    }
  }
  return g;
}

/** Draws one thing. Returns true when it covers the crown of the head (the tuft is hidden). */
const PARTS: Record<Accessory, (head: THREE.Group, body: THREE.Group, o: Outfit) => boolean> = {
  leaf(head) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const l = mesh(ball(0.1), std(i % 2 ? 0x3fa83a : 0x78cc48), Math.sin(a) * 0.32, 0.2, Math.cos(a) * 0.32);
      l.scale.set(0.55, 1.5, 0.22);
      l.rotation.set(0.35, a, 0, 'YXZ');
      head.add(l);
    }
    return false;
  },
  shades(head) {
    const dark = std(0x101018, { roughness: 0.15, metalness: 0.3 });
    for (const s of [-1, 1]) {
      const g = mesh(cyl(0.105, 0.105, 0.05), dark, s * 0.12, 0.1, -0.33);
      g.rotation.x = Math.PI / 2;
      head.add(g);
    }
    head.add(mesh(new THREE.BoxGeometry(0.12, 0.03, 0.03), dark, 0, 0.12, -0.35), flatRing(0.335, 0.022, dark, 0.1));
    return false;
  },
  pirate(head, _body, o) {
    const cloth = two(0x20242e);
    const cap = mesh(dome(0.36), cloth, 0, 0.08, 0.01);
    head.add(cap);
    const up = mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.3, 30, 1, true), cloth, 0, 0.26, 0);
    up.scale.set(1.15, 1, 0.8);
    head.add(up);
    const rim = flatRing(0.5, 0.025, gold(), 0.41);
    rim.scale.set(1.15, 0.8, 1);
    head.add(rim);
    // Skull at the front and, as the camera is there, at the back
    for (const s of [-1, 1]) {
      const bone = std(0xf6f0e0);
      const skull = mesh(ball(0.075), bone, 0, 0.3, s * 0.39);
      skull.scale.z = 0.5;
      head.add(skull, mesh(new THREE.BoxGeometry(0.07, 0.05, 0.04), bone, 0, 0.23, s * 0.375));
      for (const e of [-1, 1]) head.add(mesh(ball(0.02), std(0x101010), e * 0.03, 0.305, s * 0.425));
    }
    head.add(mesh(cyl(0.07, 0.07, 0.03).rotateX(Math.PI / 2), std(hex(o.bandShade)), 0.11, 0.1, -0.33));
    return true;
  },
  crown(head, body, o) {
    const g = gold();
    head.add(mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.14, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xffc52e, metalness: 0.45, roughness: 0.3, emissive: 0x6a4000, emissiveIntensity: 0.5, side: THREE.DoubleSide }), 0, 0.3, 0));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.2;
      const spike = mesh(new THREE.ConeGeometry(0.07, 0.17, 4), g, Math.sin(a) * 0.26, 0.44, Math.cos(a) * 0.26);
      head.add(spike, mesh(ball(0.035), std([0xe8304a, 0x3a90f0, 0x40c060][i % 3], { roughness: 0.2 }), Math.sin(a) * 0.27, 0.54, Math.cos(a) * 0.27));
    }
    body.add(cape(hex(o.band), 0xfff6e8));
    return true;
  },
  sparkle(head) {
    const glow = new THREE.MeshBasicMaterial({ color: 0xa8f4ff });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const s = mesh(new THREE.OctahedronGeometry(i % 2 ? 0.055 : 0.08), glow, Math.sin(a) * 0.46, 0.3 + Math.sin(i * 2.3) * 0.12, Math.cos(a) * 0.46);
      s.scale.y = 1.6;
      s.castShadow = false;
      head.add(s);
    }
    return false;
  },
  safari(head, _body, o) {
    const m = std(0xd8c08a);
    const top = mesh(dome(0.33), m, 0, 0.14, 0);
    top.scale.y = 0.95;
    head.add(top, brim(0.52, m, 0.15, -0.06), flatRing(0.325, 0.03, std(hex(o.band)), 0.2), mesh(ball(0.035), m, 0, 0.46, 0));
    return true;
  },
  frog(head) {
    const green = std(0x4fb83c);
    head.add(mesh(dome(0.37), green, 0, 0.06, 0.01));
    for (const s of [-1, 1]) {
      head.add(mesh(ball(0.12), green, s * 0.18, 0.4, -0.06), mesh(ball(0.085), std(0xffffff), s * 0.18, 0.43, -0.12), mesh(ball(0.045), std(0x101010), s * 0.18, 0.44, -0.18));
      const spot = mesh(ball(0.07), std(0x2f8a2c), s * 0.15, 0.26, 0.26);
      spot.scale.z = 0.4;
      head.add(spot);
    }
    return true;
  },
  beanie(head) {
    head.add(mesh(dome(0.36), std(0xd8343a), 0, 0.09, 0.01), flatRing(0.34, 0.06, std(0xf6f2ea), 0.12), flatRing(0.3, 0.025, std(0xf6f2ea), 0.29), mesh(ball(0.1), std(0xf6f2ea), 0, 0.48, 0));
    return true;
  },
  pharaoh(head) {
    // Striped cloth over the head and down the back
    const g = gold();
    const blue = std(0x1d4ed8);
    for (let i = 0; i < 6; i++) {
      const y = 0.32 - i * 0.075;
      const r = i === 0 ? 0.24 : 0.37 + i * 0.012;
      head.add(mesh(new THREE.CylinderGeometry(i === 0 ? 0.12 : r - 0.03, r, 0.08, 26, 1, false, -Math.PI * 0.62, Math.PI * 1.24), i % 2 ? blue : g, 0, y, 0.03));
    }
    const tail = mesh(new THREE.BoxGeometry(0.34, 0.4, 0.06), blue, 0, -0.26, 0.36);
    head.add(tail);
    for (let i = 0; i < 3; i++) head.add(mesh(new THREE.BoxGeometry(0.35, 0.05, 0.075), g, 0, -0.14 - i * 0.13, 0.36));
    head.add(taper([v3(0, 0.3, -0.24), v3(0, 0.44, -0.34), v3(0, 0.5, -0.26)], 0.035, 0.04, g, 10));
    return true;
  },
  flame(head) {
    const layers: [number, number, number][] = [[0xf03a08, 0.13, 0.22], [0xff8a18, 0.09, 0.36], [0xffd850, 0.05, 0.5]];
    for (const [color, r, h] of layers) {
      const m = new THREE.MeshBasicMaterial({ color });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const f = mesh(new THREE.ConeGeometry(r, h, 8), m, Math.sin(a) * 0.12, 0.28 + h / 2, Math.cos(a) * 0.12);
        f.rotation.set(Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28);
        f.castShadow = false;
        head.add(f);
      }
    }
    return true;
  },
  earmuffs(head, _body, o) {
    const arc = mesh(new THREE.TorusGeometry(0.37, 0.03, 8, 24, Math.PI), std(0x4a5568), 0, 0.03, 0);
    head.add(arc);
    for (const s of [-1, 1]) head.add(mesh(ball(0.14), std(hex(o.band)), s * 0.38, 0.03, 0));
    return false;
  },
  antennae(head, body) {
    const black = std(0x1c1917);
    for (const s of [-1, 1]) {
      head.add(taper([v3(s * 0.1, 0.27, 0), v3(s * 0.16, 0.48, 0), v3(s * 0.28, 0.58, -0.05)], 0.02, 0.016, black, 12), mesh(ball(0.055), std(0xfacc15), s * 0.28, 0.58, -0.05));
    }
    for (const y of [0.62, 0.76, 0.9]) body.add(flatRing(0.262, 0.03, std(y === 0.76 ? 0x1c1917 : 0xfacc15), y));
    body.add(wings(0xe8f6ff, 1));
    return false;
  },
  lamp(head) {
    const helmet = std(0xf2b01e, { roughness: 0.4 });
    head.add(mesh(dome(0.37), helmet, 0, 0.09, 0.01), brim(0.42, helmet, 0.1), mesh(new THREE.BoxGeometry(0.06, 0.06, 0.6), std(0xd08a10), 0, 0.42, 0));
    const lamp = mesh(cyl(0.08, 0.08, 0.08), std(0x4a5568), 0, 0.27, -0.36);
    lamp.rotation.x = Math.PI / 2;
    head.add(lamp, mesh(ball(0.065), new THREE.MeshBasicMaterial({ color: 0xfff4b0 }), 0, 0.27, -0.4));
    return true;
  },
  snorkel(head, body, o) {
    const rubber = std(0x18202c);
    const glass = mesh(new THREE.BoxGeometry(0.4, 0.2, 0.07), std(0x8adcf8, { roughness: 0.1, metalness: 0.2 }), 0, 0.1, -0.32);
    head.add(glass, mesh(new THREE.BoxGeometry(0.45, 0.25, 0.05), rubber, 0, 0.1, -0.3), flatRing(0.335, 0.03, rubber, 0.1));
    head.add(taper([v3(0.1, -0.12, -0.34), v3(0.36, -0.12, -0.2), v3(0.4, 0.2, 0), v3(0.38, 0.55, 0.05)], 0.035, 0.035, std(hex(o.band)), 24), mesh(cyl(0.045, 0.045, 0.1), std(0xff7a1a), 0.38, 0.57, 0.05));
    for (const s of [-1, 1]) body.add(mesh(new THREE.CapsuleGeometry(0.085, 0.3, 6, 14), std(0xffc52e, { roughness: 0.4 }), s * 0.1, 0.76, 0.33));
    return false;
  },
  laurel(head, body, o) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const a = s * (0.25 + i * 0.4);
        const l = mesh(ball(0.075), gold(), Math.sin(a) * 0.33, 0.17 + i * 0.012, Math.cos(a) * 0.33);
        l.scale.set(0.5, 1.4, 0.3);
        l.rotation.set(0.2, a, s * 0.7, 'YXZ');
        head.add(l);
      }
    }
    body.add(cape(hex(o.band), 0xffc52e));
    return false;
  },
  partyhat(head) {
    const colors = [0xec4899, 0xfde047, 0x38bdf8, 0xa3e635];
    for (let i = 0; i < 4; i++) {
      const r = 0.22 * (1 - i / 4);
      head.add(mesh(new THREE.CylinderGeometry(r - 0.055, r, 0.12, 24), std(colors[i]), 0, 0.31 + i * 0.12, 0));
    }
    head.add(mesh(ball(0.075), std(0xffffff), 0, 0.77, 0));
    return true;
  },
  tophat(head) {
    const m = std(0x1a1c26, { roughness: 0.5 });
    head.add(mesh(cyl(0.29, 0.25, 0.4), m, 0, 0.44, 0), brim(0.43, m, 0.24, 0.05), mesh(cyl(0.262, 0.26, 0.08), std(0xc8281e), 0, 0.3, 0));
    return true;
  },
  cowboy(head, _body, o) {
    const m = std(0x9a5a28);
    const top = mesh(cyl(0.2, 0.29, 0.28), m, 0, 0.36, 0);
    top.scale.z = 1.1;
    head.add(top, brim(0.56, m, 0.23, 0.2), flatRing(0.285, 0.03, std(hex(o.band)), 0.27));
    for (const s of [-1, 1]) head.add(mesh(ball(0.1), m, s * 0.1, 0.49, 0));
    return true;
  },
  wizard(head, body, o) {
    const m = std(hex(o.band));
    head.add(brim(0.5, m, 0.22, -0.05), taper([v3(0, 0.2, 0), v3(0, 0.5, 0.02), v3(0.04, 0.78, 0.1), v3(0.16, 0.92, 0.22)], 0.32, 0.03, m, 24));
    const star: [number, number][] = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 0.035 : 0.08;
      return [Math.sin((i * Math.PI) / 5) * r, Math.cos((i * Math.PI) / 5) * r];
    });
    for (const [a, y, r] of [[0.3, 0.38, 0.29], [-0.5, 0.52, 0.23], [2.6, 0.42, 0.27]]) {
      const s = outline(star, 1, gold(), 0.03);
      s.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      s.rotation.y = a + Math.PI / 2;
      head.add(s);
    }
    body.add(cape(hex(o.band), 0xffc52e));
    return true;
  },
  halo(head, body) {
    const h = flatRing(0.24, 0.035, new THREE.MeshBasicMaterial({ color: 0xffe680 }), 0.56);
    h.castShadow = false;
    head.add(h);
    body.add(wings(0xffffff, 1.25));
    return false;
  },
};

/** Puts the band and the special things of an outfit on. Returns true when the hat hides the tuft. */
export function dress(head: THREE.Group, body: THREE.Group, o: Outfit): boolean {
  // The band of the 2D game with its two loose ends at the back
  const band = std(hex(o.band));
  const shade = std(hex(o.bandShade));
  const covered = o.accessory ? PARTS[o.accessory](head, body, o) : false;
  if (!covered && o.accessory !== 'shades' && o.accessory !== 'snorkel') {
    const ring = flatRing(0.318, 0.04, band, 0.13);
    ring.scale.z = 1.4;
    head.add(ring, mesh(ball(0.06), shade, 0, 0.13, 0.35));
    for (const s of [-1, 1]) {
      const end = mesh(new THREE.BoxGeometry(0.085, 0.24, 0.02), s > 0 ? band : shade, s * 0.07, 0.01, 0.4);
      end.rotation.set(-0.35, 0, s * 0.35);
      head.add(end);
    }
  }
  return covered;
}
