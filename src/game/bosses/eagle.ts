/**
 * Giant eagle (Hard): flies out of reach, dives, rests on the ground.
 */
import { soundFX } from '../audio';
import type { PlatformerEngine } from '../engine';
import { rectsOverlap } from '../geometry';
import { RuntimeGorillaBoss } from '../runtime';
import { RAIN_FALL_HEIGHT } from './catalog';
import { bossSpeed, bounceOffBoss, hitBoss, nextAttack } from './common';

// ---------------- Giant eagle (Hard): flies out of reach, dives, rests on the ground ----------------
export function updateEagle(g: PlatformerEngine, boss: RuntimeGorillaBoss, dt: number): void {
  const m = g.monkey;
  const mcx = m.x + m.w / 2;
  const spd = bossSpeed(g, boss);
  const floor = boss.floorY;
  const cx = () => boss.x + boss.w / 2;
  const groundY = floor - boss.h;

  if (boss.state === 'fly') {
    // Patrol back and forth high above the arena
    const span = boss.arenaMaxX - boss.arenaMinX - boss.w;
    const t2 = g.worldTime * 0.5 * spd;
    boss.x = boss.arenaMinX + (0.5 + 0.5 * Math.sin(t2)) * span;
    boss.y = boss.homeY + Math.sin(g.worldTime * 3) * 10;
    boss.facing = Math.cos(t2) >= 0 ? 1 : -1;
    if (boss.timer >= Math.max(0.8, 1.6 - boss.level * 0.12) / spd) {
      boss.timer = 0;
      const attack = nextAttack<'dive' | 'rocks' | 'gust'>(g,
        boss,
        [['dive'], ['dive', 'rocks'], ['dive', 'rocks', 'gust'], ['dive', 'dive', 'rocks', 'gust'], ['dive', 'rocks', 'dive', 'gust']],
        ['dive', 'rocks', 'dive', 'gust', 'rocks']
      );
      if (attack === 'dive') {
        boss.state = 'diveWindup';
        boss.targetX = Math.max(boss.arenaMinX, Math.min(boss.arenaMaxX - boss.w, mcx - boss.w / 2));
        boss.targetY = groundY;
        soundFX.playEagleScreech();
      } else if (attack === 'rocks') {
        boss.state = 'rain';
        const count = 3 + Math.min(3, boss.level) + (boss.phase2 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const x = i === 0 ? mcx : boss.arenaMinX + 40 + Math.random() * (boss.arenaMaxX - boss.arenaMinX - 80);
          g.rainCoconuts.push({ x: Math.round(x), y: floor - RAIN_FALL_HEIGHT, vy: 0, floorY: floor, warn: 0.8 + i * 0.2, rotation: Math.random() * Math.PI, rock: true });
        }
        soundFX.playBossSlam();
      } else {
        boss.state = 'gust';
        soundFX.playWingFlap();
      }
    }
  } else if (boss.state === 'diveWindup') {
    // Hover and aim: the dashed line shows where it will strike
    boss.facing = boss.targetX + boss.w / 2 >= cx() ? 1 : -1;
    boss.y = boss.homeY - Math.min(1, boss.timer / 0.3) * 20;
    if (boss.timer >= 0.7 / spd) {
      boss.state = 'dive';
      boss.timer = 0;
    }
  } else if (boss.state === 'dive') {
    const dx = boss.targetX - boss.x;
    const dy = boss.targetY - boss.y;
    const dist = Math.hypot(dx, dy);
    const step = 780 * spd * dt;
    if (dist <= step) {
      boss.x = boss.targetX;
      boss.y = boss.targetY;
      boss.state = 'grounded';
      boss.timer = 0;
      g.shakeIntensity = Math.max(g.shakeIntensity, 7);
      g.spawnBurst(cx(), floor, 12, '#E7E5E4', 'circle', 200);
      soundFX.playBossSlam();
    } else {
      boss.x += (dx / dist) * step;
      boss.y += (dy / dist) * step;
      if (rectsOverlap(m, boss)) g.damageMonkey(dx >= 0 ? 1 : -1, false);
    }
  } else if (boss.state === 'grounded') {
    // Catching its breath on the ground: jump on it now
    boss.y = groundY;
    if (boss.timer >= Math.max(1.3, 1.9 - boss.level * 0.1)) {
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
  } else if (boss.state === 'rain') {
    if (boss.timer >= 0.6) {
      boss.state = 'fly';
      boss.timer = 0;
    }
  } else if (boss.state === 'gust') {
    // Wing gust pushes the monkey away from under the eagle
    const dir = mcx >= cx() ? 1 : -1;
    m.vx = Math.max(-420, Math.min(420, m.vx + dir * 1500 * dt));
    if (boss.timer >= 1.6) {
      boss.state = 'fly';
      boss.timer = 0;
    }
  }

  // Stomp only while it rests on the ground
  if (boss.state === 'grounded' && rectsOverlap(m, boss)) {
    const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 20;
    const away = mcx < cx() ? -1 : 1;
    if (fromAbove && boss.stompGuard <= 0) {
      bounceOffBoss(g, boss.y, away);
      if (hitBoss(g, boss)) {
        boss.state = 'takeoff';
        boss.timer = 0;
      }
    } else if (fromAbove) {
      bounceOffBoss(g, boss.y, away);
      m.vy = -420;
    }
    // Bumping into a resting eagle from the side is harmless.
  }
}
