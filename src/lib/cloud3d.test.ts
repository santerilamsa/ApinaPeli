import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadRushBest, saveRushBest } from '../game3d/challenges';
import { LEVELS } from '../game3d/level';
import { loadRecords, mergeRecords, sanitizeRecords, saveRecords } from '../game3d/records';

/** One document in memory instead of Firestore. */
const fake = vi.hoisted(() => ({
  user: null as null | { uid: string; isAnonymous: boolean },
  docs: {} as Record<string, Record<string, unknown>>,
  writes: 0,
  /** Runs between reading and writing, to stand for something happening meanwhile. */
  during: () => {},
}));
vi.mock('./firebase', () => ({
  firebaseEnabled: true,
  getAuthReady: async () => ({
    get currentUser() {
      return fake.user;
    },
  }),
  getFirebase: async () => ({ db: {} }),
}));
vi.mock('firebase/firestore', () => ({
  doc: (_: unknown, path: string) => path,
  serverTimestamp: () => 'now',
  runTransaction: async (_: unknown, run: (tx: unknown) => Promise<unknown>) => {
    const out = await run({
      get: async (path: string) => ({ exists: () => path in fake.docs, data: () => fake.docs[path] }),
      set: (path: string, data: Record<string, unknown>) => {
        fake.docs[path] = data;
        fake.writes++;
      },
    });
    fake.during();
    return out;
  },
}));

const { isSameSave3d, mergeSave3d, sanitizeSave3d, syncSave3d } = await import('./cloud3d');

const rec = (time: number, bananas: number, crates: number) => ({ time, bananas, crates });

describe('merging 3D records', () => {
  it('keeps the fastest time and the most bananas and crates of each level', () => {
    const a = { 1: rec(50, 10, 6), 2: rec(40, 1, 1) };
    const b = { 1: rec(45, 30, 2), 7: rec(80, 5, 5) };
    const all = { 1: rec(45, 30, 6), 2: rec(40, 1, 1), 7: rec(80, 5, 5) };
    expect(mergeRecords(a, b)).toEqual(all);
    expect(mergeRecords(b, a)).toEqual(all);
    expect(mergeRecords(all, all)).toEqual(all);
    expect(mergeRecords(a, {})).toEqual(a);
    expect(a[1]).toEqual(rec(50, 10, 6));
  });

  it('keeps the faster boss rush, and 0 means not won', () => {
    const save = (rushBestMs: number) => ({ records: {}, rushBestMs });
    expect(mergeSave3d(save(0), save(90_000)).rushBestMs).toBe(90_000);
    expect(mergeSave3d(save(80_000), save(0)).rushBestMs).toBe(80_000);
    expect(mergeSave3d(save(80_000), save(90_000)).rushBestMs).toBe(80_000);
    expect(mergeSave3d(save(0), save(0)).rushBestMs).toBe(0);
  });

  it('sees when two saves differ', () => {
    const a = { records: { 1: rec(50, 1, 1) }, rushBestMs: 0 };
    expect(isSameSave3d(a, structuredClone(a))).toBe(true);
    expect(isSameSave3d(a, { ...a, rushBestMs: 5 })).toBe(false);
    expect(isSameSave3d(a, { ...a, records: { 2: rec(50, 1, 1) } })).toBe(false);
    expect(isSameSave3d(a, { ...a, records: { 1: rec(50, 2, 1) } })).toBe(false);
  });
});

describe('untrusted 3D saves', () => {
  it('drops unknown levels and records without a real time', () => {
    const good = rec(42.5, 12, 3);
    expect(
      sanitizeRecords({ 1: good, 0: good, 46: good, 1000: good, x: good, 2: null, 3: 'x', 4: rec(0, 1, 1), 5: rec(-3, 1, 1), 6: rec(NaN, 1, 1), 7: rec(Infinity, 1, 1), 8: { time: '9' } })
    ).toEqual({ 1: good });
  });

  it('mends bad counts and leaves other fields out', () => {
    expect(sanitizeRecords({ 1: { time: 9, bananas: -5, crates: 'many', cheat: true }, 2: { time: 9, bananas: 7.9 } })).toEqual({
      1: rec(9, 0, 0),
      2: rec(9, 7, 0),
    });
  });

  it('survives anything', () => {
    const empty = { records: {}, rushBestMs: 0 };
    for (const raw of [null, undefined, 5, 'x', [], {}, { records: [1, 2], rushBestMs: '1' }, { records: null, rushBestMs: -1 }, { rushBestMs: NaN }, { rushBestMs: 1e12 }]) {
      expect(sanitizeSave3d(raw)).toEqual(empty);
    }
    expect(sanitizeSave3d({ rushBestMs: 90_000.4 }).rushBestMs).toBe(90_000);
  });
});

describe('syncing with the cloud', () => {
  const before = (globalThis as { window?: unknown }).window;
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) },
    };
    Object.assign(fake, { user: { uid: 'me', isAnonymous: false }, docs: {}, writes: 0, during: () => {} });
  });
  afterEach(() => {
    (globalThis as { window?: unknown }).window = before;
  });

  it('leaves the same merged result on the device and in the cloud', async () => {
    saveRecords({ 1: rec(50, 10, 6) });
    saveRushBest(200_000);
    fake.docs['players3d/me'] = { records: { 1: rec(45, 3, 2), 2: rec(60, 1, 1), 999: rec(1, 1, 1) }, rushBestMs: 180_000 };
    expect(await syncSave3d()).toBe(true);
    const records = { 1: rec(45, 10, 6), 2: rec(60, 1, 1) };
    expect(loadRecords()).toEqual(records);
    expect(loadRushBest()).toBe(180_000);
    expect(fake.docs['players3d/me']).toEqual({ records, rushBestMs: 180_000, updatedAt: 'now' });
    // Nothing new: nothing is written
    await syncSave3d();
    expect(fake.writes).toBe(1);
  });

  it('keeps a win that comes while it is syncing', async () => {
    fake.docs['players3d/me'] = { records: { 1: rec(45, 3, 2) }, rushBestMs: 0 };
    fake.during = () => saveRecords({ 3: rec(70, 1, 1) });
    await syncSave3d();
    expect(loadRecords()).toEqual({ 1: rec(45, 3, 2), 3: rec(70, 1, 1) });
  });

  it('does nothing for guests, nor to the device after signing out', async () => {
    fake.user = { uid: 'guest', isAnonymous: true };
    saveRecords({ 1: rec(50, 1, 1) });
    expect(await syncSave3d()).toBe(false);
    expect(fake.writes).toBe(0);

    fake.user = { uid: 'me', isAnonymous: false };
    fake.docs['players3d/me'] = { records: { 2: rec(45, 3, 2) }, rushBestMs: 0 };
    fake.during = () => (fake.user = null);
    expect(await syncSave3d()).toBe(false);
    expect(loadRecords()).toEqual({ 1: rec(50, 1, 1) });
  });

  it('holds every level', () => {
    const all = Object.fromEntries(LEVELS.map((l) => [l.id, rec(50, 1, 1)]));
    expect(sanitizeRecords(all)).toEqual(all);
    expect(LEVELS.length).toBeLessThanOrEqual(100); // limit in firestore.rules
  });
});
