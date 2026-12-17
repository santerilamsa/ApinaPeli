/**
 * Ground blocks, ledges, rafts, crumbling stones and rope bridges.
 */
import { RuntimeCrumblePlatform, RuntimeMovingPlatform } from '../runtime';
import { StageDefinition, WorldKey, worldOfTheme } from '../types';
import { DEPTH_DX, DEPTH_DY, roleLook, roundRect, shadeHex } from './draw';

export function drawPlatformVines(
  ctx: CanvasRenderingContext2D,
  stage: StageDefinition,
  theme: StageDefinition['theme'],
  time: number
): void {
  ctx.strokeStyle = theme.canopyLeafLight + '88';
  ctx.lineWidth = 3;
  for (let i = 0; i < stage.platforms.length; i++) {
    const p = stage.platforms[i];
    if (p.h > 60) continue; // only floating boughs
    const vineX = p.x + p.w * 0.25;
    const sway = Math.sin(time * 1.8 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(vineX, p.y + p.h);
    ctx.quadraticCurveTo(vineX + sway, p.y + p.h + 38, vineX + sway * 1.4, p.y + p.h + 72);
    ctx.stroke();
  }
}

/** Top face (receding) and right side face of a platform, drawn behind its front. */
export function drawDepthFaces(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: 'earth' | 'wood' | 'stone',
  theme: StageDefinition['theme']
): void {
  const top = kind === 'wood' ? '#8A5A36' : shadeHex(theme.mossTop, 0.92);
  const topEdge = kind === 'wood' ? '#A0704A' : theme.mossHighlight;
  const side = kind === 'wood' ? '#3F2716' : shadeHex(theme.earthTrim, 0.75);
  ctx.save();
  // Right side face
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w + DEPTH_DX, y - DEPTH_DY);
  ctx.lineTo(x + w + DEPTH_DX, y + h - DEPTH_DY);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  // Top face
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + DEPTH_DX, y - DEPTH_DY);
  ctx.lineTo(x + w + DEPTH_DX, y - DEPTH_DY);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();
  // Light back edge
  ctx.strokeStyle = topEdge;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + DEPTH_DX, y - DEPTH_DY);
  ctx.lineTo(x + w + DEPTH_DX, y - DEPTH_DY);
  ctx.stroke();
  ctx.restore();
}

/** Shadow on the first surface below (cx, footY); fades and shrinks with height. */
export function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  solids: { x: number; y: number; w: number }[],
  cx: number,
  footY: number,
  width: number
): void {
  let groundY = Infinity;
  for (const s of solids) {
    if (cx < s.x || cx > s.x + s.w) continue;
    if (s.y >= footY - 4 && s.y < groundY) groundY = s.y;
  }
  if (groundY === Infinity) return;
  const height = groundY - footY;
  if (height > 320) return;
  const k = 1 - height / 320;
  ctx.save();
  ctx.globalAlpha = 0.32 * k;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(cx + DEPTH_DX * 0.45, groundY - DEPTH_DY * 0.45, (width / 2) * (0.55 + 0.45 * k), 5 * (0.6 + 0.4 * k), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStaticPlatform(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: 'earth' | 'wood' | 'stone',
  theme: StageDefinition['theme']
): void {
  if (kind === 'wood') {
    // Timber bough bridge
    ctx.fillStyle = '#5C3A21';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();

    // Wood grain highlight
    ctx.fillStyle = '#7C5030';
    roundRect(ctx, x + 3, y + 3, w - 6, 9, 4);
    ctx.fill();

    // Mossy top lip
    ctx.fillStyle = theme.mossTop;
    roundRect(ctx, x + 4, y - 2, w - 8, 9, 4);
    ctx.fill();
    ctx.fillStyle = theme.mossHighlight;
    ctx.fillRect(x + 12, y, w - 24, 3);

    // Rope bindings near ends
    ctx.fillStyle = '#D6B87C';
    ctx.fillRect(x + 18, y + 1, 6, h - 2);
    ctx.fillRect(x + w - 24, y + 1, 6, h - 2);
    return;
  }

  if (kind === 'stone') {
    // Carved ruin block
    ctx.fillStyle = theme.earthTrim;
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = theme.earthFill;
    roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 4);
    ctx.fill();

    // Carved block seams
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    for (let bx = x + 64; bx < x + w - 20; bx += 64) {
      ctx.beginPath();
      ctx.moveTo(bx, y + 8);
      ctx.lineTo(bx, y + Math.min(h - 6, 44));
      ctx.stroke();
    }

    // Lush moss cap
    ctx.fillStyle = theme.mossTop;
    roundRect(ctx, x - 2, y - 2, w + 4, 13, 5);
    ctx.fill();
    ctx.fillStyle = theme.mossHighlight;
    roundRect(ctx, x + 4, y, w - 8, 4, 2);
    ctx.fill();
    return;
  }

  // Earth cliff platform
  ctx.fillStyle = theme.earthTrim;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = theme.earthFill;
  roundRect(ctx, x + 4, y + 4, w - 8, h - 4, 8);
  ctx.fill();

  // Pebbles
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let px = x + 28; px < x + w - 28; px += 58) {
    ctx.beginPath();
    ctx.ellipse(px, y + 34 + ((px * 7) % 18), 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grassy moss top with overhangs
  ctx.fillStyle = theme.mossTop;
  roundRect(ctx, x - 3, y - 3, w + 6, 16, 7);
  ctx.fill();
  ctx.fillStyle = theme.mossHighlight;
  roundRect(ctx, x + 4, y, w - 8, 5, 3);
  ctx.fill();
  for (let tx = x + 14; tx < x + w - 16; tx += 28) {
    ctx.fillStyle = theme.mossTop;
    ctx.beginPath();
    ctx.arc(tx, y + 13, 6, 0, Math.PI);
    ctx.fill();
  }
}

export function drawMovingPlatform(
  ctx: CanvasRenderingContext2D,
  mp: RuntimeMovingPlatform,
  theme: StageDefinition['theme']
): void {
  // Subtle guide rail dotted line
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mp.baseX + mp.w / 2, mp.baseY + mp.h / 2);
  ctx.lineTo(mp.baseX + mp.dx + mp.w / 2, mp.baseY + mp.dy + mp.h / 2);
  ctx.stroke();
  ctx.restore();

  const wk = roleLook(worldOfTheme(theme), 'raft');
  if (wk !== 'jungle') {
    drawWorldRaft(ctx, mp.x, mp.y, mp.w, mp.h, wk);
    return;
  }

  // Wooden raft platform with amber side markers
  ctx.fillStyle = '#4B2E1A';
  roundRect(ctx, mp.x, mp.y, mp.w, mp.h, 8);
  ctx.fill();
  ctx.fillStyle = '#8C5835';
  roundRect(ctx, mp.x + 3, mp.y + 3, mp.w - 6, mp.h - 8, 6);
  ctx.fill();
  ctx.fillStyle = theme.mossTop;
  roundRect(ctx, mp.x + 6, mp.y - 2, mp.w - 12, 7, 3);
  ctx.fill();

  // Glowing amber end pegs
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(mp.x + 12, mp.y + mp.h / 2 + 1, 4, 0, Math.PI * 2);
  ctx.arc(mp.x + mp.w - 12, mp.y + mp.h / 2 + 1, 4, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCrumblePlatform(
  ctx: CanvasRenderingContext2D,
  cp: RuntimeCrumblePlatform,
  theme: StageDefinition['theme'],
  time: number
): void {
  if (cp.state === 'fallen' && cp.bridge) {
    // Snapped plank: only the ropes are left
    ctx.save();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cp.x, cp.y + 2);
    ctx.lineTo(cp.x + cp.w, cp.y + 2);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (cp.state === 'fallen') {
    // Faint outline showing where block will respawn
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 2;
    roundRect(ctx, cp.x, cp.y, cp.w, cp.h, 6);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const jitterX = cp.state === 'shaking' ? Math.sin(time * 58) * 3.5 : 0;
  const jitterY = cp.state === 'shaking' ? Math.cos(time * 47) * 1.5 : 0;
  const x = cp.x + jitterX;
  const y = cp.y + jitterY;
  const wk = roleLook(worldOfTheme(theme), 'crumble');
  if (cp.bridge) {
    drawBridgePlank(ctx, x, y, cp.w, cp.state === 'shaking');
    return;
  }
  if (wk !== 'jungle') {
    drawWorldCrumble(ctx, x, y, cp.w, cp.h, wk, cp.state === 'shaking', time);
    return;
  }

  ctx.fillStyle = '#6B5B4D';
  roundRect(ctx, x, y, cp.w, cp.h, 6);
  ctx.fill();
  ctx.fillStyle = '#8A7665';
  roundRect(ctx, x + 3, y + 3, cp.w - 6, cp.h - 7, 4);
  ctx.fill();

  // Cracks
  ctx.strokeStyle = cp.state === 'shaking' ? '#FEF08A' : '#3E332B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + cp.w * 0.35, y + 4);
  ctx.lineTo(x + cp.w * 0.43, y + cp.h * 0.55);
  ctx.lineTo(x + cp.w * 0.37, y + cp.h - 3);
  ctx.moveTo(x + cp.w * 0.68, y + 4);
  ctx.lineTo(x + cp.w * 0.62, y + cp.h * 0.65);
  ctx.stroke();

  // Sparse moss spots
  ctx.fillStyle = theme.mossTop;
  roundRect(ctx, x + 5, y - 2, cp.w * 0.36, 6, 3);
  ctx.fill();
  roundRect(ctx, x + cp.w * 0.56, y - 2, cp.w * 0.34, 6, 3);
  ctx.fill();
}

/** Cloud platform for the sky garden. */
function drawCloudBlock(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h * 0.7, w / 2, h * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  const n = Math.max(3, Math.round(w / 32));
  for (let i = 0; i < n; i++) {
    const cx = x + ((i + 0.5) * w) / n;
    ctx.beginPath();
    ctx.arc(cx, y + h * 0.4, Math.min(h * 0.75, w / n / 1.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(x + 4, y + h * 0.35, w - 8, h * 0.4);
  ctx.restore();
}

/** Moving raft by world: lily pad, stone or gold slab, basalt, ice floe. */
function drawWorldRaft(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, wk: WorldKey): void {
  ctx.save();
  if (wk === 'garden') {
    drawCloudBlock(ctx, x, y, w, h, 1);
    ctx.restore();
    return;
  }
  if (wk === 'swamp') {
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2 + 3, 0, 0.15, Math.PI * 2 - 0.15);
    ctx.lineTo(x + w / 2, y + h / 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2 - 2, w / 2 - 4, h / 2, 0, 0.2, Math.PI * 2 - 0.2);
    ctx.lineTo(x + w / 2, y + h / 2 - 2);
    ctx.fill();
    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.arc(x + w * 0.25, y + 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const look = {
    mountains: ['#44403C', '#78716C', '#F1F5F9'],
    temple: ['#713F12', '#A16207', '#FACC15'],
    volcano: ['#0C0A09', '#292524', '#F97316'],
    ice: ['rgba(14, 116, 144, 0.9)', 'rgba(125, 211, 252, 0.85)', '#F0F9FF'],
  }[wk as 'mountains' | 'temple' | 'volcano' | 'ice'];
  ctx.fillStyle = look[0];
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = look[1];
  roundRect(ctx, x + 3, y + 3, w - 6, h - 7, 4);
  ctx.fill();
  ctx.fillStyle = look[2];
  if (wk === 'volcano') ctx.fillRect(x + 8, y + h / 2, w - 16, 2);
  else ctx.fillRect(x + 4, y - 1, w - 8, 4);
  ctx.restore();
}

/** Crumbling block by world: rotting log, cracked rock, sandstone, obsidian, ice. */
function drawWorldCrumble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  wk: WorldKey,
  shaking: boolean,
  time: number
): void {
  if (wk === 'garden') {
    // A puff of cloud that wobbles and fades when it is about to go
    drawCloudBlock(ctx, x, y, w, h, shaking ? 0.6 + Math.sin(time * 30) * 0.2 : 1);
    return;
  }
  const look = {
    swamp: ['#3F2A14', '#6B4423', '#4D7C0F'],
    mountains: ['#44403C', '#78716C', '#F1F5F9'],
    temple: ['#92400E', '#D6A86B', '#78350F'],
    volcano: ['#0C0A09', '#1C1917', '#F97316'],
    ice: ['rgba(3, 105, 161, 0.9)', 'rgba(186, 230, 253, 0.85)', '#FFFFFF'],
  }[wk as 'swamp' | 'mountains' | 'temple' | 'volcano' | 'ice'];
  ctx.save();
  ctx.fillStyle = look[0];
  roundRect(ctx, x, y, w, h, wk === 'swamp' ? 12 : 5);
  ctx.fill();
  ctx.fillStyle = look[1];
  roundRect(ctx, x + 3, y + 3, w - 6, h - 7, 4);
  ctx.fill();
  // Cracks glow / show when it starts to give way
  const crack = wk === 'volcano' ? (shaking ? '#FDE047' : 'rgba(249, 115, 22, 0.6)') : shaking ? '#FEF08A' : look[0];
  ctx.strokeStyle = crack;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.35, y + 4);
  ctx.lineTo(x + w * 0.43, y + h * 0.55);
  ctx.lineTo(x + w * 0.37, y + h - 3);
  ctx.moveTo(x + w * 0.68, y + 4);
  ctx.lineTo(x + w * 0.62, y + h * 0.65);
  ctx.stroke();
  ctx.fillStyle = look[2];
  if (wk === 'swamp') {
    // Little mushrooms on the rotting log
    for (const fx of [0.2, 0.75]) {
      ctx.beginPath();
      ctx.arc(x + w * fx, y - 1, 4, Math.PI, 0);
      ctx.fill();
    }
  } else if (wk === 'mountains' || wk === 'ice') {
    roundRect(ctx, x + 4, y - 2, w - 8, 5, 2.5);
    ctx.fill();
    if (wk === 'ice') {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + Math.sin(time * 3) * 0.2})`;
      ctx.fillRect(x + w * 0.15, y + 5, 10, 2);
    }
  } else if (wk === 'temple') {
    ctx.fillRect(x + w / 2 - 4, y + 6, 8, 2);
    ctx.fillRect(x + w / 2 - 1, y + 4, 2, 7);
  }
  ctx.restore();
}

// =====================================================================
// Gadgets: swinging spike balls, falling rocks, fans, doors, rope bridges, secret rooms
// =====================================================================

function drawBridgePlank(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, shaking: boolean): void {
  ctx.save();
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  ctx.lineTo(x + w, y + 2);
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x + w, y - 18);
  ctx.moveTo(x + w / 2, y - 18);
  ctx.lineTo(x + w / 2, y);
  ctx.stroke();
  ctx.fillStyle = shaking ? '#B45309' : '#A16207';
  ctx.fillRect(x + 2, y, w - 4, 10);
  ctx.fillStyle = '#713F12';
  ctx.fillRect(x + 2, y + 7, w - 4, 3);
  ctx.restore();
}
