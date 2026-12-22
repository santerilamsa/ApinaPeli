import { useEffect, useMemo, useRef, useState } from 'react';
import { Engine3D, HudState, Mode } from './engine3d';
import { isRushOpen, RUSH_LEVELS } from './challenges';
import { getLang } from '../i18n';
import { soundFX } from '../game/audio';
import { BOSS_NAMES } from './boss';
import { LEVELS, LEVELS_PER_WORLD } from './level';
import { WORLD_NAMES, WORLD_ORDER } from './themes3d';
import { isLevelUnlocked, loadRecords } from './records';
import { levelStars, levelTotals } from './rewards';
import { useCloset } from './useCloset';
import { SubmitTime } from './SubmitTime';
import { accountsEnabled } from '../lib/account';
import { syncSave3d } from '../lib/cloud3d';
import type { Board3D } from '../lib/leaderboard';
import { ShopPanel } from '../components/ShopPanel';
import { WardrobePanel } from '../components/WardrobePanel';

const TEXT = {
  fi: {
    title: 'Apinarata 3D',
    subtitle: 'Viidakkopolku',
    start: 'Aloita',
    controls: 'Nuolet / WASD: liiku · Väli: hyppy (kaksoishyppy ilmassa) · F tai hiiren painike: lyönti · X / Shift: pyörähdys · Q / E: käännä kameraa pomotaistelussa · Esc: tauko',
    wardrobe: 'Vaatekaappi',
    shop: 'Kauppa',
    starsHelp: '★ maali · ★ kaikki laatikot · ★ 80 % banaaneista',
    touchControls: 'Vasen peukalo: liiku · A: hyppy · 👊: lyönti · B: pyörähdys · pomotaistelussa vedä oikealta: käännä kameraa',
    dead: 'Sydämet loppuivat',
    deadInfo: 'Pääset takaisin viimeiselle lipulle kolmella sydämellä.',
    deadBoss: 'Pääset heti uudestaan pomon luo kolmella sydämellä. Pomon menettämät sydämet pysyvät poissa.',
    bossHint: 'Väistä hyökkäys ja hyppää pomon päähän!',
    paused: 'Tauko',
    resume: 'Jatka',
    restart: 'Aloita kenttä alusta',
    menu: 'Kenttävalikko',
    pause: 'Tauko',
    retry: 'Yritä uudelleen',
    won: 'Kenttä läpi!',
    again: 'Pelaa uudelleen',
    back: 'Etusivulle',
    dailyWon: 'Päivän haaste läpäisty!',
    rushWon: 'Pomokisa voitettu!',
    rushAgain: 'Aloita pomokisa alusta',
    deadRush: 'Voitit {n}/{total} pomoa. Yritä uudelleen ensimmäisestä alkaen!',
    fight: 'Pomo {n}/{total}',
    bananas: 'Banaanit',
    crates: 'Laatikot',
    time: 'Aika',
    locked: 'Lukittu: läpäise edellinen',
    best: 'Paras',
    newBest: 'Uusi ennätys!',
    next: 'Seuraava kenttä',
  },
  en: {
    title: 'Apinarata 3D',
    subtitle: 'Jungle Path',
    start: 'Start',
    controls: 'Arrows / WASD: move · Space: jump (double jump in the air) · F or mouse button: punch · X / Shift: spin · Q / E: turn the camera in boss fights · Esc: pause',
    wardrobe: 'Wardrobe',
    shop: 'Shop',
    starsHelp: '★ goal · ★ every crate · ★ 80% of the bananas',
    touchControls: 'Left thumb: move · A: jump · 👊: punch · B: spin · in boss fights drag on the right: turn the camera',
    dead: 'Out of hearts',
    deadInfo: 'You go back to the last flag with three hearts.',
    deadBoss: 'You go straight back to the boss with three hearts. The hearts it has lost stay lost.',
    bossHint: 'Dodge the attack, then jump on its head!',
    paused: 'Paused',
    resume: 'Resume',
    restart: 'Restart stage',
    menu: 'Stage menu',
    pause: 'Pause',
    retry: 'Try again',
    won: 'Stage clear!',
    again: 'Play again',
    back: 'Front page',
    dailyWon: 'Daily challenge done!',
    rushWon: 'Boss rush cleared!',
    rushAgain: 'Restart boss rush',
    deadRush: 'You beat {n} of {total} bosses. Try again from the first one!',
    fight: 'Boss {n}/{total}',
    bananas: 'Bananas',
    crates: 'Crates',
    time: 'Time',
    locked: 'Locked: clear the previous one',
    best: 'Best',
    newBest: 'New record!',
    next: 'Next stage',
  },
} as const;

const INITIAL: HudState = {
  phase: 'ready',
  hearts: 3,
  bananas: 0,
  totalBananas: 0,
  crates: 0,
  totalCrates: 0,
  time: 0,
  progress: 0,
  levelIndex: 0,
  mode: 'level',
  name: LEVELS[0].name,
  fight: 0,
  best: null,
  wonMs: 0,
  day: '',
  bossHp: 0,
  bossMax: 0,
  bossSpecies: null,
  bossHint: false,
  newBest: false,
};

/**
 * What the front page asked for: /?3d&level=7, /?3d&daily or /?3d&rush start at once,
 * /?3d alone opens the level menu.
 */
function launch(): { mode?: Mode; levelId?: number; go: boolean } {
  const q = new URLSearchParams(window.location.search);
  if (q.has('daily')) return { mode: 'daily', go: true };
  if (q.has('rush')) return { mode: 'rush', go: isRushOpen(loadRecords()) };
  const i = LEVELS.findIndex((l) => l.id === Number(q.get('level')));
  if (i < 0 || !isLevelUnlocked(LEVELS[i].number, LEVELS[i - 1]?.id, loadRecords())) return { go: false };
  return { levelId: LEVELS[i].id, go: true };
}

const fill = (text: string, n: number) => text.replace('{n}', String(n)).replace('{total}', String(RUSH_LEVELS.length));

const isTouch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

export default function Game3D() {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine3D | null>(null);
  const [hud, setHud] = useState<HudState>(INITIAL);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(() => soundFX.isMuted());
  const lang = getLang();
  const s = TEXT[lang];
  const records = useMemo(() => loadRecords(), [hud.phase]);
  const closet = useCloset(records);
  const [panel, setPanel] = useState<'wardrobe' | 'shop' | null>(null);
  const firstOutfit = useRef(closet.outfit);
  const { mode } = hud;
  const world = LEVELS[hud.levelIndex].world;
  const worldLevels = LEVELS.filter((l) => l.world === world);
  const nextIndex = mode === 'level' && hud.levelIndex + 1 < LEVELS.length ? hud.levelIndex + 1 : null;
  const touch = isTouch();

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    try {
      const { go, ...start } = launch();
      engine.current = new Engine3D(el, setHud, firstOutfit.current, go ? start : {});
      if (go) engine.current.begin();
    } catch {
      setFailed(true);
      return;
    }
    return () => {
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);

  // A new outfit goes on at once
  useEffect(() => {
    if (closet.outfit === firstOutfit.current) return;
    firstOutfit.current = closet.outfit;
    engine.current?.setOutfit(closet.outfit);
  }, [closet.outfit]);

  // A win goes to the cloud save at once. If that fails, the front page sends it when it opens.
  useEffect(() => {
    if (accountsEnabled && hud.phase === 'won') syncSave3d().catch(() => {});
  }, [hud.phase]);

  // While a panel is open the keys belong to it
  useEffect(() => {
    if (engine.current) engine.current.menuOpen = panel !== null;
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') setPanel(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel]);

  if (failed) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[#24170F] p-8 text-center text-[#FFF6D8]">
        WebGL is not available on this device.
      </div>
    );
  }

  const minutes = Math.floor(hud.time / 60);
  const seconds = (hud.time % 60).toFixed(1).padStart(4, '0');
  const timeText = `${minutes}:${seconds}`;
  const board: Board3D =
    mode === 'rush' ? { kind: 'rush' } : mode === 'daily' ? { kind: 'daily', day: hud.day } : { kind: 'level', levelId: LEVELS[hud.levelIndex].id };

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#24170F] font-sans text-[#FFF6D8]">
      <div ref={host} className="absolute inset-0" />

      {/* HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[7] flex items-start justify-between p-3 text-lg font-extrabold drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)]">
        <div className="flex flex-col gap-1">
          <div className="text-2xl tracking-wider">
            {Array.from({ length: 3 }, (_, i) => (
              <span key={i} className={i < hud.hearts ? '' : 'opacity-25 grayscale'}>
                ❤️
              </span>
            ))}
          </div>
          <div>🍌 {hud.bananas}</div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div>{timeText}</div>
          {(hud.phase === 'playing' || hud.phase === 'paused') && (
            <button
              type="button"
              aria-label={s.pause}
              className="pointer-events-auto z-[7] flex h-11 w-11 items-center justify-center rounded-full bg-black/35 text-xl"
              onClick={(e) => {
                e.currentTarget.blur(); // so that space jumps instead of pressing this again
                engine.current?.togglePause();
              }}
            >
              ⏸
            </button>
          )}
          <button
            type="button"
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="pointer-events-auto text-xl"
            onClick={() => setMuted(soundFX.toggleMute())}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <div>📦 {hud.crates}/{hud.totalCrates}</div>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-6 top-2 mx-auto h-1.5 max-w-xs overflow-hidden rounded-full bg-black/30">
        <div className="h-full rounded-full bg-[#FDE047]" style={{ width: `${hud.progress * 100}%` }} />
      </div>

      {hud.bossMax > 0 && hud.phase === 'playing' && hud.bossSpecies && (
        <div className="pointer-events-none absolute inset-x-6 top-8 mx-auto max-w-sm text-center">
          <div className="mb-1 text-sm font-bold text-[#FDE047] drop-shadow">
            {mode === 'rush' && `${fill(s.fight, hud.fight + 1)} · `}
            {BOSS_NAMES[hud.bossSpecies][lang]}
          </div>
          <div className="flex justify-center gap-1.5">
            {Array.from({ length: hud.bossMax }, (_, i) => (
              <span key={i} className={i < hud.bossHp ? 'text-xl' : 'text-xl opacity-25 grayscale'}>
                ❤️
              </span>
            ))}
          </div>
          {hud.bossHint && <div className="mt-2 rounded-xl bg-black/55 px-3 py-1.5 text-base font-bold">{s.bossHint}</div>}
        </div>
      )}

      {hud.phase === 'paused' && (
        <Overlay>
          <h2 className="font-['Lilita_One'] text-5xl">{s.paused}</h2>
          <div className="mb-2 text-lg text-[#C4AD8B]">{mode === 'rush' ? fill(s.fight, hud.fight + 1) : hud.name[lang]}</div>
          <button className="btn" autoFocus onClick={() => engine.current?.togglePause()}>
            {s.resume}
          </button>
          <button className="btn btn2" onClick={() => engine.current?.restart()}>
            {mode === 'rush' ? s.rushAgain : s.restart}
          </button>
          <button className="btn btn2" onClick={() => engine.current?.toMenu()}>
            {s.menu}
          </button>
          <a href="/" className="mt-4 text-sm underline">
            {s.back}
          </a>
        </Overlay>
      )}

      {touch && hud.phase === 'playing' && <TouchControls engine={engine} />}

      {hud.phase === 'ready' && (
        <Overlay>
          <h1 className="font-['Lilita_One'] text-5xl">{s.title}</h1>
          <div className="mt-1 flex max-w-xl flex-wrap justify-center gap-1.5">
            {WORLD_ORDER.map((wd) => (
              <button
                key={wd}
                type="button"
                onClick={() => engine.current?.loadLevel(LEVELS.findIndex((l) => l.world === wd))}
                className={`rounded-full border-2 px-3 py-1 text-sm font-bold ${
                  wd === world ? 'border-[#FDE047] bg-[#FDE047]/20' : 'border-[#8A5A33]/70 bg-black/30'
                }`}
              >
                {WORLD_NAMES[wd][lang]}
              </button>
            ))}
          </div>
          <div className="my-2 flex flex-wrap justify-center gap-2">
            {worldLevels.map((l) => {
              const index = LEVELS.indexOf(l);
              const open = isLevelUnlocked(l.number, LEVELS[index - 1]?.id, records);
              const rec = records[l.id];
              const active = index === hud.levelIndex;
              return (
                <button
                  key={l.id}
                  type="button"
                  disabled={!open}
                  title={open ? undefined : s.locked}
                  onClick={() => engine.current?.loadLevel(index)}
                  className={`min-w-20 rounded-2xl border-2 px-3 py-2 text-center disabled:opacity-40 ${
                    active ? 'border-[#FDE047] bg-[#FDE047]/15' : 'border-[#8A5A33]/70 bg-black/30'
                  }`}
                >
                  <div className="text-xl font-extrabold">{open ? l.number + 1 : '🔒'}</div>
                  <div className="text-sm leading-none text-[#FDE047]">
                    {[1, 2, 3].map((n) => (
                      <span key={n} className={n <= levelStars(rec, levelTotals(l.id)) ? '' : 'opacity-25'}>
                        ★
                      </span>
                    ))}
                  </div>
                  <div className="text-xs text-[#C4AD8B]">{rec ? `${rec.time.toFixed(1)} s` : '–'}</div>
                </button>
              );
            })}
          </div>
          <div className="text-lg text-[#C4AD8B]">{LEVELS[hud.levelIndex].name[lang]}</div>
          <button className="btn" onClick={() => engine.current?.begin()}>
            {s.start}
          </button>
          <div className="mt-2 flex gap-2">
            <button className="btn btn2" onClick={() => setPanel('wardrobe')}>
              👕 {s.wardrobe}
            </button>
            <button className="btn btn2" onClick={() => setPanel('shop')}>
              🍌 {closet.balance} · {s.shop}
            </button>
          </div>
          <p className="text-xs text-[#C4AD8B]">{s.starsHelp}</p>
          <p className="mt-1 max-w-md text-sm text-[#C4AD8B]">{touch ? s.touchControls : s.controls}</p>
          <a href="/" className="mt-4 text-sm underline">
            {s.back}
          </a>
        </Overlay>
      )}

      {hud.phase === 'dead' && (
        <Overlay>
          <h2 className="font-['Lilita_One'] text-4xl">{s.dead}</h2>
          <p className="max-w-sm text-[#E9D9B8]">{mode === 'rush' ? fill(s.deadRush, hud.fight) : hud.bossMax > 0 ? s.deadBoss : s.deadInfo}</p>
          <button className="btn" onClick={() => engine.current?.retry()}>
            {s.retry}
          </button>
          <button className="btn btn2" onClick={() => engine.current?.toMenu()}>
            {s.menu}
          </button>
        </Overlay>
      )}

      {hud.phase === 'won' && (
        <Overlay>
          <h2 className="font-['Lilita_One'] text-4xl">{mode === 'rush' ? s.rushWon : mode === 'daily' ? s.dailyWon : s.won}</h2>
          {mode === 'level' && <Stars n={levelStars({ time: hud.time, bananas: hud.bananas, crates: hud.crates }, levelTotals(LEVELS[hud.levelIndex].id))} />}
          {hud.newBest && <div className="font-bold text-[#FDE047]">{s.newBest}</div>}
          <div className="my-2 space-y-1 text-lg">
            {mode !== 'rush' && (
              <>
                <div>
                  🍌 {s.bananas}: {hud.bananas}/{hud.totalBananas}
                </div>
                <div>
                  📦 {s.crates}: {hud.crates}/{hud.totalCrates}
                </div>
              </>
            )}
            <div>
              ⏱ {s.time}: {timeText}
            </div>
          </div>
          <SubmitTime board={board} timeMs={hud.wonMs} />
          {nextIndex !== null && (
            <button
              className="btn"
              onClick={() => {
                engine.current?.loadLevel(nextIndex);
                engine.current?.begin();
              }}
            >
              {s.next}
            </button>
          )}
          <button className="btn btn2" onClick={() => engine.current?.restart()}>
            {s.again}
          </button>
          <button className="btn btn2" onClick={() => engine.current?.toMenu()}>
            {s.menu}
          </button>
          <a href="/" className="mt-4 text-sm underline">
            {s.back}
          </a>
        </Overlay>
      )}

      {panel === 'wardrobe' && (
        <WardrobePanel
          stars={closet.stars}
          worlds={closet.worlds}
          rushWon={closet.rushWon}
          current={closet.outfit}
          owned={closet.owned}
          onOpenShop={() => setPanel('shop')}
          onWear={closet.wear}
          onClose={() => setPanel(null)}
        />
      )}
      {panel === 'shop' && (
        <ShopPanel
          balance={closet.balance}
          earned={closet.earned}
          maxBananas={closet.maxBananas}
          owned={closet.owned}
          current={closet.outfit}
          onBuy={(id) => {
            if (closet.buy(id)) soundFX.playTreasure();
          }}
          onWear={closet.wear}
          onClose={() => setPanel(null)}
        />
      )}

      <style>{`
        .btn { background:#FDE047; color:#3b2a10; font-weight:800; padding:.7rem 2rem; border-radius:999px;
               font-size:1.15rem; box-shadow:0 4px 0 #b88f10; }
        .btn2 { background:#4A2F1F; color:#FFF6D8; font-size:1rem; padding:.55rem 1.6rem; box-shadow:0 4px 0 #24170F; }
        .btn:focus-visible { outline:3px solid #FFF6D8; outline-offset:3px; }
        .btn:active { transform: translateY(2px); box-shadow:0 2px 0 #b88f10; }
      `}</style>
    </div>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <div className="text-4xl leading-none text-[#FDE047]" aria-label={`${n}/3`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= n ? '' : 'opacity-25'}>
          ★
        </span>
      ))}
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex overflow-y-auto bg-black/55 p-6 text-center backdrop-blur-[2px]">
      <div className="m-auto flex flex-col items-center gap-2">{children}</div>
    </div>
  );
}

/** Thumb stick on the left half, jump, punch and spin buttons on the right. */
function TouchControls({ engine }: { engine: React.RefObject<Engine3D | null> }) {
  const [knob, setKnob] = useState<{ ox: number; oy: number; x: number; y: number } | null>(null);
  const RADIUS = 56;
  const dragX = useRef<number | null>(null);

  const move = (e: React.PointerEvent) => {
    setKnob((k) => {
      if (!k) return k;
      let dx = e.clientX - k.ox;
      let dy = e.clientY - k.oy;
      const len = Math.hypot(dx, dy);
      if (len > RADIUS) {
        dx = (dx / len) * RADIUS;
        dy = (dy / len) * RADIUS;
      }
      engine.current?.setStick(dx / RADIUS, -dy / RADIUS);
      return { ...k, x: k.ox + dx, y: k.oy + dy };
    });
  };
  const end = () => {
    setKnob(null);
    engine.current?.setStick(0, 0);
  };

  return (
    <>
      <div
        className="absolute inset-y-0 left-0 z-[5] w-1/2 touch-none"
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          setKnob({ ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY });
        }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      />
      {/* Dragging on the right turns the camera in a boss fight */}
      <div
        className="absolute inset-y-0 right-0 z-[4] w-1/2 touch-none"
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          dragX.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (dragX.current === null) return;
          engine.current?.turnCamera((dragX.current - e.clientX) * 0.009);
          dragX.current = e.clientX;
        }}
        onPointerUp={() => (dragX.current = null)}
        onPointerCancel={() => (dragX.current = null)}
      />
      {knob && (
        <>
          <div
            className="pointer-events-none absolute z-[6] h-28 w-28 rounded-full border-2 border-white/40 bg-white/10"
            style={{ left: knob.ox - 56, top: knob.oy - 56 }}
          />
          <div
            className="pointer-events-none absolute z-[6] h-14 w-14 rounded-full bg-white/50"
            style={{ left: knob.x - 28, top: knob.y - 28 }}
          />
        </>
      )}
      <button
        className="absolute bottom-8 right-6 z-[6] h-20 w-20 touch-none select-none rounded-full bg-[#FDE047]/80 text-3xl font-black text-[#3b2a10]"
        onPointerDown={() => engine.current?.pressJump()}
        onPointerUp={() => engine.current?.releaseJump()}
        onPointerCancel={() => engine.current?.releaseJump()}
      >
        A
      </button>
      <button
        className="absolute bottom-32 right-20 z-[6] h-16 w-16 touch-none select-none rounded-full bg-[#F97316]/80 text-2xl font-black text-white"
        onPointerDown={() => engine.current?.pressSpin()}
      >
        B
      </button>
      <button
        aria-label={getLang() === 'fi' ? 'Lyönti' : 'Punch'}
        className="absolute bottom-6 right-[7.75rem] z-[6] h-16 w-16 touch-none select-none rounded-full bg-[#3B82F6]/80 text-3xl"
        onPointerDown={() => engine.current?.pressPunch()}
      >
        👊
      </button>
    </>
  );
}
