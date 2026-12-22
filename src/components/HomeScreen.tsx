import { useState } from 'react';
import { Award, CalendarDays, Lock, Play, Settings, ShoppingBag, Skull, Star, Swords, Trophy, UserRound, Volume2, VolumeX } from 'lucide-react';
import type { AccountState } from '../lib/account';
import { msUntilNextDaily } from '../game/daily';
import { formatTrialTime } from '../game/timeTrials';
import type { OutfitId } from '../game/outfits';
import { getDaily3d, isRushOpen, loadDailyTime, loadRushBest, RUSH_LEVELS, worldsTried } from '../game3d/challenges';
import { LEVELS, LEVELS_PER_WORLD } from '../game3d/level';
import { isLevelUnlocked, Records } from '../game3d/records';
import { levelStars, levelTotals, MAX_STARS_3D, stars3d } from '../game3d/rewards';
import { ThemeId, WORLD_NAMES, WORLD_ORDER } from '../game3d/themes3d';
import { getLang, t, useLang } from '../i18n';
import { PWAInstallButton } from './PWAInstallButton';
import { MonkeyPreview } from './MonkeyPreview';

const IMAGES = import.meta.glob<string>('../assets/images/worlds/*.jpg', { eager: true, query: '?url', import: 'default' });
const worldImage = (w: ThemeId) => IMAGES[`../assets/images/worlds/${w}.jpg`];

interface HomeScreenProps {
  records: Records;
  /** Index in LEVELS. */
  selected: number;
  onSelect: (index: number) => void;
  onPlay: (index: number) => void;
  onStartDaily: () => void;
  onStartRush: () => void;
  muted: boolean;
  onToggleMute: () => void;
  /** Present only when the online leaderboard is configured. */
  onOpenLeaderboard?: () => void;
  /** Present only when accounts are configured. */
  account?: AccountState;
  onOpenAccount?: () => void;
  onOpenSettings: () => void;
  onOpenAchievements: () => void;
  achievementCount: number;
  onOpenWardrobe: () => void;
  onOpenShop: () => void;
  /** Bananas to spend in the shop. */
  bananas: number;
  outfit: OutfitId;
}

const dockButton =
  'flex min-h-[60px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-bold text-[#FFF6D8] hover:bg-[#4A2F1F] sm:text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]';

const roundButton =
  'flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#8A5A33] bg-[#2E1D14]/90 text-[#FFF6D8] hover:bg-[#4A2F1F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]';

const isOpen = (i: number, records: Records) => isLevelUnlocked(LEVELS[i].number, LEVELS[i - 1]?.id, records);

/** The level to play next in a world: the first one not cleared, or the last one. */
export function nextInWorld(world: ThemeId, records: Records): number {
  const all = LEVELS.flatMap((l, i) => (l.world === world ? [i] : []));
  return all.find((i) => !records[LEVELS[i].id] && isOpen(i, records)) ?? all[all.length - 1];
}

const starsOf = (i: number, records: Records) => levelStars(records[LEVELS[i].id], levelTotals(LEVELS[i].id));

function StarRow({ n, size }: { n: number; size: string }) {
  return (
    <span className="flex items-center gap-px" aria-hidden="true">
      {[1, 2, 3].map((k) => (
        <Star key={k} className={`${size} ${k <= n ? 'fill-[#FFD23F] text-[#FFD23F]' : 'text-[#FFF6D8]/50'}`} />
      ))}
    </span>
  );
}

/** Front page: pick a world and a level, or one of the challenges. */
export function HomeScreen({
  records,
  selected,
  onSelect,
  onPlay,
  onStartDaily,
  onStartRush,
  muted,
  onToggleMute,
  onOpenLeaderboard,
  account,
  onOpenAccount,
  onOpenSettings,
  onOpenAchievements,
  achievementCount,
  onOpenWardrobe,
  onOpenShop,
  bananas,
  outfit,
}: HomeScreenProps) {
  useLang();
  const lang = getLang();
  const [imgFailed, setImgFailed] = useState(false);
  const level = LEVELS[selected];
  const world = level.world;
  const levels = LEVELS.flatMap((l, i) => (l.world === world ? [i] : []));
  const record = records[level.id];
  const totals = levelTotals(level.id);
  const open = isOpen(selected, records);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#24170F] text-[#FFF6D8]">
      {!imgFailed && (
        <img
          src="/src/assets/images/canopy_dash_title_art_1794831073003.jpg"
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      )}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(20, 12, 7, 0.92) 0%, rgba(36, 23, 15, 0.78) 38%, rgba(36, 23, 15, 0.22) 68%, rgba(36, 23, 15, 0.08) 100%)',
        }}
      />

      <div className="relative z-10 h-full overflow-y-auto overscroll-contain [touch-action:pan-y] px-3.5 pt-18 pb-6 sm:px-10 [@media(max-height:500px)]:pt-16 lg:px-16">
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          <PWAInstallButton />
          <button type="button" onClick={onOpenSettings} aria-label={t('settings')} title={t('settings')} className={roundButton}>
            <Settings className="h-5 w-5" />
          </button>
          <button type="button" onClick={onToggleMute} aria-label={muted ? t('unmuteAudio') : t('muteAudio')} className={roundButton}>
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>

        {/* One column on phones; on wide screens the level picture sits beside the worlds */}
        <div className="mx-auto flex w-full max-w-md flex-col gap-3 sm:mx-0 [@media(min-width:700px)_and_(orientation:landscape)]:grid [@media(min-width:700px)_and_(orientation:landscape)]:max-w-5xl [@media(min-width:700px)_and_(orientation:landscape)]:grid-cols-2 [@media(min-width:700px)_and_(orientation:landscape)]:items-start [@media(min-width:700px)_and_(orientation:landscape)]:gap-x-5">
          <div className="flex min-w-0 flex-col gap-3 [@media(min-width:700px)_and_(orientation:landscape)]:col-start-1 [@media(min-width:700px)_and_(orientation:landscape)]:row-start-1">
            <header>
              <h1
                className="font-display text-6xl leading-none text-[#FFD23F] sm:text-7xl [@media(max-height:500px)]:text-5xl"
                style={{ textShadow: '0 4px 0 #6B3F14, 0 8px 20px rgba(0,0,0,0.45)' }}
              >
                Apinarata
              </h1>
              <p className="mt-3 text-sm leading-relaxed font-semibold [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] [@media(max-height:700px)]:hidden">
                {t('tagline')}
              </p>
              <div
                className="mt-2 flex items-center gap-1.5 text-sm font-bold [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]"
                aria-label={t('starsCollected', { n: stars3d(records), max: MAX_STARS_3D })}
              >
                <Star className="h-4 w-4 fill-[#FFD23F] text-[#FFD23F]" aria-hidden="true" />
                <span className="font-mono-tabular">
                  {stars3d(records)}/{MAX_STARS_3D}
                </span>
                {t('stars')}
              </div>
            </header>

            {/* Worlds, each tile with a picture of its own */}
            <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label={t('worlds')}>
              {WORLD_ORDER.map((w) => {
                const active = w === world;
                const stars = LEVELS.reduce((n, l, i) => n + (l.world === w ? starsOf(i, records) : 0), 0);
                return (
                  <button
                    key={w}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onSelect(nextInWorld(w, records))}
                    className={`relative aspect-[16/10] min-w-0 overflow-hidden rounded-xl border-2 bg-[#2E1D14] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F] ${
                      active ? 'border-[#FFD23F] ring-2 ring-[#FFD23F]/50' : 'border-[#8A5A33]/70 hover:border-[#C4AD8B]'
                    }`}
                  >
                    <img src={worldImage(w)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    <span className="font-mono-tabular absolute top-1 right-1 flex items-center gap-0.5 rounded-full bg-[#24170F]/85 px-1.5 text-[10px] leading-4 font-extrabold text-[#FFD23F]">
                      <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                      {stars}/{LEVELS_PER_WORLD * 3}
                    </span>
                    <span
                      className={`absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-[#140C07] to-transparent px-2 pt-4 pb-1 text-xs font-extrabold sm:text-[13px] ${
                        active ? 'text-[#FFD23F]' : 'text-[#FFF6D8]'
                      }`}
                    >
                      {WORLD_NAMES[w][lang]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1 [@media(min-width:700px)_and_(orientation:landscape)]:col-start-2 [@media(min-width:700px)_and_(orientation:landscape)]:row-span-2 [@media(min-width:700px)_and_(orientation:landscape)]:row-start-1">
            <div className="shrink-0 overflow-hidden rounded-2xl border-2 border-[#8A5A33] bg-[#2E1D14]/95">
              <div className="relative">
                <img src={worldImage(world)} alt="" className="block aspect-[9/5] w-full object-cover [@media(max-height:500px)]:aspect-[3/1]" />
                <div
                  className="absolute inset-x-0 bottom-0 flex justify-center gap-2 bg-gradient-to-t from-[#140C07]/95 to-transparent px-2 pt-10 pb-2.5 sm:gap-3"
                  role="group"
                  aria-label={WORLD_NAMES[world][lang]}
                >
                  {levels.map((i) => {
                    const l = LEVELS[i];
                    const can = isOpen(i, records);
                    const active = i === selected;
                    return (
                      <div key={l.id} className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          disabled={!can}
                          aria-pressed={can ? active : undefined}
                          aria-label={can ? l.name[lang] : t('levelLocked', { name: l.name[lang] })}
                          title={can ? l.name[lang] : t('levelLocked', { name: l.name[lang] })}
                          onClick={() => onSelect(i)}
                          className={`flex h-12 w-12 items-center justify-center rounded-full border-2 text-lg font-extrabold shadow-lg transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F] disabled:cursor-not-allowed ${
                            !can
                              ? 'border-[#FFF6D8]/30 bg-[#24170F]/85 text-[#E9D9B8]/60'
                              : active
                                ? 'scale-110 border-white bg-[#FFD23F] text-[#24170F]'
                                : records[l.id]
                                  ? 'border-[#FFD23F] bg-[#14532D] hover:scale-105'
                                  : 'border-[#FFF6D8] bg-[#4A2F1F] hover:scale-105'
                          }`}
                        >
                          {!can ? (
                            <Lock className="h-4 w-4" aria-hidden="true" />
                          ) : l.number === LEVELS_PER_WORLD - 1 ? (
                            <Skull className="h-5 w-5" aria-hidden="true" />
                          ) : (
                            l.number + 1
                          )}
                        </button>
                        <StarRow n={starsOf(i, records)} size="h-3 w-3" />
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-col gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#E9D9B8] [@media(max-height:500px)]:py-1.5">
                <h2 className="font-display text-xl leading-tight text-[#FFF6D8]">{level.name[lang]}</h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {(
                    [
                      [!!record, t('starGoal')],
                      [!!record && record.crates >= totals.crates, t('starCrates', { n: record?.crates ?? 0, max: totals.crates })],
                      [starsOf(selected, records) - (record && record.crates >= totals.crates ? 1 : 0) > 1, t('starBananas')],
                    ] as const
                  ).map(([on, label]) => (
                    <span key={label} className={`flex items-center gap-1 ${on ? 'text-[#FFD23F]' : ''}`}>
                      <Star className={`h-3.5 w-3.5 ${on ? 'fill-current' : ''}`} aria-hidden="true" />
                      {label}
                    </span>
                  ))}
                  {record && (
                    <span>
                      {t('bestTime')} <span className="font-mono-tabular font-extrabold text-[#FFF6D8]">{record.time.toFixed(1)} s</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Start: sticks to the bottom edge whenever the page is taller than the screen */}
            <div className="sticky bottom-0 z-10 py-2">
              <button
                type="button"
                onClick={() => onPlay(selected)}
                disabled={!open}
                className="btn-play font-display flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl px-6 text-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF6D8]"
              >
                <Play className="h-6 w-6 fill-current" aria-hidden="true" />
                {t('startGame')}
              </button>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-3 [@media(min-width:700px)_and_(orientation:landscape)]:col-start-1 [@media(min-width:700px)_and_(orientation:landscape)]:row-start-2">
            <nav className="flex gap-1 rounded-2xl border-2 border-[#8A5A33]/70 bg-[#2E1D14]/95 p-1">
              {onOpenLeaderboard && (
                <button type="button" onClick={onOpenLeaderboard} className={dockButton}>
                  <Trophy className="h-6 w-6 text-[#FFD23F]" aria-hidden="true" />
                  <span className="max-w-full truncate">{t('leaderboard')}</span>
                </button>
              )}
              {onOpenAccount && account && (
                <button type="button" onClick={onOpenAccount} className={dockButton}>
                  <UserRound className={`h-6 w-6 ${account.kind === 'member' ? 'text-[#6EE7B7]' : 'text-[#FFD23F]'}`} aria-hidden="true" />
                  <span className="max-w-full truncate">{account.kind === 'member' ? t('account') : t('signIn')}</span>
                </button>
              )}
              <button type="button" onClick={onOpenAchievements} className={dockButton}>
                <span className="relative">
                  <Award className="h-6 w-6 text-[#FFD23F]" aria-hidden="true" />
                  <span className="font-mono-tabular absolute -top-1 left-5 rounded-full bg-[#5E3D28] px-1.5 text-[10px] leading-4">{achievementCount}</span>
                </span>
                <span className="max-w-full truncate">{t('achievements')}</span>
              </button>
              <button type="button" onClick={onOpenWardrobe} className={dockButton}>
                <span className="flex h-6 items-center">
                  <MonkeyPreview outfit={outfit} size={30} />
                </span>
                <span className="max-w-full truncate">{t('wardrobe')}</span>
              </button>
              <button type="button" onClick={onOpenShop} className={dockButton} aria-label={`${t('shopTitle')}, ${t('shopBalanceLabel', { n: bananas })}`}>
                <span className="relative">
                  <ShoppingBag className="h-6 w-6 text-[#FFD23F]" aria-hidden="true" />
                  <span className="font-mono-tabular absolute -top-1 left-5 rounded-full bg-[#5E3D28] px-1.5 text-[10px] leading-4 text-[#FEF08A]">{bananas}</span>
                </span>
                <span className="max-w-full truncate">{t('shop')}</span>
              </button>
            </nav>

            <DailyCard onStart={onStartDaily} />
            <RushCard records={records} onStart={onStartRush} />
            <p className="hidden text-xs font-semibold text-[#E9D9B8] desktop:block">{t('controlsHint')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function DailyCard({ onStart }: { onStart: () => void }) {
  const daily = getDaily3d();
  const best = loadDailyTime(daily.key);
  const left = msUntilNextDaily();
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  return (
    <button
      type="button"
      onClick={onStart}
      className="flex w-full shrink-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border-2 border-[#38BDF8]/60 bg-[#12304A]/95 px-4 py-3 text-left hover:bg-[#184064] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
    >
      <CalendarDays className="h-7 w-7 shrink-0 text-[#7DD3FC]" aria-hidden="true" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-display text-lg leading-tight">{t('dailyChallenge')}</span>
        <span className="text-xs font-semibold text-[#BAE6FD]">
          {WORLD_NAMES[daily.world][getLang()]}. {best !== null ? t('dailyClearedToday', { score: `${best.toFixed(1)} s` }) : t('dailyPitch')}
        </span>
        <span className="text-xs font-semibold text-[#7DD3FC]">{t('dailyNewIn', { h, m })}</span>
      </span>
      <span className="font-display w-full rounded-xl bg-[#7DD3FC] px-3 py-1.5 text-center text-base text-[#0C2436]">{t('dailyStart')}</span>
    </button>
  );
}

function RushCard({ records, onStart }: { records: Records; onStart: () => void }) {
  const open = isRushOpen(records);
  const best = loadRushBest();
  const Icon = open ? Swords : Lock;
  return (
    <button
      type="button"
      onClick={onStart}
      disabled={!open}
      className="flex w-full shrink-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border-2 border-[#FB7185]/60 bg-[#3B1420]/95 px-4 py-3 text-left hover:bg-[#4C1A2A] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-[#3B1420]/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FB7185]"
    >
      <Icon className="h-7 w-7 shrink-0 text-[#FDA4AF]" aria-hidden="true" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-display text-lg leading-tight">{t('rushTitle')}</span>
        <span className="text-xs font-semibold text-[#FECDD3]">
          {open ? t('rushPitch', { n: RUSH_LEVELS.length }) : t('rushLocked', { n: worldsTried(records), total: RUSH_LEVELS.length })}
        </span>
        {open && best > 0 && (
          <span className="font-mono-tabular text-xs font-semibold text-[#FDA4AF]">{t('rushBest', { time: formatTrialTime(best) })}</span>
        )}
      </span>
      {open && <span className="font-display w-full rounded-xl bg-[#FDA4AF] px-3 py-1.5 text-center text-base text-[#3B1420]">{t('rushStart')}</span>}
    </button>
  );
}
