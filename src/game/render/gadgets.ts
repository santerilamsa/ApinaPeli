/**
 * Gadgets the engine adds to stages: pendulums, falling rocks, fans,
 * doors and secret rooms.
 */
import { RuntimeDoor, RuntimeFallRock, RuntimeFan, RuntimePendulum, RuntimeSecretRoom } from '../runtime';
import { StageDefinition, WorldKey } from '../types';
import { drawMiniStar } from './draw';

const GADGET_TINT: Record<WorldKey, { metal: string; dark: string; glow?: string }> = {
  jungle: { metal: '#57534E', dark: '#292524' },
  swamp: { metal: '#4D7C0F', dark: '#1A2E05' },
  mountains: { metal: '#78716C', dark: '#44403C' },
  temple: { metal: '#A16207', dark: '#713F12' },
  volcano: { metal: '#1C1917', dark: '#0C0A09', glow: '#F97316' },
  ice: { metal: '#7DD3FC', dark: '#0369A1' },
  garden: { metal: '#78716C', dark: '#44403C' },
  dark: { metal: '#475569', dark: '#1E293B' },
  water: { metal: '#0E7490', dark: '#164E63' },
};

export function drawPendulum(ctx: CanvasRenderingContext2D, p: RuntimePendulum, wk: WorldKey): void {
  const tint = GADGET_TINT[wk];
  ctx.save();
  // Anchor and chain
  ctx.fillStyle = tint.dark;
  ctx.fillRect(p.ax - 10, p.ay - 6, 20, 8);
  ctx.strokeStyle = '#A8A29E';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(p.ax, p.ay);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Spiked ball
  ctx.translate(p.x, p.y);
  if (tint.glow) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, p.r * 2);
    g.addColorStop(0, 'rgba(249, 115, 22, 0.45)');
    g.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-p.r * 2, -p.r * 2, p.r * 4, p.r * 4);
  }
  ctx.fillStyle = '#E7E5E4';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.3) * p.r, Math.sin(a - 0.3) * p.r);
    ctx.lineTo(Math.cos(a) * (p.r + 9), Math.sin(a) * (p.r + 9));
    ctx.lineTo(Math.cos(a + 0.3) * p.r, Math.sin(a + 0.3) * p.r);
    ctx.fill();
  }
  ctx.fillStyle = tint.metal;
  ctx.beginPath();
  ctx.arc(0, 0, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.arc(-p.r * 0.35, -p.r * 0.35, p.r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFallRock(ctx: CanvasRenderingContext2D, rk: RuntimeFallRock, wk: WorldKey, time: number): void {
  ctx.save();
  const jitter = rk.state === 'shake' ? Math.sin(time * 70) * 2.5 : 0;
  const x = rk.x + jitter;
  // Warning: a shadow on the floor while it shakes or falls
  if (rk.state === 'shake' || rk.state === 'fall') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(rk.x + rk.w / 2, rk.floorY - 2, rk.w * 0.6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crack in the ceiling it hangs from
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(rk.x - 6, rk.homeY - 6, rk.w + 12, 5);
  const ice = wk === 'ice';
  const lava = wk === 'volcano';
  ctx.fillStyle = ice ? '#BAE6FD' : lava ? '#292524' : '#78716C';
  ctx.strokeStyle = ice ? '#0284C7' : '#44403C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  // A pointed stalactite-like rock
  ctx.moveTo(x, rk.y);
  ctx.lineTo(x + rk.w, rk.y);
  ctx.lineTo(x + rk.w * 0.75, rk.y + rk.h * 0.7);
  ctx.lineTo(x + rk.w / 2, rk.y + rk.h);
  ctx.lineTo(x + rk.w * 0.25, rk.y + rk.h * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (lava) {
    ctx.strokeStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(x + rk.w * 0.4, rk.y + 4);
    ctx.lineTo(x + rk.w * 0.55, rk.y + rk.h * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFan(ctx: CanvasRenderingContext2D, f: RuntimeFan, wk: WorldKey, time: number): void {
  ctx.save();
  // The fan sits on the upwind side of its zone, on the floor
  const fx = f.dir > 0 ? f.x - 10 : f.x + f.w + 10;
  const fy = f.y + f.h - 34;
  const tint = GADGET_TINT[wk];
  ctx.fillStyle = tint.dark;
  ctx.fillRect(fx - 6, fy + 10, 12, 24);
  ctx.save();
  ctx.translate(fx, fy);
  ctx.fillStyle = tint.metal;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(time * 18);
  ctx.fillStyle = '#E7E5E4';
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.ellipse(0, -8, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Wind streaks across the zone
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const k = (time * 1.6 + i * 0.37) % 1;
    const x = f.dir > 0 ? f.x + k * f.w : f.x + f.w - k * f.w;
    const y = f.y + 14 + ((i * 41) % Math.max(20, f.h - 28));
    ctx.globalAlpha = 1 - k;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + f.dir * 26, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDoor(ctx: CanvasRenderingContext2D, d: RuntimeDoor, wk: WorldKey, time: number): void {
  ctx.save();
  const tint = GADGET_TINT[wk];
  // Floor button (sinks when pressed)
  const b = d.button;
  ctx.fillStyle = tint.dark;
  ctx.fillRect(b.x - 4, b.y - 4, b.w + 8, 4);
  ctx.fillStyle = d.pressed ? '#22C55E' : '#EF4444';
  ctx.fillRect(b.x, b.y - (d.pressed ? 4 : 9), b.w, d.pressed ? 4 : 6);
  // Frame and the door sliding up into it
  const shown = d.h * (1 - d.open);
  ctx.fillStyle = tint.dark;
  ctx.fillRect(d.x - 4, d.y - 8, d.w + 8, 8);
  if (shown > 2) {
    ctx.fillStyle = tint.metal;
    ctx.fillRect(d.x, d.y, d.w, shown);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    for (let yy = d.y + 20; yy < d.y + shown - 6; yy += 34) ctx.fillRect(d.x + 3, yy, d.w - 6, 3);
    // Lamp: red = shut, green = open; a timed door blinks as it is about to shut
    const closing = d.holdTime > 0 && d.pressed === false && d.open > 0 && d.timer < 1.5;
    ctx.fillStyle = d.open > 0.5 ? (closing && Math.sin(time * 20) > 0 ? '#FACC15' : '#22C55E') : '#EF4444';
    ctx.beginPath();
    ctx.arc(d.x + d.w / 2, d.y + 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // A dotted line linking the button to its door
  ctx.strokeStyle = d.pressed ? 'rgba(34, 197, 94, 0.5)' : 'rgba(239, 68, 68, 0.35)';
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(b.x + b.w / 2, b.y - 2);
  ctx.lineTo(d.x + d.w / 2, b.y - 2);
  ctx.stroke();
  ctx.restore();
}

export function drawSecretRoom(ctx: CanvasRenderingContext2D, room: RuntimeSecretRoom, theme: StageDefinition['theme'], time: number): void {
  ctx.save();
  if (!room.found) {
    // Covered: looks like the rest of the block
    ctx.fillStyle = theme.earthFill;
    ctx.fillRect(room.x - 1, room.y - 1, room.w + 2, room.h + 2);
  } else {
    // Cosy hidden room
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(room.x, room.y, room.w, room.h);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
    ctx.fillRect(room.x, room.y, room.w, room.h);
  }
  // The trapdoor: faint cracks and a rare glint as a hint
  const tr = room.trap;
  if (!tr.broken) {
    // More cracks with each landing on it
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 1.5 + tr.cracks;
    ctx.beginPath();
    ctx.moveTo(tr.x + 6, tr.y + 3);
    ctx.lineTo(tr.x + tr.w * 0.35, tr.y + 11);
    ctx.lineTo(tr.x + tr.w * 0.6, tr.y + 5);
    ctx.lineTo(tr.x + tr.w - 6, tr.y + 13);
    if (tr.cracks >= 1) {
      ctx.moveTo(tr.x + tr.w * 0.35, tr.y + 11);
      ctx.lineTo(tr.x + tr.w * 0.3, tr.y + 26);
    }
    if (tr.cracks >= 2) {
      ctx.moveTo(tr.x + tr.w * 0.6, tr.y + 5);
      ctx.lineTo(tr.x + tr.w * 0.72, tr.y + 24);
    }
    ctx.stroke();
    const k = (time * 0.35) % 1;
    if (k < 0.12) {
      ctx.fillStyle = `rgba(255, 255, 255, ${1 - k / 0.12})`;
      drawMiniStar(ctx, tr.x + tr.w / 2, tr.y - 4, 3);
      ctx.fill();
    }
  }
  ctx.restore();
}

// =====================================================================
// Dark caves and water
// =====================================================================
