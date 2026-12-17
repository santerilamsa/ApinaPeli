/**
 * Small drawing helpers shared by the render modules.
 */
import { RuntimeGorillaBoss } from '../runtime';
import { WorldKey } from '../types';

/** How far the 2.5D top face recedes: right and up. */
export const DEPTH_DX = 16;

export const DEPTH_DY = 12;

export function shadeHex(hex: string, f: number): string {
  if (!hex.startsWith('#') || hex.length !== 7) return hex;
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

export function shade(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * 0.55);
  const g = Math.round(((n >> 8) & 255) * 0.55);
  const b = Math.round((n & 255) * 0.55);
  return `rgb(${r},${g},${b})`;
}

export function drawSingleBananaShape(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  rot: number,
  scale: number
): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Banana crescent
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -7);
  ctx.quadraticCurveTo(6, -11, 11, 6);
  ctx.quadraticCurveTo(1, -2, -10, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stem tip
  ctx.fillStyle = '#78350F';
  ctx.fillRect(-12, -9, 4, 4);

  // Shine highlight
  ctx.strokeStyle = '#FEF9C3';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -5);
  ctx.quadraticCurveTo(4, -5, 7, 1);
  ctx.stroke();

  ctx.restore();
}

/** Fades and squashes a defeated boss; call after translating to its feet. */
export function applyDefeatFade(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss): void {
  if (!boss.alive) {
    const fade = Math.max(0, boss.defeatAnimTimer / 0.8);
    ctx.globalAlpha = fade;
    ctx.scale(1.25 - fade * 0.25, fade);
  }
}

export function dashedLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

/** A rough grey boulder (stone giant throws, falling rocks). */
export function drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rotation: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = '#78716C';
  ctx.strokeStyle = '#44403C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = r * (i % 2 === 0 ? 1 : 0.84);
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#A8A29E';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.3, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Which world's look an obstacle role borrows (the dark caves and the reef reuse a few). */
export function roleLook(wk: WorldKey, role: 'fly' | 'roll' | 'hazard' | 'bounce' | 'spiky' | 'spider' | 'bat' | 'raft' | 'crumble'): WorldKey {
  if (wk === 'dark') {
    return ({ fly: 'temple', roll: 'mountains', hazard: 'ice', bounce: 'ice', spiky: 'volcano', spider: 'dark', bat: 'dark', raft: 'mountains', crumble: 'mountains' } as const)[role];
  }
  if (wk === 'water') {
    return ({ fly: 'water', roll: 'jungle', hazard: 'water', bounce: 'swamp', spiky: 'swamp', spider: 'jungle', bat: 'mountains', raft: 'jungle', crumble: 'jungle' } as const)[role];
  }
  return wk;
}

export function drawMiniStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const a2 = a1 + Math.PI / 5;
    const x1 = cx + Math.cos(a1) * r;
    const y1 = cy + Math.sin(a1) * r;
    const x2 = cx + Math.cos(a2) * (r * 0.45);
    const y2 = cy + Math.sin(a2) * (r * 0.45);
    if (i === 0) ctx.moveTo(x1, y1);
    else ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.closePath();
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
