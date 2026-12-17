/**
 * The eagle boss. The queen bee and the great bat fly the same frame with
 * bodies of their own (bee.ts, bigBat.ts).
 */
import { SWOOP_CLEARANCE, swoopPoint } from '../../bossPaths';
import { RuntimeGorillaBoss } from '../../runtime';
import { applyDefeatFade, dashedLine } from '../draw';
import { drawBeeBody } from './bee';
import { drawBigBatBody } from './bigBat';

export function drawEagleBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const feather = flash ? '#FFFFFF' : boss.phase2 ? '#7C2D12' : boss.mega ? '#292524' : '#57361F';
  const wingTip = flash ? '#FFFFFF' : '#1C1917';
  const head = flash ? '#FFFFFF' : '#FAFAF9';
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  const cx = boss.x + boss.w / 2;
  ctx.save();

  if (boss.alive && boss.state === 'diveWindup' && boss.species === 'bee') {
    // The stinger dash: a line along the floor to the far edge
    const y = boss.floorY - boss.h / 2;
    const end = boss.vx > 0 ? boss.arenaMaxX : boss.arenaMinX;
    dashedLine(ctx, cx, y, end, y, `rgba(248, 113, 113, ${0.45 + pulse * 0.45})`);
  } else if (boss.alive && boss.state === 'diveWindup' && boss.species === 'bigbat') {
    // The swoop: a dashed arc down over the monkey and on to the landing spot
    ctx.save();
    ctx.setLineDash([10, 9]);
    ctx.strokeStyle = `rgba(196, 181, 253, ${0.45 + pulse * 0.45})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k <= 24; k++) {
      const [x, y] = swoopPoint(boss.vx, boss.targetX, boss.targetY - boss.w / 2, boss.homeY - 20, boss.floorY - SWOOP_CLEARANCE - boss.h, boss.floorY - boss.h, k / 24);
      if (k === 0) ctx.moveTo(x + boss.w / 2, y + boss.h / 2);
      else ctx.lineTo(x + boss.w / 2, y + boss.h / 2);
    }
    ctx.stroke();
    ctx.restore();
  } else if (boss.alive && boss.state === 'diveWindup') {
    // Where it will strike
    const tx = boss.targetX + boss.w / 2;
    dashedLine(ctx, cx, boss.y + boss.h / 2, tx, boss.floorY - 10, `rgba(248, 113, 113, ${0.45 + pulse * 0.45})`);
    ctx.strokeStyle = `rgba(248, 113, 113, ${0.5 + pulse * 0.45})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(tx, boss.floorY - 4, 48 + pulse * 6, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (boss.alive && boss.state === 'gust' && boss.species === 'bigbat') {
    // Screech: rings of sound spreading out from the bat
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const k = (time * 1.4 + i * 0.25) % 1;
      ctx.strokeStyle = `rgba(196, 181, 253, ${0.8 * (1 - k)})`;
      ctx.beginPath();
      ctx.arc(cx, boss.y + boss.h / 2, 30 + k * 360, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (boss.alive && boss.state === 'gust') {
    // Wind streaks blowing outward from under the eagle
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.7)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const k = (time * 1.8 + i * 0.17) % 1;
      const x = cx + side * (40 + k * 320);
      const y = boss.floorY - 20 - ((i * 37) % 120);
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + side * 34, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Shadow on the ground shows where it is
  if (boss.alive) {
    const hgt = Math.max(0, boss.floorY - (boss.y + boss.h));
    ctx.fillStyle = `rgba(0, 0, 0, ${0.28 - Math.min(0.18, hgt / 1500)})`;
    ctx.beginPath();
    ctx.ellipse(cx, boss.floorY - 2, boss.w * 0.45 * (1 - Math.min(0.5, hgt / 800)), 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(cx, boss.y + boss.h);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);
  if (boss.species === 'bee') {
    drawBeeBody(ctx, boss, time);
    ctx.restore();
    return;
  }
  if (boss.species === 'bigbat') {
    drawBigBatBody(ctx, boss, time);
    ctx.restore();
    return;
  }
  const W = boss.w;
  const H = boss.h;
  const grounded = boss.state === 'grounded' || boss.state === 'hurt';
  const diving = boss.state === 'dive';

  // Wings
  const flap = grounded ? 0.15 : diving ? -1.1 : Math.sin(time * (boss.state === 'gust' ? 22 : 9)) * 0.6;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(-W * 0.05, -H * 0.62);
    ctx.scale(side, 1);
    ctx.rotate(-flap);
    const span = grounded ? W * 0.45 : diving ? W * 0.5 : W * 0.85;
    ctx.fillStyle = feather;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(span * 0.5, -H * 0.45, span, -H * 0.2);
    ctx.lineTo(span * 0.85, -H * 0.05);
    ctx.lineTo(span * 0.7, H * 0.02);
    ctx.lineTo(span * 0.5, H * 0.05);
    ctx.quadraticCurveTo(span * 0.2, H * 0.15, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = wingTip;
    ctx.beginPath();
    ctx.moveTo(span * 0.75, -H * 0.28);
    ctx.lineTo(span, -H * 0.2);
    ctx.lineTo(span * 0.85, -H * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Tail
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.moveTo(-W * 0.3, -H * 0.55);
  ctx.lineTo(-W * 0.52, -H * 0.4);
  ctx.lineTo(-W * 0.5, -H * 0.25);
  ctx.lineTo(-W * 0.28, -H * 0.38);
  ctx.closePath();
  ctx.fill();
  // Body
  ctx.fillStyle = feather;
  ctx.beginPath();
  ctx.ellipse(-W * 0.05, -H * 0.5, W * 0.3, H * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head and beak
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.arc(W * 0.24, -H * 0.78, H * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#FFFFFF' : '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(W * 0.36, -H * 0.86);
  ctx.quadraticCurveTo(W * 0.52, -H * 0.84, W * 0.48, -H * 0.66);
  ctx.lineTo(W * 0.36, -H * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = boss.phase2 ? '#DC2626' : '#1C1917';
  ctx.beginPath();
  ctx.arc(W * 0.28, -H * 0.82, 3, 0, Math.PI * 2);
  ctx.fill();
  // Angry brow
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(W * 0.2, -H * 0.94);
  ctx.lineTo(W * 0.33, -H * 0.88);
  ctx.stroke();
  if (boss.mega) {
    // Mega: golden crest feathers
    ctx.fillStyle = '#FACC15';
    for (const a of [-0.5, -0.2, 0.1]) {
      ctx.save();
      ctx.translate(W * 0.16, -H * 0.94);
      ctx.rotate(a - 0.6);
      ctx.fillRect(-2, -18, 4, 18);
      ctx.restore();
    }
  }
  // Talons
  ctx.fillStyle = flash ? '#FFFFFF' : '#F59E0B';
  for (const lx of [-W * 0.12, W * 0.04]) {
    ctx.fillRect(lx, -H * 0.2, 5, H * 0.2);
    ctx.fillRect(lx - 4, -3, 13, 3);
  }
  ctx.restore();
}
