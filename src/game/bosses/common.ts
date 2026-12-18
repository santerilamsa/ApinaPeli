/**
 * Shared by every boss: speed-up as it gets hurt, taking a hit, bouncing the
 * monkey off, attack order, and stomping a flier that rests on the ground.
 */
import { t } from '../../i18n';
import { soundFX } from '../audio';
import type { PlatformerEngine } from '../engine';
import { rectsOverlap } from '../geometry';
import { RuntimeGorillaBoss } from '../runtime';
import { BOSS_SPEEDUP_PER_HIT, BOSS_STOMP_GUARD } from './catalog';

/** Speed for this fight: base scale, +10% per hit taken, +15% in phase 2. */
export function bossSpeed(g: PlatformerEngine, boss: RuntimeGorillaBoss): number {
  return boss.speedScale * (1 + BOSS_SPEEDUP_PER_HIT * (boss.maxHp - boss.hp)) * (boss.phase2 ? 1.15 : 1);
}

/** Monkey bounces off a boss it just stomped: up and away. */
export function bounceOffBoss(g: PlatformerEngine, topY: number, awayDir: number): void {
  const m = g.monkey;
  m.y = topY - m.h;
  m.vy = -645;
  m.vx = awayDir * 320;
  m.jumpsRemaining = 1;
  m.scaleX = 1.24;
  m.scaleY = 0.78;
}

/**
 * A stomp landed: lose a heart, maybe enter phase 2, maybe be defeated.
 * Returns true if the boss is still alive (the caller sets its hurt state).
 */
export function hitBoss(g: PlatformerEngine, boss: RuntimeGorillaBoss): boolean {
  const bcx = boss.x + boss.w / 2;
  boss.hp -= 1;
  boss.stompGuard = BOSS_STOMP_GUARD;
  boss.hitFlashTimer = 0.16;
  boss.scaleX = 1.32;
  boss.scaleY = 0.72;
  g.hitstopTimer = 0.065;
  g.shakeIntensity = 10;

  if (boss.hp <= 0) {
    boss.hp = 0;
    boss.alive = false;
    boss.defeatAnimTimer = 0.85;
    boss.arm = null;
    boss.walls = [];
    boss.logs = [];
    boss.safeLedge = null;
    g.shockwaves = [];
    g.rainCoconuts = [];
    g.honeyPuddles = [];
    g.screechTimer = 0;
    for (const bb of g.bossBananas) {
      if (bb.active) {
        bb.active = false;
        g.spawnBurst(bb.x, bb.y, 6, '#FACC15', 'star', 140);
      }
    }
    g.addScore(1000, bcx, boss.y - 14, '#FDE047');
    g.spawnBurst(bcx, boss.y + boss.h / 2, 34, '#FACC15', 'star', 340);
    soundFX.playBossDefeat();
    g.callbacks.onEvent?.('bossDefeated');
    g.emitHud(true);
    return false;
  }

  // Storm gorillas and the mega bosses get a harder second phase at half health.
  const hasPhase2 = boss.species === 'gorilla' ? boss.style === 'storm' : boss.mega;
  if (hasPhase2 && !boss.phase2 && boss.hp <= Math.ceil(boss.maxHp / 2)) {
    boss.phase2 = true;
    boss.attackCounter = 0;
    g.floatingTexts.push({
      x: bcx,
      y: boss.y - 40,
      vy: -40,
      text: boss.species === 'gorilla' ? t('popStorm') : t('popEnraged'),
      color: '#FCA5A5',
      life: 1.4,
      maxLife: 1.4,
    });
  }
  g.addScore(250, bcx, boss.y - 12, '#FDE047');
  g.spawnBurst(bcx, boss.y + 12, 16, '#FDBA74', 'star', 250);
  soundFX.playBossHit();
  g.emitHud(true);
  return true;
}

/** Picks the next attack from a list that grows with the boss level. */
export function nextAttack<T>(g: PlatformerEngine, boss: RuntimeGorillaBoss, byLevel: T[][], phase2: T[] | null): T {
  const list = boss.phase2 && phase2 ? phase2 : byLevel[Math.min(boss.level, byLevel.length - 1)];
  const a = list[boss.attackCounter % list.length];
  boss.attackCounter += 1;
  return a;
}

/** Flying bosses can be stomped only while they rest on the ground. */
export function stompRestingFlier(g: PlatformerEngine, boss: RuntimeGorillaBoss, dt: number): void {
  const m = g.monkey;
  if (boss.state !== 'grounded' || !rectsOverlap(m, boss)) return;
  const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 20;
  const away = m.x + m.w / 2 < boss.x + boss.w / 2 ? -1 : 1;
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
}
