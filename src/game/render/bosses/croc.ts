/**
 * The marsh crocodile boss.
 */
import { crocLogVolley, LOG_RADIUS } from '../../bossPaths';
import { RuntimeGorillaBoss } from '../../runtime';
import { applyDefeatFade, dashedLine } from '../draw';

/** A log seen end-on as it rolls: bark ring, growth rings and a branch stub. */
function drawLog(ctx: CanvasRenderingContext2D, x: number, y: number, rotation: number): void {
  const r = LOG_RADIUS;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D6A35C';
  ctx.beginPath();
  ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.5;
  for (const rr of [r - 8, r - 12]) {
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1, rr), 0, Math.PI * 2);
    ctx.stroke();
  }
  // Branch stub so the roll shows
  ctx.fillStyle = '#78350F';
  ctx.fillRect(-3, -r - 6, 6, 8);
  ctx.restore();
}

// ---------------- Crocodile ----------------
export function drawCrocBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const floor = boss.floorY;
  const flash = boss.hitFlashTimer > 0;
  const enraged = boss.phase2;
  const skin = flash ? '#FFFFFF' : enraged ? '#84CC16' : boss.mega ? '#4D7C0F' : '#65A30D';
  const belly = flash ? '#FFFFFF' : '#BEF264';
  const dark = '#1A2E05';
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  ctx.save();

  // Murky pool across the arena
  ctx.fillStyle = 'rgba(22, 78, 72, 0.45)';
  ctx.fillRect(boss.arenaMinX, floor - 8, boss.arenaMaxX - boss.arenaMinX, 10);
  ctx.fillStyle = 'rgba(153, 246, 228, 0.35)';
  for (let x = boss.arenaMinX + ((time * 30) % 40); x < boss.arenaMaxX - 20; x += 40) {
    ctx.fillRect(x, floor - 8 + Math.sin(time * 3 + x * 0.05) * 1.5, 18, 2);
  }

  // Logs rolling across the pool
  if (boss.alive) for (const log of boss.logs) drawLog(ctx, log.x, floor - LOG_RADIUS, log.rotation);

  if (boss.alive && (boss.state === 'logWindup' || boss.state === 'logToss')) {
    // Telegraph: the lane the logs will roll along, from the jaws to the far edge
    const volley = crocLogVolley(boss.level, boss.phase2, boss.mega);
    if (boss.shotsFired < volley.length) {
      const from = boss.x + boss.w / 2 + boss.facing * (boss.w / 2 + 10);
      const to = boss.facing > 0 ? boss.arenaMaxX - 20 : boss.arenaMinX + 20;
      const y = floor - LOG_RADIUS;
      dashedLine(ctx, from, y, to, y, `rgba(248, 113, 113, ${0.4 + pulse * 0.45})`);
      ctx.fillStyle = `rgba(248, 113, 113, ${0.5 + pulse * 0.4})`;
      for (let i = 1; i <= 3; i++) {
        const ax = from + boss.facing * (60 + i * 26 + ((time * 60) % 26));
        ctx.beginPath();
        ctx.moveTo(ax, y - 9);
        ctx.lineTo(ax + boss.facing * 10, y);
        ctx.lineTo(ax, y + 9);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  if (boss.alive && (boss.state === 'submerged' || boss.state === 'bubbles' || boss.state === 'logSwim')) {
    const cx = boss.x + boss.w / 2;
    const headX = cx + boss.facing * boss.w * 0.32;
    // Ripples behind the swimming croc
    ctx.strokeStyle = 'rgba(204, 251, 241, 0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = ((time * 1.5 + i / 3) % 1) * 30;
      ctx.globalAlpha = 1 - r / 30;
      ctx.beginPath();
      ctx.ellipse(headX, floor - 6, 14 + r, 3 + r * 0.15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Eyes peeking out of the water
    for (const dx of [-10, 10]) {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(headX + dx, floor - 9, 7, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(headX + dx, floor - 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(headX + dx - 0.8, floor - 13, 1.6, 6);
    }
    if (boss.state === 'bubbles') {
      // Bubbles + red ring warn where the jaws will burst up
      ctx.strokeStyle = `rgba(248, 113, 113, ${0.5 + pulse * 0.45})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(boss.targetX, floor - 4, 40 + pulse * 6, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(224, 255, 250, 0.85)';
      for (let i = 0; i < 6; i++) {
        const k = (time * 2.2 + i * 0.37) % 1;
        ctx.beginPath();
        ctx.arc(boss.targetX + Math.sin(i * 2.1) * 26, floor - 6 - k * 34, 2.5 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (boss.alive && boss.state === 'snap') {
    // Jaws burst straight up out of the water
    const x = boss.targetX;
    const top = boss.y - 30;
    const open = Math.max(0, Math.sin(Math.min(1, boss.timer / 0.55) * Math.PI)) * 0.5;
    ctx.translate(x, floor);
    ctx.fillStyle = skin;
    ctx.fillRect(-26, top - floor + 40, 52, floor - top - 40);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0, top - floor + 44);
      ctx.rotate(side * open);
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.moveTo(side * 2, 0);
      ctx.lineTo(side * 26, 0);
      ctx.lineTo(side * 8, -70);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 4; i++) {
        const ty = -10 - i * 14;
        ctx.beginPath();
        ctx.moveTo(side * 3, ty);
        ctx.lineTo(side * -4, ty - 5);
        ctx.lineTo(side * 3, ty - 10);
        ctx.fill();
      }
      ctx.restore();
    }
    // Eyes on the snout so it reads as the croc
    for (const dx of [-12, 12]) {
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(dx, top - floor + 52, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(dx - 1, top - floor + 48, 2, 8);
    }
    ctx.fillStyle = 'rgba(204, 251, 241, 0.8)';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(Math.cos(i) * 36, -6 - Math.abs(Math.sin(i * 3)) * 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Lying on the surface (or sinking back): full croc seen from the side
  const cx = boss.x + boss.w / 2;
  ctx.translate(cx, boss.y + boss.h);
  if (boss.state === 'diving') ctx.globalAlpha = Math.max(0.2, 1 - boss.timer / 0.35);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);
  const W = boss.w;
  const H = boss.h;
  // Tail
  const sway = Math.sin(time * 4) * 6;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(-W * 0.3, -H * 0.7);
  ctx.quadraticCurveTo(-W * 0.55, -H * 0.5 + sway, -W * 0.72, -H * 0.2 + sway);
  ctx.lineTo(-W * 0.3, -H * 0.1);
  ctx.closePath();
  ctx.fill();
  // Body
  ctx.beginPath();
  ctx.ellipse(-W * 0.05, -H * 0.45, W * 0.33, H * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(-W * 0.05, -H * 0.12, W * 0.28, H * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Back scutes: the bounce target
  ctx.fillStyle = flash ? '#FFFFFF' : dark;
  for (let i = -3; i <= 3; i++) {
    const sx = -W * 0.05 + i * W * 0.08;
    ctx.beginPath();
    ctx.moveTo(sx - 6, -H * 0.85);
    ctx.lineTo(sx, -H * 1.05);
    ctx.lineTo(sx + 6, -H * 0.85);
    ctx.fill();
  }
  // Snout
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(W * 0.2, -H * 0.75);
  ctx.lineTo(W * 0.52, -H * 0.5);
  ctx.lineTo(W * 0.52, -H * 0.2);
  ctx.lineTo(W * 0.2, -H * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.22, -H * 0.38);
  ctx.lineTo(W * 0.5, -H * 0.36);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 4; i++) {
    const tx = W * 0.26 + i * W * 0.06;
    ctx.beginPath();
    ctx.moveTo(tx, -H * 0.38);
    ctx.lineTo(tx + 3, -H * 0.28);
    ctx.lineTo(tx + 6, -H * 0.38);
    ctx.fill();
  }
  // Eye
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(W * 0.18, -H * 0.82, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = enraged ? '#DC2626' : dark;
  ctx.fillRect(W * 0.18 - 1, -H * 0.82 - 5, 2, 10);
  if (boss.mega) {
    // Mega: a bony crown on the head
    ctx.fillStyle = '#F5F5F4';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(W * 0.14 + dx - 4, -H * 0.92);
      ctx.lineTo(W * 0.14 + dx, -H * 1.12);
      ctx.lineTo(W * 0.14 + dx + 4, -H * 0.92);
      ctx.fill();
    }
  }
  // Legs
  ctx.fillStyle = skin;
  for (const lx of [-W * 0.22, W * 0.1]) ctx.fillRect(lx, -H * 0.18, 12, H * 0.18);
  // The next log held in the jaws, shaken while it winds up
  if (boss.alive && (boss.state === 'logWindup' || boss.state === 'logToss')) {
    const left = crocLogVolley(boss.level, boss.phase2, boss.mega).length - boss.shotsFired;
    if (left > 0) {
      const shake = boss.state === 'logWindup' ? Math.sin(time * 30) * 3 : 0;
      drawLog(ctx, W * 0.5 + shake, -H * 0.55, time * 2);
    }
  }
  ctx.restore();
}
