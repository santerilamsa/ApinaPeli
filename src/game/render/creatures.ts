/**
 * Enemies and animals, with a look of their own in each world.
 */
import {
  RuntimeBat,
  RuntimeBeetle,
  RuntimeFish,
  RuntimeHedgehog,
  RuntimeJelly,
  RuntimeSpider,
  RuntimeToucan,
} from '../runtime';
import { WorldKey } from '../types';
import { dashedLine } from './draw';

export function drawSpider(ctx: CanvasRenderingContext2D, sp: RuntimeSpider, time: number, wk: WorldKey): void {
  if (wk === 'swamp') {
    drawSnake(ctx, sp, time);
    return;
  }
  const pal = {
    jungle: ['#1E1B2E', '#4C1D95', '#A78BFA', '#FDE047'],
    temple: ['#1E1B2E', '#4C1D95', '#A78BFA', '#FDE047'],
    mountains: ['#292524', '#78350F', '#D6A86B', '#FDE047'],
    volcano: ['#0C0A09', '#1C1917', '#F97316', '#FDE047'],
    ice: ['#334155', '#E0F2FE', '#38BDF8', '#1D4ED8'],
    swamp: ['#1E1B2E', '#4C1D95', '#A78BFA', '#FDE047'],
    garden: ['#14532D', '#16A34A', '#BBF7D0', '#FDE047'],
    dark: ['#0F172A', '#1E1B4B', '#4ADE80', '#BEF264'],
    water: ['#1E1B2E', '#4C1D95', '#A78BFA', '#FDE047'],
  }[wk];
  ctx.save();
  // Silk thread from the anchor
  if (sp.alive) {
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.anchorY);
    ctx.lineTo(sp.x, sp.y - 10);
    ctx.stroke();
  }
  ctx.translate(sp.x, sp.y);
  if (!sp.alive) ctx.scale(1.4, 0.4);
  // Legs
  ctx.strokeStyle = pal[0];
  ctx.lineWidth = 2.5;
  const wiggle = Math.sin(time * 10 + sp.phase) * 2;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(side * 6, -2 + i * 4);
      ctx.quadraticCurveTo(side * 16, -8 + i * 5 + wiggle, side * 19, 4 + i * 4);
      ctx.stroke();
    }
  }
  // Body
  ctx.fillStyle = pal[1];
  ctx.beginPath();
  ctx.ellipse(0, 2, 11, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal[2];
  ctx.beginPath();
  ctx.ellipse(0, 6, 5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes
  ctx.fillStyle = pal[3];
  ctx.beginPath();
  ctx.arc(-4, -4, 2.5, 0, Math.PI * 2);
  ctx.arc(4, -4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawHedgehog(ctx: CanvasRenderingContext2D, hh: RuntimeHedgehog, wk: WorldKey, time: number): void {
  if (wk !== 'jungle') {
    drawWorldSpiky(ctx, hh, wk, time);
    return;
  }
  ctx.save();
  ctx.translate(hh.x + hh.w / 2, hh.y + hh.h);
  ctx.scale(hh.dir, 1);
  // Feet
  const step = Math.sin(hh.animPhase) * 2.5;
  ctx.fillStyle = '#3F2A1D';
  ctx.fillRect(-10, -4 + step * 0.3, 6, 4);
  ctx.fillRect(5, -4 - step * 0.3, 6, 4);
  // Spikes (danger: bright tips)
  ctx.fillStyle = '#57534E';
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    const bx = Math.cos(a) * 14;
    const by = -10 + Math.sin(a) * 12;
    ctx.beginPath();
    ctx.moveTo(bx - 4, by + 2);
    ctx.lineTo(Math.cos(a) * 24, -10 + Math.sin(a) * 21);
    ctx.lineTo(bx + 4, by + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#F87171';
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 23, -10 + Math.sin(a) * 20, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body
  ctx.fillStyle = '#78716C';
  ctx.beginPath();
  ctx.ellipse(0, -9, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Face
  ctx.fillStyle = '#E7D7C1';
  ctx.beginPath();
  ctx.ellipse(13, -7, 7, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1C1917';
  ctx.beginPath();
  ctx.arc(19, -7, 2, 0, Math.PI * 2);
  ctx.arc(13, -10, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBat(ctx: CanvasRenderingContext2D, bat: RuntimeBat, wk: WorldKey, time: number): void {
  if (wk === 'swamp') {
    drawMosquito(ctx, bat, time);
    return;
  }
  if (wk === 'garden') {
    drawWasp(ctx, bat, time);
    return;
  }
  const pal = {
    jungle: ['#312E81', '#1E1B4B', '#F87171'],
    temple: ['#312E81', '#1E1B4B', '#F87171'],
    mountains: ['#57534E', '#292524', '#FDE047'],
    volcano: ['#9A3412', '#1C1917', '#FDE047'],
    ice: ['#7DD3FC', '#E0F2FE', '#1D4ED8'],
    swamp: ['#312E81', '#1E1B4B', '#F87171'],
    garden: ['#312E81', '#1E1B4B', '#F87171'],
    dark: ['#1E1B4B', '#0F0D1E', '#FACC15'],
    water: ['#57534E', '#292524', '#FDE047'],
  }[wk];
  ctx.save();
  ctx.translate(bat.x, bat.y);
  if (!bat.alive) ctx.scale(1.3, 0.4);
  const hanging = bat.state === 'hang' && bat.alive;
  if (hanging) ctx.scale(1, -1);
  const flap = hanging ? 0.2 : Math.sin(bat.wingPhase) * 0.9;
  if (wk === 'volcano' && bat.alive) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    g.addColorStop(0, 'rgba(249, 115, 22, 0.45)');
    g.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-30, -30, 60, 60);
  }
  ctx.fillStyle = pal[0];
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(-flap * 0.5);
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.quadraticCurveTo(16, -14, 26, -4);
    ctx.quadraticCurveTo(20, -2, 18, 4);
    ctx.quadraticCurveTo(12, 0, 4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = pal[1];
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(-4, -13);
  ctx.lineTo(-1, -7);
  ctx.moveTo(6, -6);
  ctx.lineTo(4, -13);
  ctx.lineTo(1, -7);
  ctx.fill();
  ctx.fillStyle = pal[2];
  ctx.beginPath();
  ctx.arc(-3, -2, 1.8, 0, Math.PI * 2);
  ctx.arc(3, -2, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBeetle(ctx: CanvasRenderingContext2D, b: RuntimeBeetle): void {
  ctx.save();
  const cx = b.x + b.w / 2;
  const footY = b.y + b.h;
  ctx.translate(cx, footY);

  if (!b.alive) {
    // Squashed pancake
    ctx.scale(1.35, 0.38);
  } else {
    ctx.scale(b.dir, 1);
  }

  // Scuttling legs
  const step = Math.sin(b.animPhase) * 3;
  ctx.strokeStyle = '#1E1B4B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.lineTo(-13, step);
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -step);
  ctx.moveTo(10, -4);
  ctx.lineTo(13, step);
  ctx.stroke();

  // Shell dome (a golden scarab in the temple)
  const scarab = b.kind === 'scarab';
  ctx.fillStyle = scarab ? '#CA8A04' : '#DC2626';
  ctx.beginPath();
  ctx.arc(0, -5, 16, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Dark shell rim & spots
  ctx.fillStyle = scarab ? '#713F12' : '#7F1D1D';
  ctx.fillRect(-16, -7, 32, 4);
  if (scarab) {
    ctx.fillRect(-1, -20, 2, 13);
  }
  ctx.fillStyle = scarab ? '#2DD4BF' : '#FCA5A5';
  ctx.beginPath();
  ctx.arc(-5, -13, 3, 0, Math.PI * 2);
  ctx.arc(4, -15, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(10, -10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(11.5, -10, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Fire salamander: the volcano's ground patroller. */
export function drawSalamander(ctx: CanvasRenderingContext2D, b: RuntimeBeetle, time: number): void {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h);
  if (!b.alive) ctx.scale(1.35, 0.38);
  else ctx.scale(b.dir, 1);
  const step = Math.sin(b.animPhase) * 3;
  // Tail swish
  ctx.strokeStyle = '#EA580C';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -7);
  ctx.quadraticCurveTo(-20, -6 + Math.sin(time * 6) * 4, -27, -3);
  ctx.stroke();
  // Legs
  ctx.fillStyle = '#C2410C';
  ctx.fillRect(-9, -5, 4, 5 + step * 0.4);
  ctx.fillRect(6, -5, 4, 5 - step * 0.4);
  // Body
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.ellipse(0, -9, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dark spots and a glowing back ridge
  ctx.fillStyle = '#1C1917';
  for (const [x, y] of [[-6, -11], [1, -13], [7, -10]]) {
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = `rgba(254, 240, 138, ${0.6 + Math.sin(time * 8) * 0.3})`;
  ctx.fillRect(-8, -16, 14, 2);
  // Head
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.ellipse(15, -10, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(17, -12, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(17, -13.2, 1.2, 2.4);
  ctx.restore();
}

export function drawFrog(ctx: CanvasRenderingContext2D, b: RuntimeBeetle): void {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h);
  if (!b.alive) ctx.scale(1.35, 0.38);
  else ctx.scale(b.dir, 1);
  const airborne = b.alive && b.y < b.baseY - 1;
  // Back legs: tucked on the ground, stretched in a hop
  ctx.fillStyle = '#15803D';
  if (airborne) {
    ctx.fillRect(-20, -8, 12, 5);
    ctx.fillRect(-26, -5, 8, 4);
  } else {
    ctx.beginPath();
    ctx.ellipse(-9, -6, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.ellipse(0, -11, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#BBF7D0';
  ctx.beginPath();
  ctx.ellipse(3, -6, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Spots
  ctx.fillStyle = '#166534';
  ctx.beginPath();
  ctx.arc(-5, -15, 2.5, 0, Math.PI * 2);
  ctx.arc(-9, -10, 2, 0, Math.PI * 2);
  ctx.fill();
  // Eyes on top
  for (const ex of [4, 11]) {
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(ex, -20, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex, -21, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(ex + 1, -21, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Front legs
  ctx.fillStyle = '#15803D';
  ctx.fillRect(7, -4, 4, 4);
  ctx.restore();
}

export function drawGoat(ctx: CanvasRenderingContext2D, b: RuntimeBeetle, time: number): void {
  ctx.save();
  const cx = b.x + b.w / 2;
  const footY = b.y + b.h;
  if (b.alive && b.mode === 'windup') {
    // Pawing the ground: dust and a warning arrow
    const pulse = 0.55 + Math.sin(time * 28) * 0.45;
    dashedLine(ctx, cx, footY - 16, cx + b.dir * 150, footY - 16, `rgba(251, 146, 60, ${0.4 + pulse * 0.4})`);
  }
  ctx.translate(cx, footY);
  if (!b.alive) ctx.scale(1.35, 0.38);
  else ctx.scale(b.dir, 1);
  const run = b.mode === 'charge' ? 3 : 1;
  const step = Math.sin(b.animPhase * run) * 3;
  // Legs
  ctx.fillStyle = '#57534E';
  ctx.fillRect(-13, -12, 5, 12 + step * 0.5);
  ctx.fillRect(-4, -12, 5, 12 - step * 0.5);
  ctx.fillRect(6, -12, 5, 12 + step * 0.5);
  ctx.fillRect(13, -12, 5, 12 - step * 0.5);
  // Shaggy body
  ctx.fillStyle = '#F5F5F4';
  ctx.beginPath();
  ctx.ellipse(0, -18, 19, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E7E5E4';
  ctx.fillRect(-14, -12, 28, 4);
  // Head (lowered when charging)
  const headY = b.mode === 'charge' || b.mode === 'windup' ? -16 : -24;
  ctx.fillStyle = '#F5F5F4';
  ctx.beginPath();
  ctx.ellipse(19, headY, 7, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Curled horns
  ctx.strokeStyle = '#78716C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(15, headY - 4, 6, Math.PI * 1.1, Math.PI * 2.2);
  ctx.stroke();
  // Beard and eye
  ctx.fillStyle = '#D6D3D1';
  ctx.beginPath();
  ctx.moveTo(21, headY + 4);
  ctx.lineTo(24, headY + 11);
  ctx.lineTo(18, headY + 5);
  ctx.fill();
  ctx.fillStyle = b.mode === 'charge' ? '#DC2626' : '#0F172A';
  ctx.beginPath();
  ctx.arc(21, headY - 1, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawToucan(ctx: CanvasRenderingContext2D, t: RuntimeToucan, time: number, wk: WorldKey): void {
  ctx.save();
  const cx = t.x + t.w / 2;
  const cy = t.y + t.h / 2;

  // Windup telegraph: dashed lane + pulsing warning ring before swooping
  if (t.state === 'windup') {
    const pulse = 0.55 + Math.sin(time * 28) * 0.45;
    ctx.save();
    ctx.strokeStyle = `rgba(251, 146, 60, ${0.45 + pulse * 0.4})`;
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(t.homeX + t.direction * t.swoopDistance, cy);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = `rgba(249, 115, 22, ${0.65 + pulse * 0.35})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(cx, cy);
  ctx.scale(t.direction, 1);
  if (wk !== 'jungle') {
    drawWorldFlyer(ctx, t, wk, time);
    ctx.restore();
    return;
  }

  // Wing flap
  const flap = Math.sin(t.wingPhase) * 10;
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(-3, -6 - flap * 0.4, 15, 9, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bright yellow chest
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.ellipse(7, 2, 7, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic large toucan beak
  ctx.fillStyle = t.state === 'windup' ? '#EF4444' : '#F97316';
  ctx.beginPath();
  ctx.moveTo(10, -5);
  ctx.quadraticCurveTo(28, -4, 28, 4);
  ctx.lineTo(10, 5);
  ctx.closePath();
  ctx.fill();

  // Beak tip
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(26, 2, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(7, -3, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(8, -3, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Swooping bird role (toucan in the jungle). Drawn at its centre, facing +x. */
function drawWorldFlyer(ctx: CanvasRenderingContext2D, t: RuntimeToucan, wk: WorldKey, time: number): void {
  const flap = Math.sin(t.wingPhase);
  const angry = t.state === 'windup';
  if (wk === 'garden') {
    // Ladybird: red shell lifted, wings buzzing underneath
    ctx.fillStyle = 'rgba(241, 245, 249, 0.6)';
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.rotate(-0.4 + s * 0.15 + flap * 0.3);
      ctx.beginPath();
      ctx.ellipse(-6, -12, 6, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = angry ? '#B91C1C' : '#DC2626';
    ctx.beginPath();
    ctx.arc(-2, 0, 14, Math.PI * 1.1, Math.PI * 2.05);
    ctx.lineTo(-2, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-2, 2, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    for (const [x, y] of [[-8, -1], [2, -4], [-3, 6], [6, 4]]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(-3, -8, 1.6, 18);
    ctx.beginPath();
    ctx.arc(13, 1, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(15, -1, 1.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (wk === 'swamp') {
    // Dragonfly: long body, two pairs of glassy wings
    ctx.fillStyle = 'rgba(204, 251, 241, 0.55)';
    for (const [dx, a] of [[-2, -0.5], [4, -0.3]]) {
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(dx, -3);
        ctx.rotate(a + s * (0.3 + flap * 0.5));
        ctx.beginPath();
        ctx.ellipse(0, -10 * s, 4, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.fillStyle = angry ? '#EF4444' : '#0D9488';
    ctx.fillRect(-22, -2, 26, 4);
    ctx.beginPath();
    ctx.ellipse(6, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#134E4A';
    for (let i = 0; i < 4; i++) ctx.fillRect(-20 + i * 6, -2, 2, 4);
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(12, -2, 4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const look = {
    mountains: { body: '#78350F', wing: '#57351C', chest: '#FEF3C7', beak: '#FACC15', head: '#78350F' },
    temple: { body: '#1C1917', wing: '#292524', chest: '#44403C', beak: '#D6D3D1', head: '#FDA4AF' },
    volcano: { body: '#DC2626', wing: '#F97316', chest: '#FDE047', beak: '#FACC15', head: '#DC2626' },
    ice: { body: '#F8FAFC', wing: '#E2E8F0', chest: '#FFFFFF', beak: '#334155', head: '#F8FAFC' },
    water: { body: '#F8FAFC', wing: '#94A3B8', chest: '#FFFFFF', beak: '#F59E0B', head: '#F8FAFC' },
  }[wk as 'mountains' | 'temple' | 'volcano' | 'ice' | 'water'];
  if (wk === 'volcano') {
    // Fire bird: a flaming tail and glow
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    g.addColorStop(0, 'rgba(253, 186, 116, 0.5)');
    g.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-34, -34, 68, 68);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.quadraticCurveTo(-30, -14 + Math.sin(time * 14) * 4, -36, 2);
    ctx.quadraticCurveTo(-28, 6, -12, 4);
    ctx.fill();
  }
  // Wings: wide and flapping (owl wings stay short)
  const span = wk === 'ice' ? 12 : 22;
  ctx.fillStyle = look.wing;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.quadraticCurveTo(-span * 0.4, -span * (0.6 + flap * 0.5), -span, -4 - flap * 10);
  ctx.quadraticCurveTo(-span * 0.5, 4, -2, 4);
  ctx.fill();
  // Body
  ctx.fillStyle = look.body;
  ctx.beginPath();
  ctx.ellipse(0, 2, wk === 'ice' ? 14 : 15, wk === 'ice' ? 14 : 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.chest;
  ctx.beginPath();
  ctx.ellipse(6, 4, 7, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (wk === 'ice') {
    // Owl: speckles and big round eyes
    ctx.fillStyle = '#94A3B8';
    for (const [x, y] of [[-6, 6], [-2, 10], [-8, 0]]) ctx.fillRect(x, y, 2, 2);
    for (const ex of [3, 10]) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(ex, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex + 0.5, -4, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = look.beak;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(8, 4);
    ctx.lineTo(10, 0);
    ctx.fill();
    return;
  }
  // Head and hooked beak
  ctx.fillStyle = look.head;
  ctx.beginPath();
  ctx.arc(13, -5, wk === 'temple' ? 5 : 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = angry ? '#EF4444' : look.beak;
  ctx.beginPath();
  ctx.moveTo(17, -7);
  ctx.quadraticCurveTo(26, -6, 22, 0);
  ctx.lineTo(17, -3);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(14, -6, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

/** Spiky walker role (hedgehog in the jungle): can't be stomped. */
function drawWorldSpiky(ctx: CanvasRenderingContext2D, hh: RuntimeHedgehog, wk: WorldKey, time: number): void {
  ctx.save();
  ctx.translate(hh.x + hh.w / 2, hh.y + hh.h);
  ctx.scale(hh.dir, 1);
  const step = Math.sin(hh.animPhase) * 2.5;
  if (wk === 'garden') {
    // Spiky caterpillar: green segments with orange spines
    for (let i = 0; i < 5; i++) {
      const sx = -16 + i * 8;
      const bob = Math.sin(hh.animPhase + i * 0.9) * 2;
      ctx.fillStyle = i % 2 === 0 ? '#16A34A' : '#22C55E';
      ctx.beginPath();
      ctx.arc(sx, -8 + bob, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(sx - 2, -14 + bob);
      ctx.lineTo(sx, -22 + bob);
      ctx.lineTo(sx + 2, -14 + bob);
      ctx.fill();
    }
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.arc(22, -9, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(25, -11, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (wk === 'swamp') {
    // Snapping turtle with a spiked shell
    ctx.fillStyle = '#365314';
    ctx.fillRect(-12, -5 + step * 0.3, 6, 5);
    ctx.fillRect(6, -5 - step * 0.3, 6, 5);
    ctx.fillStyle = '#4D7C0F';
    ctx.beginPath();
    ctx.ellipse(0, -10, 17, 11, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#1A2E05';
    for (const sx of [-10, -3, 4, 11]) {
      ctx.beginPath();
      ctx.moveTo(sx - 3, -16);
      ctx.lineTo(sx, -26);
      ctx.lineTo(sx + 3, -16);
      ctx.fill();
    }
    ctx.fillStyle = '#65A30D';
    ctx.beginPath();
    ctx.ellipse(18, -8, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(20, -10, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (wk === 'temple') {
    // Scorpion: claws in front, stinger curled over the back
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-6 + i * 6, -6);
      ctx.lineTo(-9 + i * 6, 0 + (i % 2 ? step : -step) * 0.3);
      ctx.stroke();
    }
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.ellipse(0, -8, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-11, -9);
    ctx.quadraticCurveTo(-22, -26, -6, -30 + Math.sin(time * 6) * 2);
    ctx.stroke();
    ctx.fillStyle = '#F87171';
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-1, -29);
    ctx.lineTo(-7, -26);
    ctx.fill();
    ctx.fillStyle = '#B45309';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(17, -9 + s * 4, 5, 3, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Porcupine (mountains), magma hedgehog (volcano), frost hedgehog (ice)
    const look = {
      mountains: { quill: '#57534E', tip: '#F5F5F4', body: '#78350F', face: '#A16207', len: 30 },
      volcano: { quill: '#1C1917', tip: '#F97316', body: '#292524', face: '#44403C', len: 24 },
      ice: { quill: '#7DD3FC', tip: '#FFFFFF', body: '#E2E8F0', face: '#F8FAFC', len: 24 },
    }[wk as 'mountains' | 'volcano' | 'ice'];
    ctx.fillStyle = '#292524';
    ctx.fillRect(-10, -4 + step * 0.3, 6, 4);
    ctx.fillRect(5, -4 - step * 0.3, 6, 4);
    for (let i = 0; i < 8; i++) {
      const a = Math.PI + (i / 7) * Math.PI;
      ctx.fillStyle = look.quill;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14 - 3, -10 + Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * look.len, -10 + Math.sin(a) * (look.len - 3));
      ctx.lineTo(Math.cos(a) * 14 + 3, -10 + Math.sin(a) * 10);
      ctx.fill();
      ctx.fillStyle = look.tip;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (look.len - 1), -10 + Math.sin(a) * (look.len - 4), wk === 'volcano' ? 2.2 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = look.body;
    ctx.beginPath();
    ctx.ellipse(0, -9, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = look.face;
    ctx.beginPath();
    ctx.ellipse(13, -7, 7, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(19, -7, 2, 0, Math.PI * 2);
    ctx.arc(13, -10, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Swamp's hanging hazard: a snake dropping from a branch. */
function drawSnake(ctx: CanvasRenderingContext2D, sp: RuntimeSpider, time: number): void {
  ctx.save();
  if (!sp.alive) {
    ctx.translate(sp.x, sp.y);
    ctx.scale(1.4, 0.4);
    ctx.fillStyle = '#4D7C0F';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  // Body hangs from the branch down to the head, swaying
  const sway = Math.sin(time * 3 + sp.phase) * 6;
  ctx.strokeStyle = '#4D7C0F';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sp.x, sp.anchorY);
  ctx.bezierCurveTo(sp.x + 14 + sway, sp.anchorY + (sp.y - sp.anchorY) * 0.35, sp.x - 14 - sway, sp.anchorY + (sp.y - sp.anchorY) * 0.7, sp.x, sp.y - 6);
  ctx.stroke();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#65A30D';
  ctx.beginPath();
  ctx.ellipse(sp.x, sp.y, 8, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(sp.x - 3.5, sp.y - 2, 2, 0, Math.PI * 2);
  ctx.arc(sp.x + 3.5, sp.y - 2, 2, 0, Math.PI * 2);
  ctx.fill();
  if (Math.sin(time * 5 + sp.phase) > 0.3) {
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y + 9);
    ctx.lineTo(sp.x, sp.y + 15);
    ctx.lineTo(sp.x - 2, sp.y + 17);
    ctx.moveTo(sp.x, sp.y + 15);
    ctx.lineTo(sp.x + 2, sp.y + 17);
    ctx.stroke();
  }
  ctx.restore();
}

/** Swamp's flying pest: a giant mosquito. */
function drawMosquito(ctx: CanvasRenderingContext2D, bat: RuntimeBat, time: number): void {
  ctx.save();
  ctx.translate(bat.x, bat.y);
  if (!bat.alive) ctx.scale(1.3, 0.4);
  const buzz = Math.sin(time * 60) * 0.6;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.6)';
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.rotate(s * (0.5 + buzz * 0.4));
    ctx.beginPath();
    ctx.ellipse(s * 4, -10, 5, 12, s * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 1.2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 3, 4);
    ctx.lineTo(i * 9, 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#44403C';
  ctx.beginPath();
  ctx.ellipse(0, 2, 5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.ellipse(0, 6, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.arc(0, -7, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(0, -20);
  ctx.stroke();
  ctx.fillStyle = '#F87171';
  ctx.beginPath();
  ctx.arc(-2, -8, 1.3, 0, Math.PI * 2);
  ctx.arc(2, -8, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Garden snail: slow, stompable. */
export function drawSnail(ctx: CanvasRenderingContext2D, b: RuntimeBeetle, time: number): void {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h);
  if (!b.alive) ctx.scale(1.35, 0.38);
  else ctx.scale(b.dir, 1);
  const stretch = Math.sin(b.animPhase * 0.4) * 2;
  // Foot
  ctx.fillStyle = '#A3E635';
  ctx.beginPath();
  ctx.ellipse(2 + stretch * 0.5, -4, 18 + stretch, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye stalks
  ctx.strokeStyle = '#A3E635';
  ctx.lineWidth = 2.5;
  for (const s of [0, 5]) {
    ctx.beginPath();
    ctx.moveTo(14 + stretch, -6);
    ctx.lineTo(18 + s + stretch, -20 + Math.sin(time * 3 + s) * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(18 + s + stretch, -21 + Math.sin(time * 3 + s) * 1.5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Spiral shell
  ctx.fillStyle = '#C2410C';
  ctx.beginPath();
  ctx.arc(-4, -14, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDBA74';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let k = 0; k < 16; k++) {
    const a = k * 0.7;
    const rr = 1.5 + k * 0.55;
    if (k === 0) ctx.moveTo(-4 + Math.cos(a) * rr, -14 + Math.sin(a) * rr);
    else ctx.lineTo(-4 + Math.cos(a) * rr, -14 + Math.sin(a) * rr);
  }
  ctx.stroke();
  ctx.restore();
}

/** Garden wasp (the flying pest that dives at you). */
function drawWasp(ctx: CanvasRenderingContext2D, bat: RuntimeBat, time: number): void {
  ctx.save();
  ctx.translate(bat.x, bat.y);
  if (!bat.alive) ctx.scale(1.3, 0.4);
  const buzz = Math.sin(time * 60) * 0.5;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.rotate(s * (0.6 + buzz * 0.4));
    ctx.beginPath();
    ctx.ellipse(s * 3, -11, 5, 11, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.ellipse(0, 4, 7, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1C1917';
  ctx.fillRect(-7, 2, 14, 3);
  ctx.fillRect(-6, 8, 12, 3);
  ctx.beginPath();
  ctx.moveTo(-2, 13);
  ctx.lineTo(0, 19);
  ctx.lineTo(2, 13);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -7, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F87171';
  ctx.beginPath();
  ctx.arc(-2, -8, 1.4, 0, Math.PI * 2);
  ctx.arc(2, -8, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Penguin: the ice world's ground patroller, sliding on its belly. */
export function drawPenguin(ctx: CanvasRenderingContext2D, b: RuntimeBeetle, time: number): void {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h);
  if (!b.alive) ctx.scale(1.35, 0.38);
  else ctx.scale(b.dir, 1);
  ctx.rotate(-1.35);
  // Body lying forward
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(10, 0, 15, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.ellipse(10, 4, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(24, -2);
  ctx.lineTo(30, 0);
  ctx.lineTo(24, 2);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(20, -3, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(20.5, -3, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Ice spray behind it
  if (b.alive) {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
    for (let i = 0; i < 3; i++) {
      const ph = (time * 4 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2 - b.dir * (12 + ph * 16), b.y + b.h - 2 - ph * 6, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawFish(ctx: CanvasRenderingContext2D, f: RuntimeFish, time: number): void {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.dir, 1);
  const wag = Math.sin(time * 10 + f.minX) * 0.35;
  ctx.fillStyle = '#F97316';
  ctx.save();
  ctx.translate(-14, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-12, -9);
  ctx.lineTo(-12, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-6, -8, 4, 16);
  ctx.fillRect(4, -8, 3, 16);
  // Spiky fin on its back: it stings
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.lineTo(-2, -16);
  ctx.lineTo(2, -8);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(9, -2, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawJelly(ctx: CanvasRenderingContext2D, j: RuntimeJelly, time: number): void {
  ctx.save();
  ctx.translate(j.x, j.y);
  const pulse = 1 + Math.sin(time * 4 + j.phase) * 0.08;
  ctx.fillStyle = 'rgba(244, 114, 182, 0.75)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15 * pulse, 12 / pulse, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.7)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 5, 0);
    ctx.quadraticCurveTo(i * 5 + Math.sin(time * 5 + i) * 4, 10, i * 5, 20);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-5, -5, 4, 2.5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Beach crab: walks sideways, stompable. */
export function drawCrab(ctx: CanvasRenderingContext2D, b: RuntimeBeetle, time: number): void {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h);
  if (!b.alive) ctx.scale(1.35, 0.38);
  const step = Math.sin(b.animPhase) * 2;
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * (6 + i * 3), -6);
      ctx.lineTo(s * (12 + i * 4), (i % 2 ? step : -step) * 0.6);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.ellipse(0, -9, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Claws
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 17, -15 + Math.sin(time * 6 + s) * 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#0F172A';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 4, -17, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
