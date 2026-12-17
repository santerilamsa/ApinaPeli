/**
 * What bosses throw and leave behind: shockwaves, falling coconuts,
 * honey puddles, rocks and bananas.
 */
import { RuntimeBossBanana, RuntimeHoneyPuddle, RuntimeRainCoconut, RuntimeShockwave } from '../../runtime';
import { drawRock, drawSingleBananaShape } from '../draw';
import { drawWorldRoller } from '../objects';

export function drawShockwave(ctx: CanvasRenderingContext2D, sw: RuntimeShockwave, time: number): void {
  if (sw.snow) {
    ctx.save();
    ctx.translate(sw.x, sw.floorY - 20);
    ctx.rotate(sw.x / 20);
    drawWorldRoller(ctx, 20, 'ice');
    ctx.restore();
    return;
  }
  const h = 26;
  ctx.save();
  ctx.translate(sw.x, sw.floorY);
  ctx.scale(sw.dir, 1);
  // Curling wave of dust and energy, leading edge to the front
  const flicker = 0.75 + Math.sin(time * 40 + sw.x * 0.05) * 0.15;
  const grad = ctx.createLinearGradient(-46, 0, 14, 0);
  grad.addColorStop(0, 'rgba(251, 146, 60, 0)');
  grad.addColorStop(0.6, `rgba(251, 146, 60, ${0.55 * flicker})`);
  grad.addColorStop(1, `rgba(254, 243, 199, ${0.95 * flicker})`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.quadraticCurveTo(-10, -h * 0.4, 6, -h);
  ctx.quadraticCurveTo(16, -h * 0.55, 14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 247, 237, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -h * 0.55);
  ctx.quadraticCurveTo(4, -h, 12, -h * 0.35);
  ctx.stroke();
  ctx.restore();
}

export function drawRainCoconut(ctx: CanvasRenderingContext2D, rc: RuntimeRainCoconut, time: number): void {
  // Ground marker: grows and blinks faster as the drop gets close
  const urgency = rc.warn > 0 ? 1 - Math.min(1, rc.warn / 0.9) : 1;
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.45 * urgency * (0.6 + 0.4 * Math.sin(time * (10 + urgency * 20)));
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.ellipse(rc.x, rc.floorY - 2, 12 + 14 * urgency, 4 + 2 * urgency, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (rc.warn > 0) return;
  if (rc.rock) {
    drawRock(ctx, rc.x, rc.y, 16, rc.rotation);
    return;
  }
  if (rc.honey) {
    ctx.save();
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rc.x, rc.y - 18);
    ctx.quadraticCurveTo(rc.x + 13, rc.y + 4, rc.x, rc.y + 12);
    ctx.quadraticCurveTo(rc.x - 13, rc.y + 4, rc.x, rc.y - 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(rc.x - 4, rc.y + 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (rc.ice) {
    // Falling icicle, point down
    ctx.save();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.95)';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rc.x - 9, rc.y - 22);
    ctx.lineTo(rc.x + 9, rc.y - 22);
    ctx.lineTo(rc.x, rc.y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(rc.x - 4, rc.y - 20, 2, 18);
    ctx.restore();
    return;
  }
  // The falling coconut
  ctx.save();
  ctx.translate(rc.x, rc.y);
  ctx.rotate(rc.rotation);
  ctx.fillStyle = '#78350F';
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FDE68A';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
    ctx.lineTo(Math.cos(a + 0.18) * 20, Math.sin(a + 0.18) * 20);
    ctx.lineTo(Math.cos(a + 0.36) * 13, Math.sin(a + 0.36) * 13);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------- Giant eagle ----------------
/** Queen bee (Climb world): flies like the eagle, rests on the ground after a sting dive. */
export function drawHoneyPuddle(ctx: CanvasRenderingContext2D, p: RuntimeHoneyPuddle, time: number): void {
  ctx.save();
  ctx.globalAlpha = Math.min(1, p.life / 0.8);
  const cx = p.x + p.w / 2;
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(cx, p.y - 1, p.w / 2, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.ellipse(cx - 4, p.y - 3, p.w / 2 - 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // A slow bubble so it reads as sticky
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.arc(cx + Math.sin(time * 1.5 + p.x) * (p.w / 4), p.y - 4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBossBanana(
  ctx: CanvasRenderingContext2D,
  bb: RuntimeBossBanana,
  time: number
): void {
  if (bb.kind === 'rock') {
    drawRock(ctx, bb.x, bb.y, 15, bb.rotation);
    return;
  }
  if (bb.kind === 'ink') {
    ctx.save();
    ctx.fillStyle = '#1E1B4B';
    ctx.beginPath();
    ctx.arc(bb.x, bb.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 27, 75, 0.5)';
    ctx.beginPath();
    ctx.arc(bb.x - bb.vx * 0.03, bb.y - bb.vy * 0.03, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(bb.x - 4, bb.y - 4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (bb.kind === 'fire') {
    ctx.save();
    const g = ctx.createRadialGradient(bb.x, bb.y, 2, bb.x, bb.y, 20);
    g.addColorStop(0, 'rgba(254, 240, 138, 1)');
    g.addColorStop(0.4, 'rgba(249, 115, 22, 0.9)');
    g.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bb.x, bb.y, 20, 0, Math.PI * 2);
    ctx.fill();
    // Flame tail opposite to its motion
    const a = Math.atan2(bb.vy, bb.vx);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.6)';
    ctx.beginPath();
    ctx.moveTo(bb.x + Math.cos(a + 1.4) * 9, bb.y + Math.sin(a + 1.4) * 9);
    ctx.lineTo(bb.x - Math.cos(a) * 30, bb.y - Math.sin(a) * 30);
    ctx.lineTo(bb.x + Math.cos(a - 1.4) * 9, bb.y + Math.sin(a - 1.4) * 9);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (bb.kind === 'water') {
    ctx.save();
    ctx.fillStyle = 'rgba(94, 234, 212, 0.85)';
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bb.x, bb.y, 12, 10, Math.atan2(bb.vy, bb.vx), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(bb.x - 3, bb.y - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(bb.x, bb.y);

  // Fiery danger aura so player clearly spots thrown boss bananas vs collectible bananas
  const pulse = 0.55 + Math.sin(time * 24) * 0.2;
  const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 24);
  glow.addColorStop(0, `rgba(249, 115, 22, ${pulse})`);
  glow.addColorStop(0.6, 'rgba(239, 68, 68, 0.35)');
  glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();

  drawSingleBananaShape(ctx, 0, 0, bb.rotation, 1.32);
  ctx.restore();
}
