/**
 * Pick-ups, hazards and stage objects: bananas, power-ups, mushrooms,
 * thorns, spikes, vines, updrafts, checkpoints and the goal.
 */
import {
  RuntimeCoconut,
  RuntimeMushroom,
  RuntimePowerUp,
  RuntimeSpikeTrap,
  RuntimeTreasure,
  RuntimeUpdraft,
  RuntimeVine,
} from '../runtime';
import { PowerUpKind, StageDefinition, WorldKey } from '../types';
import { drawMiniStar, drawSingleBananaShape, roundRect, shade } from './draw';

export function drawMushroom(ctx: CanvasRenderingContext2D, m: RuntimeMushroom, wk: WorldKey, time: number): void {
  const squash = m.bounceAnim > 0 ? Math.sin(m.bounceAnim * Math.PI) * 0.32 : 0;
  const capW = m.w * (1 + squash * 0.45);
  const capH = 16 * (1 - squash);
  const cx = m.x + m.w / 2;
  const baseY = m.y + m.h;
  if (wk !== 'jungle') {
    drawWorldBouncer(ctx, cx, baseY, capW, capH, squash, m.bounceAnim, wk, time);
    return;
  }

  // Stem
  ctx.fillStyle = '#FDE6C4';
  roundRect(ctx, cx - 9, baseY - 14, 18, 14, 4);
  ctx.fill();

  // Springy cap
  ctx.fillStyle = '#E11D48';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 12 - capH * 0.35, capW / 2, capH, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();

  // Cap rim
  ctx.fillStyle = '#BE123C';
  roundRect(ctx, cx - capW / 2, baseY - 14, capW, 5, 2.5);
  ctx.fill();

  // Cream spots
  ctx.fillStyle = '#FFFBEB';
  ctx.beginPath();
  ctx.arc(cx - capW * 0.22, baseY - 16 - capH * 0.3, 4, 0, Math.PI * 2);
  ctx.arc(cx + capW * 0.05, baseY - 18 - capH * 0.45, 5, 0, Math.PI * 2);
  ctx.arc(cx + capW * 0.25, baseY - 15 - capH * 0.25, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

export function drawThorns(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, wk: WorldKey, time: number): void {
  if (wk !== 'jungle') {
    drawWorldHazard(ctx, x, y, w, h, wk, time);
    return;
  }
  const count = Math.max(3, Math.floor(w / 14));
  const step = w / count;

  // Dark bramble base
  ctx.fillStyle = '#2A181D';
  roundRect(ctx, x, y + h - 7, w, 7, 3);
  ctx.fill();

  for (let i = 0; i < count; i++) {
    const sx = x + i * step;
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(sx + 1, y + h - 4);
    ctx.lineTo(sx + step / 2, y);
    ctx.lineTo(sx + step - 1, y + h - 4);
    ctx.closePath();
    ctx.fill();

    // Bright crimson thorn tip highlight for instant readability
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.moveTo(sx + step * 0.34, y + h * 0.42);
    ctx.lineTo(sx + step / 2, y);
    ctx.lineTo(sx + step * 0.66, y + h * 0.42);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawBanana(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bunch: boolean,
  time: number
): void {
  const bob = Math.sin(time * 4.2) * 4;
  ctx.save();
  ctx.translate(x, y + bob);

  // Warm glow
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, bunch ? 28 : 20);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, bunch ? 28 : 20, 0, Math.PI * 2);
  ctx.fill();

  if (bunch) {
    drawSingleBananaShape(ctx, -6, 2, -0.35, 0.92);
    drawSingleBananaShape(ctx, 6, 2, 0.25, 0.92);
    drawSingleBananaShape(ctx, 0, -2, -0.05, 1.0);
  } else {
    drawSingleBananaShape(ctx, 0, 0, Math.sin(time * 2.5) * 0.14, 1.0);
  }
  ctx.restore();
}

const POWER_UP_COLORS: Record<PowerUpKind, { core: string; rim: string; glow: string }> = {
  magnet: { core: '#F43F5E', rim: '#FFE4E6', glow: 'rgba(244, 63, 94, 0.45)' },
  shield: { core: '#38BDF8', rim: '#E0F2FE', glow: 'rgba(56, 189, 248, 0.45)' },
  speed: { core: '#F59E0B', rim: '#FEF3C7', glow: 'rgba(245, 158, 11, 0.5)' },
};

/** A floating glass orb with the power-up's icon inside. */
export function drawPowerUp(ctx: CanvasRenderingContext2D, pu: RuntimePowerUp, time: number): void {
  const c = POWER_UP_COLORS[pu.kind];
  const bob = Math.sin(time * 3.4) * 5;
  const pulse = 1 + Math.sin(time * 6) * 0.06;
  ctx.save();
  ctx.translate(pu.x, pu.y + bob);

  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
  glow.addColorStop(0, c.glow);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(pulse, pulse);
  // Orb body
  const body = ctx.createRadialGradient(-5, -6, 2, 0, 0, 19);
  body.addColorStop(0, c.rim);
  body.addColorStop(0.35, c.core);
  body.addColorStop(1, shade(c.core));
  ctx.fillStyle = body;
  ctx.strokeStyle = c.rim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawPowerUpIcon(ctx, pu.kind, '#FFFFFF');

  // Glass highlight
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-7, -9, 5, 3, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Icon centred on 0,0, about 20 px across. */
function drawPowerUpIcon(ctx: CanvasRenderingContext2D, kind: PowerUpKind, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'magnet') {
    // Horseshoe magnet
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-6, 1);
    ctx.arc(0, 1, 6, Math.PI, 0, true);
    ctx.lineTo(6, -8);
    ctx.stroke();
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(-8.5, -10, 5, 4);
    ctx.fillRect(3.5, -10, 5, 4);
  } else if (kind === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, -6.5);
    ctx.quadraticCurveTo(8, 5, 0, 10);
    ctx.quadraticCurveTo(-8, 5, -8, -6.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(4, -3.5);
    ctx.quadraticCurveTo(4, 3, 0, 5.5);
    ctx.closePath();
    ctx.fill();
  } else {
    // Lightning bolt
    ctx.beginPath();
    ctx.moveTo(2.5, -11);
    ctx.lineTo(-6.5, 1.5);
    ctx.lineTo(-0.5, 1.5);
    ctx.lineTo(-2.5, 11);
    ctx.lineTo(6.5, -1.5);
    ctx.lineTo(0.5, -1.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Golden monkey idol on a little pedestal, glinting. */
export function drawTreasure(ctx: CanvasRenderingContext2D, tr: RuntimeTreasure, time: number): void {
  const bob = Math.sin(time * 2.4) * 3;
  ctx.save();
  ctx.translate(tr.x, tr.y + bob);
  const glow = ctx.createRadialGradient(0, -4, 2, 0, -4, 30);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-30, -34, 60, 60);
  // Pedestal
  ctx.fillStyle = '#A16207';
  ctx.fillRect(-11, 10, 22, 6);
  // Body and head
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#A16207';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 3, 9, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -9, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Ears
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 8.5, -10, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Face
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.ellipse(0, -7, 5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#A16207';
  ctx.fillRect(-3, -11, 1.8, 1.8);
  ctx.fillRect(1.2, -11, 1.8, 1.8);
  // Glint
  const k = (time * 0.8) % 1;
  if (k < 0.3) {
    ctx.fillStyle = `rgba(255, 255, 255, ${1 - k / 0.3})`;
    drawMiniStar(ctx, 6, -14, 3.5);
    ctx.fill();
  }
  ctx.restore();
}

const SPIKE_CYCLE = 2.6;

export function drawSpikeTrap(ctx: CanvasRenderingContext2D, sp: RuntimeSpikeTrap, time: number): void {
  // Height 0..1: hidden 0-1.2 s, rattling tips 1.2-1.6 s, up 1.6-2.6 s
  const t = sp.t % SPIKE_CYCLE;
  let k = 0;
  if (t >= 1.2 && t < 1.6) k = 0.18 + Math.sin(time * 60) * 0.05;
  else if (t >= 1.6) k = Math.min(1, (t - 1.6) / 0.08) * (t > 2.45 ? Math.max(0, (SPIKE_CYCLE - t) / 0.15) : 1);
  if (sp.fire) {
    drawGeyser(ctx, sp, k, t, time);
    return;
  }
  ctx.save();
  // Slot in the floor
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  if (sp.ice) ctx.fillStyle = 'rgba(14, 116, 144, 0.5)';
  ctx.fillRect(sp.x - 2, sp.y - 2, sp.w + 4, 4);
  if (k > 0) {
    const h = 24 * k;
    ctx.fillStyle = sp.ice ? '#BAE6FD' : '#D6D3D1';
    ctx.strokeStyle = sp.ice ? '#0284C7' : '#57534E';
    ctx.lineWidth = 1.5;
    const n = Math.max(2, Math.round(sp.w / 12));
    const sw = sp.w / n;
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.moveTo(sp.x + i * sw, sp.y);
      ctx.lineTo(sp.x + i * sw + sw / 2, sp.y - h);
      ctx.lineTo(sp.x + (i + 1) * sw, sp.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Volcano vent: glowing crack, sputters when about to blow, then a column of fire. */
function drawGeyser(ctx: CanvasRenderingContext2D, sp: RuntimeSpikeTrap, k: number, t: number, time: number): void {
  ctx.save();
  const cx = sp.x + sp.w / 2;
  // Glowing vent in the floor
  ctx.fillStyle = t >= 1.2 ? '#F97316' : 'rgba(249, 115, 22, 0.55)';
  ctx.fillRect(sp.x + 6, sp.y - 3, sp.w - 12, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(sp.x + 2, sp.y - 1, sp.w - 4, 3);
  if (t >= 1.2 && t < 1.6) {
    // Sputtering sparks: warning
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 4; i++) {
      const ph = (time * 3 + i * 0.27) % 1;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2.3 + time * 9) * 12, sp.y - 4 - ph * 22, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (k > 0.25) {
    const h = 64 * k;
    const g = ctx.createLinearGradient(0, sp.y - h, 0, sp.y);
    g.addColorStop(0, 'rgba(254, 240, 138, 0)');
    g.addColorStop(0.3, 'rgba(253, 186, 116, 0.9)');
    g.addColorStop(1, 'rgba(239, 68, 68, 0.95)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sp.x + 6, sp.y);
    for (let i = 0; i <= 6; i++) {
      const fx = sp.x + 6 + ((sp.w - 12) * i) / 6;
      const fy = sp.y - h * (0.75 + 0.25 * Math.sin(time * 18 + i * 1.7)) * (i % 2 === 0 ? 1 : 0.82);
      ctx.lineTo(fx, fy);
    }
    ctx.lineTo(sp.x + sp.w - 6, sp.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawCheckpoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  active: boolean,
  time: number
): void {
  ctx.save();
  // Stone base
  ctx.fillStyle = '#475569';
  roundRect(ctx, x - 16, y - 10, 32, 10, 4);
  ctx.fill();

  // Totem pole
  ctx.fillStyle = '#78350F';
  roundRect(ctx, x - 5, y - 64, 10, 56, 3);
  ctx.fill();

  // Fluttering banner
  const wave = Math.sin(time * 5) * 3;
  ctx.fillStyle = active ? '#10B981' : '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(x + 4, y - 62);
  ctx.lineTo(x + 36, y - 54 + wave);
  ctx.lineTo(x + 4, y - 42);
  ctx.closePath();
  ctx.fill();

  // Carved sun emblem at top
  ctx.fillStyle = active ? '#FDE047' : '#CBD5E1';
  ctx.beginPath();
  ctx.arc(x, y - 68, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGoalShrine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cleared: boolean,
  locked: boolean,
  time: number
): void {
  ctx.save();
  // Carved archway pillars
  ctx.fillStyle = '#57534E';
  roundRect(ctx, x - 34, y - 84, 14, 84, 4);
  ctx.fill();
  roundRect(ctx, x + 20, y - 84, 14, 84, 4);
  ctx.fill();

  // Lintel beam
  ctx.fillStyle = '#78716C';
  roundRect(ctx, x - 42, y - 96, 84, 16, 6);
  ctx.fill();

  if (locked) {
    // Shimmering barrier across shrine until Gorilla Boss is defeated
    const pulse = 0.35 + Math.sin(time * 6) * 0.15;
    ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
    roundRect(ctx, x - 20, y - 80, 40, 80, 4);
    ctx.fill();
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 62);
    ctx.lineTo(x + 16, y - 22);
    ctx.moveTo(x + 16, y - 62);
    ctx.lineTo(x - 16, y - 22);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Glowing golden crown banana totem floating inside arch
  const hover = Math.sin(time * 3.4) * 5;
  const glow = ctx.createRadialGradient(x, y - 46 + hover, 4, x, y - 46 + hover, 44);
  glow.addColorStop(0, cleared ? 'rgba(16, 185, 129, 0.75)' : 'rgba(250, 204, 21, 0.65)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 46 + hover, 44, 0, Math.PI * 2);
  ctx.fill();

  // Crown emblem
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 34 + hover);
  ctx.lineTo(x - 18, y - 54 + hover);
  ctx.lineTo(x - 8, y - 44 + hover);
  ctx.lineTo(x, y - 58 + hover);
  ctx.lineTo(x + 8, y - 44 + hover);
  ctx.lineTo(x + 18, y - 54 + hover);
  ctx.lineTo(x + 16, y - 34 + hover);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawSwingingVine(
  ctx: CanvasRenderingContext2D,
  v: RuntimeVine,
  theme: StageDefinition['theme'],
  time: number
): void {
  const tipX = v.anchorX + Math.sin(v.angle) * v.length;
  const tipY = v.anchorY + Math.cos(v.angle) * v.length;

  ctx.save();
  // Branch canopy mount
  ctx.fillStyle = theme.trunkColor;
  ctx.beginPath();
  ctx.arc(v.anchorX, v.anchorY, 8, 0, Math.PI * 2);
  ctx.fill();

  // Braided liana rope
  ctx.strokeStyle = '#3F6212';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(v.anchorX, v.anchorY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  ctx.strokeStyle = '#84CC16';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(v.anchorX, v.anchorY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  // Leafy grab handle knot at tip
  const knotGlow = 0.35 + Math.sin(time * 4 + v.anchorX) * 0.12;
  ctx.fillStyle = `rgba(190, 242, 100, ${knotGlow})`;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#65A30D';
  ctx.beginPath();
  ctx.arc(tipX, tipY, 7, 0, Math.PI * 2);
  ctx.fill();

  // Small leaves along vine
  for (const t of [0.32, 0.66]) {
    const lx = v.anchorX + Math.sin(v.angle) * v.length * t;
    const ly = v.anchorY + Math.cos(v.angle) * v.length * t;
    ctx.fillStyle = '#4D7C0F';
    ctx.beginPath();
    ctx.ellipse(lx + 7, ly, 7, 3.5, v.angle + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawUpdraft(
  ctx: CanvasRenderingContext2D,
  ud: RuntimeUpdraft,
  time: number
): void {
  ctx.save();
  // Rising wind column gradient
  const grad = ctx.createLinearGradient(0, ud.y + ud.h, 0, ud.y);
  grad.addColorStop(0, 'rgba(167, 243, 208, 0.32)');
  grad.addColorStop(0.6, 'rgba(204, 251, 241, 0.18)');
  grad.addColorStop(1, 'rgba(204, 251, 241, 0)');
  ctx.fillStyle = grad;
  roundRect(ctx, ud.x, ud.y, ud.w, ud.h, 12);
  ctx.fill();

  // Animated upward wind streaks
  ctx.strokeStyle = 'rgba(236, 253, 245, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const laneX = ud.x + ud.w * (0.2 + i * 0.2) + Math.sin(time * 4 + i) * 4;
    const cycle = ((time * 1.4 + i * 0.27) % 1);
    const bottomY = ud.y + ud.h - cycle * (ud.h - 24);
    const topY = Math.max(ud.y, bottomY - 36);
    ctx.globalAlpha = (1 - cycle) * 0.85;
    ctx.beginPath();
    ctx.moveTo(laneX, bottomY);
    ctx.lineTo(laneX, topY);
    ctx.stroke();
  }

  // Stone vent base
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#334155';
  roundRect(ctx, ud.x - 4, ud.y + ud.h - 10, ud.w + 8, 12, 4);
  ctx.fill();
  ctx.fillStyle = '#5EEAD4';
  roundRect(ctx, ud.x + 6, ud.y + ud.h - 10, ud.w - 12, 4, 2);
  ctx.fill();

  ctx.restore();
}

export function drawRollingCoconut(ctx: CanvasRenderingContext2D, c: RuntimeCoconut, wk: WorldKey): void {
  ctx.save();
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;
  const r = c.w / 2;

  ctx.translate(cx, cy);
  ctx.rotate(c.rotation);
  if (wk !== 'jungle') {
    drawWorldRoller(ctx, r, wk);
    ctx.restore();
    return;
  }

  // Spiky studs around rim
  ctx.fillStyle = '#F43F5E';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-3.5, -r + 2);
    ctx.lineTo(0, -r - 5);
    ctx.lineTo(3.5, -r + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Carved dark coconut boulder body
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.arc(-2, -2, r - 5, 0, Math.PI * 2);
  ctx.fill();

  // Three coconut eyes / wood grain rings
  ctx.fillStyle = '#290F02';
  ctx.beginPath();
  ctx.arc(-4, -4, 2.5, 0, Math.PI * 2);
  ctx.arc(4, -3, 2.5, 0, Math.PI * 2);
  ctx.arc(0, 4, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Rolling hazard role (coconut in the jungle). Drawn rotated, radius r. */
export function drawWorldRoller(ctx: CanvasRenderingContext2D, r: number, wk: WorldKey): void {
  if (wk === 'garden') {
    // Watermelon
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 3;
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * Math.abs(Math.sin(a + 1.2)) * 0.9 + 2, r - 1, 0, -Math.PI / 2, Math.PI / 2, a < 0);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(187, 247, 208, 0.45)';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (wk === 'swamp') {
    // Log end: bark rim and growth rings
    ctx.fillStyle = '#3F2A14';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A16207';
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#713F12';
    ctx.lineWidth = 1.5;
    for (const k of [0.65, 0.4, 0.15]) {
      ctx.beginPath();
      ctx.arc(1, 1, (r - 4) * k, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#4D7C0F';
    ctx.fillRect(-r * 0.6, -r, r * 0.8, 3);
    return;
  }
  if (wk === 'ice') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(147, 197, 253, 0.5)';
    ctx.beginPath();
    ctx.arc(3, 3, r * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#BAE6FD';
    for (const [x, y] of [[4, -6], [-6, 5], [7, 6]]) ctx.fillRect(x, y, 2, 2);
    return;
  }
  const look = {
    mountains: ['#57534E', '#78716C', '#44403C'],
    temple: ['#A16207', '#CA8A04', '#713F12'],
    volcano: ['#1C1917', '#292524', '#F97316'],
  }[wk as 'mountains' | 'temple' | 'volcano'];
  // Rough rock outline
  ctx.fillStyle = look[0];
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rr = r * (i % 2 === 0 ? 1 : 0.88);
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = look[1];
  ctx.beginPath();
  ctx.arc(-2, -2, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = look[2];
  ctx.lineWidth = wk === 'volcano' ? 2.5 : 2;
  ctx.beginPath();
  if (wk === 'temple') {
    // Carved spiral glyph
    for (let k = 0; k < 18; k++) {
      const a = k * 0.6;
      const rr = 2 + k * 0.45;
      if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
  } else {
    ctx.moveTo(-r * 0.5, -r * 0.2);
    ctx.lineTo(0, r * 0.1);
    ctx.lineTo(r * 0.3, -r * 0.4);
    ctx.moveTo(0, r * 0.1);
    ctx.lineTo(r * 0.1, r * 0.6);
  }
  ctx.stroke();
}

/** Ground hazard role (thorn bush in the jungle). */
function drawWorldHazard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, wk: WorldKey, time: number): void {
  ctx.save();
  const base = y + h;
  if (wk === 'water') {
    // Sea urchins
    const n = Math.max(2, Math.floor(w / 22));
    for (let i = 0; i < n; i++) {
      const cx = x + (i + 0.5) * (w / n);
      const cy = base - 8;
      ctx.strokeStyle = '#4C1D95';
      ctx.lineWidth = 2;
      for (let k = 0; k < 10; k++) {
        const a = Math.PI + (k / 9) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
        ctx.stroke();
      }
      ctx.fillStyle = '#6D28D9';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (wk === 'garden') {
    // Thistle patch: spiky leaves and purple flower heads
    const n = Math.max(3, Math.floor(w / 16));
    for (let i = 0; i < n; i++) {
      const sx = x + (i + 0.5) * (w / n);
      const sway = Math.sin(time * 2 + i) * 1.5;
      ctx.strokeStyle = '#3F6212';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, base);
      ctx.lineTo(sx + sway, base - h + 4);
      ctx.stroke();
      ctx.fillStyle = '#4D7C0F';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx, base - 6);
        ctx.lineTo(sx + s * 8, base - 11);
        ctx.lineTo(sx + s * 3, base - 4);
        ctx.fill();
      }
      ctx.fillStyle = '#A21CAF';
      ctx.beginPath();
      ctx.arc(sx + sway, base - h + 2, 4, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#65A30D';
      ctx.beginPath();
      ctx.arc(sx + sway, base - h + 4, 3.5, 0, Math.PI);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (wk === 'swamp' || wk === 'volcano') {
    // Poison puddle / lava pool, bubbling
    const swamp = wk === 'swamp';
    ctx.fillStyle = swamp ? '#3F6212' : '#7C2D12';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, base - 4, w / 2 + 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = swamp ? '#84CC16' : '#F97316';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, base - 5, w / 2, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = swamp ? '#D9F99D' : '#FDE047';
    for (let i = 0; i < 4; i++) {
      const ph = (time * 1.4 + i * 0.29) % 1;
      ctx.globalAlpha = 1 - ph;
      ctx.beginPath();
      ctx.arc(x + 8 + ((i * 37) % Math.max(10, w - 16)), base - 6 - ph * 18, 2.5 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const look = {
    mountains: ['#44403C', '#A8A29E'],
    temple: ['#57534E', '#E7E5E4'],
    ice: ['#0EA5E9', '#E0F2FE'],
  }[wk as 'mountains' | 'temple' | 'ice'];
  const count = Math.max(3, Math.floor(w / 13));
  const step = w / count;
  if (wk === 'temple') {
    ctx.fillStyle = '#78716C';
    ctx.fillRect(x - 2, base - 6, w + 4, 6);
  }
  for (let i = 0; i < count; i++) {
    const sx = x + i * step;
    const hh = wk === 'mountains' ? h * (0.7 + ((i * 37) % 10) / 30) : h;
    ctx.fillStyle = look[0];
    ctx.beginPath();
    ctx.moveTo(sx + 1, base - (wk === 'temple' ? 6 : 0));
    ctx.lineTo(sx + step * (wk === 'mountains' ? 0.4 : 0.5), base - hh);
    ctx.lineTo(sx + step - 1, base - (wk === 'temple' ? 6 : 0));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = look[1];
    ctx.beginPath();
    ctx.moveTo(sx + step * 0.38, base - hh * 0.45);
    ctx.lineTo(sx + step * (wk === 'mountains' ? 0.4 : 0.5), base - hh);
    ctx.lineTo(sx + step * 0.55, base - hh * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Bounce pad role (mushroom in the jungle). */
function drawWorldBouncer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  capW: number,
  capH: number,
  squash: number,
  anim: number,
  wk: WorldKey,
  time: number
): void {
  ctx.save();
  if (wk === 'garden') {
    // Sunflower springboard
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 14 + squash * 6);
    ctx.stroke();
    const fy = baseY - 18 + squash * 6;
    ctx.fillStyle = '#FACC15';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * capW * 0.32, fy + Math.sin(a) * 6, capW * 0.14, 3.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.ellipse(cx, fy, capW * 0.22, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (wk === 'swamp') {
    // Lotus flower on a lily pad
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 3, capW / 2 + 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(cx + i * 6, baseY - 6);
      ctx.rotate(i * 0.35);
      ctx.fillStyle = i % 2 === 0 ? '#F9A8D4' : '#EC4899';
      ctx.beginPath();
      ctx.ellipse(0, -capH * 0.6, 5, capH * 0.75 + 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(cx, baseY - 8 - capH * 0.3, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (wk === 'volcano') {
    // Steam vent: rock cone, a burst of steam when used
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(cx - capW / 2, baseY);
    ctx.lineTo(cx - 8, baseY - 16);
    ctx.lineTo(cx + 8, baseY - 16);
    ctx.lineTo(cx + capW / 2, baseY);
    ctx.fill();
    ctx.fillStyle = '#F97316';
    ctx.fillRect(cx - 6, baseY - 17, 12, 3);
    const puff = anim > 0 ? 1 : 0.35;
    ctx.fillStyle = `rgba(231, 229, 228, ${0.5 * puff})`;
    for (let i = 0; i < 3; i++) {
      const ph = (time * 1.2 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2 + time * 3) * 4, baseY - 22 - ph * (anim > 0 ? 60 : 24), 5 + ph * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (wk === 'temple') {
    // Golden bounce plate with an arrow
    ctx.fillStyle = '#78716C';
    ctx.fillRect(cx - capW / 2 - 2, baseY - 8, capW + 4, 8);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx - capW / 2, baseY - 12 + squash * 6, capW, 5);
    ctx.fillStyle = '#A16207';
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 11 + squash * 6);
    ctx.lineTo(cx - 5, baseY - 8 + squash * 6);
    ctx.lineTo(cx + 5, baseY - 8 + squash * 6);
    ctx.fill();
  } else {
    // Mountains: a round puffball. Ice: a glassy crystal mushroom.
    const ice = wk === 'ice';
    ctx.fillStyle = ice ? '#BAE6FD' : '#E7E5E4';
    ctx.fillRect(cx - 7, baseY - 12, 14, 12);
    ctx.fillStyle = ice ? 'rgba(56, 189, 248, 0.85)' : '#F5F5F4';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12 - capH * 0.35, capW / 2, capH * (ice ? 1 : 1.25), 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ice ? 'rgba(255, 255, 255, 0.85)' : '#D6D3D1';
    for (const [dx, dy, r] of [[-0.2, 0.35, 3], [0.15, 0.6, 2.5], [0.3, 0.25, 2]]) {
      ctx.beginPath();
      ctx.arc(cx + capW * dx, baseY - 14 - capH * dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
