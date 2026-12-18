/**
 * The fire serpent boss.
 */
import { LAVA_HEIGHT, lavaLevel, SERPENT_SEG_STEP, SERPENT_SEGMENTS, serpentArcPoint, serpentFloodTimes } from '../../bossPaths';
import { RuntimeGorillaBoss } from '../../runtime';
import { applyDefeatFade, dashedLine } from '../draw';

export function drawSerpentBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const floor = boss.floorY;
  const flash = boss.hitFlashTimer > 0;
  const scale = flash ? '#FFFFFF' : boss.phase2 ? '#DC2626' : boss.mega ? '#B91C1C' : '#EA580C';
  const belly = flash ? '#FFFFFF' : '#FDE68A';
  const dark = '#1C1917';
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  ctx.save();

  // Flame pillars (level 2+)
  for (const w of boss.walls) {
    if (w.warn > 0) {
      ctx.fillStyle = `rgba(249, 115, 22, ${0.3 + pulse * 0.3})`;
      ctx.fillRect(w.x, floor - 5, w.w, 5);
      continue;
    }
    if (w.h <= 2) continue;
    const g = ctx.createLinearGradient(0, w.y, 0, floor);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.2)');
    g.addColorStop(0.35, 'rgba(251, 146, 60, 0.9)');
    g.addColorStop(1, 'rgba(220, 38, 38, 0.95)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(w.x, floor);
    for (let i = 0; i <= 4; i++) {
      ctx.lineTo(w.x + (w.w * i) / 4, w.y + (i % 2 === 0 ? 0 : 14) + Math.sin(time * 16 + i) * 5);
    }
    ctx.lineTo(w.x + w.w, floor);
    ctx.closePath();
    ctx.fill();
  }

  // Lava seam across the arena floor
  ctx.fillStyle = `rgba(249, 115, 22, ${0.35 + Math.sin(time * 2) * 0.1})`;
  ctx.fillRect(boss.arenaMinX, floor - 3, boss.arenaMaxX - boss.arenaMinX, 3);

  const st = boss.state;
  if (boss.alive && st === 'flood' && boss.safeLedge) {
    const ledge = boss.safeLedge;
    const ft = serpentFloodTimes(boss, ledge);
    const lv = lavaLevel(boss.timer, ft);
    const minX = boss.arenaMinX;
    const width = boss.arenaMaxX - boss.arenaMinX;
    if (boss.timer < ft.warn + ft.rise) {
      // Telegraph: the floor glows, a line shows how high the lava will come,
      // and the ledge that stays dry is outlined with arrows pointing up to it
      const warnK = Math.min(1, boss.timer / ft.warn);
      ctx.fillStyle = `rgba(249, 115, 22, ${(0.15 + pulse * 0.2) * (0.4 + warnK * 0.6)})`;
      ctx.fillRect(minX, floor - 10, width, 10);
      ctx.fillStyle = 'rgba(254, 215, 170, 0.85)';
      for (let i = 0; i < 14; i++) {
        const ph = (time * 1.8 + i * 0.29) % 1;
        ctx.beginPath();
        ctx.arc(minX + ((i * 137) % width), floor - 3 - ph * 22 * warnK, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      dashedLine(ctx, minX, floor - LAVA_HEIGHT, boss.arenaMaxX, floor - LAVA_HEIGHT, `rgba(239, 68, 68, ${0.35 + pulse * 0.45})`);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.55 + pulse * 0.45})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(ledge.x - 3, ledge.y - 3, ledge.w + 6, ledge.h + 6);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.6 + pulse * 0.4})`;
      const bob = Math.sin(time * 8) * 5;
      for (const ax of [ledge.x + ledge.w * 0.3, ledge.x + ledge.w * 0.7]) {
        const ay = ledge.y - 34 + bob;
        ctx.beginPath();
        ctx.moveTo(ax - 11, ay + 10);
        ctx.lineTo(ax, ay - 4);
        ctx.lineTo(ax + 11, ay + 10);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (lv > 0) {
      // The lava itself, with a wavy glowing top
      const top = floor - LAVA_HEIGHT * lv;
      const grad = ctx.createLinearGradient(0, top, 0, floor);
      grad.addColorStop(0, '#FDE047');
      grad.addColorStop(0.25, '#F97316');
      grad.addColorStop(1, '#991B1B');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(minX, floor);
      for (let x = 0; x <= width; x += 20) ctx.lineTo(minX + x, top + Math.sin(time * 5 + x * 0.06) * 3);
      ctx.lineTo(boss.arenaMaxX, floor);
      ctx.closePath();
      ctx.fill();
      // The serpent's crest swims through it
      const sx = minX + width * (0.5 + 0.42 * Math.sin(time * 1.3));
      ctx.fillStyle = '#FACC15';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(sx + i * 12 - 6, top + 4);
        ctx.lineTo(sx + i * 12, top - 12 + Math.sin(time * 12 + i) * 3);
        ctx.lineTo(sx + i * 12 + 6, top + 4);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }
  if (boss.alive && (st === 'burrow' || st === 'erupt')) {
    // Underground: a glowing bulge travels under the floor
    const cx = st === 'erupt' ? boss.targetX : boss.x + boss.w / 2;
    ctx.fillStyle = 'rgba(253, 186, 116, 0.85)';
    for (let i = 0; i < 5; i++) {
      const ph = (time * 2.5 + i * 0.2) % 1;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2.1) * 20, floor - 4 - ph * 16, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7C2D12';
    ctx.beginPath();
    ctx.ellipse(cx, floor - 2, 30, 5, 0, Math.PI, 0);
    ctx.fill();
    if (st === 'erupt') {
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.5 + pulse * 0.45})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, floor - 4, 44 + pulse * 6, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Where it will land
      dashedLine(ctx, cx, floor - 30, boss.targetY, floor - 30, `rgba(251, 146, 60, ${0.35 + pulse * 0.35})`);
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.4 + pulse * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(boss.targetY, floor - 4, 36, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const head = (x: number, y: number, dir: number, open: number, r: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.fillStyle = scale;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.25, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    // Jaw
    ctx.fillStyle = scale;
    ctx.beginPath();
    ctx.moveTo(r * 0.2, r * 0.25);
    ctx.lineTo(r * 1.5, r * 0.25 + open * r);
    ctx.lineTo(r * 0.2, r * 0.75);
    ctx.fill();
    if (open > 0.15) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(r * 1.1, r * 0.3 + open * r * 0.4, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    // Flame crest
    ctx.fillStyle = flash ? '#FFFFFF' : '#FACC15';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.8 + i * r * 0.45, -r * 0.6);
      ctx.lineTo(-r * 0.6 + i * r * 0.45, -r * (1.4 + (boss.mega ? 0.4 : 0)) + Math.sin(time * 12 + i) * 3);
      ctx.lineTo(-r * 0.4 + i * r * 0.45, -r * 0.6);
      ctx.fill();
    }
    // Eye
    ctx.fillStyle = st === 'rest' ? dark : '#FEF08A';
    if (st === 'rest') ctx.fillRect(r * 0.2, -r * 0.3, r * 0.5, 2.5);
    else {
      ctx.beginPath();
      ctx.arc(r * 0.45, -r * 0.2, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(r * 0.42, -r * 0.4, 2, r * 0.4);
    }
    ctx.restore();
  };

  if (boss.alive && st === 'arc') {
    // Flying out of the lava in an arc: body segments follow the head along the path
    const k = Math.min(1, boss.timer / Math.max(0.01, boss.homeY));
    const dir = boss.targetY >= boss.targetX ? 1 : -1;
    const segs = boss.mega ? SERPENT_SEGMENTS + 3 : SERPENT_SEGMENTS;
    for (let j = segs; j >= 1; j--) {
      const kj = k - j * SERPENT_SEG_STEP;
      if (kj <= 0) continue;
      const p = serpentArcPoint(boss, kj);
      const r = 18 - j * 0.6;
      ctx.fillStyle = j % 2 === 0 ? scale : '#C2410C';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.arc(p.x, p.y + r * 0.4, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    const p = serpentArcPoint(boss, k);
    head(p.x, p.y, dir, 0.5, 19);
    // Lava splash at the launch hole
    ctx.fillStyle = 'rgba(249, 115, 22, 0.7)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(boss.targetX + Math.cos(i) * 24, floor - 6 - Math.abs(Math.sin(i * 2 + time * 6)) * 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Lying on the ground (rest / spit / hurt / defeated): a long wavy body, head at the facing end
  const cx = boss.x + boss.w / 2;
  ctx.translate(cx, floor);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);
  const W = boss.w;
  const H = boss.h;
  const n = boss.mega ? 9 : 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = -W / 2 + t * W * 0.82;
    const y = -H * 0.42 - Math.sin(t * Math.PI * 2 + time * (st === 'rest' ? 1.5 : 4)) * 4;
    const r = H * 0.32 + t * H * 0.12;
    ctx.fillStyle = i % 2 === 0 ? scale : '#C2410C';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.arc(x, y + r * 0.45, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  // Back plates: the spot to land on
  ctx.fillStyle = flash ? '#FFFFFF' : dark;
  for (let i = 1; i < n - 1; i++) {
    const x = -W / 2 + (i / (n - 1)) * W * 0.82;
    ctx.beginPath();
    ctx.moveTo(x - 5, -H * 0.72);
    ctx.lineTo(x, -H * 0.98);
    ctx.lineTo(x + 5, -H * 0.72);
    ctx.fill();
  }
  const open = st === 'spitWindup' ? Math.min(1, boss.timer / 0.3) : 0;
  head(W * 0.42, -H * 0.55 - open * 10, 1, open, H * 0.42);
  if (st === 'rest' && boss.alive) {
    // Tired: smoke puffs over the head
    ctx.fillStyle = 'rgba(214, 211, 209, 0.55)';
    for (let i = 0; i < 3; i++) {
      const ph = (time * 0.9 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(W * 0.42 + Math.sin(ph * 6 + i) * 6, -H * 1.1 - ph * 30, 4 + ph * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
