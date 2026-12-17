/**
 * Stone giant (Expert): walks, pounds the ground and gets its fists stuck.
 */
import { soundFX } from '../audio';
import type { PlatformerEngine } from '../engine';
import { rectsOverlap } from '../geometry';
import { RuntimeGorillaBoss } from '../runtime';
import { RAIN_FALL_HEIGHT, SHOCKWAVE_SPEED } from './catalog';
import { bossSpeed, bounceOffBoss, hitBoss, nextAttack } from './common';

// ---------------- Stone giant (Expert): walks, pounds the ground and gets its fists stuck ----------------
export function updateGolem(g: PlatformerEngine, boss: RuntimeGorillaBoss, dt: number): void {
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

  // Pillars: cracks first, then they burst up, stand a while and sink
  for (const w of boss.walls) {
    if (w.warn > 0) {
      w.warn -= dt;
      if (w.warn <= 0) {
        g.shakeIntensity = Math.max(g.shakeIntensity, 4);
        soundFX.playGolemStomp();
      }
      continue;
    }
    const prevH = w.h;
    w.life -= dt;
    w.rise = w.life > 0 ? Math.min(1, w.rise + dt * 6) : Math.max(0, w.rise - dt * 2);
    w.h = Math.round(w.full * w.rise);
    w.y = floor - w.h;
    if (w.h > prevH && rectsOverlap(m, w)) {
      // Caught by a rising pillar: thrown up on top of it
      m.y = w.y - m.h;
      g.damageMonkey(mcx < w.x + w.w / 2 ? -1 : 1, false);
      m.vy = Math.min(m.vy, -520);
    }
  }
  boss.walls = boss.walls.filter((w) => w.warn > 0 || w.life > 0 || w.rise > 0);

  if (boss.state === 'idle') {
    face();
    const gap = mcx - cx();
    if (Math.abs(gap) > boss.w / 2 + 60) {
      const sp = (55 + boss.level * 12) * spd;
      boss.x = Math.max(minX, Math.min(maxX, boss.x + Math.sign(gap) * Math.min(Math.abs(gap), sp * dt)));
    }
    if (boss.timer >= Math.max(0.8, 1.5 - boss.level * 0.1) / spd) {
      boss.timer = 0;
      const attack = nextAttack<'pound' | 'boulder' | 'pillars' | 'roll' | 'shards'>(g,
        boss,
        [
          ['pound'],
          ['pound', 'boulder'],
          ['pound', 'boulder', 'pillars'],
          ['pound', 'roll', 'boulder', 'pillars'],
          ['pound', 'roll', 'pillars', 'boulder'],
        ],
        ['roll', 'pound', 'shards', 'pillars', 'boulder', 'pound']
      );
      if (attack === 'pound') {
        boss.state = 'slamWindup';
        soundFX.playGolemRumble();
      } else if (attack === 'boulder') {
        boss.state = 'boulderWindup';
      } else if (attack === 'roll') {
        boss.state = 'rollWindup';
        soundFX.playGolemRumble();
      } else if (attack === 'pillars') {
        boss.state = 'walls';
        const full = 105 + boss.level * 8;
        for (const off of [0, -170, 170]) {
          const x = Math.round(mcx + off - 22);
          if (x < boss.arenaMinX + 10 || x + 44 > boss.arenaMaxX - 10) continue;
          if (x + 44 > boss.x - 10 && x < boss.x + boss.w + 10) continue; // not inside the giant
          boss.walls.push({ x, y: floor, w: 44, h: 0, full, rise: 0, life: 2.8, warn: 0.75 + Math.abs(off) / 900 });
        }
      } else {
        boss.state = 'rain';
        for (let i = 0; i < 5; i++) {
          const x = i === 0 ? mcx : boss.arenaMinX + 40 + Math.random() * (boss.arenaMaxX - boss.arenaMinX - 80);
          g.rainCoconuts.push({ x: Math.round(x), y: floor - RAIN_FALL_HEIGHT, vy: 0, floorY: floor, warn: 0.8 + i * 0.2, rotation: 0, rock: true });
        }
        g.shakeIntensity = Math.max(g.shakeIntensity, 6);
      }
    }
  } else if (boss.state === 'slamWindup') {
    if (boss.timer >= 0.75 / spd) {
      // Fists hit the ground: shockwaves run out, and the fists get stuck
      const both = boss.level >= 2 || boss.phase2;
      const toward = (mcx >= cx() ? 1 : -1) as 1 | -1;
      const dirs: (1 | -1)[] = both ? [1, -1] : [toward];
      for (const dir of dirs) {
        g.shockwaves.push({ x: cx() + dir * boss.w * 0.66, floorY: floor, dir, speed: SHOCKWAVE_SPEED * Math.max(1, spd), age: 0 });
      }
      g.shakeIntensity = Math.max(g.shakeIntensity, 9);
      g.spawnBurst(cx(), floor - 4, 14, '#A8A29E', 'circle', 220);
      soundFX.playGolemStomp();
      boss.state = 'stuck';
      boss.timer = 0;
    }
  } else if (boss.state === 'stuck') {
    // Fists stuck in the ground: the crystal on its head is open
    // Long enough to let the shockwaves pass, run in and jump on its head
    if (boss.timer >= 1.9) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'boulderWindup') {
    face();
    if (boss.timer >= 0.6 / spd) {
      const throws = boss.level >= 3 || boss.phase2 ? 2 : 1;
      for (let i = 0; i < throws; i++) {
        const x0 = cx() + boss.facing * 10;
        const y0 = boss.y - 26;
        const vy = -560;
        const grav = 1200;
        const drop = floor - 12 - y0;
        const tFlight = (-vy + Math.sqrt(vy * vy + 2 * grav * drop)) / grav;
        const aimX = i === 0 ? mcx : mcx + boss.facing * 120;
        const vx = Math.max(-560, Math.min(560, (aimX - x0) / tFlight));
        g.spawnBossBanana(x0, y0, vx, vy - i * 60, grav, 'rock');
      }
      soundFX.playBananaThrow();
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'rollWindup') {
    face();
    if (boss.timer >= 0.55 / spd) {
      boss.state = 'roll';
      boss.timer = 0;
      boss.vx = boss.facing * (430 + boss.level * 30) * spd;
    }
  } else if (boss.state === 'roll') {
    boss.x += boss.vx * dt;
    if (boss.x <= minX || boss.x >= maxX) {
      // Crashes into the arena edge and is dazed
      boss.x = Math.max(minX, Math.min(maxX, boss.x));
      boss.vx = 0;
      g.shakeIntensity = Math.max(g.shakeIntensity, 8);
      g.spawnBurst(cx(), floor - 30, 12, '#A8A29E', 'circle', 200);
      soundFX.playGolemStomp();
      boss.state = 'stuck';
      boss.timer = 0;
    }
  } else if (boss.state === 'walls' || boss.state === 'rain') {
    if (boss.timer >= 0.9) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  } else if (boss.state === 'hurt') {
    if (boss.timer >= 0.45) {
      boss.state = 'idle';
      boss.timer = 0;
    }
  }

  // Contact: the head (crystal) can be hit only while the giant is stuck
  const rolling = boss.state === 'roll';
  const top = rolling ? floor - boss.w : boss.y;
  const body = { x: boss.x + 6, y: top, w: boss.w - 12, h: floor - top };
  if (rectsOverlap(m, body)) {
    const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= top + 18;
    const away = mcx < cx() ? -1 : 1;
    if (fromAbove && boss.state === 'stuck' && boss.stompGuard <= 0) {
      bounceOffBoss(g, top, away);
      if (hitBoss(g, boss)) {
        boss.state = 'hurt';
        boss.timer = 0;
      }
    } else if (fromAbove && !rolling) {
      // Stone is hard: bounce off without a hit
      bounceOffBoss(g, top, away);
      m.vy = -460;
    } else if (boss.state !== 'stuck' && boss.state !== 'hurt') {
      g.damageMonkey(away, false);
    }
  }
}
