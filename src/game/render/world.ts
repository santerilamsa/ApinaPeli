/**
 * Draws one frame of the game world: sky, scenery, platforms, objects,
 * creatures, bosses, the monkey and effects, in that order.
 */
import { RenderWorldState } from '../runtime';
import { StageDefinition, worldOfTheme } from '../types';
import { drawCrocBoss } from './bosses/croc';
import { drawEagleBoss } from './bosses/eagle';
import { drawGolemBoss } from './bosses/golem';
import { drawGorillaBoss } from './bosses/gorilla';
import { drawMammothBoss } from './bosses/mammoth';
import { drawOctopusBoss } from './bosses/octopus';
import { drawBossBanana, drawHoneyPuddle, drawRainCoconut, drawShockwave } from './bosses/projectiles';
import { drawSerpentBoss } from './bosses/serpent';
import {
  drawBat,
  drawBeetle,
  drawCrab,
  drawFish,
  drawFrog,
  drawGoat,
  drawHedgehog,
  drawJelly,
  drawPenguin,
  drawSalamander,
  drawSnail,
  drawSpider,
  drawToucan,
} from './creatures';
import { drawAirBubble, drawAirMeter, drawDarkness, drawFirefly, drawTorch, drawWaterVolume } from './darkAndWater';
import { drawMiniStar, roleLook } from './draw';
import { drawDoor, drawFallRock, drawFan, drawPendulum, drawSecretRoom } from './gadgets';
import { drawMonkey, drawMonkeyEffectsBack, drawMonkeyEffectsFront } from './monkey';
import {
  drawBanana,
  drawCheckpoint,
  drawGoalShrine,
  drawMushroom,
  drawPowerUp,
  drawRollingCoconut,
  drawSpikeTrap,
  drawSwingingVine,
  drawThorns,
  drawTreasure,
  drawUpdraft,
} from './objects';
import {
  drawCrumblePlatform,
  drawDepthFaces,
  drawGroundShadow,
  drawMovingPlatform,
  drawPlatformVines,
  drawStaticPlatform,
} from './platforms';
import { drawScenery, drawWeather } from './scenery';

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  world: RenderWorldState
): void {
  const { stage, cameraX, cameraY, shakeX, shakeY, worldTime } = world;
  const theme = stage.theme;
  const wk = worldOfTheme(theme);

  ctx.save();

  // 1. Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  // 2. Soft sun glow
  const sunX = viewW * 0.78 - cameraX * 0.03;
  const sunY = viewH * 0.22;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 220);
  sunGrad.addColorStop(0, theme.sunColor);
  sunGrad.addColorStop(0.28, theme.sunColor + '88');
  sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 220, 0, Math.PI * 2);
  ctx.fill();

  // 3. Far parallax canopy / hills
  drawParallaxRidge(ctx, viewW, viewH, cameraX * 0.14, theme.farHillColor, 0.62, 190, 48);
  drawParallaxRidge(ctx, viewW, viewH, cameraX * 0.28, theme.midHillColor, 0.74, 150, 38);

  // 4. Mid-ground ancient tree trunks & hanging lianas
  drawScenery(ctx, viewW, viewH, cameraX * 0.45, theme, worldTime);

  // 5. Camera transform for world-space entities
  ctx.save();
  ctx.translate(Math.round(-cameraX + shakeX), Math.round(-cameraY + shakeY));

  // Decorative background vines attached beneath high platforms
  drawPlatformVines(ctx, stage, theme, worldTime);

  // Wind Updrafts (behind platforms/actors)
  for (const ud of world.updrafts) {
    drawUpdraft(ctx, ud, worldTime);
  }

  // 2.5D: top and side faces of every platform first, so the fronts cover them
  if (world.depth) {
    for (const p of stage.platforms) {
      if (p.x + p.w < cameraX - 80 || p.x > cameraX + viewW + 60) continue;
      drawDepthFaces(ctx, p.x, p.y, p.w, p.h, p.kind, theme);
    }
    for (const mp of world.movingPlatforms) drawDepthFaces(ctx, mp.x, mp.y, mp.w, mp.h, 'wood', theme);
    for (const cp of world.crumblePlatforms) {
      if (cp.state !== 'fallen') drawDepthFaces(ctx, cp.x, cp.y, cp.w, cp.h, 'stone', theme);
    }
  }

  // Static platforms
  for (const p of stage.platforms) {
    if (p.x + p.w < cameraX - 60 || p.x > cameraX + viewW + 60) continue;
    drawStaticPlatform(ctx, p.x, p.y, p.w, p.h, p.kind, theme);
  }

  // Moving platforms
  for (const mp of world.movingPlatforms) {
    drawMovingPlatform(ctx, mp, theme);
  }

  // Crumble platforms
  for (const cp of world.crumblePlatforms) {
    drawCrumblePlatform(ctx, cp, theme, worldTime);
  }

  // Swinging Vines
  for (const v of world.vines) {
    drawSwingingVine(ctx, v, theme, worldTime);
  }

  // Thorns
  for (const th of stage.thorns) {
    drawThorns(ctx, th.x, th.y, th.w, th.h, roleLook(wk, 'hazard'), worldTime);
  }

  // Bouncy mushrooms
  for (const m of world.mushrooms) {
    drawMushroom(ctx, m, roleLook(wk, 'bounce'), worldTime);
  }

  // Checkpoint totems
  for (const cp of world.checkpoints) {
    drawCheckpoint(ctx, cp.x, cp.y, cp.reached, worldTime);
  }

  // Goal shrine (locked while boss is alive)
  const shrineLocked = Boolean(world.boss && world.boss.alive);
  drawGoalShrine(ctx, stage.goal.x, stage.goal.y, world.goalCleared, shrineLocked, worldTime);

  // Bananas
  for (const b of world.bananas) {
    if (!b.collected) {
      drawBanana(ctx, b.x, b.y, b.bunch, worldTime + b.bobOffset);
    }
  }

  // Hidden treasure
  if (world.treasure && !world.treasure.collected) drawTreasure(ctx, world.treasure, worldTime);

  // Secret rooms: covered with earth until found; the cracked trapdoor hints at them
  for (const room of world.secretRooms) drawSecretRoom(ctx, room, theme, worldTime);
  // Doors and their floor buttons, fans, falling rocks, swinging spike balls
  for (const d of world.doors) drawDoor(ctx, d, wk, worldTime);
  for (const f of world.fans) drawFan(ctx, f, wk, worldTime);
  for (const rk of world.fallRocks) drawFallRock(ctx, rk, wk, worldTime);
  for (const pd of world.pendulums) drawPendulum(ctx, pd, wk);
  for (const tc of world.torches) drawTorch(ctx, tc, worldTime);
  for (const f of world.fireflies) drawFirefly(ctx, f.x, f.y, worldTime + f.phase);
  for (const b of world.bubbles) drawAirBubble(ctx, b);
  for (const f of world.fish) drawFish(ctx, f, worldTime);
  for (const j of world.jellies) drawJelly(ctx, j, worldTime);

  // 2.5D: soft shadows on the ground under characters
  if (world.depth) {
    const solids = [
      ...stage.platforms,
      ...world.movingPlatforms,
      ...world.crumblePlatforms.filter((c) => c.state !== 'fallen'),
    ];
    const shadow = (cx: number, footY: number, width: number) => drawGroundShadow(ctx, solids, cx, footY, width);
    const m = world.monkey;
    shadow(m.x + m.w / 2, m.y + m.h, 30);
    for (const b of world.beetles) if (b.alive) shadow(b.x + b.w / 2, b.y + b.h, 30);
    for (const hh of world.hedgehogs) shadow(hh.x + hh.w / 2, hh.y + hh.h, 34);
    for (const c of world.coconuts) shadow(c.x + c.w / 2, c.y + c.h, 30);
    for (const sp of world.spiders) if (sp.alive) shadow(sp.x, sp.y + 14, 24);
    for (const bat of world.bats) if (bat.alive && bat.state !== 'hang') shadow(bat.x, bat.y + 10, 24);
    if (world.boss && world.boss.alive) shadow(world.boss.x + world.boss.w / 2, world.boss.y + world.boss.h, 70);
  }

  // Rolling spiked coconuts
  for (const c of world.coconuts) {
    drawRollingCoconut(ctx, c, roleLook(wk, 'roll'));
  }

  // Temple floor spikes
  for (const sp of world.spikes) drawSpikeTrap(ctx, sp, worldTime);

  // Beetles (and their world variants)
  for (const beetle of world.beetles) {
    if (beetle.alive || beetle.squashTimer > 0) {
      if (beetle.kind === 'frog') drawFrog(ctx, beetle);
      else if (beetle.kind === 'goat') drawGoat(ctx, beetle, worldTime);
      else if (beetle.kind === 'salamander') drawSalamander(ctx, beetle, worldTime);
      else if (beetle.kind === 'penguin') drawPenguin(ctx, beetle, worldTime);
      else if (beetle.kind === 'snail') drawSnail(ctx, beetle, worldTime);
      else if (beetle.kind === 'crab') drawCrab(ctx, beetle, worldTime);
      else drawBeetle(ctx, beetle);
    }
  }

  // Spiders, hedgehogs and bats
  for (const sp of world.spiders) {
    if (sp.alive || sp.squashTimer > 0) drawSpider(ctx, sp, worldTime, roleLook(wk, 'spider'));
  }
  for (const hh of world.hedgehogs) drawHedgehog(ctx, hh, roleLook(wk, 'spiky'), worldTime);
  for (const bat of world.bats) {
    if (bat.alive || bat.squashTimer > 0) drawBat(ctx, bat, roleLook(wk, 'bat'), worldTime);
  }

  // Toucans
  for (const toucan of world.toucans) {
    if (toucan.alive) {
      drawToucan(ctx, toucan, worldTime, roleLook(wk, 'fly'));
    }
  }

  // Gorilla Boss
  if (world.boss && (world.boss.alive || world.boss.defeatAnimTimer > 0)) {
    const sp = world.boss.species;
    if (sp === 'croc') drawCrocBoss(ctx, world.boss, worldTime);
    else if (sp === 'eagle' || sp === 'bee' || sp === 'bigbat') drawEagleBoss(ctx, world.boss, worldTime);
    else if (sp === 'octopus') drawOctopusBoss(ctx, world.boss, worldTime);
    else if (sp === 'golem') drawGolemBoss(ctx, world.boss, worldTime);
    else if (sp === 'serpent') drawSerpentBoss(ctx, world.boss, worldTime);
    else if (sp === 'mammoth') drawMammothBoss(ctx, world.boss, worldTime);
    else drawGorillaBoss(ctx, world.boss, worldTime);
  }

  // Boss shockwaves and coconut rain (warning markers on the ground first)
  for (const sw of world.shockwaves) drawShockwave(ctx, sw, worldTime);
  for (const hp of world.honeyPuddles) drawHoneyPuddle(ctx, hp, worldTime);
  for (const rc of world.rainCoconuts) drawRainCoconut(ctx, rc, worldTime);

  // Gorilla Boss Banana Projectiles
  for (const bb of world.bossBananas) {
    if (bb.active) {
      drawBossBanana(ctx, bb, worldTime);
    }
  }

  // Power-up orbs
  for (const pu of world.powerUps) {
    if (!pu.collected) drawPowerUp(ctx, pu, worldTime + pu.bobOffset);
  }

  // Ghost of the best run (time trial), drawn faint and cool-tinted behind the player
  if (world.ghost) {
    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.filter = 'saturate(0.2) brightness(1.5) hue-rotate(160deg)';
    drawMonkey(ctx, world.ghost, worldTime);
    ctx.restore();
  }

  // Monkey hero, with power-up effects behind and in front
  drawMonkeyEffectsBack(ctx, world.monkey, world.effects, worldTime);
  drawMonkey(ctx, world.monkey, worldTime);
  drawMonkeyEffectsFront(ctx, world.monkey, world.effects, worldTime);
  // Water over everything below the surface, and the air left when diving
  if (world.waterY !== null) {
    drawWaterVolume(ctx, world.waterY, cameraX, viewW, stage.height, worldTime);
    if (world.air < 0.999) drawAirMeter(ctx, world.monkey.x + world.monkey.w / 2, world.monkey.y - 18, world.air, worldTime);
  }

  // Pooled particles
  for (const pt of world.particles) {
    if (!pt.active) continue;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);
    ctx.fillStyle = pt.color;
    if (pt.shape === 'leaf') {
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size * 1.4, pt.size * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.shape === 'star') {
      drawMiniStar(ctx, 0, 0, pt.size * 1.3);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Floating score popups
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ft of world.floatingTexts) {
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(11, 29, 19, 0.85)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore(); // end camera transform

  // Dark caves: everything outside the lights goes black
  if (world.lights) drawDarkness(ctx, viewW, viewH, world.lights, cameraX - shakeX, cameraY - shakeY);

  // 6. Subtle foreground atmospheric dust motes
  drawWeather(ctx, viewW, viewH, cameraX, worldTime, theme);

  ctx.restore();
}

function drawParallaxRidge(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  scrollX: number,
  color: string,
  yRatio: number,
  period: number,
  amp: number
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  const baseY = viewH * yRatio;
  ctx.moveTo(0, viewH);
  for (let x = 0; x <= viewW + 40; x += 40) {
    const wx = x + scrollX;
    const h = Math.sin(wx / period) * amp + Math.cos(wx / (period * 0.48)) * (amp * 0.45);
    ctx.lineTo(x, baseY + h);
  }
  ctx.lineTo(viewW, viewH);
  ctx.closePath();
  ctx.fill();
}

export function drawMidgroundTrees(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  scrollX: number,
  theme: StageDefinition['theme'],
  time: number
): void {
  const spacing = 310;
  const startIdx = Math.floor(scrollX / spacing) - 1;
  const endIdx = startIdx + Math.ceil(viewW / spacing) + 3;

  for (let i = startIdx; i <= endIdx; i++) {
    const screenX = i * spacing - scrollX;
    const trunkW = 36 + ((i * 37) % 24);
    ctx.fillStyle = theme.trunkColor + '99';
    ctx.fillRect(screenX, viewH * 0.12, trunkW, viewH * 0.88);

    // Foliage dome at top
    ctx.fillStyle = theme.canopyLeafDark + 'AA';
    ctx.beginPath();
    ctx.arc(screenX + trunkW * 0.5, viewH * 0.14, 78 + ((i * 19) % 26), 0, Math.PI * 2);
    ctx.fill();

    // Hanging vine
    const vineSway = Math.sin(time * 1.4 + i) * 7;
    ctx.strokeStyle = theme.canopyLeafLight + '99';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(screenX + trunkW + 48, 0);
    ctx.quadraticCurveTo(screenX + trunkW + 52 + vineSway, 110, screenX + trunkW + 45 + vineSway * 1.4, 210 + ((i * 29) % 70));
    ctx.stroke();
  }
}
