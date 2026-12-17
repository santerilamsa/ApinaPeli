/**
 * Mammoth (Mythic): charges and skids on the ice, crashes, gets dazed;
 * shakes icicles loose from the ceiling.
 */
import { soundFX } from '../audio';
import type { PlatformerEngine } from '../engine';
import { rectsOverlap } from '../geometry';
import { RuntimeGorillaBoss } from '../runtime';
import { RAIN_FALL_HEIGHT, SHOCKWAVE_SPEED } from './catalog';
import { bossSpeed, bounceOffBoss, hitBoss, nextAttack } from './common';

// ---------------- Mammoth (Mythic): charges and skids on the ice, crashes, gets dazed ----------------
export function updateMammoth(g: PlatformerEngine, boss: RuntimeGorillaBoss, dt: number): void {
  const m = g.monkey;
  const mcx = m.x + m.w / 2;
  const spd = bossSpeed(g, boss);
  const floor = boss.floorY;
  const minX = boss.arenaMinX;
  const maxX = boss.arenaMaxX - boss.w;
  const cx = () => boss.x + boss.w / 2;
  const face = () => {
    boss.facing = mcx >= cx() ? 1 : -1;
  };
  boss.y = floor - boss.h;

  if (boss.state === 'idle') {
    face();
    const gap = mcx - cx();
    if (Math.abs(gap) > boss.w / 2 + 90) {
      boss.x = Math.max(minX, Math.min(maxX, boss.x + Math.sign(gap) * 60 * spd * dt));
    }
    if (boss.timer >= Math.max(0.8, 1.4 - boss.level * 0.1) / spd) {
      boss.timer = 0;
      const attack = nextAttack<'charge' | 'charge2' | 'stomp' | 'snowball'>(g,
        boss,
        [['charge'], ['charge', 'snowball'], ['charge', 'stomp', 'snowball'], ['charge2', 'stomp', 'snowball', 'charge'], ['charge2', 'stomp', 'snowball']],
        ['charge2', 'stomp', 'snowball', 'charge2', 'stomp']
      );
      if (attack === 'charge' || attack === 'charge2') {
        boss.state = 'chargeWindup';
        boss.combo = attack === 'charge2' ? 1 : 0;
        soundFX.playMammothTrumpet();
      } else if (attack === 'stomp') {
        boss.state = 'slamWindup';
      } else {
        boss.state = 'boulderWindup';
      }
    }
  } else if (boss.state === 'chargeWindup') {
    // Paws the ice, then charges at the monkey
    face();
    if (boss.timer >= 0.75 / spd) {
      boss.state = 'charge';
      boss.timer = 0;
      boss.vx = boss.facing * (480 + boss.level * 30) * spd;
    }
  } else if (boss.state === 'charge') {
    boss.x += boss.vx * dt;
    if (boss.x <= minX || boss.x >= maxX) {
      boss.x = Math.max(minX, Math.min(maxX, boss.x));
      g.shakeIntensity = Math.max(g.shakeIntensity, 9);
      g.spawnBurst(boss.facing > 0 ? boss.x + boss.w : boss.x, floor - 50, 16, '#E0F2FE', 'circle', 240);
      soundFX.playGolemStomp();
      if (boss.combo > 0) {
        // Skids round and charges straight back
        boss.combo -= 1;
        boss.facing = (boss.facing > 0 ? -1 : 1) as 1 | -1;
        boss.state = 'chargeWindup';
        boss.timer = 0.45 / spd;
      } else {
        // Crashes into the ice wall: dazed, its head can be stomped
        boss.vx = 0;
        boss.state = 'stuck';
        boss.timer = 0;
        // Icicles shaken loose by the crash (later levels)
        if (boss.level >= 2 || boss.phase2) dropIcicles(g, boss, 3);
      }
    }
  } else if (boss.state === 'slamWindup') {
    // Rears up on its hind legs
    if (boss.timer >= 0.7 / spd) {
      boss.state = 'slam';
      boss.timer = 0;
      g.shakeIntensity = Math.max(g.shakeIntensity, 10);
      soundFX.playGolemStomp();
      dropIcicles(g, boss, 3 + Math.min(2, boss.level - 1) + (boss.phase2 ? 1 : 0));
      for (const dir of [1, -1] as const) {
        g.shockwaves.push({ x: cx() + dir * boss.w * 0.55, floorY: floor, dir, speed: SHOCKWAVE_SPEED * Math.max(1, spd), age: 0 });
      }
    }
  } else if (boss.state === 'slam') {
    if (boss.timer >= 0.6) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'boulderWindup') {
    // Trunk raised with a snowball: rolls it along the ice toward the monkey
    face();
    if (boss.timer >= 0.55 / spd) {
      const n = boss.mega || boss.phase2 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        g.shockwaves.push({ x: cx() + boss.facing * (boss.w * 0.6 + i * 70), floorY: floor, dir: boss.facing, speed: (300 + i * 60) * Math.max(1, spd), age: 0, snow: true });
      }
      soundFX.playBananaThrow();
      boss.state = 'slam';
      boss.timer = 0.2;
    }
  } else if (boss.state === 'stuck') {
    if (boss.timer >= 1.9) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'hurt') {
    if (boss.timer >= 0.45) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  }

  // Contact: only the dazed mammoth's head can be stomped
  if (rectsOverlap(m, boss)) {
    const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 20;
    const away = mcx < cx() ? -1 : 1;
    if (fromAbove && boss.state === 'stuck' && boss.stompGuard <= 0) {
      bounceOffBoss(g, boss.y, away);
      if (hitBoss(g, boss)) {
        boss.state = 'hurt';
        boss.timer = 0;
      }
    } else if (fromAbove) {
      bounceOffBoss(g, boss.y, away);
      m.vy = -480;
    } else if (boss.state !== 'stuck' && boss.state !== 'hurt') {
      g.damageMonkey(away, false);
    }
  }
}

/** Icicles fall from the cave roof (warning marks first), one over the monkey. */
export function dropIcicles(g: PlatformerEngine, boss: RuntimeGorillaBoss, count: number): void {
  const m = g.monkey;
  const floor = boss.floorY;
  for (let i = 0; i < count; i++) {
    const x = i === 0 ? m.x + m.w / 2 : boss.arenaMinX + 40 + Math.random() * (boss.arenaMaxX - boss.arenaMinX - 80);
    g.rainCoconuts.push({ x: Math.round(x), y: floor - RAIN_FALL_HEIGHT, vy: 0, floorY: floor, warn: 0.85 + i * 0.18, rotation: 0, ice: true });
  }
}
