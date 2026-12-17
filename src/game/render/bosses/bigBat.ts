/**
 * The great bat boss.
 */
import { RuntimeGorillaBoss } from '../../runtime';

/** Great bat (Darkness world): flies like the eagle. */
export function drawBigBatBody(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const W = boss.w;
  const H = boss.h;
  const grounded = boss.state === 'grounded' || boss.state === 'hurt';
  const fur = flash ? '#FFFFFF' : boss.phase2 ? '#4C1D95' : '#1E1B4B';
  const wing = flash ? '#E7E5E4' : '#312E81';
  const cy = -H * 0.5;
  const flap = grounded ? 0.2 : Math.sin(time * 12) * 0.7;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(0, cy - 4);
    ctx.scale(s, 1);
    ctx.rotate(-flap * 0.5);
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.quadraticCurveTo(W * 0.35, -H * 0.6, W * 0.62, -H * 0.2);
    ctx.quadraticCurveTo(W * 0.5, -H * 0.1, W * 0.48, H * 0.12);
    ctx.quadraticCurveTo(W * 0.36, 0, W * 0.3, H * 0.15);
    ctx.quadraticCurveTo(W * 0.2, 0, 8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, cy, W * 0.18, H * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 6, cy - H * 0.28);
    ctx.lineTo(s * 14, cy - H * 0.58);
    ctx.lineTo(s * 16, cy - H * 0.24);
    ctx.fill();
  }
  // Glowing eyes and fangs
  ctx.fillStyle = boss.phase2 ? '#EF4444' : '#FACC15';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 6, cy - H * 0.12, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#F8FAFC';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 3, cy + 2);
    ctx.lineTo(s * 5, cy + 9);
    ctx.lineTo(s * 7, cy + 2);
    ctx.fill();
  }
  if (boss.mega) {
    ctx.fillStyle = '#A78BFA';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(dx - 3, cy - H * 0.36);
      ctx.lineTo(dx, cy - H * 0.52);
      ctx.lineTo(dx + 3, cy - H * 0.36);
      ctx.fill();
    }
  }
}
