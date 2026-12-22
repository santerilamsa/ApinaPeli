import { useState } from 'react';
import { Award, CalendarDays, Lock, Play, Settings, ShoppingBag, Star, Swords, Timer, Trophy, UserRound, Volume2, VolumeX } from 'lucide-react';
import { isBossRushUnlocked, RUSH_FIGHTS, rushWorldsReady } from '../game/bossRush';
import { getDaily, msUntilNextDaily } from '../game/daily';
import type { PlayMode } from '../App';
import type { AccountState } from '../lib/account';
import { formatTrialTime, TrialBests } from '../game/timeTrials';
import { CATEGORIES, categoryOf, STAGES } from '../game/levels';
import {
  categoryStars,
  getStageRecord,
  isStageUnlocked,
  nextStageInCategory,
  MAX_STARS,
  Progress,
  totalStars,
} from '../game/progress';
import { categoryName, stageSubtitle, t, TKey, useLang } from '../i18n';
import { PWAInstallButton } from './PWAInstallButton';
import { MonkeyPreview } from './MonkeyPreview';
import type { OutfitId } from '../game/outfits';
import { WorldMap } from './WorldMap';
import play3dImage from '../assets/images/play_3d.jpg';

interface TitleScreenProps {
  bestScore: number;
  progress: Progress;
  selectedStage: number;
  onSelectStage: (idx: number) => void;
  onStart: (stageIdx: number) => void;
  mode: PlayMode;
  onModeChange: (mode: PlayMode) => void;
  trialBests: TrialBests;
  onStartTrial: (stageIdx: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  /** Present only when the online leaderboard is configured. */
  onOpenLeaderboard?: () => void;
  /** Present only when accounts are configured. */
  account?: AccountState;
  onOpenAccount?: () => void;
  onOpenSettings: () => void;
  onStartDaily: () => void;
  onOpenAchievements: () => void;
  achievementCount: number;
  onOpenWardrobe: () => void;
  onOpenShop: () => void;
  /** Bananas to spend in the shop. */
  bananas: number;
  outfit: OutfitId;
  /** Today's daily best on this device, or null if not cleared today. */
  dailyBest: number | null;
  onStartRush: () => void;
  /** Fastest boss rush win on this device in ms (0 = none). */
  rushBestMs: number;
}

const dockButton =
  'flex min-h-[60px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-bold text-[#FFF6D8] hover:bg-[#4A2F1F] sm:text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]';

const roundButton =
  'flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#8A5A33] bg-[#2E1D14]/90 text-[#FFF6D8] hover:bg-[#4A2F1F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]';

export function TitleScreen({
  bestScore,
  progress,
  selectedStage,
  onSelectStage,
  onStart,
  mode,
  onModeChange,
  trialBests,
  onStartTrial,
  muted,
  onToggleMute,
  onOpenLeaderboard,
  account,
  onOpenAccount,
  onOpenSettings,
  onStartDaily,
  dailyBest,
  onOpenAchievements,
  achievementCount,
  onOpenWardrobe,
  onOpenShop,
  bananas,
  outfit,
  onStartRush,
  rushBestMs,
}: TitleScreenProps) {
  useLang();
  const [imgFailed, setImgFailed] = useState(false);
  const selectedRecord = getStageRecord(progress, selectedStage);
  const selectedUnlocked = isStageUnlocked(progress, selectedStage);
  const starsEarned = totalStars(progress);

  // Time trial: a stage is open once it has been cleared in adventure mode.
  const trial = mode === 'trial';
  const playable = (idx: number) =>
    trial ? getStageRecord(progress, idx).cleared : isStageUnlocked(progress, idx);
  const clearedStages = STAGES.map((_, i) => i).filter((i) => getStageRecord(progress, i).cleared);
  const selectedPlayable = playable(selectedStage);
  const selectedTrialBest = trialBests[selectedStage];

  const category = categoryOf(selectedStage);
  const clearedIn = (stages: number[]) => stages.filter((i) => getStageRecord(progress, i).cleared);

  const switchMode = (next: PlayMode) => {
    if (next === mode) return;
    if (next === 'trial' && !getStageRecord(progress, selectedStage).cleared && clearedStages.length) {
      // Prefer a cleared stage in the same category, else the latest cleared anywhere.
      const here = clearedIn(category.stages);
      onSelectStage(here.length ? here[here.length - 1] : clearedStages[clearedStages.length - 1]);
    }
    onModeChange(next);
  };

  const selectCategory = (stages: number[], id: (typeof CATEGORIES)[number]['id']) => {
    if (trial) {
      const cleared = clearedIn(stages);
      if (cleared.length) onSelectStage(cleared[cleared.length - 1]);
    } else {
      onSelectStage(nextStageInCategory(progress, id));
    }
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#24170F] text-[#FFF6D8]">
      {/* Illustrated Key Art Backdrop with CSS Fallback */}
      {!imgFailed ? (
        <img
          src="/src/assets/images/canopy_dash_title_art_1794831073003.jpg"
          alt="Monkey leaping through sunlit jungle canopy toward a golden banana"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 74% 38%, rgba(250, 204, 21, 0.28), transparent 46%), linear-gradient(135deg, #24170F 0%, #1B4332 58%, #2D6A4F 100%)',
          }}
        />
      )}

      {/* Measured Scrim over Left Negative Space for Guaranteed 4.5:1 Contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(20, 12, 7, 0.92) 0%, rgba(36, 23, 15, 0.78) 38%, rgba(36, 23, 15, 0.22) 68%, rgba(36, 23, 15, 0.08) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
        style={{
          background: 'linear-gradient(to top, rgba(20, 12, 7, 0.88), transparent)',
        }}
      />

      {/* One column over the calm left side of the art. It scrolls, and the start key stays in view. */}
      <div className="relative z-10 h-full overflow-y-auto overscroll-contain [touch-action:pan-y] px-3.5 pt-18 pb-6 sm:px-10 [@media(max-height:500px)]:pt-16 lg:px-16">
        {/* Top-right install, settings and sound */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          <PWAInstallButton />
          <button type="button" onClick={onOpenSettings} aria-label={t('settings')} title={t('settings')} className={roundButton}>
            <Settings className="h-5 w-5" />
          </button>
          <button type="button" onClick={onToggleMute} aria-label={muted ? t('unmuteAudio') : t('muteAudio')} className={roundButton}>
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
        {/* One column on phones; on wide screens the stage map and start key sit beside the worlds. */}
        <div className="mx-auto flex w-full max-w-md flex-col gap-3 sm:mx-0 [@media(min-width:700px)_and_(orientation:landscape)]:grid [@media(min-width:700px)_and_(orientation:landscape)]:max-w-4xl [@media(min-width:700px)_and_(orientation:landscape)]:grid-cols-2 [@media(min-width:700px)_and_(orientation:landscape)]:items-start [@media(min-width:700px)_and_(orientation:landscape)]:gap-x-5">
          <div className="contents [@media(min-width:700px)_and_(orientation:landscape)]:col-start-1 [@media(min-width:700px)_and_(orientation:landscape)]:row-start-1 [@media(min-width:700px)_and_(orientation:landscape)]:flex [@media(min-width:700px)_and_(orientation:landscape)]:flex-col [@media(min-width:700px)_and_(orientation:landscape)]:gap-3">
          <header>
            <h1
              className="font-display text-6xl leading-none text-[#FFD23F] sm:text-7xl [@media(max-height:500px)]:text-5xl"
              style={{ textShadow: '0 4px 0 #6B3F14, 0 8px 20px rgba(0,0,0,0.45)' }}
            >
              Apinarata
            </h1>
            <p className="mt-3 text-sm leading-relaxed font-semibold text-[#FFF6D8] [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] [@media(max-height:700px)]:hidden">
              {t('tagline')}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold text-[#FFF6D8] [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
              <span className="flex items-center gap-1.5" aria-label={t('starsCollected', { n: starsEarned, max: MAX_STARS })}>
                <Star className="h-4 w-4 fill-[#FFD23F] text-[#FFD23F]" aria-hidden="true" />
                <span className="font-mono-tabular">
                  {starsEarned}/{MAX_STARS}
                </span>
                {t('stars')}
              </span>
              {bestScore > 0 && (
                <span>
                  {t('bestScore')} <span className="font-mono-tabular text-[#FFD23F]">{bestScore.toLocaleString()}</span>
                </span>
              )}
            </div>
          </header>

          {/* The 3D game comes first, the 2D game is below it */}
          <a
            href="/?3d"
            className="group relative block overflow-hidden rounded-2xl border-2 border-[#FFD23F] bg-[#2E1D14] shadow-[0_6px_0_#9a5f12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF6D8]"
          >
            <img src={play3dImage} alt="" className="aspect-[12/5] w-full object-cover transition-transform duration-300 group-hover:scale-105" />
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-[#140C07]/95 to-transparent px-3 pt-10 pb-2.5">
              <span className="min-w-0">
                <span className="font-display block text-2xl leading-tight text-[#FFD23F]">{t('play3dTitle')}</span>
                <span className="block text-xs font-bold text-[#FFF6D8]">{t('play3dInfo')}</span>
              </span>
              <span className="font-display flex shrink-0 items-center gap-1.5 rounded-xl bg-[#FFD23F] px-4 py-2 text-lg text-[#24170F]">
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                {t('play3d')}
              </span>
            </span>
          </a>
          <h2 className="text-sm font-extrabold text-[#FFF6D8] [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">{t('game2d')}</h2>

          {/* Mode switch: Adventure (stars, unlocks) or Time Trial (race the clock and your ghost) */}
          <div className="grid grid-cols-2 gap-1 rounded-2xl border-2 border-[#8A5A33] bg-[#24170F]/90 p-1" role="tablist" aria-label={t('gameMode')}>
            {(
              [
                ['adventure', t('adventure'), Star],
                ['trial', t('timeTrial'), Timer],
              ] as const
            ).map(([m, label, Icon]) => {
              const disabled = m === 'trial' && clearedStages.length === 0;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  disabled={disabled}
                  title={disabled ? t('trialLockedHint') : undefined}
                  onClick={() => switchMode(m)}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-extrabold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 ${
                    mode === m ? 'bg-[#FFF6D8] text-[#24170F]' : 'text-[#E9D9B8] hover:bg-[#4A2F1F]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>

          {/* Worlds, each tile painted with that world's own sky and ground */}
          <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label={t('difficulty')}>
            {CATEGORIES.map((c) => {
              const active = c.id === category.id;
              const disabled = trial && clearedIn(c.stages).length === 0;
              const stars = categoryStars(progress, c.id);
              const theme = STAGES[c.stages[0]].theme;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={disabled}
                  title={disabled ? t('trialLockedCategoryHint', { category: categoryName(c.id) }) : categoryName(c.id)}
                  onClick={() => selectCategory(c.stages, c.id)}
                  className={`flex min-w-0 flex-col overflow-hidden rounded-xl border-2 bg-[#2E1D14]/95 text-left disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F] ${
                    active ? 'border-[#FFD23F] ring-2 ring-[#FFD23F]/50' : 'border-[#8A5A33]/70 hover:border-[#C4AD8B]'
                  }`}
                >
                  <span
                    className="flex h-5 w-full items-center justify-end px-1"
                    style={{ background: `linear-gradient(90deg, ${theme.skyTop}, ${theme.skyBottom} 55%, ${theme.mossTop})` }}
                  >
                    <span className="font-mono-tabular flex items-center gap-0.5 rounded-full bg-[#24170F]/85 px-1.5 text-[10px] leading-4 font-extrabold text-[#FFD23F]">
                      <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                      {stars}/{c.stages.length * 3}
                    </span>
                  </span>
                  <span className="flex w-full flex-col px-1.5 py-1 leading-tight sm:px-2">
                    <span className={`truncate text-xs font-extrabold sm:text-[13px] ${active ? 'text-[#FFD23F]' : 'text-[#FFF6D8]'}`}>
                      {t(`world_${c.id}` as TKey)}
                    </span>
                    <span className="truncate text-[10px] font-bold text-[#C4AD8B]">{categoryName(c.id)}</span>
                  </span>
                </button>
              );
            })}
          </div>

          </div>

          <div className="contents [@media(min-width:700px)_and_(orientation:landscape)]:col-start-2 [@media(min-width:700px)_and_(orientation:landscape)]:row-span-2 [@media(min-width:700px)_and_(orientation:landscape)]:row-start-1 [@media(min-width:700px)_and_(orientation:landscape)]:flex [@media(min-width:700px)_and_(orientation:landscape)]:flex-col [@media(min-width:700px)_and_(orientation:landscape)]:gap-1">
          {/* Stages of the chosen world */}
          <div className="shrink-0 overflow-hidden rounded-2xl border-2 border-[#8A5A33] bg-[#2E1D14]/95">
            <WorldMap
              category={category}
              progress={progress}
              selectedStage={selectedStage}
              trial={trial}
              trialBests={trialBests}
              playable={playable}
              onSelectStage={onSelectStage}
            />

            {STAGES[selectedStage] && (
              <div className="flex flex-col gap-1.5 px-3 py-2.5 text-xs [@media(max-height:500px)]:gap-0.5 [@media(max-height:500px)]:py-1.5 font-semibold text-[#E9D9B8]">
                <h2 className="font-display text-xl leading-tight text-[#FFF6D8]">
                  {category.stages.indexOf(selectedStage) + 1}. {STAGES[selectedStage].name}
                </h2>
                <p>{stageSubtitle(STAGES[selectedStage].id, STAGES[selectedStage].subtitle)}</p>
                {trial && selectedPlayable && (
                  <p>
                    {selectedTrialBest ? (
                      <>
                        {t('bestTime')}{' '}
                        <span className="font-mono-tabular font-extrabold text-[#FFF6D8]">
                          {formatTrialTime(selectedTrialBest.timeMs)}
                        </span>
                        . {t('raceGhost')}
                      </>
                    ) : (
                      t('noTimeYet')
                    )}
                  </p>
                )}
                {!trial && selectedUnlocked && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {(
                      [
                        [selectedRecord.cleared, t('clearStar')],
                        [selectedRecord.allBananas, t('allBananasStar')],
                        [selectedRecord.noHit, t('noHitsStar')],
                      ] as const
                    ).map(([on, label]) => (
                      <span key={label} className={`flex items-center gap-1 ${on ? 'text-[#FFD23F]' : ''}`}>
                        <Star className={`h-3.5 w-3.5 ${on ? 'fill-current' : ''}`} aria-hidden="true" />
                        {label}
                      </span>
                    ))}
                    {selectedRecord.bestScore > 0 && (
                      <span>
                        {t('best')}{' '}
                        <span className="font-mono-tabular font-extrabold text-[#FFF6D8]">
                          {selectedRecord.bestScore.toLocaleString()}
                          {selectedRecord.bestTime !== null && `, ${selectedRecord.bestTime}s`}
                        </span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Start: sticks to the bottom edge whenever the menu is taller than the screen */}
          <div className="sticky bottom-0 z-10 py-2">
            <button
              type="button"
              onClick={() => (trial ? onStartTrial(selectedStage) : onStart(selectedStage))}
              disabled={!selectedPlayable}
              className="btn-play font-display flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl px-6 text-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF6D8]"
            >
              {trial ? <Timer className="h-6 w-6" aria-hidden="true" /> : <Play className="h-6 w-6 fill-current" aria-hidden="true" />}
              {trial ? t('startTimeTrial') : t('startGame')}
            </button>
          </div>

          </div>

          <div className="contents [@media(min-width:700px)_and_(orientation:landscape)]:col-start-1 [@media(min-width:700px)_and_(orientation:landscape)]:row-start-2 [@media(min-width:700px)_and_(orientation:landscape)]:flex [@media(min-width:700px)_and_(orientation:landscape)]:flex-col [@media(min-width:700px)_and_(orientation:landscape)]:gap-3">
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
                <span className="font-mono-tabular absolute -top-1 left-5 rounded-full bg-[#5E3D28] px-1.5 text-[10px] leading-4">
                  {achievementCount}
                </span>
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
                <span className="font-mono-tabular absolute -top-1 left-5 rounded-full bg-[#5E3D28] px-1.5 text-[10px] leading-4 text-[#FEF08A]">
                  {bananas}
                </span>
              </span>
              <span className="max-w-full truncate">{t('shop')}</span>
            </button>
          </nav>

          {/* Daily challenge: a new generated stage every day */}
          <DailyCard onStart={onStartDaily} best={dailyBest} />

          {/* Boss rush: every world's boss in a row */}
          <RushCard progress={progress} onStart={onStartRush} bestMs={rushBestMs} />

          <p className="hidden text-xs font-semibold text-[#E9D9B8] desktop:block">{t('controlsHint')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function DailyCard({ onStart, best }: { onStart: () => void; best: number | null }) {
  const daily = getDaily();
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
        <span className="font-display text-lg leading-tight text-[#FFF6D8]">{t('dailyChallenge')}</span>
        <span className="text-xs font-semibold text-[#BAE6FD]">
          {categoryName(daily.tier)}. {best !== null ? t('dailyClearedToday', { score: best.toLocaleString() }) : t('dailyPitch')}
        </span>
        <span className="text-xs font-semibold text-[#7DD3FC]">{t('dailyNewIn', { h, m })}</span>
      </span>
      <span className="font-display w-full rounded-xl bg-[#7DD3FC] px-3 py-1.5 text-center text-base text-[#0C2436]">{t('dailyStart')}</span>
    </button>
  );
}

function RushCard({ progress, onStart, bestMs }: { progress: Progress; onStart: () => void; bestMs: number }) {
  const open = isBossRushUnlocked(progress);
  return (
    <button
      type="button"
      onClick={onStart}
      disabled={!open}
      className="flex w-full shrink-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border-2 border-[#FB7185]/60 bg-[#3B1420]/95 px-4 py-3 text-left hover:bg-[#4C1A2A] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-[#3B1420]/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FB7185]"
    >
      {open ? (
        <Swords className="h-7 w-7 shrink-0 text-[#FDA4AF]" aria-hidden="true" />
      ) : (
        <Lock className="h-7 w-7 shrink-0 text-[#FDA4AF]" aria-hidden="true" />
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-display text-lg leading-tight text-[#FFF6D8]">{t('rushTitle')}</span>
        <span className="text-xs font-semibold text-[#FECDD3]">
          {open
            ? t('rushPitch', { n: RUSH_FIGHTS })
            : t('rushLocked', { n: rushWorldsReady(progress), total: RUSH_FIGHTS })}
        </span>
        {open && bestMs > 0 && (
          <span className="font-mono-tabular text-xs font-semibold text-[#FDA4AF]">
            {t('rushBest', { time: formatTrialTime(bestMs) })}
          </span>
        )}
      </span>
      {open && (
        <span className="font-display w-full rounded-xl bg-[#FDA4AF] px-3 py-1.5 text-center text-base text-[#3B1420]">{t('rushStart')}</span>
      )}
    </button>
  );
}
