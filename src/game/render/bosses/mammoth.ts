/**
 * The mammoth boss.
 */
import { RuntimeGorillaBoss } from '../../runtime';
import { applyDefeatFade, dashedLine } from '../draw';
import { drawWorldRoller } from '../objects';

// ---------------- Mammoth ----------------
export function drawMammothBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const fur = flash ? '#FFFFFF' : boss.phase2 ? '#7C2D12' : boss.mega ? '#44291A' : '#6B4423';
  const furDark = flash ? '#E7E5E4' : '#3B2414';
  const tusk = '#FEF3C7';
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  const st = boss.state;
  const cx = boss.x + boss.w / 2;
  ctx.save();
  if (boss.alive && st === 'chargeWindup') {
    dashedLine(ctx, cx, boss.floorY - 40, cx + boss.facing * 280, boss.floorY - 40, `rgba(56, 189, 248, ${0.45 + pulse * 0.4})`);
  }
  ctx.translate(cx, boss.y + boss.h);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);
  const W = boss.w;
  const H = boss.h;
  const running = st === 'charge';
  const step = running ? Math.sin(time * 22) : st === 'idle' ? Math.sin(time * 6) * 0.5 : 0;
  // Rearing up for the stomp
  if (st === 'slamWindup') ctx.rotate(-Math.min(1, boss.timer / 0.4) * 0.28);
  // Legs
  ctx.fillStyle = furDark;
  for (const [lx, ph] of [[-W * 0.36, 0], [-W * 0.2, Math.PI], [W * 0.12, Math.PI], [W * 0.28, 0]]) {
    const lift = Math.max(0, Math.sin(time * 22 + ph)) * (running ? 8 : 0) + step * 2;
    ctx.fillRect(lx, -H * 0.38 - lift, W * 0.13, H * 0.38 + lift * 0.4);
  }
  // Body: a big shaggy mound
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(-W * 0.05, -H * 0.58, W * 0.46, H * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-W * 0.1, -H * 0.82, H * 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Fur strands along the bottom
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = -W * 0.45 + i * W * 0.1;
    ctx.beginPath();
    ctx.moveTo(x, -H * 0.32);
    ctx.lineTo(x + 2 + Math.sin(time * 4 + i) * 2, -H * 0.2);
    ctx.stroke();
  }
  // Snow on the back
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.ellipse(-W * 0.1, -H * 0.92, W * 0.2, H * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(W * 0.36, -H * 0.66, W * 0.17, H * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ear
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.ellipse(W * 0.26, -H * 0.66, W * 0.07, H * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Trunk: hangs, swings in a charge, raised with a snowball
  ctx.strokeStyle = fur;
  ctx.lineWidth = W * 0.08;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(W * 0.45, -H * 0.58);
  if (st === 'boulderWindup') {
    ctx.quadraticCurveTo(W * 0.62, -H * 0.8, W * 0.52, -H * 1.0);
  } else {
    const sw = running ? Math.sin(time * 18) * 6 : Math.sin(time * 2) * 3;
    ctx.quadraticCurveTo(W * 0.58, -H * 0.4, W * 0.5 + sw, -H * 0.12);
  }
  ctx.stroke();
  if (st === 'boulderWindup') {
    ctx.save();
    ctx.translate(W * 0.52, -H * 1.12);
    drawWorldRoller(ctx, 18, 'ice');
    ctx.restore();
  }
  // Tusks
  ctx.strokeStyle = flash ? '#FFFFFF' : tusk;
  ctx.lineWidth = boss.mega ? 7 : 5;
  ctx.beginPath();
  ctx.moveTo(W * 0.4, -H * 0.5);
  ctx.quadraticCurveTo(W * 0.62, -H * 0.34, W * 0.66, -H * 0.62);
  ctx.stroke();
  // Eye
  const dazed = st === 'stuck';
  ctx.fillStyle = '#0F172A';
  if (dazed) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(W * 0.37, -H * 0.76);
    ctx.lineTo(W * 0.43, -H * 0.7);
    ctx.moveTo(W * 0.43, -H * 0.76);
    ctx.lineTo(W * 0.37, -H * 0.7);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(W * 0.4, -H * 0.73, 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (boss.phase2 || st === 'chargeWindup') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(W * 0.34, -H * 0.82);
      ctx.lineTo(W * 0.45, -H * 0.78);
      ctx.stroke();
    }
  }
  if (boss.mega) {
    // Mega: an ice crown
    ctx.fillStyle = '#7DD3FC';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(W * 0.34 + dx - 4, -H * 0.86);
      ctx.lineTo(W * 0.34 + dx, -H * 1.02);
      ctx.lineTo(W * 0.34 + dx + 4, -H * 0.86);
      ctx.fill();
    }
  }
  if (st === 'chargeWindup' && boss.alive) {
    // Steamy breath
    ctx.fillStyle = 'rgba(241, 245, 249, 0.6)';
    for (let i = 0; i < 3; i++) {
      const ph = (time * 2 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(W * 0.56 + ph * 20, -H * 0.2 - ph * 10, 4 + ph * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (dazed && boss.alive) {
    ctx.save();
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 3; i++) {
      const a = time * 4 + (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + boss.facing * boss.w * 0.3 + Math.cos(a) * 24, boss.y - 10 + Math.sin(a) * 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
