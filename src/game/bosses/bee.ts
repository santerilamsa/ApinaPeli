/**
 * Queen bee (Climb): figure eights, stinger dashes along the floor and
 * sticky honey.
 */
import { soundFX } from '../audio';
import type { PlatformerEngine } from '../engine';
import { rectsOverlap } from '../geometry';
import { RuntimeGorillaBoss } from '../runtime';
import { RAIN_FALL_HEIGHT } from './catalog';
import { bossSpeed, nextAttack, stompRestingFlier } from './common';

// ---------------- Queen bee (Climb): figure eights, stinger dashes along the floor, sticky honey ----------------
export function updateBee(g: PlatformerEngine, boss: RuntimeGorillaBoss, dt: number): void {
  const m = g.monkey;
  const mcx = m.x + m.w / 2;
  const spd = bossSpeed(g, boss);
  const floor = boss.floorY;
  const cx = () => boss.x + boss.w / 2;
  const groundY = floor - boss.h;
  const minX = boss.arenaMinX;
  const maxX = boss.arenaMaxX - boss.w;

  if (boss.state === 'fly') {
    // A lazy figure eight over the arena
    const t2 = g.worldTime * 0.7 * spd;
    const tx = minX + (0.5 + 0.5 * Math.sin(t2)) * (maxX - minX);
    const ty = boss.homeY + 40 + Math.sin(t2 * 2) * 50;
    // Glide onto the path (no jump after a dash or a takeoff)
    const ease = Math.min(1, dt * 2.5);
    boss.facing = tx >= boss.x ? 1 : -1;
    boss.x += (tx - boss.x) * ease;
    boss.y += (ty - boss.y) * ease;
    if (boss.timer >= Math.max(0.9, 1.7 - boss.level * 0.12) / spd) {
      boss.timer = 0;
      const attack = nextAttack<'sting' | 'honey'>(g,
        boss,
        [['sting'], ['sting', 'honey'], ['sting', 'honey', 'sting'], ['sting', 'honey', 'sting', 'honey'], ['honey', 'sting', 'sting', 'honey']],
        ['sting', 'honey', 'sting', 'sting', 'honey']
      );
      if (attack === 'sting') {
        // Down to the nearer edge of the arena; the dash goes across to the other one
        const fromLeft = cx() < (boss.arenaMinX + boss.arenaMaxX) / 2;
        boss.vx = fromLeft ? 1 : -1;
        boss.targetX = fromLeft ? minX : maxX;
        boss.targetY = groundY;
        boss.state = 'diveWindup';
        soundFX.playBuzz();
      } else {
        boss.state = 'rain';
        const count = 3 + Math.min(3, boss.level) + (boss.phase2 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const x = i === 0 ? mcx : boss.arenaMinX + 40 + Math.random() * (boss.arenaMaxX - boss.arenaMinX - 80);
          g.rainCoconuts.push({ x: Math.round(x), y: floor - RAIN_FALL_HEIGHT, vy: 0, floorY: floor, warn: 0.8 + i * 0.2, rotation: 0, honey: true });
        }
      }
    }
  } else if (boss.state === 'diveWindup') {
    // Fly to the start of the run, then buzz in place: the red line shows the path
    const dx = boss.targetX - boss.x;
    const dy = boss.targetY - boss.y;
    const dist = Math.hypot(dx, dy);
    const step = 600 * spd * dt;
    if (dist > step) {
      boss.x += (dx / dist) * step;
      boss.y += (dy / dist) * step;
      boss.facing = dx >= 0 ? 1 : -1;
      boss.timer = 0;
    } else {
      boss.x = boss.targetX;
      boss.y = boss.targetY;
      boss.facing = boss.vx > 0 ? 1 : -1;
      if (boss.timer >= 0.65 / spd) {
        boss.state = 'dive';
        boss.timer = 0;
        soundFX.playBuzz();
      }
    }
  } else if (boss.state === 'dive') {
    // Skimming the floor at full speed: jump over her
    boss.y = groundY;
    boss.x += boss.vx * 560 * spd * dt;
    if (rectsOverlap(m, { x: boss.x + 10, y: boss.y + 12, w: boss.w - 20, h: boss.h - 12 })) {
      g.damageMonkey(boss.vx > 0 ? 1 : -1, false);
    }
    if ((boss.vx > 0 && boss.x >= maxX) || (boss.vx < 0 && boss.x <= minX)) {
      // The stinger sticks in the arena edge: she is stuck for a moment
      boss.x = Math.max(minX, Math.min(maxX, boss.x));
      boss.vx = 0;
      boss.state = 'grounded';
      boss.timer = 0;
      g.shakeIntensity = Math.max(g.shakeIntensity, 6);
      g.spawnBurst(cx(), floor - 20, 12, '#FDE68A', 'star', 200);
      soundFX.playBossSlam();
    }
  } else if (boss.state === 'grounded') {
    boss.y = groundY;
    if (boss.timer >= Math.max(1.4, 2.0 - boss.level * 0.1)) {
      boss.state = 'takeoff';
      boss.timer = 0;
    }
  } else if (boss.state === 'takeoff') {
    boss.y -= 420 * dt;
    if (boss.y <= boss.homeY + 40) {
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
