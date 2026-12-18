/**
 * Crocodile (Medium): hides in the pool and snaps, or rolls logs across it
 * from the arena edge. Rests on the surface after each attack.
 */
import { soundFX } from '../audio';
import { crocLogVolley, LOG_RADIUS } from '../bossPaths';
import type { PlatformerEngine } from '../engine';
import { rectsOverlap } from '../geometry';
import { RuntimeGorillaBoss } from '../runtime';
import { SHOCKWAVE_SPEED } from './catalog';
import { bossSpeed, bounceOffBoss, hitBoss, nextAttack } from './common';

/** Seconds the croc holds the first log in its jaws before rolling it. */
export function logWindupTime(level: number, spd: number): number {
  return Math.max(0.7, 1.0 - level * 0.05) / spd;
}

// ---------------- Crocodile (Medium): snaps from the pool, rolls logs, rests on the surface ----------------
export function updateCroc(g: PlatformerEngine, boss: RuntimeGorillaBoss, dt: number): void {
  const m = g.monkey;
  const mcx = m.x + m.w / 2;
  const spd = bossSpeed(g, boss);
  const floor = boss.floorY;
  const minX = boss.arenaMinX + 10;
  const maxX = boss.arenaMaxX - boss.w - 10;
  const cx = () => boss.x + boss.w / 2;

  // Rolling logs: jump over them; they sink at the arena edge
  for (let i = boss.logs.length - 1; i >= 0; i--) {
    const log = boss.logs[i];
    log.x += log.vx * dt;
    log.rotation += (log.vx / LOG_RADIUS) * dt;
    const r = LOG_RADIUS - 2;
    if (rectsOverlap(m, { x: log.x - r, y: floor - LOG_RADIUS - r, w: r * 2, h: r * 2 })) {
      g.damageMonkey(log.vx > 0 ? 1 : -1, false);
    }
    if (log.x < boss.arenaMinX + LOG_RADIUS || log.x > boss.arenaMaxX - LOG_RADIUS) {
      g.spawnBurst(log.x, floor - 6, 10, '#99F6E4', 'circle', 180);
      soundFX.playSplash();
      boss.logs.splice(i, 1);
    }
  }

  if (boss.state === 'logSwim') {
    // Swims to the far edge of the pool (targetX), eyes above the water
    boss.y = floor - boss.h * 0.25;
    const sp = (330 + boss.level * 25) * spd;
    boss.x += Math.sign(boss.targetX - boss.x) * Math.min(Math.abs(boss.targetX - boss.x), sp * dt);
    boss.facing = boss.targetX <= minX ? -1 : 1;
    if (Math.abs(boss.targetX - boss.x) < 1 || boss.timer >= 4) {
      // Surfaces at the edge with a log in its jaws, facing into the arena
      boss.state = 'logWindup';
      boss.timer = 0;
      boss.y = floor - boss.h;
      boss.facing = boss.x <= minX + 1 ? 1 : -1;
      boss.shotsFired = 0;
      boss.scaleX = 1.15;
      boss.scaleY = 0.85;
      soundFX.playCrocHiss();
    }
  } else if (boss.state === 'logWindup') {
    // Telegraph: shakes the log, a dashed line shows the lane along the floor
    boss.y = floor - boss.h;
    if (boss.timer >= logWindupTime(boss.level, spd)) {
      boss.state = 'logToss';
      boss.timer = 0;
    }
  } else if (boss.state === 'logToss') {
    boss.y = floor - boss.h;
    const volley = crocLogVolley(boss.level, boss.phase2, boss.mega);
    while (boss.shotsFired < volley.length && boss.timer >= volley[boss.shotsFired].delay) {
      const v = volley[boss.shotsFired];
      boss.logs.push({ x: cx() + boss.facing * (boss.w / 2 + LOG_RADIUS), vx: boss.facing * v.speed * spd, rotation: 0 });
      boss.shotsFired += 1;
      boss.scaleX = 1.2;
      boss.scaleY = 0.85;
      soundFX.playSplash();
    }
    if (boss.shotsFired >= volley.length && boss.timer >= volley[volley.length - 1].delay + 0.3) {
      // Rests where it is; shotsFired 2 skips the tail slap and the spit
      boss.state = 'surfaced';
      boss.timer = 0;
      boss.shotsFired = 2;
    }
  } else if (boss.state === 'submerged') {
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
      boss.timer = 0;
      const attack = nextAttack<'snap' | 'logs'>(g,
        boss,
        [['logs', 'snap'], ['logs', 'snap'], ['logs', 'snap', 'snap'], ['logs', 'snap'], ['logs', 'snap']],
        ['logs', 'snap']
      );
      if (attack === 'logs') {
        // Off to the edge farther from the monkey
        boss.state = 'logSwim';
        boss.targetX = mcx - boss.arenaMinX > boss.arenaMaxX - mcx ? minX : maxX;
      } else {
        boss.state = 'submerged';
        // Level 3+: two snaps in a row; phase 2: three
        boss.combo = boss.phase2 ? 2 : boss.level >= 3 ? 1 : 0;
      }
    }
  }

  // Stomp on its back while it rests on the surface or rolls logs
  if (boss.state === 'surfaced' || boss.state === 'logWindup' || boss.state === 'logToss') {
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
