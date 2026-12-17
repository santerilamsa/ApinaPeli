/**
 * Runs the boss fight every frame: picks the boss's AI by species, moves its
 * projectiles and hazards, and gives the arena its solid parts.
 */
import { soundFX } from '../audio';
import type { PlatformerEngine } from '../engine';
import { Rect, rectsOverlap } from '../geometry';
import { GRAVITY, MAX_FALL_SPEED } from '../tuning';
import { updateBee } from './bee';
import { updateBigBat } from './bigBat';
import { HONEY_LIFE, SHOCKWAVE_HEIGHT } from './catalog';
import { updateCroc } from './croc';
import { updateEagle } from './eagle';
import { updateGolem } from './golem';
import { updateGorillaBoss } from './gorilla';
import { updateMammoth } from './mammoth';
import { updateOctopus } from './octopus';
import { updateSerpent } from './serpent';

/** Runs the boss: timers, engagement, then the species' own behaviour. */
export function updateBoss(g: PlatformerEngine, dt: number): void {
  const boss = g.boss;
  if (!boss) return;
  if (boss.species === 'gorilla') {
    updateGorillaBoss(g, dt);
    return;
  }
  if (!boss.alive) {
    if (boss.defeatAnimTimer > 0) boss.defeatAnimTimer = Math.max(0, boss.defeatAnimTimer - dt);
    boss.arm = null;
    boss.walls = [];
    return;
  }
  if (boss.hitFlashTimer > 0) boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
  if (boss.stompGuard > 0) boss.stompGuard = Math.max(0, boss.stompGuard - dt);
  boss.scaleX += (1 - boss.scaleX) * Math.min(1, dt * 12);
  boss.scaleY += (1 - boss.scaleY) * Math.min(1, dt * 12);

  const m = g.monkey;
  if (!boss.engaged) {
    if (m.x + m.w / 2 >= boss.triggerX) {
      boss.engaged = true;
      boss.timer = 0;
      g.shakeIntensity = Math.max(g.shakeIntensity, 6);
      if (boss.species === 'croc') soundFX.playCrocHiss();
      else if (boss.species === 'eagle') soundFX.playEagleScreech();
      else if (boss.species === 'bee') soundFX.playBuzz();
      else if (boss.species === 'bigbat') soundFX.playEagleScreech();
      else if (boss.species === 'octopus') soundFX.playSplash();
      else if (boss.species === 'serpent') soundFX.playSerpentHiss();
      else if (boss.species === 'mammoth') soundFX.playMammothTrumpet();
      else soundFX.playGolemRumble();
    } else {
      return;
    }
  }
  boss.timer += dt;
  if (boss.species === 'croc') updateCroc(g, boss, dt);
  else if (boss.species === 'eagle') updateEagle(g, boss, dt);
  else if (boss.species === 'bee') updateBee(g, boss, dt);
  else if (boss.species === 'bigbat') updateBigBat(g, boss, dt);
  else if (boss.species === 'octopus') updateOctopus(g, boss, dt);
  else if (boss.species === 'serpent') updateSerpent(g, boss, dt);
  else if (boss.species === 'mammoth') updateMammoth(g, boss, dt);
  else updateGolem(g, boss, dt);
}

/** Solid parts of the boss the monkey can stand on or wall-jump off (stone giant's pillars). */
export function bossSolids(g: PlatformerEngine): Rect[] {
  const boss = g.boss;
  if (!boss || !boss.alive || boss.species !== 'golem') return [];
  return boss.walls.filter((w) => w.warn <= 0 && w.h > 4);
}

/** Moves boss shockwaves and coconut rain, and hurts the monkey on contact. */
export function updateBossHazards(g: PlatformerEngine, dt: number): void {
  const m = g.monkey;
  const boss = g.boss;
  for (let i = g.shockwaves.length - 1; i >= 0; i--) {
    const sw = g.shockwaves[i];
    sw.x += sw.dir * sw.speed * dt;
    sw.age += dt;
    const swH = sw.snow ? 40 : SHOCKWAVE_HEIGHT;
    const hit: Rect = { x: sw.x - 16, y: sw.floorY - swH, w: 32, h: swH };
    if (rectsOverlap(m, hit)) g.damageMonkey(sw.dir, false);
    const minX = boss ? boss.arenaMinX - 60 : 0;
    const maxX = boss ? boss.arenaMaxX + 60 : g.stage.width;
    if (sw.x < minX || sw.x > maxX || sw.age > 4) g.shockwaves.splice(i, 1);
  }
  for (let i = g.honeyPuddles.length - 1; i >= 0; i--) {
    g.honeyPuddles[i].life -= dt;
    if (g.honeyPuddles[i].life <= 0) g.honeyPuddles.splice(i, 1);
  }
  if (g.screechTimer > 0) g.screechTimer = Math.max(0, g.screechTimer - dt);
  for (let i = g.rainCoconuts.length - 1; i >= 0; i--) {
    const rc = g.rainCoconuts[i];
    if (rc.warn > 0) {
      rc.warn -= dt;
      continue;
    }
    rc.vy = Math.min(MAX_FALL_SPEED * 1.2, rc.vy + GRAVITY * dt);
    rc.y += rc.vy * dt;
    rc.rotation += dt * 6;
    if (rectsOverlap(m, { x: rc.x - 14, y: rc.y - 14, w: 28, h: 28 })) {
      g.damageMonkey(m.x + m.w / 2 < rc.x ? -1 : 1, false);
      g.spawnBurst(rc.x, rc.y, 10, '#A16207', 'circle', 200);
      g.rainCoconuts.splice(i, 1);
      continue;
    }
    if (rc.y >= rc.floorY - 12) {
      if (rc.honey) {
        g.honeyPuddles.push({ x: rc.x - 42, y: rc.floorY, w: 84, life: HONEY_LIFE });
        if (g.honeyPuddles.length > 6) g.honeyPuddles.shift();
        g.spawnBurst(rc.x, rc.floorY - 6, 8, '#F59E0B', 'circle', 140);
        g.rainCoconuts.splice(i, 1);
        continue;
      }
      g.spawnBurst(rc.x, rc.floorY - 6, 9, '#A16207', 'circle', 180);
      g.shakeIntensity = Math.max(g.shakeIntensity, 3);
      soundFX.playCrumble();
      g.rainCoconuts.splice(i, 1);
    }
  }
}

export function updateBossBananas(g: PlatformerEngine, dt: number): void {
  const m = g.monkey;
  const floorY = g.boss ? g.boss.floorY : g.stage.height;
  for (let i = g.bossBananas.length - 1; i >= 0; i--) {
    const bb = g.bossBananas[i];
    if (!bb.active) {
      g.bossBananas.splice(i, 1);
      continue;
    }

    bb.vy += bb.gravity * dt;
    bb.x += bb.vx * dt;
    bb.y += bb.vy * dt;
    bb.rotation += bb.spin * dt;

    const hitRect: Rect = { x: bb.x - 10, y: bb.y - 10, w: 20, h: 20 };
    if (rectsOverlap(m, hitRect)) {
      bb.active = false;
      g.spawnBurst(bb.x, bb.y, 10, '#FACC15', 'star', 190);
      g.damageMonkey(bb.vx >= 0 ? 1 : -1, false);
      g.bossBananas.splice(i, 1);
      continue;
    }

    if (
      bb.y >= floorY - 4 ||
      bb.x < (g.boss ? g.boss.arenaMinX - 180 : 0) ||
      bb.x > g.stage.width + 60
    ) {
      bb.active = false;
      g.spawnBurst(bb.x, Math.min(bb.y, floorY - 4), 7, '#FDE047', 'circle', 130);
      g.bossBananas.splice(i, 1);
    }
  }
}
