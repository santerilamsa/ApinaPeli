/**
 * Crocodile (Medium): hides in the pool, snaps, then rests.
 */
import { soundFX } from '../audio';
import type { PlatformerEngine } from '../engine';
import { rectsOverlap } from '../geometry';
import { RuntimeGorillaBoss } from '../runtime';
import { SHOCKWAVE_SPEED } from './catalog';
import { bossSpeed, bounceOffBoss, hitBoss } from './common';

// ---------------- Crocodile (Medium): hides in the pool, snaps, then rests ----------------
export function updateCroc(g: PlatformerEngine, boss: RuntimeGorillaBoss, dt: number): void {
  const m = g.monkey;
  const mcx = m.x + m.w / 2;
  const spd = bossSpeed(g, boss);
  const floor = boss.floorY;
  const minX = boss.arenaMinX + 10;
  const maxX = boss.arenaMaxX - boss.w - 10;
  const cx = () => boss.x + boss.w / 2;

  if (boss.state === 'submerged') {
    // Swim under water toward the monkey (only eyes and ripples show)
    boss.y = floor - boss.h * 0.25;
    const target = Math.max(minX, Math.min(maxX, mcx - boss.w / 2));
    const sp = (160 + boss.level * 25) * spd;
    boss.x += Math.sign(target - boss.x) * Math.min(Math.abs(target - boss.x), sp * dt);
    boss.facing = mcx >= cx() ? 1 : -1;
    if (boss.timer >= Math.max(0.6, 1.3 - boss.level * 0.1) / spd) {
      boss.state = 'bubbles';
      boss.timer = 0;
      boss.targetX = Math.max(boss.arenaMinX + 40, Math.min(boss.arenaMaxX - 40, mcx));
    }
  } else if (boss.state === 'bubbles') {
    // Telegraph: bubbles where it will snap
    boss.x = boss.targetX - boss.w / 2;
    if (boss.timer >= Math.max(0.45, 0.8 - boss.level * 0.06) / spd) {
      boss.state = 'snap';
      boss.timer = 0;
      soundFX.playCrocSnap();
      g.shakeIntensity = Math.max(g.shakeIntensity, 5);
    }
  } else if (boss.state === 'snap') {
    // Jaws burst up out of the water and fall back
    const dur = 0.55;
    const k = Math.min(1, boss.timer / dur);
    const lift = Math.sin(k * Math.PI) * 140;
    boss.y = floor - boss.h - lift;
    const jaws = { x: boss.targetX - 36, y: boss.y - 30, w: 72, h: floor - (boss.y - 30) };
    if (rectsOverlap(m, jaws)) g.damageMonkey(mcx < boss.targetX ? -1 : 1, false);
    if (k >= 1) {
      boss.timer = 0;
      if (boss.combo > 0) {
        boss.combo -= 1;
        boss.state = 'submerged';
        boss.timer = 0.9 / spd; // short swim before the next snap
      } else {
        boss.state = 'surfaced';
        boss.y = floor - boss.h;
        boss.shotsFired = 0;
        boss.scaleX = 1.2;
        boss.scaleY = 0.8;
      }
    }
  } else if (boss.state === 'surfaced') {
    // Resting on the surface: this is the moment to jump on its back
    boss.y = floor - boss.h;
    boss.facing = mcx >= cx() ? 1 : -1;
    if (boss.level >= 1 && boss.shotsFired === 0 && boss.timer >= 0.45) {
      // Tail slap: a wave along the ground toward the monkey
      boss.shotsFired = 1;
      const dir = (mcx >= cx() ? 1 : -1) as 1 | -1;
      g.shockwaves.push({ x: cx() + dir * (boss.w / 2), floorY: floor, dir, speed: SHOCKWAVE_SPEED * Math.max(1, spd), age: 0 });
      soundFX.playSplash();
    }
    if ((boss.mega || boss.phase2) && boss.shotsFired === 1 && boss.timer >= 0.7) {
      // Mega: spits two water blobs
      boss.shotsFired = 2;
      const mouth = cx() + boss.facing * (boss.w / 2);
      g.spawnBossBanana(mouth, floor - 30, boss.facing * 330 * spd, -380, 640, 'water');
      g.spawnBossBanana(mouth, floor - 30, boss.facing * 230 * spd, -480, 640, 'water');
      soundFX.playSplash();
    }
    // Rest windows don't speed up with hits: there is always time to jump on it.
    if (boss.timer >= Math.max(1.1, 1.7 - boss.level * 0.12)) {
      boss.state = 'diving';
      boss.timer = 0;
    }
  } else if (boss.state === 'diving') {
    boss.y = Math.min(floor - boss.h * 0.25, boss.y + 200 * dt);
    if (boss.timer >= 0.35) {
      boss.state = 'submerged';
      boss.timer = 0;
      // Level 3+: two snaps in a row; phase 2: three
      boss.combo = boss.phase2 ? 2 : boss.level >= 3 ? 1 : 0;
    }
  }

  // Stomp on its back while it rests on the surface
  if (boss.state === 'surfaced') {
    const back = { x: boss.x + 10, y: boss.y - 4, w: boss.w - 20, h: boss.h };
    if (rectsOverlap(m, back)) {
      const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 16;
      const away = mcx < cx() ? -1 : 1;
      if (fromAbove && boss.stompGuard <= 0) {
        bounceOffBoss(g, boss.y, away);
        if (hitBoss(g, boss)) {
          boss.state = 'diving';
          boss.timer = 0;
        }
      } else if (fromAbove) {
        bounceOffBoss(g, boss.y, away);
        m.vy = -420;
      }
      // Bumping into a resting croc from the side is harmless: the jaws are the danger.
    }
  }
}
