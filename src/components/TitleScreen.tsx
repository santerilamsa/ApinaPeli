import { useState } from 'react';
import { Award, CalendarDays, Lock, Settings, Star, Timer, Trophy, UserRound, Volume2, VolumeX } from 'lucide-react';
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
import { categoryName, stageSubtitle, t, useLang } from '../i18n';
import { PWAInstallButton } from './PWAInstallButton';
import { MonkeyPreview } from './MonkeyPreview';
import type { OutfitId } from '../game/outfits';
import { StarRow } from './StarRow';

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
  outfit: OutfitId;
  /** Today's daily best on this device, or null if not cleared today. */
  dailyBest: number | null;
}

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
  outfit,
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
    <div className="relative h-dvh w-full overflow-hidden bg-[#0B1D13] text-[#F7F9F2]">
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
              'radial-gradient(circle at 74% 38%, rgba(250, 204, 21, 0.28), transparent 46%), linear-gradient(135deg, #0B1D13 0%, #1B4332 58%, #2D6A4F 100%)',
          }}
        />
      )}

      {/* Measured Scrim over Left Negative Space for Guaranteed 4.5:1 Contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(8, 22, 14, 0.92) 0%, rgba(11, 29, 19, 0.78) 38%, rgba(11, 29, 19, 0.22) 68%, rgba(11, 29, 19, 0.08) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
        style={{
          background: 'linear-gradient(to top, rgba(8, 22, 14, 0.88), transparent)',
        }}
      />

      {/* Top-Right Install & Sound Controls */}
      <div className="absolute top-5 right-6 z-20 flex items-center gap-3">
        <PWAInstallButton />
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={t('settings')}
          title={t('settings')}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F7F9F2]/20 bg-[#0B1D13]/80 text-[#F7F9F2] transition-colors duration-150 hover:bg-[#193B27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
        >
          <Settings className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? t('unmuteAudio') : t('muteAudio')}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F7F9F2]/20 bg-[#0B1D13]/80 text-[#F7F9F2] transition-colors duration-150 hover:bg-[#193B27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Left-Aligned Hero Lockup Over Calm Negative Space */}
      {/* Scrolls vertically when the menu is taller than the screen (phone in landscape). */}
      <div className="relative z-10 flex h-full flex-col justify-between overflow-y-auto overscroll-contain [touch-action:pan-y] px-6 py-8 sm:px-12 sm:py-12 lg:px-16">
        <div className="my-auto max-w-lg">
          {/* Bespoke Inline SVG Title Lockup */}
          <div className="mb-4">
            <svg
              viewBox="0 0 420 104"
              className="w-full max-w-[390px] h-auto overflow-visible"
              role="img"
              aria-label="Apinarata"
            >
              {/* Stylized Monkey Tail & Golden Banana Leaf Crest */}
              <path
                d="M16 32 C 8 10, 42 4, 46 22 C 49 36, 28 38, 32 24"
                fill="none"
                stroke="#FACC15"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M54 26 C 68 10, 92 12, 102 22 C 86 30, 68 32, 54 26 Z"
                fill="#4ADE80"
              />
              {/* One word on one line: "Apina" white, "rata" yellow */}
              <text
                x="12"
                y="88"
                fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
                fontWeight="800"
                fontSize="58"
                letterSpacing="-1.5"
              >
                <tspan fill="#F7F9F2">Apina</tspan>
                <tspan fill="#FACC15">rata</tspan>
              </text>
            </svg>
          </div>

          <p className="mb-5 max-w-md text-base leading-relaxed text-[#D8E6D9]">
            {t('tagline')}
          </p>

          {/* Mode switch: Adventure (stars, unlocks) or Time Trial (race the clock and your ghost) */}
          <div
            className="mb-3 inline-grid grid-cols-2 gap-1 rounded-xl border border-[#F7F9F2]/15 bg-[#0B1D13]/75 p-1"
            role="tablist"
            aria-label={t('gameMode')}
          >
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
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 ${
                    mode === m ? 'bg-[#F7F9F2] text-[#0B1D13]' : 'text-[#D8E6D9] hover:bg-[#193B27]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>

          {/* Difficulty categories: each has its own chain of 5 stages */}
          <div className="mb-2 flex flex-wrap gap-2" role="tablist" aria-label={t('difficulty')}>
            {CATEGORIES.map((c) => {
              const active = c.id === category.id;
              const disabled = trial && clearedIn(c.stages).length === 0;
              const stars = categoryStars(progress, c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={disabled}
                  title={disabled ? t('trialLockedCategoryHint', { category: categoryName(c.id) }) : undefined}
                  onClick={() => selectCategory(c.stages, c.id)}
                  className={`flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-sm font-bold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 ${
                    active
                      ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                      : 'border-[#F7F9F2]/15 bg-[#0B1D13]/75 text-[#D8E6D9] hover:bg-[#193B27]'
                  }`}
                >
                  {categoryName(c.id)}
                  <span className="flex items-center gap-0.5 font-mono-tabular text-xs font-semibold opacity-80">
                    <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                    {stars}/{c.stages.length * 3}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Stages of the chosen category */}
          <div className="mb-5">
            <div
              className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#F7F9F2]/15 bg-[#0B1D13]/75 p-1"
              role="group"
              aria-label={t('categoryStages', { category: categoryName(category.id) })}
            >
              {category.stages.map((idx, pos) => {
                const st = STAGES[idx];
                const active = selectedStage === idx;
                const unlocked = playable(idx);
                const rec = getStageRecord(progress, idx);
                const best = trialBests[idx];
                if (!unlocked) {
                  return (
                    <button
                      key={st.id}
                      type="button"
                      disabled
                      aria-label={
                        trial
                          ? t('stageLockedTrial', { n: pos + 1, name: st.name })
                          : t('stageLocked', {
                              n: pos + 1,
                              name: st.name,
                              prev: STAGES[category.stages[pos - 1]]?.name ?? t('previousStage'),
                            })
                      }
                      className="flex min-h-[44px] cursor-not-allowed flex-col items-start justify-center rounded-lg px-3 py-1 text-sm font-semibold whitespace-nowrap shrink-0 text-[#D8E6D9]/45"
                    >
                      <span className="flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        {pos + 1}. {st.name}
                      </span>
                    </button>
                  );
                }
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectStage(idx)}
                    aria-pressed={active}
                    className={`flex min-h-[44px] flex-col items-start justify-center rounded-lg px-3 py-1 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] ${
                      active
                        ? 'bg-[#FACC15] text-[#0B1D13]'
                        : 'text-[#D8E6D9] hover:bg-[#193B27] hover:text-[#F7F9F2]'
                    }`}
                  >
                    <span>
                      {pos + 1}. {st.name}
                    </span>
                    {trial ? (
                      <span
                        className={`font-mono-tabular text-xs ${active ? 'text-[#0B1D13]' : 'text-[#9CB8A3]'}`}
                      >
                        {best ? formatTrialTime(best.timeMs) : '–:––.––'}
                      </span>
                    ) : (
                      <StarRow
                        earned={[rec.cleared, rec.allBananas, rec.noHit]}
                        tone={active ? 'onYellow' : 'onDark'}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {STAGES[selectedStage] && (
              <div className="mt-2.5 flex flex-col gap-1.5 text-xs font-medium text-[#C7DACB]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#FACC15]">
                    {categoryName(category.id)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{stageSubtitle(STAGES[selectedStage].id, STAGES[selectedStage].subtitle)}</span>
                </div>
                {trial && selectedPlayable && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {selectedTrialBest ? (
                      <span>
                        {t('bestTime')}{' '}
                        <span className="font-mono-tabular font-bold text-[#F7F9F2]">
                          {formatTrialTime(selectedTrialBest.timeMs)}
                        </span>
                        {` · ${t('raceGhost')}`}
                      </span>
                    ) : (
                      <span>{t('noTimeYet')}</span>
                    )}
                  </div>
                )}
                {!trial && selectedUnlocked && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className={selectedRecord.cleared ? 'text-[#FACC15]' : ''}>
                      {selectedRecord.cleared ? '★' : '☆'} {t('clearStar')}
                    </span>
                    <span className={selectedRecord.allBananas ? 'text-[#FACC15]' : ''}>
                      {selectedRecord.allBananas ? '★' : '☆'} {t('allBananasStar')}
                    </span>
                    <span className={selectedRecord.noHit ? 'text-[#FACC15]' : ''}>
                      {selectedRecord.noHit ? '★' : '☆'} {t('noHitsStar')}
                    </span>
                    {selectedRecord.bestScore > 0 && (
                      <span>
                        {t('best')}{' '}
                        <span className="font-mono-tabular font-bold text-[#F7F9F2]">
                          {selectedRecord.bestScore.toLocaleString()}
                        </span>
                        {selectedRecord.bestTime !== null && (
                          <>
                            {' · '}
                            <span className="font-mono-tabular font-bold text-[#F7F9F2]">
                              {selectedRecord.bestTime}s
                            </span>
                          </>
                        )}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Primary Start CTA */}
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => (trial ? onStartTrial(selectedStage) : onStart(selectedStage))}
              disabled={!selectedPlayable}
              className="flex min-h-[48px] items-center gap-2 rounded-xl bg-[#FACC15] px-8 py-3 font-display text-lg font-bold text-[#0B1D13] shadow-lg transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#FDE047] active:translate-y-0 disabled:opacity-50 disabled:hover:translate-y-0 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F9F2]"
            >
              {trial && <Timer className="h-5 w-5" aria-hidden="true" />}
              {trial ? t('startTimeTrial') : t('startGame')}
            </button>

            {onOpenLeaderboard && (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="flex min-h-[48px] items-center gap-2 rounded-xl border border-[#F7F9F2]/25 bg-[#0B1D13]/75 px-4 text-sm font-semibold text-[#F7F9F2] hover:bg-[#193B27] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
              >
                <Trophy className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
                {t('leaderboard')}
              </button>
            )}

            {onOpenAccount && account && (
              <button
                type="button"
                onClick={onOpenAccount}
                className="flex min-h-[48px] items-center gap-2 rounded-xl border border-[#F7F9F2]/25 bg-[#0B1D13]/75 px-4 text-sm font-semibold text-[#F7F9F2] hover:bg-[#193B27] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
              >
                <UserRound
                  className={`h-4 w-4 ${account.kind === 'member' ? 'text-[#6EE7B7]' : 'text-[#FACC15]'}`}
                  aria-hidden="true"
                />
                {account.kind === 'member' ? t('account') : t('signIn')}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenAchievements}
              className="flex min-h-[48px] items-center gap-2 rounded-xl border border-[#F7F9F2]/25 bg-[#0B1D13]/75 px-4 text-sm font-semibold text-[#F7F9F2] hover:bg-[#193B27] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
            >
              <Award className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
              {t('achievements')}
              <span className="font-mono-tabular text-xs text-[#9CB8A3]">{achievementCount}</span>
            </button>

            <button
              type="button"
              onClick={onOpenWardrobe}
              className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#F7F9F2]/25 bg-[#0B1D13]/75 pl-2 pr-4 text-sm font-semibold text-[#F7F9F2] hover:bg-[#193B27] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
            >
              <MonkeyPreview outfit={outfit} size={34} />
              {t('wardrobe')}
            </button>

            <div className="flex flex-col gap-1 text-sm font-medium text-[#D8E6D9]">
              <div className="flex items-center gap-2" aria-label={t('starsCollected', { n: starsEarned, max: MAX_STARS })}>
                <Star className="h-4 w-4 fill-[#FACC15] text-[#FACC15]" aria-hidden="true" />
                <span className="font-mono-tabular font-bold text-[#FACC15]">
                  {starsEarned}/{MAX_STARS}
                </span>
                <span>{t('stars')}</span>
              </div>
              {bestScore > 0 && (
                <div className="flex items-center gap-2.5">
                  <span>{t('bestScore')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular font-bold text-[#FACC15]">
                    {bestScore.toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Daily challenge: a new generated stage every day */}
          <DailyCard onStart={onStartDaily} best={dailyBest} />
        </div>

        {/* Single Flat Control-Hint Line */}
        <p className="text-sm font-medium tracking-wide text-[#B7CEBC]">
          {t('controlsHint')}
        </p>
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
      className="mt-4 flex w-full max-w-md items-center gap-3 rounded-xl border border-[#38BDF8]/40 bg-[#0B1D13]/80 px-4 py-3 text-left hover:bg-[#12304A]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
    >
      <CalendarDays className="h-6 w-6 shrink-0 text-[#38BDF8]" aria-hidden="true" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-display text-base font-bold text-[#F7F9F2]">
          {t('dailyChallenge')}
          <span className="ml-2 text-xs font-semibold text-[#7DD3FC]">{categoryName(daily.tier)}</span>
        </span>
        <span className="truncate text-xs text-[#9CB8A3]">
          {best !== null
            ? t('dailyClearedToday', { score: best.toLocaleString() })
            : t('dailyPitch')}
          {' · '}
          {t('dailyNewIn', { h, m })}
        </span>
      </span>
      <span className="shrink-0 rounded-lg bg-[#38BDF8] px-3 py-1.5 text-sm font-bold text-[#0B1D13]">
        {t('dailyStart')}
      </span>
    </button>
  );
}
