/**
 * The stone golem boss.
 */
import { RuntimeGorillaBoss } from '../../runtime';
import { applyDefeatFade, dashedLine, drawRock } from '../draw';

// ---------------- Stone giant ----------------
export function drawGolemBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const stone = flash ? '#FFFFFF' : boss.phase2 ? '#8A6F64' : boss.mega ? '#6B6560' : '#8C857D';
  const stoneDark = flash ? '#E7E5E4' : '#4A4541';
  const moss = '#4D7C0F';
  const glow = boss.phase2 ? '#F87171' : '#22D3EE';
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  const floor = boss.floorY;
  ctx.save();

  // Pillars: glowing cracks as a warning, then stone columns
  for (const w of boss.walls) {
    if (w.warn > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${0.25 + pulse * 0.25})`;
      ctx.fillRect(w.x - 4, floor - 6, w.w + 8, 6);
      ctx.strokeStyle = `rgba(254, 202, 202, ${0.6 + pulse * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w.x, floor - 2);
      ctx.lineTo(w.x + w.w * 0.3, floor - 5);
      ctx.lineTo(w.x + w.w * 0.55, floor - 1);
      ctx.lineTo(w.x + w.w, floor - 4);
      ctx.stroke();
      continue;
    }
    if (w.h <= 0) continue;
    ctx.fillStyle = stoneDark;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = '#8C857D';
    ctx.fillRect(w.x + 4, w.y + 4, w.w - 8, w.h - 4);
    ctx.fillStyle = stoneDark;
    for (let yy = w.y + 28; yy < floor - 6; yy += 30) ctx.fillRect(w.x + 4, yy, w.w - 8, 3);
    ctx.fillStyle = moss;
    ctx.fillRect(w.x, w.y, w.w, 5);
  }

  const cx = boss.x + boss.w / 2;
  if (boss.alive && boss.state === 'slamWindup') {
    // Both sides of the giant: the shockwaves start here
    ctx.strokeStyle = `rgba(248, 113, 113, ${0.5 + pulse * 0.45})`;
    ctx.lineWidth = 3.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * (boss.w * 0.7), floor - 4, 30 + pulse * 6, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (boss.alive && boss.state === 'rollWindup') {
    dashedLine(ctx, cx, floor - 30, cx + boss.facing * 260, floor - 30, `rgba(251, 146, 60, ${0.45 + pulse * 0.4})`);
  }

  ctx.translate(cx, boss.y + boss.h);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);
  const W = boss.w;
  const H = boss.h;
  const vulnerable = boss.alive && boss.state === 'stuck';
  const crystal = (x: number, y: number, size: number) => {
    ctx.fillStyle = vulnerable ? glow : '#64748B';
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size * 0.5, y - 4);
    ctx.lineTo(x, y + 2);
    ctx.lineTo(x - size * 0.5, y - 4);
    ctx.closePath();
    ctx.fill();
    if (vulnerable) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 + pulse * 0.5})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  };

  const rolling = boss.state === 'roll' || (boss.state === 'rollWindup' && boss.timer > 0.25);
  if (rolling) {
    // Curled up into a boulder
    const r = W * 0.5;
    ctx.save();
    ctx.translate(0, -r);
    ctx.rotate(boss.state === 'roll' ? (boss.x / r) * boss.facing : Math.sin(time * 30) * 0.08);
    ctx.fillStyle = stoneDark;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = stoneDark;
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
      ctx.lineTo(Math.cos(a + 0.3) * (r - 5), Math.sin(a + 0.3) * (r - 5));
      ctx.stroke();
    }
    ctx.fillStyle = moss;
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, -0.6, 0.6);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }

  const walking = boss.alive && boss.state === 'idle';
  const step = walking ? Math.sin(time * 7) : 0;
  const bob = walking ? Math.abs(step) * 3 : 0;

  // Legs
  ctx.fillStyle = stoneDark;
  ctx.fillRect(-W * 0.34, -H * 0.3 - step * 3, W * 0.26, H * 0.3 + step * 3);
  ctx.fillRect(W * 0.08, -H * 0.3 + step * 3, W * 0.26, H * 0.3 - step * 3);
  ctx.fillStyle = stone;
  ctx.fillRect(-W * 0.31, -H * 0.27 - step * 3, W * 0.2, H * 0.24);
  ctx.fillRect(W * 0.11, -H * 0.27 + step * 3, W * 0.2, H * 0.24);

  ctx.translate(0, -bob);
  // Arms: hand positions by state
  let hand: [number, number];
  const st = boss.state;
  if (st === 'slamWindup') hand = [W * 0.3, -H * 1.15 - Math.min(1, boss.timer / 0.3) * 10];
  else if (st === 'stuck' || st === 'slam' || st === 'walls') hand = [W * 0.66, -10];
  else if (st === 'boulderWindup' || st === 'rain') hand = [W * 0.12, -H * 1.12];
  else hand = [W * 0.52, -H * 0.32 + step * 6];
  const shoulderY = -H * 0.74;
  // Back arm first (darker), then the body, then the front arm
  ctx.strokeStyle = stoneDark;
  ctx.lineCap = 'round';
  ctx.lineWidth = W * 0.2;
  ctx.beginPath();
  ctx.moveTo(-W * 0.36, shoulderY);
  ctx.lineTo(-hand[0], hand[1]);
  ctx.stroke();
  ctx.fillStyle = stoneDark;
  ctx.fillRect(-hand[0] - W * 0.14, hand[1] - W * 0.12, W * 0.28, W * 0.26);

  // Torso
  ctx.fillStyle = stoneDark;
  ctx.fillRect(-W * 0.44, -H * 0.88, W * 0.88, H * 0.62);
  ctx.fillStyle = stone;
  ctx.fillRect(-W * 0.4, -H * 0.85, W * 0.8, H * 0.56);
  ctx.fillStyle = stoneDark;
  ctx.fillRect(-W * 0.4, -H * 0.6, W * 0.8, 3);
  ctx.fillRect(-1.5, -H * 0.85, 3, H * 0.25);
  // Glowing rune on the chest
  ctx.fillStyle = glow;
  ctx.globalAlpha *= 0.6 + Math.sin(time * 3) * 0.25;
  ctx.fillRect(-W * 0.08, -H * 0.5, W * 0.16, 4);
  ctx.fillRect(-2, -H * 0.56, 4, H * 0.12);
  ctx.globalAlpha = boss.alive ? 1 : Math.max(0, boss.defeatAnimTimer / 0.8);
  ctx.fillStyle = moss;
  ctx.fillRect(-W * 0.44, -H * 0.88, W * 0.88, 5);
  ctx.fillRect(-W * 0.3, -H * 0.88, 6, 26);

  // Head, set a little forward
  ctx.fillStyle = stoneDark;
  ctx.fillRect(-W * 0.18, -H, W * 0.42, H * 0.16);
  ctx.fillStyle = stone;
  ctx.fillRect(-W * 0.15, -H + 3, W * 0.36, H * 0.13);
  ctx.fillStyle = glow;
  const eyeH = boss.phase2 || st === 'slamWindup' || st === 'rollWindup' ? 4 : 6;
  ctx.fillRect(W * 0.02, -H * 0.93, W * 0.07, eyeH);
  ctx.fillRect(W * 0.13, -H * 0.93, W * 0.07, eyeH);
  // Crystal on the head: the weak spot, glowing only while it is stuck
  crystal(W * 0.03, -H, boss.mega ? 30 : 24);
  if (boss.mega) {
    ctx.fillStyle = stoneDark;
    for (const dx of [-W * 0.18, W * 0.22]) {
      ctx.beginPath();
      ctx.moveTo(dx - 6, -H);
      ctx.lineTo(dx + (dx < 0 ? -10 : 10), -H - 22);
      ctx.lineTo(dx + 6, -H);
      ctx.fill();
    }
  }

  // Front arm
  ctx.strokeStyle = stone;
  ctx.lineWidth = W * 0.2;
  ctx.beginPath();
  ctx.moveTo(W * 0.36, shoulderY);
  ctx.lineTo(hand[0], hand[1]);
  ctx.stroke();
  ctx.fillStyle = stone;
  ctx.fillRect(hand[0] - W * 0.14, hand[1] - W * 0.12, W * 0.28, W * 0.26);
  ctx.fillStyle = stoneDark;
  ctx.fillRect(hand[0] - W * 0.14, hand[1] + W * 0.02, W * 0.28, 3);
  if (st === 'boulderWindup') {
    // The rock it is about to throw
    ctx.restore();
    ctx.save();
    drawRock(ctx, cx, boss.y - 26, 20, time * 2);
  }
  if (vulnerable) {
    // Dizzy stars over the stuck giant
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 3; i++) {
      const a = time * 4 + (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 28, boss.y - 40 + Math.sin(a) * 7, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
