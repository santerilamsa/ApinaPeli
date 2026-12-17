/**
 * Octopus (Diving): tentacle slams, ink, sweeps; head down after a slam.
 */
import { soundFX } from '../audio';
import type { PlatformerEngine } from '../engine';
import { rectsOverlap } from '../geometry';
import { RuntimeGorillaBoss } from '../runtime';
import { SHOCKWAVE_SPEED } from './catalog';
import { bossSpeed, bounceOffBoss, hitBoss, nextAttack } from './common';

// ---------------- Octopus (Diving): tentacle slams, ink, sweeps; head down after a slam ----------------
export function updateOctopus(g: PlatformerEngine, boss: RuntimeGorillaBoss, dt: number): void {
  const m = g.monkey;
  const mcx = m.x + m.w / 2;
  const spd = bossSpeed(g, boss);
  const floor = boss.floorY;
  const cx = () => boss.x + boss.w / 2;
  boss.facing = mcx >= cx() ? 1 : -1;
  boss.y = floor - boss.h;
  if (boss.state === 'idle') {
    if (boss.timer >= Math.max(0.7, 1.3 - boss.level * 0.1) / spd) {
      boss.timer = 0;
      const attack = nextAttack<'slam' | 'ink' | 'sweep'>(g,
        boss,
        [['slam'], ['slam', 'ink'], ['slam', 'ink', 'sweep'], ['slam', 'sweep', 'ink', 'slam'], ['slam', 'ink', 'sweep', 'slam']],
        ['ink', 'slam', 'sweep', 'ink', 'slam']
      );
      if (attack === 'slam') {
        boss.state = 'slamWindup';
        boss.targetX = Math.max(boss.arenaMinX + 40, Math.min(boss.arenaMaxX - 40, mcx));
      } else if (attack === 'ink') {
        boss.state = 'boulderWindup';
      } else {
        boss.state = 'walls';
      }
    }
  } else if (boss.state === 'slamWindup') {
    // A tentacle rises over the monkey (red zone), then slams down
    if (boss.timer >= 0.8 / spd) {
      boss.state = 'slam';
      boss.timer = 0;
      g.shakeIntensity = Math.max(g.shakeIntensity, 8);
      soundFX.playBossSlam();
      g.spawnBurst(boss.targetX, floor - 4, 12, '#C4B5FD', 'circle', 200);
      if (boss.level >= 2 || boss.phase2) {
        for (const dir of [1, -1] as const) g.shockwaves.push({ x: boss.targetX + dir * 40, floorY: floor, dir, speed: SHOCKWAVE_SPEED * Math.max(1, spd), age: 0 });
      }
    }
  } else if (boss.state === 'slam') {
    const zone = { x: boss.targetX - 40, y: floor - 70, w: 80, h: 70 };
    if (boss.timer < 0.15 && rectsOverlap(m, zone)) g.damageMonkey(mcx < boss.targetX ? -1 : 1, false);
    if (boss.timer >= 0.2) {
      // The tentacle is stuck and the head droops: jump on it
      boss.state = 'stuck';
      boss.timer = 0;
    }
  } else if (boss.state === 'stuck') {
    if (boss.timer >= Math.max(1.4, 1.9 - boss.level * 0.05)) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'boulderWindup') {
    // Ink blobs arc toward the monkey
    if (boss.timer >= 0.55 / spd) {
      const n = 2 + (boss.level >= 3 || boss.phase2 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const dist = mcx - cx() + (i - 1) * 90;
        g.spawnBossBanana(cx(), boss.y + 30, Math.max(-520, Math.min(520, dist * 1.05)), -460 - i * 30, 900, 'ink');
      }
      soundFX.playSplash();
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'walls') {
    // Sweep: tentacles slap the floor on both sides
    if (boss.timer >= 0.5 / spd) {
      for (const dir of [1, -1] as const) g.shockwaves.push({ x: cx() + dir * boss.w * 0.6, floorY: floor, dir, speed: SHOCKWAVE_SPEED * 1.1 * Math.max(1, spd), age: 0 });
      g.shakeIntensity = Math.max(g.shakeIntensity, 6);
      soundFX.playBossSlam();
      boss.state = 'idle';
      boss.timer = -0.3;
    }
  } else if (boss.state === 'hurt') {
    if (boss.timer >= 0.45) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  }
  // Head: stomp it while it droops after a slam; touching it otherwise stings
  const head = { x: boss.x + 10, y: boss.y, w: boss.w - 20, h: boss.h * 0.7 };
  if (rectsOverlap(m, head)) {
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
      m.vy = -460;
    } else if (boss.state !== 'stuck' && boss.state !== 'hurt') {
      g.damageMonkey(away, false);
    }
  }
}
