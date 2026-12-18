/**
 * Fire serpent (Legend): burrows and leaps out in arcs, or floods the arena
 * floor with lava so the monkey has to climb onto the ledge. Rests on the ground.
 */
import { soundFX } from '../audio';
import {
  findSafeLedge,
  floodDuration,
  LAVA_HEIGHT,
  lavaLevel,
  SERPENT_SEG_STEP,
  SERPENT_SEGMENTS,
  serpentArcPoint,
  serpentFloodTimes,
} from '../bossPaths';
import type { PlatformerEngine } from '../engine';
import { rectsOverlap } from '../geometry';
import { RuntimeGorillaBoss } from '../runtime';
import { RAIN_FALL_HEIGHT } from './catalog';
import { bossSpeed, bounceOffBoss, hitBoss, nextAttack } from './common';

// ---------------- Fire serpent (Legend): burrows, leaps out in arcs, rests on the ground ----------------
export function updateSerpent(g: PlatformerEngine, boss: RuntimeGorillaBoss, dt: number): void {
  const m = g.monkey;
  const mcx = m.x + m.w / 2;
  const spd = bossSpeed(g, boss);
  const floor = boss.floorY;
  const minX = boss.arenaMinX + 50;
  const maxX = boss.arenaMaxX - 50;
  const cx = () => boss.x + boss.w / 2;

  // Flame pillars (level 2+): a warning glow, then a burst of fire that hurts
  for (const w of boss.walls) {
    if (w.warn > 0) {
      w.warn -= dt;
      continue;
    }
    w.life -= dt;
    w.rise = w.life > 0 ? Math.min(1, w.rise + dt * 7) : Math.max(0, w.rise - dt * 4);
    w.h = Math.round(w.full * w.rise);
    w.y = floor - w.h;
    if (w.h > 20 && rectsOverlap(m, w)) g.damageMonkey(mcx < w.x + w.w / 2 ? -1 : 1, false);
  }
  boss.walls = boss.walls.filter((w) => w.warn > 0 || w.life > 0 || w.rise > 0);

  if (boss.state === 'burrow') {
    // Underground: slides toward the monkey (only a glow shows)
    boss.y = floor + 10;
    const target = Math.max(minX, Math.min(maxX, mcx)) - boss.w / 2;
    boss.x += Math.sign(target - boss.x) * Math.min(Math.abs(target - boss.x), (180 + boss.level * 20) * spd * dt);
    if (boss.timer >= Math.max(0.65, 1.15 - boss.level * 0.08) / spd) {
      boss.state = 'erupt';
      boss.timer = 0;
      // Launch under the monkey, leap toward the roomier side
      const x0 = Math.max(minX, Math.min(maxX, mcx));
      const dir = x0 - minX > maxX - x0 ? -1 : 1;
      const len = 330 + boss.level * 25;
      boss.targetX = x0;
      boss.targetY = Math.max(minX, Math.min(maxX, x0 + dir * len));
      boss.facing = dir as 1 | -1;
      if (boss.level >= 2 || boss.phase2) {
        // Flame pillars on both sides of the launch spot
        for (const off of [-190, 190]) {
          const x = Math.round(x0 + off - 20);
          if (x < boss.arenaMinX + 10 || x + 40 > boss.arenaMaxX - 10) continue;
          boss.walls.push({ x, y: floor, w: 40, h: 0, full: 150, rise: 0, life: 0.9, warn: 0.7 });
        }
      }
      soundFX.playSerpentHiss();
    }
  } else if (boss.state === 'erupt') {
    // Telegraph: the floor glows where it will burst out
    if (boss.timer >= 0.75 / spd) {
      boss.state = 'arc';
      boss.timer = 0;
      // homeY holds this arc's duration
      boss.homeY = Math.max(0.85, 1.2 - boss.level * 0.05) / spd;
      g.shakeIntensity = Math.max(g.shakeIntensity, 6);
      soundFX.playBossSlam();
    }
  } else if (boss.state === 'arc') {
    const k = Math.min(1, boss.timer / boss.homeY);
    // Head and body hurt along the whole arc
    const segs = boss.mega ? SERPENT_SEGMENTS + 3 : SERPENT_SEGMENTS;
    for (let j = 0; j <= segs; j++) {
      const kj = k - j * SERPENT_SEG_STEP;
      if (kj <= 0) break;
      const p = serpentArcPoint(boss, kj);
      const r = 18 - j * 0.6;
      if (rectsOverlap(m, { x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 })) {
        g.damageMonkey(mcx < p.x ? -1 : 1, false);
        break;
      }
    }
    if (k >= 1) {
      // Lands and lies stretched out on the ground, head at the landing spot
      const head = boss.targetY;
      boss.x = boss.facing > 0 ? head - boss.w * 0.92 : head - boss.w * 0.08;
      boss.x = Math.max(boss.arenaMinX, Math.min(boss.arenaMaxX - boss.w, boss.x));
      boss.y = floor - boss.h;
      boss.timer = 0;
      boss.scaleX = 1.2;
      boss.scaleY = 0.8;
      g.shakeIntensity = Math.max(g.shakeIntensity, 8);
      g.spawnBurst(head, floor - 6, 14, '#F97316', 'circle', 220);
      soundFX.playGolemStomp();
      if (boss.combo > 0) {
        boss.combo -= 1;
        boss.state = 'burrow';
        boss.timer = 0.5 / spd;
      } else {
        boss.state = boss.level >= 1 || boss.phase2 ? 'spitWindup' : 'rest';
        boss.shotsFired = 0;
      }
    }
  } else if (boss.state === 'spitWindup') {
    boss.y = floor - boss.h;
    boss.facing = mcx >= cx() ? 1 : -1;
    if (boss.timer >= 0.45 / spd) {
      // Fireballs toward the monkey
      const count = 2 + (boss.mega || boss.phase2 ? 1 : 0);
      const hx = cx() + boss.facing * boss.w * 0.42;
      for (let i = 0; i < count; i++) {
        const dist = Math.abs(mcx - hx) + (i - 1) * 80;
        const vx = boss.facing * Math.max(150, Math.min(520, dist * 1.1));
        g.spawnBossBanana(hx, floor - 40, vx, -430 - i * 40, 900, 'fire');
      }
      soundFX.playBananaThrow();
      boss.state = 'rest';
      boss.timer = 0;
      if (boss.phase2) {
        for (let i = 0; i < 4; i++) {
          const x = i === 0 ? mcx : boss.arenaMinX + 40 + Math.random() * (boss.arenaMaxX - boss.arenaMinX - 80);
          g.rainCoconuts.push({ x: Math.round(x), y: floor - RAIN_FALL_HEIGHT, vy: 0, floorY: floor, warn: 0.9 + i * 0.2, rotation: 0, rock: true });
        }
      }
    }
  } else if (boss.state === 'rest') {
    // Worn out on the ground: jump on its back now. Rest time does not shrink with hits.
    boss.y = floor - boss.h;
    if (boss.timer >= Math.max(1.4, 2.0 - boss.level * 0.1)) {
      boss.timer = 0;
      const attack = nextAttack<'leap' | 'flood'>(g,
        boss,
        [['flood', 'leap', 'leap'], ['flood', 'leap'], ['flood', 'leap', 'leap'], ['flood', 'leap'], ['flood', 'leap']],
        ['leap', 'flood']
      );
      const ledge = attack === 'flood' ? findSafeLedge(g.stage.platforms, boss.arenaMinX, boss.arenaMaxX, floor) : null;
      if (ledge) {
        // Sinks into the floor; the floor starts to glow
        boss.state = 'flood';
        boss.safeLedge = ledge;
        soundFX.playSerpentHiss();
        g.shakeIntensity = Math.max(g.shakeIntensity, 4);
      } else {
        boss.state = 'burrow';
        boss.combo = boss.phase2 ? 2 : boss.level >= 3 ? 1 : 0;
      }
    }
  } else if (boss.state === 'flood' && boss.safeLedge) {
    // Under the lava: the floor glows, then lava rises over it. Only the ledge is safe.
    const ledge = boss.safeLedge;
    const ft = serpentFloodTimes(boss, ledge);
    boss.y = floor + 10;
    const lv = lavaLevel(boss.timer, ft);
    const prevLv = lavaLevel(boss.timer - dt, ft);
    if (lv > 0 && prevLv === 0) {
      g.shakeIntensity = Math.max(g.shakeIntensity, 8);
      soundFX.playBossSlam();
    }
    const lavaTop = floor - LAVA_HEIGHT * lv;
    const inArena = mcx > boss.arenaMinX && mcx < boss.arenaMaxX;
    if (lv > 0.3 && inArena && m.y + m.h > lavaTop + 6) {
      // Burnt: thrown up out of the lava toward the ledge
      g.damageMonkey(mcx < ledge.x + ledge.w / 2 ? 1 : -1, false);
      m.vy = Math.min(m.vy, -760);
      m.jumpsRemaining = 1;
      g.spawnBurst(mcx, lavaTop, 10, '#F97316', 'circle', 200);
    }
    if (boss.timer >= floodDuration(ft)) {
      // Crawls out onto the floor on the roomier side away from the ledge, tired
      const left = ledge.x - boss.arenaMinX;
      const right = boss.arenaMaxX - (ledge.x + ledge.w);
      boss.x = left > right ? boss.arenaMinX + (left - boss.w) / 2 : ledge.x + ledge.w + (right - boss.w) / 2;
      boss.x = Math.max(boss.arenaMinX, Math.min(boss.arenaMaxX - boss.w, boss.x));
      boss.y = floor - boss.h;
      boss.facing = mcx >= boss.x + boss.w / 2 ? 1 : -1;
      boss.state = 'rest';
      boss.timer = 0;
      boss.scaleX = 0.8;
      boss.scaleY = 1.2;
      boss.safeLedge = null;
      g.spawnBurst(boss.x + boss.w / 2, floor - 10, 14, '#F97316', 'circle', 220);
    }
  } else if (boss.state === 'hurt') {
    if (boss.timer >= 0.4) {
      boss.state = 'burrow';
      boss.timer = 0;
      boss.combo = boss.phase2 ? 1 : 0;
    }
  }

  // Stomp on its back while it lies on the ground
  if (boss.state === 'rest' || boss.state === 'spitWindup') {
    const back = { x: boss.x + 8, y: boss.y - 4, w: boss.w - 16, h: boss.h };
    if (rectsOverlap(m, back)) {
      const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 16;
      const away = mcx < cx() ? -1 : 1;
      if (fromAbove && boss.stompGuard <= 0) {
        bounceOffBoss(g, boss.y, away);
        if (hitBoss(g, boss)) {
          boss.state = 'hurt';
          boss.timer = 0;
        }
      } else if (fromAbove) {
        bounceOffBoss(g, boss.y, away);
        m.vy = -420;
      }
      // Side bumps are harmless: the danger is the leap and the fire.
    }
  }
}
