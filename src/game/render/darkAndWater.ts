/**
 * Dark caves (darkness, torches, fireflies) and water (pools, air, bubbles).
 */
import { LightSpot, RuntimeBubble, RuntimeTorch } from '../runtime';

let darkCanvas: HTMLCanvasElement | null = null;

/** Covers the view in darkness with soft holes at every light. */
export function drawDarkness(ctx: CanvasRenderingContext2D, viewW: number, viewH: number, lights: LightSpot[], camX: number, camY: number): void {
  // Half resolution is plenty for soft light edges
  const scale = 0.5;
  const w = Math.max(1, Math.ceil(viewW * scale));
  const h = Math.max(1, Math.ceil(viewH * scale));
  if (!darkCanvas) darkCanvas = document.createElement('canvas');
  if (darkCanvas.width !== w || darkCanvas.height !== h) {
    darkCanvas.width = w;
    darkCanvas.height = h;
  }
  const d = darkCanvas.getContext('2d');
  if (!d) return;
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, w, h);
  d.fillStyle = 'rgba(3, 4, 10, 0.94)';
  d.fillRect(0, 0, w, h);
  d.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    const x = (l.x - camX) * scale;
    const y = (l.y - camY) * scale;
    const r = l.r * scale;
    if (x < -r || y < -r || x > w + r || y > h + r) continue;
    const g = d.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, 'rgba(0, 0, 0, 1)');
    g.addColorStop(0.6, 'rgba(0, 0, 0, 0.75)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    d.fillStyle = g;
    d.beginPath();
    d.arc(x, y, r, 0, Math.PI * 2);
    d.fill();
  }
  d.globalCompositeOperation = 'source-over';
  ctx.drawImage(darkCanvas, 0, 0, viewW, viewH);
}

export function drawTorch(ctx: CanvasRenderingContext2D, tc: RuntimeTorch, time: number): void {
  ctx.save();
  ctx.fillStyle = '#44403C';
  ctx.fillRect(tc.x - 3, tc.y - 44, 6, 44);
  ctx.fillStyle = '#78350F';
  ctx.fillRect(tc.x - 6, tc.y - 48, 12, 6);
  const flick = 1 + Math.sin(time * 14 + tc.x) * 0.12;
  const g = ctx.createRadialGradient(tc.x, tc.y - 56, 2, tc.x, tc.y - 56, 40);
  g.addColorStop(0, 'rgba(253, 186, 116, 0.6)');
  g.addColorStop(1, 'rgba(253, 186, 116, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(tc.x - 40, tc.y - 96, 80, 80);
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.ellipse(tc.x, tc.y - 56, 6 * flick, 11 * flick, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.ellipse(tc.x, tc.y - 53, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFirefly(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  ctx.save();
  const glow = 0.6 + Math.sin(time * 5) * 0.4;
  const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
  g.addColorStop(0, `rgba(217, 249, 157, ${glow})`);
  g.addColorStop(1, 'rgba(217, 249, 157, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 14, y - 14, 28, 28);
  ctx.fillStyle = '#ECFCCB';
  ctx.beginPath();
  ctx.arc(x, y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Water over the pools: tinted body, a moving wave line and light rays. */
export function drawWaterVolume(ctx: CanvasRenderingContext2D, waterY: number, camX: number, viewW: number, stageH: number, time: number): void {
  ctx.save();
  const x0 = camX - 20;
  const w = viewW + 40;
  const g = ctx.createLinearGradient(0, waterY, 0, stageH);
  g.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
  g.addColorStop(1, 'rgba(12, 74, 110, 0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(x0, waterY, w, stageH - waterY);
  // Light rays
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let k = 0; k < 6; k++) {
    const rx = x0 + ((k * 173 + time * 14) % w);
    ctx.beginPath();
    ctx.moveTo(rx, waterY);
    ctx.lineTo(rx + 30, waterY);
    ctx.lineTo(rx - 40, stageH);
    ctx.lineTo(rx - 90, stageH);
    ctx.fill();
  }
  // Surface waves
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = x0; x <= x0 + w; x += 12) {
    const y = waterY + Math.sin(x * 0.04 + time * 2.4) * 2.5;
    if (x === x0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Row of bubbles over the monkey: the air left under water. */
export function drawAirMeter(ctx: CanvasRenderingContext2D, x: number, y: number, air: number, time: number): void {
  ctx.save();
  const n = 5;
  const full = air * n;
  for (let i = 0; i < n; i++) {
    const k = Math.max(0, Math.min(1, full - i));
    const bx = x + (i - (n - 1) / 2) * 12;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, y, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    if (k > 0) {
      ctx.fillStyle = air < 0.3 && Math.sin(time * 14) > 0 ? '#F87171' : `rgba(125, 211, 252, ${0.4 + k * 0.6})`;
      ctx.beginPath();
      ctx.arc(bx, y, 4.5 * k, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawAirBubble(ctx: CanvasRenderingContext2D, b: RuntimeBubble): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(240, 249, 255, 0.95)';
  ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
