/**
 * The giant octopus boss.
 */
import { RuntimeGorillaBoss } from '../../runtime';
import { applyDefeatFade } from '../draw';

/** Octopus (Diving world). */
export function drawOctopusBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const skin = flash ? '#FFFFFF' : boss.phase2 ? '#B91C1C' : boss.mega ? '#7E22CE' : '#A855F7';
  const dark = flash ? '#E7E5E4' : '#581C87';
  const floor = boss.floorY;
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  const cx = boss.x + boss.w / 2;
  const st = boss.state;
  ctx.save();
  if (boss.alive && st === 'slamWindup') {
    ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + pulse * 0.14})`;
    ctx.fillRect(boss.targetX - 40, floor - 70, 80, 70);
  }
  // The slamming tentacle: raised over the target, or lying on the floor after a slam
  if (boss.alive && (st === 'slamWindup' || st === 'slam' || st === 'stuck')) {
    const up = st === 'slamWindup';
    const tipY = up ? floor - 230 - Math.min(1, boss.timer / 0.3) * 30 : floor - 10;
    ctx.strokeStyle = skin;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, boss.y + boss.h * 0.6);
    ctx.quadraticCurveTo((cx + boss.targetX) / 2, up ? floor - 280 : floor - 60, boss.targetX, tipY);
    ctx.stroke();
    ctx.fillStyle = '#F5D0FE';
    for (let k = 1; k <= 4; k++) {
      const t = k / 5;
      const px = cx + (boss.targetX - cx) * t;
      const py = (1 - t) * (1 - t) * (boss.y + boss.h * 0.6) + 2 * (1 - t) * t * (up ? floor - 280 : floor - 60) + t * t * tipY;
      ctx.beginPath();
      ctx.arc(px, py + 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.translate(cx, floor);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.scaleX, boss.scaleY);
  const W = boss.w;
  const H = boss.h;
  const droop = st === 'stuck' ? 18 : 0;
  // Tentacles curling on the floor
  ctx.strokeStyle = skin;
  ctx.lineCap = 'round';
  ctx.lineWidth = 12;
  for (let i = 0; i < 6; i++) {
    const bx = -W * 0.4 + (i * W * 0.8) / 5;
    const sway = Math.sin(time * 3 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(bx * 0.6, -H * 0.3);
    ctx.quadraticCurveTo(bx, -6, bx + sway, -4);
    ctx.stroke();
  }
  // Head (droops when stuck: the weak moment)
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, -H * 0.62 + droop, W * 0.42, H * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark;
  for (const [x, y] of [[-W * 0.18, -H * 0.82], [W * 0.12, -H * 0.9], [W * 0.24, -H * 0.62]]) {
    ctx.beginPath();
    ctx.arc(x, y + droop, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(s * W * 0.14, -H * 0.5 + droop, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    if (st === 'stuck') {
      ctx.fillRect(s * W * 0.14 - 6, -H * 0.5 + droop, 12, 2.5);
    } else {
      ctx.beginPath();
      ctx.arc(s * W * 0.14 + boss.facing * 3, -H * 0.5 + droop + 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (boss.mega) {
    ctx.fillStyle = '#FACC15';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(dx - 5, -H * 1.02 + droop);
      ctx.lineTo(dx, -H * 1.2 + droop);
      ctx.lineTo(dx + 5, -H * 1.02 + droop);
      ctx.fill();
    }
  }
  ctx.restore();
  if (st === 'stuck' && boss.alive) {
    ctx.save();
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 3; i++) {
      const a = time * 4 + (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 26, boss.y - 6 + Math.sin(a) * 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
