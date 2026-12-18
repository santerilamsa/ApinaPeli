/**
 * The monkey, its outfits and power-up effects.
 */
import { Accessory, getOutfit, OutfitId } from '../outfits';
import { MAGNET_RADIUS, MonkeyActor, MonkeyEffects } from '../runtime';
import { drawMiniStar, roundRect } from './draw';

/** Effects drawn behind the monkey: magnet field rings and speed after-images. */
export function drawMonkeyEffectsBack(
  ctx: CanvasRenderingContext2D,
  m: MonkeyActor,
  fx: MonkeyEffects,
  time: number
): void {
  const cx = m.x + m.w / 2;
  const cy = m.y + m.h / 2;
  const blinkOff = fx.fading && Math.sin(time * 18) < 0;

  if (fx.magnet && !blinkOff) {
    ctx.save();
    for (let i = 0; i < 2; i++) {
      const t = (time * 0.9 + i * 0.5) % 1;
      ctx.globalAlpha = (1 - t) * 0.35;
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, 30 + t * (MAGNET_RADIUS - 30), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (fx.speed && !blinkOff && Math.abs(m.vx) > 60) {
    ctx.save();
    const dir = Math.sign(m.vx);
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.28 - i * 0.07;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.ellipse(cx - dir * i * 14, cy, m.w * 0.55, m.h * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wind streaks
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const y = m.y + 10 + i * 12;
      const off = ((time * 260 + i * 37) % 30) * dir;
      ctx.beginPath();
      ctx.moveTo(cx - dir * (26 + off), y);
      ctx.lineTo(cx - dir * (44 + off), y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Effects drawn over the monkey: the shield bubble. */
export function drawMonkeyEffectsFront(
  ctx: CanvasRenderingContext2D,
  m: MonkeyActor,
  fx: MonkeyEffects,
  time: number
): void {
  if (!fx.shield) return;
  const cx = m.x + m.w / 2;
  const cy = m.y + m.h / 2;
  const r = 34 + Math.sin(time * 5) * 1.5;
  ctx.save();
  const fill = ctx.createRadialGradient(cx - 8, cy - 10, 4, cx, cy, r);
  fill.addColorStop(0, 'rgba(224, 242, 254, 0.08)');
  fill.addColorStop(0.75, 'rgba(56, 189, 248, 0.16)');
  fill.addColorStop(1, 'rgba(56, 189, 248, 0.42)');
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Moving shine
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const a = time * 1.6;
  ctx.arc(cx, cy, r - 5, a, a + 0.7);
  ctx.stroke();
  ctx.restore();
}

/** Outfit accessory, in the monkey's local head coordinates (head centre 2,-35, r 11.5). */
function drawAccessory(ctx: CanvasRenderingContext2D, acc: Accessory, time: number): void {
  ctx.save();
  if (acc === 'leaf') {
    ctx.fillStyle = '#22C55E';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(2 + i * 5, -46 + Math.abs(i) * 1.5);
      ctx.rotate(i * 0.35);
      ctx.beginPath();
      ctx.ellipse(0, -3, 3, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (acc === 'shades') {
    ctx.fillStyle = '#0F172A';
    roundRect(ctx, 2, -38.5, 11, 5, 2);
    ctx.fill();
    ctx.fillRect(-4, -37.5, 7, 1.6);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.fillRect(4, -37.8, 3, 1.2);
  } else if (acc === 'pirate') {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(-12, -43);
    ctx.quadraticCurveTo(2, -60, 16, -43);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(2, -49, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(0.5, -46.5, 3, 1.2);
  } else if (acc === 'crown') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-7, -44);
    ctx.lineTo(-7, -52);
    ctx.lineTo(-3, -47);
    ctx.lineTo(2, -54);
    ctx.lineTo(7, -47);
    ctx.lineTo(11, -52);
    ctx.lineTo(11, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(2, -47, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (acc === 'safari') {
    // Explorer's pith helmet
    ctx.fillStyle = '#D6C08A';
    ctx.strokeStyle = '#8A7442';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(2, -44, 15, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -45, 9.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8A7442';
    ctx.fillRect(-7.5, -47, 19, 2);
  } else if (acc === 'frog') {
    // Frog hat with big eyes
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(2, -44, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    for (const ex of [-4, 8]) {
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(ex, -53, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, -53.5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex + 0.6, -53.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (acc === 'beanie') {
    // Climber's knit beanie with a pompom
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(2, -44, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-8.5, -45.5, 21, 3.5);
    ctx.beginPath();
    ctx.arc(2, -55, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (acc === 'pharaoh') {
    // Striped headdress
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-10, -42);
    ctx.lineTo(-13, -30);
    ctx.lineTo(-7, -30);
    ctx.lineTo(-6, -44);
    ctx.arc(2, -44, 8, Math.PI, 0);
    ctx.lineTo(11, -30);
    ctx.lineTo(17, -30);
    ctx.lineTo(14, -42);
    ctx.quadraticCurveTo(2, -58, -10, -42);
    ctx.fill();
    ctx.fillStyle = '#1D4ED8';
    for (const y of [-49, -45]) ctx.fillRect(-8, y, 20, 1.6);
    ctx.fillRect(-12, -36, 4, 1.6);
    ctx.fillRect(12, -36, 4, 1.6);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(2, -51.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (acc === 'lamp') {
    // Miner's helmet with a lamp
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(2, -44, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-9, -45, 22, 3);
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(11, -49, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.4)';
    ctx.beginPath();
    ctx.moveTo(13, -51);
    ctx.lineTo(34, -58);
    ctx.lineTo(34, -42);
    ctx.lineTo(13, -47);
    ctx.fill();
  } else if (acc === 'snorkel') {
    // Diving mask and snorkel
    ctx.fillStyle = 'rgba(125, 211, 252, 0.7)';
    ctx.strokeStyle = '#0E7490';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(6, -37, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-8, -54);
    ctx.stroke();
  } else if (acc === 'antennae') {
    // Bee antennae with little bobbles
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(2 + s * 4, -44);
      ctx.quadraticCurveTo(2 + s * 8, -54, 2 + s * 12, -56 + Math.sin(time * 6 + s) * 1.5);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(2 + s * 12, -56 + Math.sin(time * 6 + s) * 1.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (acc === 'earmuffs') {
    // Fluffy earmuffs and a scarf-blue band
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(2, -40, 13, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    for (const ex of [-11, 15]) {
      ctx.beginPath();
      ctx.arc(ex, -36, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#BAE6FD';
    for (const ex of [-11, 15]) {
      ctx.beginPath();
      ctx.arc(ex, -36, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (acc === 'flame') {
    // Flickering flames for hair
    const flick = Math.sin(time * 14) * 1.5;
    const colors = ['#DC2626', '#F97316', '#FACC15'];
    for (let i = 0; i < 3; i++) {
      const s = 1 - i * 0.28;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.moveTo(-8 * s + 2, -43);
      ctx.quadraticCurveTo(-6 * s + 2, -52 * (0.9 + 0.1 * s) + flick, -2 + 2, -58 * s - 2 + flick);
      ctx.quadraticCurveTo(2 + 2, -50 * s, 4 * s + 2, -57 * s + flick * 0.6);
      ctx.quadraticCurveTo(9 * s + 2, -50 * s, 10 * s + 2, -43);
      ctx.closePath();
      ctx.fill();
    }
  } else if (acc === 'partyhat') {
    // Striped party cone, tilted, with a pompom
    ctx.translate(4, -45);
    ctx.rotate(0.22);
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(0, -18);
    ctx.lineTo(8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    for (const [y, half] of [[-5, 5.8], [-11, 3.1]] as const) {
      ctx.beginPath();
      ctx.moveTo(-half, y);
      ctx.lineTo(half, y);
      ctx.lineTo(half - 1, y - 2.2);
      ctx.lineTo(-half + 1, y - 2.2);
      ctx.fill();
    }
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(0, -18.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (acc === 'tophat') {
    // Tall black top hat with a red band
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(2, -44.5, 13, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, -6, -61, 16, 17, 1.5);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-6, -49, 16, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(-4, -59, 2, 9);
  } else if (acc === 'cowboy') {
    // Wide-brimmed cowboy hat
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#5B2A06';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-15, -45);
    ctx.quadraticCurveTo(2, -40, 19, -45);
    ctx.quadraticCurveTo(21, -49, 16, -48);
    ctx.quadraticCurveTo(2, -44.5, -12, -48);
    ctx.quadraticCurveTo(-17, -49, -15, -45);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, -46);
    ctx.quadraticCurveTo(-8, -57, -2, -56);
    ctx.quadraticCurveTo(2, -53, 6, -56);
    ctx.quadraticCurveTo(12, -57, 11, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(-7, -49, 18, 2);
  } else if (acc === 'wizard') {
    // Floppy starry wizard hat
    ctx.fillStyle = '#4338CA';
    ctx.beginPath();
    ctx.moveTo(-11, -43);
    ctx.quadraticCurveTo(-2, -52, 0, -62);
    ctx.quadraticCurveTo(10, -66, 16, -60 + Math.sin(time * 3) * 1.5);
    ctx.quadraticCurveTo(8, -60, 6, -54);
    ctx.quadraticCurveTo(9, -48, 15, -43);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#312E81';
    ctx.beginPath();
    ctx.ellipse(2, -43, 14, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    drawMiniStar(ctx, 1, -50, 2.4);
    ctx.fill();
    drawMiniStar(ctx, 6, -57, 1.6);
    ctx.fill();
  } else if (acc === 'halo') {
    // Glowing halo floating above the head
    const bob = Math.sin(time * 2.5) * 1.2;
    ctx.shadowColor = 'rgba(253, 224, 71, 0.9)';
    ctx.shadowBlur = 6;
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(2, -53 + bob, 9, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(2, -53 + bob, 9, 3, 0, Math.PI * 1.1, Math.PI * 1.6);
    ctx.stroke();
  } else if (acc === 'laurel') {
    // Champion's golden laurel wreath (boss rush reward)
    const glint = 0.75 + 0.25 * Math.sin(time * 3);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const a = Math.PI * (1.08 + i * 0.13);
        const lx = 2 + side * Math.cos(a) * -11.5;
        const ly = -38 + Math.sin(a) * 9;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(side * (0.9 - i * 0.35));
        ctx.fillStyle = i % 2 ? '#EAB308' : '#FACC15';
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.2, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.fillStyle = `rgba(254, 240, 138, ${glint})`;
    drawMiniStar(ctx, 2, -51, 2.4);
    ctx.fill();
  } else if (acc === 'sparkle') {
    ctx.fillStyle = '#FDE68A';
    for (let i = 0; i < 3; i++) {
      const a = time * 2.2 + (i * Math.PI * 2) / 3;
      drawMiniStar(ctx, 2 + Math.cos(a) * 17, -36 + Math.sin(a) * 15, 2.6);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Draws a standing monkey for menus (outfit previews, leaderboard rows). */
export function drawMonkeyPreview(ctx: CanvasRenderingContext2D, w: number, h: number, outfit: OutfitId, time = 0): void {
  ctx.clearRect(0, 0, w, h);
  const scale = Math.min(w / 40, h / 62);
  ctx.save();
  ctx.translate(w / 2, h - 4 * scale);
  ctx.scale(scale, scale);
  const actor = {
    x: -14, y: -44, w: 28, h: 44, vx: 0, vy: 0, facing: 1 as const, grounded: true, coyoteTimer: 0,
    jumpBufferTimer: 0, jumpsRemaining: 2, doubleSpinTimer: 0, scaleX: 1, scaleY: 1, runCycle: 0,
    invulnTimer: 0, hitFlashTimer: 0, blinkTimer: 2, wallDir: 0 as const, wallTimer: 0, wallJumpLock: 0,
    wallSliding: false, outfit,
  };
  drawMonkey(ctx, actor, time);
  ctx.restore();
}

export function drawMonkey(ctx: CanvasRenderingContext2D, m: MonkeyActor, time: number): void {
  // Blink invisibility during post-hit invulnerability
  if (m.invulnTimer > 0 && Math.floor(m.invulnTimer * 18) % 2 === 0 && m.hitFlashTimer <= 0) {
    return;
  }

  ctx.save();
  const cx = m.x + m.w / 2;
  const footY = m.y + m.h;
  ctx.translate(cx, footY);

  // Double-jump celebratory spin
  if (m.doubleSpinTimer > 0) {
    const progress = 1 - m.doubleSpinTimer / 0.28;
    ctx.translate(0, -m.h / 2);
    ctx.rotate(m.facing * progress * Math.PI * 2);
    ctx.translate(0, m.h / 2);

    // Subtle spin wind ring
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -m.h / 2, 24, 0, Math.PI * 1.4);
    ctx.stroke();
  }

  ctx.scale(m.facing * m.scaleX, m.scaleY);

  const flash = m.hitFlashTimer > 0;
  const look = getOutfit(m.outfit);
  const furDark = flash ? '#FFFFFF' : look.fur;
  const furLight = flash ? '#FFFFFF' : look.furLight;

  const runSwing = m.grounded ? Math.sin(m.runCycle) * Math.min(1, Math.abs(m.vx) / 220) : 0.7;
  const tailWag = Math.sin(time * 7 + m.runCycle * 0.5) * 6;

  // Curled monkey tail
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -15);
  ctx.bezierCurveTo(-22, -12, -28, -32 + tailWag, -18, -38 + tailWag);
  ctx.stroke();

  // Back leg
  ctx.strokeStyle = '#5D3118';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.lineTo(-6 - runSwing * 8, -2);
  ctx.stroke();

  // Back arm
  ctx.beginPath();
  ctx.moveTo(2, -23);
  ctx.lineTo(10 + runSwing * 7, -14);
  ctx.stroke();

  // Torso
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.ellipse(0, -19, 11, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belly patch
  ctx.fillStyle = furLight;
  ctx.beginPath();
  ctx.ellipse(3, -18, 6.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front leg
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(2, -12);
  ctx.lineTo(5 + runSwing * 9, -2);
  ctx.stroke();

  // Head
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.arc(2, -35, 11.5, 0, Math.PI * 2);
  ctx.fill();

  // Ear
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.arc(-8, -35, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = furLight;
  ctx.beginPath();
  ctx.arc(-8, -35, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Face mask & muzzle
  ctx.fillStyle = furLight;
  ctx.beginPath();
  ctx.ellipse(6, -34, 7.5, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(7.5, -31, 6.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Red forehead band / belt with trailing ties
  const headbandColor = flash ? '#FFFFFF' : look.band;
  const headbandShade = flash ? '#FFFFFF' : look.bandShade;
  const tieWave = Math.sin(time * 13) * 2.2;
  ctx.fillStyle = headbandShade;
  ctx.beginPath();
  ctx.moveTo(-9, -41);
  ctx.lineTo(-19 - Math.min(6, Math.abs(m.vx) * 0.02), -44 + tieWave);
  ctx.lineTo(-16, -38 + tieWave * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = headbandColor;
  roundRect(ctx, -9, -43, 21, 5.5, 2);
  ctx.fill();
  ctx.fillStyle = headbandShade;
  ctx.fillRect(-9, -39, 21, 1.5);
  ctx.fillStyle = headbandColor;
  ctx.beginPath();
  ctx.arc(-9.5, -40.5, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (blink briefly every few seconds)
  const blinking = m.blinkTimer > 0 && m.blinkTimer < 0.11;
  if (blinking) {
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -36);
    ctx.lineTo(8, -36);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(6.5, -36, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(7.6, -36, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outfit accessory on the head
  if (look.accessory && !flash) drawAccessory(ctx, look.accessory, time);

  // Cheerful smile
  ctx.strokeStyle = '#4A2611';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(7, -30.5, 3, 0.1, Math.PI * 0.85);
  ctx.stroke();

  // Front arm
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-1, -24);
  if (!m.grounded) {
    ctx.lineTo(7, -34);
  } else {
    ctx.lineTo(-4 - runSwing * 8, -14);
  }
  ctx.stroke();

  ctx.restore();
}
