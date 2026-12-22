/**
 * A simple autopilot plays every level on the real physics (hazards and enemies
 * are ignored; it has to get across pits, stones and steps, around crates, over
 * falling platforms, swing on vines and use bounce pads).
 * If it cannot reach the goal, a human probably could not either.
 */
import { describe, expect, it } from 'vitest';
import { bounce, canGrab, crumbleBox, crumbleSolid, hangOn, letGo, onPad, stepCrumble, vineAngle, VineDef, vineGrip } from './gadgets';
import { getDaily3d } from './challenges';
import { crateBox, LEVELS, LevelDef, moverBox, slabBox } from './level';
import { Box, NO_MODS, newPlayer, PLAYER, PlayerState, stepPlayer } from './player';
import { THEMES } from './themes3d';

const DT = 1 / 90;
const MAX_DEATHS = 8;

function platforms(level: LevelDef, t: number): Box[] {
  return [...level.slabs.map((s) => slabBox(s)), ...level.movers.map((m) => moverBox(m, t))];
}

/** Top of the highest platform under (x, z) that is not far above `y`, or null. */
function topAt(boxes: Box[], x: number, z: number, y: number): number | null {
  let top: number | null = null;
  for (const b of boxes) {
    if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y1 <= y + 1.8) top = Math.max(top ?? -Infinity, b.y1);
  }
  return top;
}

const TRACE: string[] = [];

/** What is around this spot, to make a failure easy to read. */
function near(level: LevelDef, z: number): string {
  const g = level.gadgets;
  const at = (list: { z: number }[], name: string) => (list.some((o) => Math.abs(o.z - z) < 8) ? name : '');
  return [at(g.vines, 'vine'), at(g.pads, 'pad'), at(g.crumbles, 'crumble'), at(level.movers, 'mover'), at(level.slabs.filter((s) => s.beam).map((s) => ({ z: s.z0 })), 'beam')].join(' ').trim();
}

/** Falling: will the monkey miss the next platform (or land short of a higher one)? Then double jump. */
function needsDoubleJump(p: PlayerState, boxes: Box[], mods: typeof NO_MODS): boolean {
  const g = PLAYER.gravity * mods.gravity;
  const yAt = (t: number) => p.y + p.vy * t + 0.5 * g * t * t;
  const speed = Math.max(2, -p.vz);
  // Over a platform we will land on before leaving it: fine.
  for (const b of boxes) {
    if (p.x > b.x0 - 0.2 && p.x < b.x1 + 0.2 && p.z + 0.4 > b.z0 && p.z - 0.4 < b.z1 && b.y1 <= p.y + 0.3) {
      const disc = p.vy * p.vy - 2 * g * (p.y - b.y1);
      const tLand = (-p.vy - Math.sqrt(Math.max(0, disc))) / g;
      // (it can brake in the air, so a short platform is not flown over)
      if (p.z - speed * 0.5 * tLand > b.z0 + 0.2) return false;
    }
  }
  // Otherwise look at the nearest platform ahead
  let target: Box | null = null;
  for (const b of boxes) {
    if (b.z1 < p.z - 0.4 && (!target || b.z1 > target.z1)) target = b;
  }
  if (!target) return false;
  const tz = (p.z - target.z1) / speed;
  return yAt(tz) < target.y1 + 0.15;
}

/** In the air: ease off when we would fly past the platform we are heading for. */
function airForward(p: PlayerState, boxes: Box[], mods: typeof NO_MODS): number {
  const g = PLAYER.gravity * mods.gravity;
  let target: Box | null = null;
  for (const b of boxes) {
    if (b.z1 < p.z + 0.3 && b.z0 < p.z + 0.6 && b.y1 <= p.y + 0.1 && (!target || b.z1 > target.z1)) {
      // the platform we are over or about to reach
      target = b;
    }
  }
  if (!target) return 1;
  const disc = p.vy * p.vy - 2 * g * (p.y - target.y1);
  const tLand = (-p.vy - Math.sqrt(Math.max(0, disc))) / g;
  const speed = Math.max(0, -p.vz);
  // Aim for the middle of the platform, push or brake in proportion to the miss
  const mid = Math.min(target.z1 - 1.5, (target.z0 + target.z1) / 2);
  const miss = p.z - speed * tLand - mid; // positive: would land short
  return miss > -1.5 ? 1 : Math.max(-1, (miss + 1.5) * 0.5);
}

function play(level: LevelDef, mods = NO_MODS): { reached: boolean; deaths: number; time: number } {
  const crateBoxes = level.crates.map(crateBox);
  let respawn = { ...level.start };
  let p: PlayerState = newPlayer(respawn.x, respawn.y, respawn.z);
  let t = 0;
  let deaths = 0;
  let standing: Box | null = null;
  let airDoubleUsed = false;
  const { vines, pads } = level.gadgets;
  const crumbleRt = level.gadgets.crumbles.map((def) => ({ box: crumbleBox(def), timer: -1 }));
  let hanging: VineDef | null = null;
  let vineRest = 0;
  let lastPad: Box | null = null;
  const moverRt = level.movers.map((m) => ({ def: m, box: moverBox(m, 0) }));

  while (t < 400) {
    t += DT;
    // platforms move
    for (const m of moverRt) {
      const next = moverBox(m.def, t);
      const dx = next.x0 - m.box.x0;
      const dz = next.z0 - m.box.z0;
      Object.assign(m.box, next);
      if (standing === m.box) {
        p.x += dx;
        p.z += dz;
      }
    }
    const boxes = [...level.slabs.map((s) => slabBox(s)), ...moverRt.map((m) => m.box), ...crumbleRt.filter((c) => crumbleSolid(c.timer)).map((c) => c.box)];
    for (const c of crumbleRt) c.timer = stepCrumble(c.timer, standing === c.box, DT);
    const solids = [...boxes, ...level.walls, ...crateBoxes];

    // --- steer: pick a free lane for the next few metres ---
    const lanes = [0, -1.5, 1.5, -3, 3];
    // --- on a vine: let go near the front of the swing ---
    vineRest -= DT;
    if (hanging) {
      hangOn(hanging, t, p);
      if (vineAngle(hanging, t) < -0.45 * hanging.amp && vineGrip(hanging, t).vz < 0) {
        letGo(p, false);
        hanging = null;
        vineRest = 0.5;
        airDoubleUsed = false;
      }
      continue;
    }
    if (vineRest <= 0) {
      hanging = vines.find((v) => canGrab(v, t, p)) ?? null;
      if (hanging) continue;
    }
    const ahead = (z: number) => z < p.z + 0.5 && z > p.z - 7;
    let wantX = p.x;
    let best = Infinity;
    for (const lx of lanes) {
      let blocked = false;
      for (const c of crateBoxes) {
        if (ahead((c.z0 + c.z1) / 2) && lx > c.x0 - 0.8 && lx < c.x1 + 0.8 && c.y0 < p.y + 1.2) blocked = true;
      }
      for (const sp of level.spikes) {
        if (ahead((sp.z0 + sp.z1) / 2) && lx > sp.x0 - 0.8 && lx < sp.x1 + 0.8 && Math.abs(sp.y - p.y) < 0.6) blocked = true;
      }
      const cost = Math.abs(lx - p.x) + Math.abs(lx) * 0.3;
      if (!blocked && cost < best) {
        best = cost;
        wantX = lx;
      }
    }
    // Over a gap, aim for the nearest platform ahead
    const overGround = topAt(boxes, p.x, p.z, p.y) !== null;
    if (!overGround) {
      let nearest: Box | null = null;
      for (const b of boxes) {
        if (b.z1 < p.z + 0.3 && b.y1 <= p.y + 1.8 && (!nearest || b.z1 > nearest.z1)) nearest = b;
      }
      if (nearest && !(p.x > nearest.x0 + 0.3 && p.x < nearest.x1 - 0.3 && p.z > nearest.z0 && p.z < nearest.z1)) {
        wantX = Math.max(nearest.x0 + 0.5, Math.min(nearest.x1 - 0.5, (nearest.x0 + nearest.x1) / 2));
      }
    }
    // Stepping stones coming up: line up with the nearest one early
    let stone: Box | null = null;
    for (const b of boxes) {
      if (b.x1 - b.x0 < 7 && b.z1 < p.z - 0.2 && b.z1 > p.z - 9 && b.y1 <= p.y + 1.8 && (!stone || b.z1 > stone.z1)) stone = b;
    }
    if (stone && overGround) wantX = (stone.x0 + stone.x1) / 2;
    // On something narrow: stay on its middle until its end is near
    const under = boxes.find((b) => b.x1 - b.x0 < 7 && p.x > b.x0 && p.x < b.x1 && p.z < b.z1 + 0.3 && p.z - b.z0 > 0.3 && b.y1 <= p.y + 0.5);
    if (under) wantX = p.z - under.z0 < 2.5 && stone ? (stone.x0 + stone.x1) / 2 : (under.x0 + under.x1) / 2;
    // A vine or a bounce pad ahead: the way on goes through it
    const nextVine = vines.find((v) => v.z < p.z && v.z > p.z - 9);
    const nextPad = pads.find((d) => d.z < p.z + 0.5 && d.z > p.z - 7 && Math.abs(d.y - p.y) < 6 && (p.onGround || p.vy < 8));
    if (nextPad) wantX = nextPad.x;
    if (nextVine) wantX = nextVine.x;
    const dx = wantX - p.x;
    const moveX = Math.abs(dx) < 0.15 ? 0 : Math.sign(dx);

    // --- jump when the ground ahead ends or something blocks the way ---
    let jump = false;
    let wait = false;
    if (p.onGround) {
      airDoubleUsed = false;
      const lookZ = p.z - 0.9;
      const groundAhead = topAt(boxes, p.x, lookZ, p.y);
      if (groundAhead === null && nextVine) {
        // Wait at the edge for the vine to swing close
        jump = canGrab(nextVine, t + 0.33, { ...p, onGround: false, y: p.y + 2, z: p.z - 2 });
        wait = !jump;
      } else if (groundAhead === null) jump = true;
      else if (groundAhead > p.y + 0.3) jump = true;
      for (const c of crateBoxes) {
        if (c.z1 > p.z - 1.3 && c.z0 < p.z && p.x > c.x0 - 0.5 && p.x < c.x1 + 0.5 && c.y1 > p.y + 0.2) jump = true;
      }
    } else if (!airDoubleUsed && p.vy < -1 && p.jumpsLeft > 0 && needsDoubleJump(p, boxes, mods) && !nextVine) {
      jump = true;
      airDoubleUsed = true;
    }

    const moveZ = wait ? (p.vz < -0.3 ? -1 : 0) : p.onGround || nextVine ? 1 : airForward(p, boxes.filter((b) => b !== lastPad), mods);
    const r = stepPlayer(p, { moveX, moveZ, jumpPressed: jump, jumpHeld: !p.boosted }, solids, DT, mods);
    standing = p.onGround ? r.landedOn : null;
    if (p.onGround) lastPad = null;
    const pad = pads.find((d) => onPad(d, p));
    if (pad) {
      bounce(pad, p, mods);
      lastPad = boxes.find((b) => pad.x > b.x0 && pad.x < b.x1 && pad.z > b.z0 && pad.z < b.z1) ?? null;
      airDoubleUsed = false;
    }

    for (const c of level.checkpoints) {
      if (Math.hypot(c.x - p.x, c.z - p.z) < 3.2 && Math.abs(c.y - p.y) < 3) respawn = { x: c.x, y: c.y, z: c.z };
    }
    const g = level.goal;
    if (p.z < g.z + 1.5 && p.z > g.z - 8 && Math.abs(p.x) < 4.5 && Math.abs(g.y - p.y) < 3) return { reached: true, deaths, time: t };
    if (p.y < level.deathY) {
      deaths += 1;
      TRACE.push(`${near(level, p.z)} death ${deaths} at z=${p.z.toFixed(1)} x=${p.x.toFixed(1)} y=${p.y.toFixed(1)} t=${t.toFixed(1)}`);
      if (deaths > MAX_DEATHS) return { reached: false, deaths, time: t };
      p = newPlayer(respawn.x, respawn.y, respawn.z);
      standing = null;
      hanging = lastPad = null;
    }
  }
  TRACE.push(`timeout at z=${p.z.toFixed(1)} x=${p.x.toFixed(1)} y=${p.y.toFixed(1)} onGround=${p.onGround}`);
  return { reached: false, deaths, time: t };
}

describe('daily challenge', () => {
  // The levels of the next weeks are made by the same generator but have not been looked at by anyone
  const days = Array.from({ length: 45 }, (_, i) => new Date(Date.UTC(2026, 11, 22 + i, 12)));
  it.each(days.map((d) => [d.toISOString().slice(0, 10), d] as const))('can be finished on %s', (_name, d) => {
    const level = getDaily3d(d).entry.build();
    TRACE.length = 0;
    const result = play(level, THEMES[level.theme].mods);
    expect(result.reached, `${level.theme}, deaths: ${result.deaths} ${TRACE.join(' | ')}`).toBe(true);
  });
});

describe('autopilot', () => {
  it.each(LEVELS.map((l) => [l.id, l.name.en, l] as const))('reaches the goal of level %i (%s)', (_id, _name, entry) => {
    const level = entry.build();
    TRACE.length = 0;
    const result = play(level, THEMES[level.theme].mods);
    expect(result.reached, `deaths: ${result.deaths} ${TRACE.join(' | ')}`).toBe(true);
    expect(PLAYER.speed).toBeGreaterThan(0);
  });
});
