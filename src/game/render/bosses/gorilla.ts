/**
 * The gorilla boss.
 */
import { RuntimeGorillaBoss } from '../../runtime';
import { drawSingleBananaShape, roundRect } from '../draw';

export function drawGorillaBoss(
  ctx: CanvasRenderingContext2D,
  boss: RuntimeGorillaBoss,
  time: number
): void {
  ctx.save();
  const cx = boss.x + boss.w / 2;
  const footY = boss.y + boss.h;

  // Telegraph rings & zones before attacks
  if (boss.alive) {
    const pulse = 0.55 + Math.sin(time * 28) * 0.45;
    if (boss.state === 'chargeWindup' || boss.state === 'leapWindup') {
      ctx.strokeStyle =
        boss.state === 'chargeWindup'
          ? `rgba(249, 115, 22, ${0.5 + pulse * 0.45})`
          : `rgba(168, 85, 247, ${0.5 + pulse * 0.45})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, footY - 4, 42 + pulse * 8, 12 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (boss.state === 'chargeWindup') {
        ctx.save();
        ctx.strokeStyle = `rgba(251, 146, 60, ${0.45 + pulse * 0.4})`;
        ctx.setLineDash([10, 8]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, footY - 32);
        ctx.lineTo(cx + boss.facing * 200, footY - 32);
        ctx.stroke();
        ctx.restore();
      }
    } else if (boss.state === 'fistWindup') {
      // Big Fist Punch telegraph zone in front of gorilla
      const zoneX = boss.facing === 1 ? cx + 10 : cx - 92;
      ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + pulse * 0.14})`;
      roundRect(ctx, zoneX, footY - 52, 82, 50, 8);
      ctx.fill();
      ctx.save();
      ctx.strokeStyle = `rgba(248, 113, 113, ${0.55 + pulse * 0.4})`;
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2.5;
      roundRect(ctx, zoneX, footY - 52, 82, 50, 8);
      ctx.stroke();
      ctx.restore();
    } else if (boss.state === 'fistSmash' && boss.timer < 0.24) {
      // Shockwave ring at big fist impact point
      const p = boss.timer / 0.24;
      const impactX = cx + boss.facing * (54 + p * 26);
      ctx.strokeStyle = `rgba(251, 146, 60, ${1 - p})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(impactX, footY - 22, 16 + p * 36, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.translate(cx, footY);

  if (!boss.alive) {
    const fade = Math.max(0, boss.defeatAnimTimer / 0.8);
    ctx.globalAlpha = fade;
    ctx.scale(1.25 - fade * 0.25, fade);
  }

  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);

  const flash = boss.hitFlashTimer > 0;
  const enraged = boss.hp <= Math.max(1, Math.floor(boss.maxHp * 0.4));
  const palettes = {
    forest: { fur: '#422006', saddle: '#4ADE80', skin: '#78350F' },
    moss: { fur: '#27363B', saddle: '#5EEAD4', skin: '#475569' },
    ember: { fur: '#451A1A', saddle: '#FB923C', skin: '#7C2D12' },
    jade: { fur: '#132A2E', saddle: '#2DD4BF', skin: '#334E52' },
    silverback: { fur: '#1F2937', saddle: '#94A3B8', skin: '#4B5563' },
  } as const;
  const pal = palettes[boss.variant];
  const furMain = flash ? '#FFFFFF' : pal.fur;
  const furSilver = flash ? '#FFFFFF' : pal.saddle;
  const skinTone = flash ? '#FFFFFF' : pal.skin;
  const fistColor = flash ? '#FFFFFF' : skinTone;

  const chestPound =
    boss.state === 'chargeWindup' || boss.state === 'idle'
      ? Math.sin(time * (boss.state === 'chargeWindup' ? 22 : 7)) * 7
      : 0;
  const stride =
    boss.state === 'charge' || boss.state === 'fistWindup' || Math.abs(boss.vx) > 15
      ? Math.sin(time * 22) * 8
      : 0;

  // Helper to draw a big muscular gorilla fist with knuckle ridges
  const drawBigFist = (fx: number, fy: number, radius: number, glow = false) => {
    if (glow) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
      ctx.beginPath();
      ctx.arc(fx, fy, radius + 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.arc(fx, fy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fistColor;
    ctx.beginPath();
    ctx.arc(fx + 2, fy + 1, radius * 0.72, 0, Math.PI * 2);
    ctx.fill();
    // Knuckle lines
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx + radius * 0.15, fy - radius * 0.45);
    ctx.lineTo(fx + radius * 0.15, fy + radius * 0.45);
    ctx.moveTo(fx + radius * 0.5, fy - radius * 0.35);
    ctx.lineTo(fx + radius * 0.5, fy + radius * 0.35);
    ctx.stroke();
  };

  // Back muscular arm + big fist
  let backElbowX = 22 + stride * 0.6;
  let backElbowY = -26 + chestPound * 0.4;
  let backFistX = 26 + stride * 0.7;
  let backFistY = -10;
  let backFistRadius = 11.5;
  let backFistGlow = false;

  if (boss.state === 'bananaWindup') {
    backElbowX = 2;
    backElbowY = -64;
    backFistX = -10;
    backFistY = -74;
  } else if (boss.state === 'bananaThrow') {
    backElbowX = 28;
    backElbowY = -52;
    backFistX = 44;
    backFistY = -44;
  } else if (boss.state === 'fistWindup') {
    backElbowX = -10;
    backElbowY = -48;
    backFistX = -22;
    backFistY = -36;
    backFistRadius = 15;
    backFistGlow = true;
  } else if (boss.state === 'fistSmash') {
    const thrust = Math.sin(Math.min(1, boss.timer / 0.22) * Math.PI * 0.5);
    backElbowX = 22 + thrust * 16;
    backElbowY = -36;
    backFistX = 24 + thrust * 46;
    backFistY = -20;
    backFistRadius = 17.5;
    backFistGlow = boss.timer < 0.24;
  }

  ctx.strokeStyle = furMain;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, -46);
  ctx.lineTo(backElbowX, backElbowY);
  ctx.lineTo(backFistX, backFistY);
  ctx.stroke();
  drawBigFist(backFistX, backFistY, backFistRadius, backFistGlow);

  // Held glowing banana during windup before shooting
  if (boss.state === 'bananaWindup') {
    const glow = ctx.createRadialGradient(backFistX + 4, backFistY - 6, 2, backFistX + 4, backFistY - 6, 26);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.75)');
    glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(backFistX + 4, backFistY - 6, 26, 0, Math.PI * 2);
    ctx.fill();
    drawSingleBananaShape(ctx, backFistX + 4, backFistY - 8, time * 10, 1.35);
  }

  // Thick legs
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(-12, -22);
  ctx.lineTo(-16 - stride, -5);
  ctx.moveTo(10, -22);
  ctx.lineTo(14 + stride, -5);
  ctx.stroke();

  // Broad Silverback Torso
  ctx.fillStyle = furMain;
  ctx.beginPath();
  ctx.ellipse(-2, -38, 28, 26, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Silver back saddle
  ctx.fillStyle = furSilver;
  ctx.beginPath();
  ctx.ellipse(-11, -40, 14, 18, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Chest plate
  ctx.fillStyle = skinTone;
  ctx.beginPath();
  ctx.ellipse(9, -37, 13, 15, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Head & heavy brow
  ctx.fillStyle = furMain;
  ctx.beginPath();
  ctx.arc(10, -61, 16, 0, Math.PI * 2);
  ctx.fill();

  // Gorilla muzzle
  ctx.fillStyle = skinTone;
  ctx.beginPath();
  ctx.ellipse(17, -57, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fierce eyes
  ctx.fillStyle = enraged ? '#EF4444' : '#FACC15';
  ctx.beginPath();
  ctx.arc(16, -63, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(17.2, -63, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Golden Gorilla King Crown
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -73);
  ctx.lineTo(-1, -85);
  ctx.lineTo(6, -79);
  ctx.lineTo(11, -88);
  ctx.lineTo(16, -79);
  ctx.lineTo(22, -85);
  ctx.lineTo(20, -73);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front muscular arm + MASSIVE fist
  let frontElbowX = -14 - stride * 0.7;
  let frontElbowY = -24;
  let frontFistX = -8 - stride * 0.8;
  let frontFistY = -9;
  let frontFistRadius = 12;
  let frontFistGlow = false;

  if (boss.state === 'chargeWindup') {
    frontElbowX = 6;
    frontElbowY = -34 + chestPound;
    frontFistX = 14;
    frontFistY = -38 - chestPound;
    frontFistRadius = 13;
  } else if (boss.state === 'fistWindup') {
    const tremble = Math.sin(time * 42) * 2.5;
    frontElbowX = -22;
    frontElbowY = -56 + tremble;
    frontFistX = -26;
    frontFistY = -38 + tremble;
    frontFistRadius = 18.5;
    frontFistGlow = true;
  } else if (boss.state === 'fistSmash') {
    const thrust = Math.min(1, boss.timer / 0.12);
    const recover = boss.timer > 0.24 ? (boss.timer - 0.24) / 0.22 : 0;
    const ext = Math.max(0, thrust - recover * 0.7);
    frontElbowX = 14 + ext * 18;
    frontElbowY = -34;
    frontFistX = 16 + ext * 54;
    frontFistY = -22 + ext * 6;
    frontFistRadius = 20;
    frontFistGlow = boss.timer < 0.24;
  }

  ctx.strokeStyle = furMain;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(-6, -45);
  ctx.lineTo(frontElbowX, frontElbowY);
  ctx.lineTo(frontFistX, frontFistY);
  ctx.stroke();
  drawBigFist(frontFistX, frontFistY, frontFistRadius, frontFistGlow);

  ctx.restore();
}
