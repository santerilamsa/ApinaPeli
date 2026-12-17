/**
 * Gorilla bosses (several worlds): banana throws, fist slams, leaps,
 * charges and coconut rain.
 */
import { soundFX } from '../audio';
import type { PlatformerEngine } from '../engine';
import { Rect, rectsOverlap } from '../geometry';
import { GRAVITY, MAX_FALL_SPEED } from '../tuning';
import { BOSS_HURT_TIME, BOSS_PATTERNS, BOSS_SPEEDUP_PER_HIT, RAIN_FALL_HEIGHT, SHOCKWAVE_SPEED } from './catalog';
import { bounceOffBoss, hitBoss } from './common';

export function updateGorillaBoss(g: PlatformerEngine, dt: number): void {
  const boss = g.boss;
  if (!boss) return;

  if (!boss.alive) {
    if (boss.defeatAnimTimer > 0) {
      boss.defeatAnimTimer = Math.max(0, boss.defeatAnimTimer - dt);
    }
    return;
  }

  if (boss.hitFlashTimer > 0) boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
  if (boss.stompGuard > 0) boss.stompGuard = Math.max(0, boss.stompGuard - dt);
  boss.scaleX += (1 - boss.scaleX) * Math.min(1, dt * 12);
  boss.scaleY += (1 - boss.scaleY) * Math.min(1, dt * 12);

  const m = g.monkey;
  const mcx = m.x + m.w / 2;
  const bcx = boss.x + boss.w / 2;

  if (!boss.engaged) {
    if (mcx >= boss.triggerX) {
      boss.engaged = true;
      boss.timer = 0;
      boss.state = 'idle';
      g.shakeIntensity = Math.max(g.shakeIntensity, 6);
      soundFX.playBossRoar();
    } else {
      return;
    }
  }

  const enraged = boss.hp <= Math.max(1, Math.floor(boss.maxHp * 0.4));
  // Gets 10% faster for every hit taken, so the fight builds up.
  const spd = boss.speedScale * (1 + BOSS_SPEEDUP_PER_HIT * (boss.maxHp - boss.hp));
  boss.timer += dt;

  if (boss.state === 'idle') {
    boss.facing = mcx >= bcx ? 1 : -1;
    const dist = Math.abs(mcx - bcx);
    if (dist > 64) {
      const stalkSpeed = (enraged ? 230 : 145) * spd;
      boss.vx = boss.facing * stalkSpeed;
      boss.x = Math.max(
        boss.arenaMinX,
        Math.min(boss.arenaMaxX - boss.w, boss.x + boss.vx * dt)
      );
    } else {
      boss.vx = 0;
    }

    const idleDuration = (enraged ? 0.34 : 0.56) / spd;
    if (boss.timer >= idleDuration) {
      boss.timer = 0;
      boss.vx = 0;
      boss.shotsFired = 0;
      const pattern = BOSS_PATTERNS[boss.style];
      const cycle = boss.phase2 && pattern.phase2 ? pattern.phase2 : pattern.normal;
      let attack = cycle[boss.attackCounter % cycle.length];
      boss.attackCounter += 1;
      // Up close, throwing makes no sense: punch instead.
      if (attack === 'banana' && dist < 150) attack = 'fist';
      if (attack === 'banana') {
        boss.state = 'bananaWindup';
        boss.scaleX = 0.9;
        boss.scaleY = 1.12;
      } else if (attack === 'fist') {
        boss.state = 'fistWindup';
        boss.scaleX = 1.16;
        boss.scaleY = 0.88;
        soundFX.playBossRoar();
      } else if (attack === 'charge') {
        boss.state = 'chargeWindup';
        boss.scaleX = 1.2;
        boss.scaleY = 0.84;
        soundFX.playBossRoar();
      } else if (attack === 'rain') {
        boss.state = 'rainWindup';
        boss.scaleX = 0.84;
        boss.scaleY = 1.24;
        soundFX.playBossRoar();
      } else {
        boss.state = 'leapWindup';
        boss.scaleX = 1.24;
        boss.scaleY = 0.78;
      }
    }
  } else if (boss.state === 'bananaWindup') {
    boss.facing = mcx >= bcx ? 1 : -1;
    const windupDur = (enraged ? 0.32 : 0.42) / spd;
    if (boss.timer >= windupDur) {
      boss.state = 'bananaThrow';
      boss.timer = 0;
      boss.shotsFired = 0;
    }
  } else if (boss.state === 'bananaThrow') {
    // Fire 1st banana immediately, and 2nd high-arc banana if enraged or later-stage boss
    if (boss.shotsFired === 0) {
      boss.shotsFired = 1;
      g.spawnBossBanana(
        bcx + boss.facing * 32,
        boss.floorY - 46,
        boss.facing * (enraged ? 430 : 375) * spd,
        -95,
        190
      );
      boss.scaleX = 1.18;
      boss.scaleY = 0.86;
      soundFX.playBananaThrow();
    }
    if (boss.shotsFired === 2 && boss.style === 'thrower' && enraged && boss.timer >= 0.3 / spd) {
      // Thrower's enraged volley: a third, flatter banana
      boss.shotsFired = 3;
      g.spawnBossBanana(bcx + boss.facing * 30, boss.floorY - 40, boss.facing * 470 * spd, -40, 140);
      soundFX.playBananaThrow();
    }
    if (boss.shotsFired === 1 && (enraged || boss.maxHp >= 4) && boss.timer >= 0.16 / spd) {
      boss.shotsFired = 2;
      g.spawnBossBanana(
        bcx + boss.facing * 28,
        boss.floorY - 54,
        boss.facing * 320 * spd,
        -345,
        540
      );
      soundFX.playBananaThrow();
    }
    if (boss.timer >= (boss.style === 'thrower' && enraged ? 0.44 : 0.36) / spd) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'fistWindup') {
    if (boss.timer < 0.22 / spd) {
      boss.facing = mcx >= bcx ? 1 : -1;
    }
    // Stride briskly toward the monkey during windup
    if (Math.abs(mcx - bcx) > 84) {
      boss.x = Math.max(
        boss.arenaMinX,
        Math.min(boss.arenaMaxX - boss.w, boss.x + boss.facing * (enraged ? 245 : 190) * spd * dt)
      );
    }
    const windupDur = (enraged ? 0.34 : 0.44) / spd;
    if (boss.timer >= windupDur) {
      boss.state = 'fistSmash';
      boss.timer = 0;
      boss.shotsFired = 0;
      boss.scaleX = 1.28;
      boss.scaleY = 0.78;
      g.shakeIntensity = Math.max(g.shakeIntensity, 8.5);
      g.spawnBurst(bcx + boss.facing * 56, boss.floorY - 10, 14, '#FB923C', 'circle', 240);
      soundFX.playBossPunch();
    }
  } else if (boss.state === 'fistSmash') {
    if (boss.timer < 0.14) {
      boss.x = Math.max(
        boss.arenaMinX,
        Math.min(boss.arenaMaxX - boss.w, boss.x + boss.facing * (enraged ? 350 : 300) * spd * dt)
      );
    }
    // Big Fist active punch hitbox in front of gorilla (low enough to jump-stomp over)
    if (boss.timer >= 0.03 && boss.timer <= 0.24) {
      const fistZone: Rect = {
        x: boss.facing === 1 ? bcx + 12 : bcx - 84,
        y: boss.floorY - 48,
        w: 72,
        h: 48,
      };
      if (rectsOverlap(m, fistZone)) {
        g.damageMonkey(boss.facing, false);
      }
    }
    if (boss.timer >= 0.38 / spd) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'chargeWindup') {
    boss.facing = mcx >= bcx ? 1 : -1;
    const windupDur = (enraged ? 0.42 : 0.56) / spd;
    if (boss.timer >= windupDur) {
      boss.state = 'charge';
      boss.timer = 0;
      boss.vx = boss.facing * (enraged ? 390 : 330) * spd;
      g.spawnBurst(bcx, boss.floorY, 8, '#CBD5E1', 'circle', 160);
    }
  } else if (boss.state === 'charge') {
    boss.x += boss.vx * dt;
    if (boss.x <= boss.arenaMinX) {
      boss.x = boss.arenaMinX;
      boss.vx = 0;
      boss.state = 'idle';
      boss.timer = 0;
    } else if (boss.x + boss.w >= boss.arenaMaxX) {
      boss.x = boss.arenaMaxX - boss.w;
      boss.vx = 0;
      boss.state = 'idle';
      boss.timer = 0;
    } else if (boss.timer >= 0.95) {
      boss.vx = 0;
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'leapWindup') {
    boss.facing = mcx >= bcx ? 1 : -1;
    boss.scaleX = 1.22;
    boss.scaleY = 0.8;
    if (boss.timer >= (enraged ? 0.34 : 0.44) / spd) {
      boss.state = 'leap';
      boss.timer = 0;
      boss.vy = -740;
      const deltaX = Math.max(-340, Math.min(340, mcx - bcx));
      boss.vx = deltaX * (enraged ? 1.5 : 1.3) * Math.max(0.9, spd);
      boss.scaleX = 0.82;
      boss.scaleY = 1.22;
      soundFX.playBossRoar();
    }
  } else if (boss.state === 'leap') {
    boss.vy = Math.min(MAX_FALL_SPEED, boss.vy + GRAVITY * dt);
    boss.x += boss.vx * dt;
    boss.y += boss.vy * dt;
    boss.x = Math.max(boss.arenaMinX, Math.min(boss.arenaMaxX - boss.w, boss.x));

    if (boss.y + boss.h >= boss.floorY) {
      boss.y = boss.floorY - boss.h;
      boss.vy = 0;
      boss.vx = 0;
      boss.scaleX = 1.3;
      boss.scaleY = 0.74;
      boss.state = 'idle';
      // After an escape leap the boss attacks almost at once.
      boss.timer = boss.stompGuard > 0 ? 0.3 : 0;
      // Brawler and storm bosses send shockwaves both ways (not after an escape leap).
      if (boss.style !== 'thrower' && boss.stompGuard <= 0) {
        for (const dir of [-1, 1] as const) {
          g.shockwaves.push({
            x: boss.x + boss.w / 2 + dir * (boss.w / 2),
            floorY: boss.floorY,
            dir,
            speed: SHOCKWAVE_SPEED * Math.max(1, spd),
            age: 0,
          });
        }
      }
      g.shakeIntensity = Math.max(g.shakeIntensity, 8.5);
      g.spawnBurst(boss.x + boss.w / 2, boss.floorY, 14, '#CBD5E1', 'circle', 220);
      soundFX.playBossSlam();
    }
  } else if (boss.state === 'rainWindup') {
    boss.facing = mcx >= bcx ? 1 : -1;
    if (boss.timer >= 0.5 / spd) {
      boss.state = 'rain';
      boss.timer = 0;
      g.shakeIntensity = Math.max(g.shakeIntensity, 7);
      soundFX.playBossSlam();
      // One drop on the monkey, the rest spread over the arena; staggered timing.
      const count = 5;
      const span = boss.arenaMaxX - boss.arenaMinX;
      const xs = [mcx];
      for (let i = 0; i < count - 1; i++) {
        xs.push(boss.arenaMinX + span * ((i + 0.5 + Math.random() * 0.4) / (count - 1)));
      }
      xs.forEach((x, i) => {
        g.rainCoconuts.push({
          x: Math.round(x),
          y: boss.floorY - RAIN_FALL_HEIGHT,
          vy: 0,
          floorY: boss.floorY,
          warn: 0.85 + i * 0.22,
          rotation: Math.random() * Math.PI,
        });
      });
    }
  } else if (boss.state === 'rain') {
    if (boss.timer >= 0.6 / spd) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'hurt') {
    if (boss.y + boss.h < boss.floorY) {
      boss.vy = Math.min(MAX_FALL_SPEED, boss.vy + GRAVITY * dt);
      boss.y = Math.min(boss.floorY - boss.h, boss.y + boss.vy * dt);
    } else {
      boss.vy = 0;
    }
    if (boss.timer >= BOSS_HURT_TIME && boss.y + boss.h >= boss.floorY) {
      // Escape leap to the side of the arena away from the monkey
      const awayDir = mcx < bcx ? 1 : -1;
      const targetX = awayDir === 1 ? boss.arenaMaxX - boss.w / 2 - 20 : boss.arenaMinX + boss.w / 2 + 20;
      boss.state = 'leap';
      boss.timer = 0;
      boss.facing = (-awayDir) as 1 | -1; // keep facing the monkey
      boss.vy = -700;
      boss.vx = Math.max(-520, Math.min(520, (targetX - bcx) * 1.35));
      boss.scaleX = 0.82;
      boss.scaleY = 1.22;
      // Attack right after landing
      boss.attackCounter = 0;
      soundFX.playBossRoar();
    }
  }

  // Check Monkey <-> Gorilla Boss collision
  if (rectsOverlap(m, boss)) {
    const fallingOntoHead = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 28;
    const awayFromBoss = mcx < bcx ? -1 : 1;
    if (fallingOntoHead && (boss.stompGuard > 0 || boss.state === 'hurt')) {
      // Guarded: bounce off without hurting either side, and away from the boss.
      m.y = boss.y - m.h;
      m.vy = -420;
      m.vx = awayFromBoss * 300;
    } else if (fallingOntoHead) {
      bounceOffBoss(g, boss.y, awayFromBoss);
      if (hitBoss(g, boss)) {
        boss.state = 'hurt';
        boss.timer = 0;
        boss.vx = 0;
      }
    } else if (boss.state !== 'hurt') {
      g.damageMonkey(awayFromBoss, false);
    }
  }
}
