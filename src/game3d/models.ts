/**
 * Everything in the 3D world is built from simple shapes in code (no model files),
 * the same way the 2D game draws its graphics. Models face -z and stand on y = 0.
 */
import * as THREE from 'three';

const std = (color: number, opts: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// --- Monkey ---

export interface MonkeyRig {
  root: THREE.Group;
  /** Rotates for the spin attack and leans while running. */
  body: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  tail: THREE.Mesh;
}

export function makeMonkey(): MonkeyRig {
  const fur = std(0x8a5428);
  const furDark = std(0x6a3d1c);
  const skin = std(0xe8b98a);
  const white = std(0xffffff, { roughness: 0.4 });
  const black = std(0x1a1210, { roughness: 0.3 });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  body.add(mesh(new THREE.CapsuleGeometry(0.27, 0.3, 6, 14), fur, 0, 0.66, 0));
  const belly = mesh(new THREE.SphereGeometry(0.23, 14, 10), skin, 0, 0.64, -0.12);
  belly.scale.set(0.9, 1.15, 0.6);
  body.add(belly);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.06, 0);
  head.add(mesh(new THREE.SphereGeometry(0.3, 20, 16), fur));
  const muzzle = mesh(new THREE.SphereGeometry(0.17, 14, 10), skin, 0, -0.06, -0.21);
  muzzle.scale.set(1.1, 0.85, 0.8);
  head.add(muzzle);
  head.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), black, 0, -0.01, -0.34));
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.12, 12, 10), fur, s * 0.3, 0.04, 0.02);
    ear.scale.set(0.6, 1, 1);
    head.add(ear);
    const inner = mesh(new THREE.SphereGeometry(0.075, 10, 8), skin, s * 0.34, 0.04, -0.02);
    inner.scale.set(0.5, 1, 1);
    head.add(inner);
    head.add(mesh(new THREE.SphereGeometry(0.075, 12, 10), white, s * 0.1, 0.1, -0.24));
    head.add(mesh(new THREE.SphereGeometry(0.038, 10, 8), black, s * 0.1, 0.1, -0.3));
  }
  // Brow tuft of fur
  const tuft = mesh(new THREE.SphereGeometry(0.12, 10, 8), furDark, 0, 0.27, -0.05);
  tuft.scale.set(1.1, 0.6, 1);
  head.add(tuft);
  body.add(head);

  // Arms and legs swing around their joints
  const limb = (x: number, y: number, len: number, r: number, hand: boolean) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    g.add(mesh(new THREE.CapsuleGeometry(r, len, 4, 10), fur, 0, -len / 2 - r * 0.5, 0));
    const end = mesh(new THREE.SphereGeometry(r * 1.35, 10, 8), hand ? skin : skin, 0, -len - r * 1.2, hand ? 0 : -0.05);
    if (!hand) end.scale.set(1, 0.7, 1.4);
    g.add(end);
    body.add(g);
    return g;
  };
  const armL = limb(-0.34, 0.9, 0.3, 0.085, true);
  const armR = limb(0.34, 0.9, 0.3, 0.085, true);
  const legL = limb(-0.14, 0.42, 0.14, 0.1, false);
  const legR = limb(0.14, 0.42, 0.14, 0.1, false);

  // Curly tail, the part the camera sees most
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.45, 0.22),
    new THREE.Vector3(0, 0.3, 0.5),
    new THREE.Vector3(0, 0.5, 0.75),
    new THREE.Vector3(0, 0.85, 0.68),
    new THREE.Vector3(0, 0.95, 0.5),
  ]);
  const tail = mesh(new THREE.TubeGeometry(curve, 20, 0.055, 8), fur);
  body.add(tail);

  return { root, body, armL, armR, legL, legR, tail };
}

/** Poses the monkey. `run` is 0 (idle) .. 1 (full speed); `phase` advances while running. */
export function poseMonkey(rig: MonkeyRig, run: number, phase: number, airborne: boolean, vy: number): void {
  if (airborne) {
    const up = vy > 0;
    rig.armL.rotation.x = rig.armR.rotation.x = up ? -2.6 : -1.5;
    rig.armL.rotation.z = -0.4;
    rig.armR.rotation.z = 0.4;
    rig.legL.rotation.x = up ? -0.6 : 0.2;
    rig.legR.rotation.x = up ? 0.3 : -0.4;
    rig.body.rotation.x = up ? -0.05 : 0.1;
    return;
  }
  const swing = Math.sin(phase) * 1.0 * run;
  rig.armL.rotation.set(swing, 0, -0.1 * (1 - run));
  rig.armR.rotation.set(-swing, 0, 0.1 * (1 - run));
  rig.legL.rotation.set(-swing * 0.9, 0, 0);
  rig.legR.rotation.set(swing * 0.9, 0, 0);
  rig.body.rotation.x = -0.18 * run;
  rig.body.position.y = Math.abs(Math.sin(phase)) * 0.06 * run;
}

// --- Crates ---

const crateTextures = new Map<string, THREE.CanvasTexture>();

function crateTexture(kind: 'wood' | 'banana'): THREE.CanvasTexture {
  const cached = crateTextures.get(kind);
  if (cached) return cached;
  const tex = canvasTexture(128, (g, s) => {
    const base = kind === 'wood' ? '#c9953f' : '#d9862a';
    const dark = kind === 'wood' ? '#7c4f17' : '#7a3f10';
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    // planks
    g.strokeStyle = 'rgba(80,45,10,0.35)';
    g.lineWidth = 2;
    for (let y = 16; y < s; y += 16) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(s, y);
      g.stroke();
    }
    // frame
    g.strokeStyle = dark;
    g.lineWidth = 12;
    g.strokeRect(6, 6, s - 12, s - 12);
    if (kind === 'wood') {
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(10, 10);
      g.lineTo(s - 10, s - 10);
      g.moveTo(s - 10, 10);
      g.lineTo(10, s - 10);
      g.stroke();
    } else {
      g.fillStyle = '#fff3c4';
      g.font = 'bold 84px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('?', s / 2, s / 2 + 6);
    }
    // nails
    g.fillStyle = '#d8d2c4';
    for (const [x, y] of [[12, 12], [s - 12, 12], [12, s - 12], [s - 12, s - 12]]) {
      g.beginPath();
      g.arc(x, y, 4, 0, Math.PI * 2);
      g.fill();
    }
  });
  crateTextures.set(kind, tex);
  return tex;
}

export function makeCrate(kind: 'wood' | 'banana'): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ map: crateTexture(kind), roughness: 0.8 })
  );
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// --- Banana ---

const bananaGeo = new THREE.TorusGeometry(0.26, 0.075, 8, 18, Math.PI * 0.85);
const bananaMat = std(0xffd83a, { roughness: 0.45, emissive: 0x6a4a00, emissiveIntensity: 0.35 });

export function makeBanana(): THREE.Group {
  const g = new THREE.Group();
  const m = mesh(bananaGeo, bananaMat);
  m.rotation.z = Math.PI * 0.575;
  g.add(m);
  const tip = mesh(new THREE.SphereGeometry(0.05, 6, 6), std(0x5b3a14), 0.0, 0.26, 0);
  tip.position.set(Math.sin(Math.PI * 0.075) * -0.26, Math.cos(Math.PI * 0.075) * 0.26, 0);
  g.add(tip);
  return g;
}

// --- Crab ---

export interface CrabRig {
  root: THREE.Group;
  clawL: THREE.Group;
  clawR: THREE.Group;
}

export function makeCrab(color = 0xd8372a, darkColor = 0x9c2218): CrabRig {
  const shell = std(color, { roughness: 0.5 });
  const dark = std(darkColor);
  const white = std(0xffffff, { roughness: 0.4 });
  const black = std(0x111111, { roughness: 0.3 });
  const root = new THREE.Group();

  const body = mesh(new THREE.SphereGeometry(0.42, 18, 12), shell, 0, 0.32, 0);
  body.scale.set(1.2, 0.62, 0.9);
  root.add(body);

  for (const s of [-1, 1]) {
    const stalk = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), dark, s * 0.17, 0.6, -0.25);
    root.add(stalk);
    root.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), white, s * 0.17, 0.72, -0.26));
    root.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), black, s * 0.17, 0.72, -0.32));
  }

  const claw = (s: number) => {
    const g = new THREE.Group();
    g.position.set(s * 0.52, 0.45, -0.28);
    g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 6), dark, 0, -0.04, 0.0));
    const pincer = mesh(new THREE.SphereGeometry(0.2, 12, 10), shell, s * 0.12, 0.17, -0.06);
    pincer.scale.set(1, 0.8, 0.8);
    g.add(pincer);
    const notch = mesh(new THREE.ConeGeometry(0.08, 0.2, 6), dark, s * 0.12, 0.34, -0.06);
    g.add(notch);
    root.add(g);
    return g;
  };
  const clawL = claw(-1);
  const clawR = claw(1);

  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const leg = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 5), dark, s * 0.5, 0.14, -0.12 + i * 0.17);
      leg.rotation.z = s * 1.0;
      root.add(leg);
    }
  }
  return { root, clawL, clawR };
}

// --- Level decoration ---

export function makeTree(rand: () => number): THREE.Group {
  const g = new THREE.Group();
  const trunkH = 4 + rand() * 3;
  const trunkMat = std(0x7a5532);
  const trunk = mesh(new THREE.CylinderGeometry(0.28, 0.4, trunkH, 8), trunkMat, 0, trunkH / 2, 0);
  trunk.rotation.z = (rand() - 0.5) * 0.18;
  g.add(trunk);
  // rings on the trunk
  for (let y = 0.6; y < trunkH; y += 0.7) {
    const ring = mesh(new THREE.TorusGeometry(0.34 - (y / trunkH) * 0.08, 0.04, 5, 10), std(0x5d3f22), 0, y, 0);
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = false;
    g.add(ring);
  }
  const leafMat = std(0x2f9a3f, { side: THREE.DoubleSide });
  const leafMat2 = std(0x42b24d, { side: THREE.DoubleSide });
  const fronds = 7;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + rand();
    const leaf = mesh(new THREE.SphereGeometry(1, 10, 6), i % 2 ? leafMat : leafMat2);
    leaf.scale.set(1.9, 0.07, 0.5);
    const pivot = new THREE.Group();
    pivot.position.set(0, trunkH, 0);
    leaf.position.set(1.7, 0, 0);
    pivot.add(leaf);
    pivot.rotation.y = a;
    pivot.rotation.z = -0.35 - rand() * 0.25;
    g.add(pivot);
  }
  return g;
}

export function makeBush(rand: () => number): THREE.Group {
  const g = new THREE.Group();
  const mat = std(0x2c8a3a);
  const mat2 = std(0x3fa84a);
  for (let i = 0; i < 4; i++) {
    const r = 0.5 + rand() * 0.5;
    g.add(mesh(new THREE.SphereGeometry(r, 10, 8), i % 2 ? mat : mat2, (rand() - 0.5) * 1.2, r * 0.7, (rand() - 0.5) * 1.2));
  }
  return g;
}

export type WallStyle = 'jungle' | 'temple' | 'swamp' | 'rock' | 'lava' | 'ice' | 'garden' | 'dark' | 'reef';

/** Base colour, line colour and the kind of marking for the plainer wall styles. */
const WALL_PALETTES: Record<
  Exclude<WallStyle, 'jungle' | 'temple'>,
  { base: string; line: string; mark: string; kind: 'moss' | 'cracks' | 'glow' | 'frost' | 'vine' | 'rune' | 'polyp' }
> = {
  swamp: { base: '#5d6b45', line: '#2f3a22', mark: '#7fa04a', kind: 'moss' },
  rock: { base: '#8d8478', line: '#4d463c', mark: '#6a6258', kind: 'cracks' },
  lava: { base: '#3a2a2a', line: '#150c0c', mark: '#ff6a1a', kind: 'glow' },
  ice: { base: '#b9dff0', line: '#6aa8c8', mark: '#ffffff', kind: 'frost' },
  garden: { base: '#e9e4d2', line: '#a69f86', mark: '#4caf50', kind: 'vine' },
  dark: { base: '#2c3342', line: '#12151e', mark: '#6f86c8', kind: 'rune' },
  reef: { base: '#d97a9a', line: '#8f3a5a', mark: '#ffd1dc', kind: 'polyp' },
};

function plainWallTexture(style: Exclude<WallStyle, 'jungle' | 'temple'>): THREE.CanvasTexture {
  const pal = WALL_PALETTES[style];
  return canvasTexture(256, (g, s) => {
    g.fillStyle = pal.base;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`;
      g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
    }
    // stone blocks
    g.strokeStyle = pal.line;
    g.lineWidth = 4;
    g.strokeRect(2, 2, s - 4, s - 4);
    g.beginPath();
    g.moveTo(0, s / 2);
    g.lineTo(s, s / 2);
    g.moveTo(s / 2, 0);
    g.lineTo(s / 2, s / 2);
    g.moveTo(s / 4, s / 2);
    g.lineTo(s / 4, s);
    g.moveTo((s * 3) / 4, s / 2);
    g.lineTo((s * 3) / 4, s);
    g.stroke();
    g.strokeStyle = pal.mark;
    g.fillStyle = pal.mark;
    g.lineWidth = 3;
    const n = (a: number) => Math.random() * a;
    switch (pal.kind) {
      case 'moss':
        for (let i = 0; i < 14; i++) {
          g.globalAlpha = 0.5;
          g.beginPath();
          g.arc(n(s), n(s), 6 + n(18), 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
        break;
      case 'cracks':
        for (let i = 0; i < 6; i++) {
          g.beginPath();
          let x = n(s);
          let y = n(s);
          g.moveTo(x, y);
          for (let k = 0; k < 5; k++) g.lineTo((x += n(40) - 20), (y += n(40) - 10));
          g.stroke();
        }
        break;
      case 'glow':
        g.lineWidth = 4;
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          let x = n(s);
          let y = n(s);
          g.moveTo(x, y);
          for (let k = 0; k < 5; k++) g.lineTo((x += n(44) - 22), (y += n(44) - 12));
          g.stroke();
        }
        break;
      case 'frost':
        g.globalAlpha = 0.7;
        for (let i = 0; i < 9; i++) {
          g.beginPath();
          const x = n(s);
          const y = n(s);
          g.moveTo(x, y);
          g.lineTo(x + n(60) - 30, y + n(60) - 30);
          g.stroke();
        }
        g.globalAlpha = 1;
        break;
      case 'vine':
        g.lineWidth = 5;
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          const x = 30 + i * 90;
          g.moveTo(x, 0);
          for (let y = 0; y < s; y += 20) g.lineTo(x + Math.sin(y / 14) * 12, y);
          g.stroke();
          for (let y = 20; y < s; y += 40) {
            g.beginPath();
            g.ellipse(x + 10, y, 9, 5, 0.5, 0, Math.PI * 2);
            g.fill();
          }
        }
        break;
      case 'rune':
        g.lineWidth = 4;
        for (let i = 0; i < 4; i++) {
          const x = 30 + n(190);
          const y = 30 + n(190);
          g.beginPath();
          g.moveTo(x, y - 14);
          g.lineTo(x + 12, y + 10);
          g.lineTo(x - 12, y + 10);
          g.closePath();
          g.stroke();
        }
        break;
      case 'polyp':
        for (let i = 0; i < 18; i++) {
          g.beginPath();
          g.arc(n(s), n(s), 4 + n(8), 0, Math.PI * 2);
          g.fill();
        }
        break;
    }
  });
}

const wallTexCache = new Map<WallStyle, THREE.CanvasTexture>();

function wallTex(style: WallStyle): THREE.CanvasTexture {
  const hit = wallTexCache.get(style);
  if (hit) return hit;
  const tex =
    style !== 'jungle' && style !== 'temple'
      ? plainWallTexture(style)
      : style === 'jungle'
      ? canvasTexture(256, (g, s) => {
          g.fillStyle = '#b98a4e';
          g.fillRect(0, 0, s, s);
          g.strokeStyle = '#6d4a22';
          g.lineWidth = 6;
          g.strokeRect(3, 3, s - 6, s - 6);
          // carved glyphs: a spiral, steps and an eye
          g.lineWidth = 8;
          g.beginPath();
          g.moveTo(s / 2, s / 2);
          for (let i = 1; i < 18; i++) {
            const a = i * 0.9;
            const r = i * 5.5;
            g.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r);
          }
          g.stroke();
          g.fillStyle = '#6d4a22';
          for (let i = 0; i < 5; i++) g.fillRect(24 + i * 14, s - 30 - i * 10, 14, 10 + i * 10);
          g.beginPath();
          g.arc(s - 50, 50, 14, 0, Math.PI * 2);
          g.fill();
        })
      : canvasTexture(256, (g, s) => {
          // Sandstone with a painted band and hieroglyphs, like an Egyptian-style hall
          g.fillStyle = '#d2a35c';
          g.fillRect(0, 0, s, s);
          for (let i = 0; i < 400; i++) {
            g.fillStyle = `rgba(120,80,30,${Math.random() * 0.12})`;
            g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
          }
          g.fillStyle = '#2f8f5a';
          g.fillRect(0, 0, s, 14);
          g.fillStyle = '#c0392b';
          g.fillRect(0, 14, s, 8);
          g.fillStyle = '#e8c03a';
          g.fillRect(0, 22, s, 5);
          g.strokeStyle = '#6a4318';
          g.fillStyle = '#6a4318';
          g.lineWidth = 6;
          // eye of the god
          g.beginPath();
          g.ellipse(70, 90, 32, 16, 0, 0, Math.PI * 2);
          g.stroke();
          g.beginPath();
          g.arc(70, 90, 8, 0, Math.PI * 2);
          g.fill();
          g.beginPath();
          g.moveTo(70, 106);
          g.lineTo(60, 140);
          g.stroke();
          // ankh
          g.beginPath();
          g.ellipse(180, 80, 14, 20, 0, 0, Math.PI * 2);
          g.stroke();
          g.beginPath();
          g.moveTo(180, 100);
          g.lineTo(180, 170);
          g.moveTo(155, 124);
          g.lineTo(205, 124);
          g.stroke();
          // wavy water and bird
          g.beginPath();
          for (let x = 20; x < 120; x += 10) g.lineTo(x, 190 + ((x / 10) % 2) * 10);
          g.stroke();
          g.beginPath();
          g.moveTo(150, 215);
          g.lineTo(175, 195);
          g.lineTo(205, 215);
          g.lineTo(175, 225);
          g.closePath();
          g.stroke();
          g.strokeStyle = 'rgba(90,55,20,0.5)';
          g.lineWidth = 3;
          g.strokeRect(2, 2, s - 4, s - 4);
        });
  wallTexCache.set(style, tex);
  return tex;
}

export function makeWallBlock(w: number, h: number, d: number, style: WallStyle = 'jungle'): THREE.Mesh {
  const tex = wallTex(style).clone();
  tex.needsUpdate = true;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(1, Math.round(d / 2.5)), Math.max(1, Math.round(h / 2.5)));
  const face = () => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  const cap = () =>
    new THREE.MeshStandardMaterial({
      color: style === 'jungle' ? 0x9a7240 : style === 'temple' ? 0xb98a4a : WALL_PALETTES[style].line,
      roughness: 0.9,
    });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [face(), face(), cap(), cap(), face(), face()]);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export type GroundStyle = 'sand' | 'tile' | 'mud' | 'rock' | 'lava' | 'ice' | 'grass' | 'dark' | 'coral';

const GROUND_PALETTES: Record<Exclude<GroundStyle, 'sand' | 'tile'>, { base: string; speck: string; line?: string; side: number }> = {
  mud: { base: '#6f6a3e', speck: '80,90,40', side: 0x4a4a28 },
  rock: { base: '#a39a8c', speck: '60,55,50', line: 'rgba(70,64,56,0.5)', side: 0x6d665c },
  lava: { base: '#4a3838', speck: '255,110,30', line: 'rgba(255,110,30,0.55)', side: 0x2a1c1c },
  ice: { base: '#cfeaf6', speck: '255,255,255', line: 'rgba(110,170,200,0.5)', side: 0x8fc0da },
  grass: { base: '#86c25a', speck: '40,110,40', side: 0x7b5a34 },
  dark: { base: '#3d4458', speck: '20,24,36', line: 'rgba(120,140,200,0.25)', side: 0x232836 },
  coral: { base: '#e8c9a0', speck: '200,120,140', side: 0xb87a8a },
};

const groundTexCache = new Map<GroundStyle, THREE.CanvasTexture>();

function groundTex(style: GroundStyle): THREE.CanvasTexture {
  const hit = groundTexCache.get(style);
  if (hit) return hit;
  const tex = canvasTexture(256, (g, s) => {
    if (style !== 'sand' && style !== 'tile') {
      const pal = GROUND_PALETTES[style];
      g.fillStyle = pal.base;
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = `rgba(${pal.speck},${Math.random() * 0.25})`;
        g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 4, 2 + Math.random() * 4);
      }
      if (pal.line) {
        g.strokeStyle = pal.line;
        g.lineWidth = 3;
        g.strokeRect(2, 2, s / 2 - 4, s / 2 - 4);
        g.strokeRect(s / 2 + 2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
        g.strokeRect(s / 2 + 2, 2, s / 2 - 4, s / 2 - 4);
        g.strokeRect(2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
      }
    } else if (style === 'sand') {
      g.fillStyle = '#d9b46c';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const v = 170 + Math.random() * 60;
        g.fillStyle = `rgba(${v},${v - 30},${v - 90},0.35)`;
        g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 3, 2 + Math.random() * 3);
      }
      g.strokeStyle = 'rgba(120,85,40,0.25)';
      g.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        g.beginPath();
        g.arc(Math.random() * s, Math.random() * s, 6 + Math.random() * 10, 0, Math.PI * 2);
        g.stroke();
      }
    } else {
      g.fillStyle = '#e6cc92';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 500; i++) {
        g.fillStyle = `rgba(150,110,50,${Math.random() * 0.1})`;
        g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
      }
      g.strokeStyle = 'rgba(120,85,40,0.55)';
      g.lineWidth = 4;
      g.strokeRect(2, 2, s / 2 - 4, s / 2 - 4);
      g.strokeRect(s / 2 + 2, 2, s / 2 - 4, s / 2 - 4);
      g.strokeRect(2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
      g.strokeRect(s / 2 + 2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
    }
  });
  groundTexCache.set(style, tex);
  return tex;
}

/** A slab of path: textured top, earth or stone sides, a coloured trim along its long edges. */
export function makeSlab(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  top: number,
  thick = 3,
  ground: GroundStyle = 'sand',
  trimColor = 0x3f9a3c
): THREE.Group {
  const w = x1 - x0;
  const d = z1 - z0;
  const g = new THREE.Group();
  const tex = groundTex(ground).clone();
  tex.needsUpdate = true;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(1, w / 4), Math.max(1, d / 4));
  const side = new THREE.MeshStandardMaterial({
    color: ground === 'sand' ? 0x7b5a34 : ground === 'tile' ? 0x9a7a48 : GROUND_PALETTES[ground].side,
    roughness: 1,
  });
  const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(w, thick, d), [side, side, topMat, side, side, side]);
  block.position.set((x0 + x1) / 2, top - thick / 2, (z0 + z1) / 2);
  block.receiveShadow = true;
  block.castShadow = true;
  g.add(block);
  const trim = std(trimColor);
  for (const gx of [x0 + 0.2, x1 - 0.2]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, d), trim);
    strip.position.set(gx, top + 0.01, (z0 + z1) / 2);
    strip.receiveShadow = true;
    g.add(strip);
  }
  return g;
}

export function makeCheckpoint(): { root: THREE.Group; setActive: (on: boolean) => void } {
  const root = new THREE.Group();
  const stone = std(0x8d8070);
  root.add(mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.3, 8), stone, 0, 0.15, 0));
  root.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 8), std(0x6a4a2a), 0, 1.5, 0));
  const flagMat = std(0xd23a2a, { side: THREE.DoubleSide, emissive: 0x000000 });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), flagMat);
  flag.position.set(0.47, 2.25, 0);
  root.add(flag);
  return {
    root,
    setActive(on) {
      flagMat.color.set(on ? 0x35c05a : 0xd23a2a);
      flagMat.emissive.set(on ? 0x0a4a1a : 0x000000);
    },
  };
}

export function makeGoal(): THREE.Group {
  const g = new THREE.Group();
  const stone = std(0x9a8a74);
  g.add(mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.7, 10), stone, 0, 0.35, 0));
  g.add(mesh(new THREE.CylinderGeometry(1.0, 1.2, 0.5, 10), std(0xb4a58c), 0, 0.95, 0));
  const big = makeBanana();
  big.scale.setScalar(3.2);
  big.position.set(0, 2.4, 0);
  big.name = 'goalBanana';
  g.add(big);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.06, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.7 })
  );
  ring.position.y = 2.4;
  ring.name = 'goalRing';
  g.add(ring);
  const light = new THREE.PointLight(0xffe08a, 8, 12);
  light.position.set(0, 2.6, 0);
  g.add(light);
  return g;
}

export function skyTexture(top: string, mid: string, bottom: string): THREE.CanvasTexture {
  return canvasTexture(256, (g, s) => {
    const grad = g.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, top);
    grad.addColorStop(0.55, mid);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });
}

/** A stone block that sweeps across the corridor; jump over it or time it. Origin at its base centre. */
export function makeCrusher(w: number, h: number, d: number, style: WallStyle = 'temple'): THREE.Group {
  const g = new THREE.Group();
  const block = makeWallBlock(w, h, d, style);
  block.position.y = h / 2;
  g.add(block);
  const spike = new THREE.ConeGeometry(0.14, 0.5, 6);
  const mat = std(0xcfc8b8, { roughness: 0.5 });
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      g.add(mesh(spike, mat, (i * w) / 3.4, h + 0.25, (j * d) / 3.4));
    }
  }
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.04, 0.16, d + 0.04),
    new THREE.MeshStandardMaterial({ color: 0xc0392b, emissive: 0x501008, emissiveIntensity: 0.5 })
  );
  band.position.y = h * 0.5;
  g.add(band);
  return g;
}

/** A wall torch with a glowing flame (no real light, so it stays cheap on phones). */
export function makeTorch(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.8, 6), std(0x5a3a1c), 0, 0, 0));
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffb347 })
  );
  flame.position.y = 0.55;
  flame.scale.y = 1.4;
  flame.name = 'flame';
  g.add(flame);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xff8c1a, transparent: true, opacity: 0.25 })
  );
  glow.position.y = 0.55;
  g.add(glow);
  return g;
}

/** A strip of stone spikes. Origin at the centre of its base, standing on y = 0. */
export function makeSpikes(w: number, d: number, palette: [number, number, number] = [0x4a4036, 0xcfc8b8, 0xc0392b]): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(w, 0.12, d), std(palette[0]), 0, 0.06, 0));
  const spike = new THREE.ConeGeometry(0.17, 0.75, 6);
  const mat = std(palette[1], { roughness: 0.5 });
  const tip = std(palette[2], { roughness: 0.5, emissive: palette[2], emissiveIntensity: 0.15 });
  const cols = Math.max(1, Math.floor(w / 0.55));
  const rows = Math.max(1, Math.floor(d / 0.55));
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = -w / 2 + ((i + 0.5) * w) / cols;
      const z = -d / 2 + ((j + 0.5) * d) / rows;
      g.add(mesh(spike, (i + j) % 5 === 0 ? tip : mat, x, 0.12 + 0.375, z));
    }
  }
  return g;
}

/** A floating stone block that slides. Origin at the centre of its top face. */
export function makeMover(w: number, d: number, thick: number): THREE.Group {
  const g = new THREE.Group();
  const block = makeWallBlock(w, thick, d);
  block.position.y = -thick / 2;
  g.add(block);
  const trim = std(0xfde047, { emissive: 0x6a5500, emissiveIntensity: 0.4 });
  for (const s of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, 0.18), trim);
    bar.position.set(0, 0.02, s * (d / 2 - 0.12));
    g.add(bar);
  }
  return g;
}
