/**
 * Great bat (Darkness): low swoops, screeches that dim the lights, pups.
 */
import { soundFX } from '../audio';
import { SWOOP_CLEARANCE, swoopPoint } from '../bossPaths';
import type { PlatformerEngine } from '../engine';
import { rectsOverlap } from '../geometry';
import { RuntimeGorillaBoss } from '../runtime';
import { SCREECH_DARK } from './catalog';
import { bossSpeed, nextAttack, stompRestingFlier } from './common';

// ---------------- Great bat (Darkness): low swoops, screeches that dim the lights, pups ----------------
export function updateBigBat(g: PlatformerEngine, boss: RuntimeGorillaBoss, dt: number): void {
  const m = g.monkey;
  const mcx = m.x + m.w / 2;
  const spd = bossSpeed(g, boss);
  const floor = boss.floorY;
  const cx = () => boss.x + boss.w / 2;
  const groundY = floor - boss.h;
  const minX = boss.arenaMinX;
  const maxX = boss.arenaMaxX - boss.w;
  // Lowest point of a swoop: its feet pass 70 px over the floor, so a monkey on its feet is safe
  const lowY = floor - SWOOP_CLEARANCE - boss.h;

  if (boss.state === 'fly') {
    // Hangs high in the dark, drifting slowly after the monkey
    const want = Math.max(minX, Math.min(maxX, mcx - boss.w / 2));
    boss.x += Math.max(-90 * spd * dt, Math.min(90 * spd * dt, want - boss.x));
    boss.y = boss.homeY + Math.sin(g.worldTime * 2) * 14;
    boss.facing = mcx >= cx() ? 1 : -1;
    if (boss.timer >= Math.max(0.9, 1.7 - boss.level * 0.12) / spd) {
      boss.timer = 0;
      const attack = nextAttack<'swoop' | 'screech' | 'pups'>(g,
        boss,
        [['swoop'], ['swoop', 'pups'], ['swoop', 'screech', 'pups'], ['swoop', 'pups', 'swoop', 'screech'], ['swoop', 'screech', 'pups', 'swoop']],
        ['swoop', 'screech', 'swoop', 'pups', 'screech']
      );
      if (attack === 'swoop') {
        // Through the monkey's spot and on past it, landing on the far side
        const dir = mcx >= cx() ? 1 : -1;
        boss.vx = boss.x;
        boss.targetX = Math.max(minX, Math.min(maxX, mcx + dir * 260 - boss.w / 2));
        boss.targetY = mcx;
        boss.state = 'diveWindup';
        soundFX.playEagleScreech();
      } else if (attack === 'screech') {
        // Sound rings push the monkey off and the lights go dim
        boss.state = 'gust';
        g.screechTimer = SCREECH_DARK;
        soundFX.playEagleScreech();
      } else {
        boss.state = 'rain';
        const live = g.bats.filter((b) => b.alive).length;
        const n = Math.min(2 + (boss.level >= 3 || boss.phase2 ? 1 : 0), Math.max(0, 4 - live));
        for (let i = 0; i < n; i++) {
          const sx = cx() + (i - (n - 1) / 2) * 40;
          const dx = mcx - sx;
          const dy = m.y + m.h / 2 - (boss.y + boss.h / 2);
          const d = Math.max(1, Math.hypot(dx, dy));
          g.bats.push({
            homeX: Math.round(minX + 60 + Math.random() * (maxX - minX)),
            homeY: Math.round(boss.homeY + 40),
            x: sx,
            y: boss.y + boss.h / 2,
            vx: (dx / d) * 300,
            vy: (dy / d) * 300,
            state: 'dive',
            timer: -0.2 * i,
            alive: true,
            squashTimer: 0,
            wingPhase: i,
          });
        }
        soundFX.playWingFlap();
      }
    }
  } else if (boss.state === 'diveWindup') {
    // Rises a little and aims: a dashed arc shows the swoop
    boss.y = boss.homeY - Math.min(1, boss.timer / 0.3) * 20;
    if (boss.timer >= 0.8 / spd) {
      boss.state = 'dive';
      boss.timer = 0;
    }
  } else if (boss.state === 'dive') {
    const u = Math.min(1, boss.timer / (1.15 / spd));
    const [x, y] = swoopPoint(boss.vx, boss.targetX, boss.targetY - boss.w / 2, boss.homeY - 20, lowY, groundY, u);
    boss.facing = x >= boss.x ? 1 : -1;
    boss.x = x;
    boss.y = y;
    if (rectsOverlap(m, { x: boss.x + 12, y: boss.y + 10, w: boss.w - 24, h: boss.h - 18 })) {
      g.damageMonkey(boss.facing, false);
    }
    if (u >= 1) {
      boss.state = 'grounded';
      boss.timer = 0;
      g.shakeIntensity = Math.max(g.shakeIntensity, 6);
      g.spawnBurst(cx(), floor, 12, '#A5B4FC', 'circle', 200);
      soundFX.playBossSlam();
    }
  } else if (boss.state === 'grounded') {
    // Out of breath on the ground: jump on it now
    boss.y = groundY;
    if (boss.timer >= Math.max(1.4, 2.0 - boss.level * 0.1)) {
      boss.state = 'takeoff';
      boss.timer = 0;
    }
  } else if (boss.state === 'takeoff') {
    boss.y -= 420 * dt;
    if (boss.y <= boss.homeY) {
      boss.y = boss.homeY;
      boss.state = 'fly';
      boss.timer = 0;
    }
  } else if (boss.state === 'gust') {
    const dir = mcx >= cx() ? 1 : -1;
    m.vx = Math.max(-380, Math.min(380, m.vx + dir * 1100 * dt));
    if (boss.timer >= 1.2) {
      boss.state = 'fly';
      boss.timer = 0;
    }
  } else if (boss.state === 'rain') {
    if (boss.timer >= 0.6) {
      boss.state = 'fly';
      boss.timer = 0;
    }
  }
  stompRestingFlier(g, boss, dt);
}
