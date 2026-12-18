import { CalendarDays, Shirt, Swords, Timer, Trophy } from 'lucide-react';
import { getDaily } from '../game/daily';
import { categoryOf } from '../game/levels';
import { categoryName, t, useLang } from '../i18n';
import { StageRecord, starsForRun } from '../game/progress';
import { formatTrialTime } from '../game/timeTrials';
import { GameState, StageSummary } from '../game/types';
import { leaderboardEnabled } from '../lib/leaderboard';
import { LeaderboardSubmit } from './LeaderboardSubmit';
import { TrialSubmit } from './TrialSubmit';
import { StarRow } from './StarRow';

interface GameModalProps {
  gameState: GameState;
  summary: StageSummary | null;
  /** Saved record for the stage before this clear; used to flag newly earned stars. */
  recordBeforeClear: StageRecord | null;
  /** Time trial: the stage's best time before this run (null if first run). */
  trialPrevBestMs: number | null;
  /** Boss rush: best time before this run (null if first win), and whether this win unlocked its outfit. */
  rushPrevBestMs: number | null;
  rushRewardNew: boolean;
  /** A boss rush is running (pause menu: restart means the whole rush). */
  rushActive: boolean;
  bestScore: number;
  onResume: () => void;
  onRestartStage: () => void;
  onNextStage: () => void;
  onPlayAgain: () => void;
  onBackToTitle: () => void;
  /** Present only when the online leaderboard is configured. */
  onOpenLeaderboard?: () => void;
}

export function GameModal({
  gameState,
  summary,
  recordBeforeClear,
  trialPrevBestMs,
  rushPrevBestMs,
  rushRewardNew,
  rushActive,
  bestScore,
  onResume,
  onRestartStage,
  onNextStage,
  onPlayAgain,
  onBackToTitle,
  onOpenLeaderboard,
}: GameModalProps) {
  useLang();
  if (gameState === 'PLAYING' || gameState === 'TITLE_MENU') {
    return null;
  }

  const isPaused = gameState === 'PAUSED';
  const isStageClear = gameState === 'STAGE_CLEAR';
  const isVictory = gameState === 'VICTORY';
  const isGameOver = gameState === 'GAME_OVER';
  const isTrialClear = gameState === 'TRIAL_CLEAR';
  const isDailyClear = gameState === 'DAILY_CLEAR';
  const isRushClear = gameState === 'RUSH_CLEAR';
  const inTrial = Boolean(summary?.timeTrial);
  const inRush = Boolean(summary?.rush) || rushActive;
  const timed = isTrialClear || isRushClear;
  const prevBestMs = isRushClear ? rushPrevBestMs : trialPrevBestMs;
  const newRecord = timed && summary !== null && (prevBestMs === null || summary.timeMs < prevBestMs);

  const cat = summary ? categoryOf(summary.stageIndex) : null;
  const catName = cat ? categoryName(cat.id) : '';
  const stageName = summary?.stageName ?? t('thisStage');

  const heading = isRushClear
    ? t('rushDone')
    : isDailyClear
    ? t('dailyDone')
    : isTrialClear
    ? newRecord
      ? trialPrevBestMs === null
        ? t('timeSet')
        : t('newRecord')
      : t('trialDone')
    : isPaused
    ? t('paused')
    : isStageClear
      ? t('stageClear')
      : isVictory
        ? t('categoryComplete', { category: catName })
        : t('outOfHearts');

  const subtitle = isRushClear
    ? t('rushDoneText')
    : isGameOver && summary?.rush
    ? t('rushFailText', { n: summary.rush.beaten, total: summary.rush.total })
    : isDailyClear
    ? t('dailyDoneText')
    : isTrialClear
    ? t(newRecord ? 'ghostWillRace' : 'raceAgainToBeat', { stage: summary?.stageName ?? t('stage') })
    : isPaused
    ? t('pausedText')
    : isStageClear
      ? t('youCleared', { stage: stageName })
      : isVictory
        ? t('categoryDone', {
            n: cat ? cat.stages.length : 5,
            category: catName,
            extra: cat && cat.id !== 'hard' && cat.id !== 'expert' ? t('tougherNext') : t('jungleBows'),
          })
        : t('gameOverText');

  return (
    <div
      className="fixed inset-0 z-30 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#140C07]/76 p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-modal-title"
    >
      {/* m-auto centres the card but lets it scroll from the top when taller than a landscape phone screen. */}
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#8A5A33]/60 bg-[#2E1D14] p-7 text-[#FFF6D8] shadow-2xl">
        <h2
          id="game-modal-title"
          className={`font-display text-3xl font-extrabold tracking-tight ${
            isVictory || isStageClear || isTrialClear || isDailyClear || isRushClear
              ? 'text-[#FFD23F]'
              : isGameOver
                ? 'text-[#FB7185]'
                : 'text-[#FFF6D8]'
          }`}
        >
          {heading}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#E9D9B8]">{subtitle}</p>

        {timed && summary && (
          <div className="mt-5 flex flex-col items-center gap-1 text-center">
            <div className="flex items-center gap-2 font-mono-tabular text-4xl font-bold text-[#FFF6D8]">
              <Timer className="h-7 w-7 text-[#FFD23F]" aria-hidden="true" />
              {formatTrialTime(summary.timeMs)}
            </div>
            {isRushClear && newRecord && <div className="text-sm font-bold text-[#6EE7B7]">{t('newRecord')}</div>}
            {prevBestMs !== null && (
              <div className="font-mono-tabular text-sm font-semibold">
                {summary.timeMs < prevBestMs ? (
                  <span className="text-[#6EE7B7]">
                    {t('fasterThanBest', { diff: formatTrialTime(prevBestMs - summary.timeMs) })}
                  </span>
                ) : (
                  <span className="text-[#FB7185]">
                    {t('behindBest', {
                      diff: formatTrialTime(summary.timeMs - prevBestMs),
                      best: formatTrialTime(prevBestMs),
                    })}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {isRushClear && rushRewardNew && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-sm font-bold text-[#FFE07A]">
            <Shirt className="h-4 w-4" aria-hidden="true" />
            {t('rushReward')}
          </p>
        )}
        {summary?.assist && (isTrialClear || isDailyClear || isStageClear || isVictory || isRushClear) && (
          <p className="mt-3 text-center text-xs text-[#C4AD8B]">{t('assistNoBoard')}</p>
        )}
        {leaderboardEnabled && summary && !summary.assist && timed && <TrialSubmit summary={summary} />}
        {leaderboardEnabled && summary && !summary.assist && isDailyClear && (
          <LeaderboardSubmit summary={summary} dailyKey={getDaily().key} />
        )}

        {/* Stars earned on this clear; newly earned ones pop in. */}
        {summary && (isStageClear || isVictory) && (() => {
          const run = starsForRun(summary);
          const before = recordBeforeClear;
          const earned: [boolean, boolean, boolean] = [run.cleared, run.allBananas, run.noHit];
          const fresh: [boolean, boolean, boolean] = [
            run.cleared && !before?.cleared,
            run.allBananas && !before?.allBananas,
            run.noHit && !before?.noHit,
          ];
          const newCount = fresh.filter(Boolean).length;
          const newBest = before !== null && before.bestScore > 0 && summary.stageScore > before.bestScore;
          const criteria: [string, boolean][] = [
            [t('clearStar'), run.cleared],
            [t('allBananasStar'), run.allBananas],
            [t('noHitsStar'), run.noHit],
          ];
          return (
            <div className="mt-5 flex flex-col items-center gap-2 text-[#FFF6D8]">
              <StarRow earned={earned} fresh={fresh} size="lg" />
              <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs font-medium text-[#C4AD8B]">
                {criteria.map(([label, ok]) => (
                  <span key={label} className={ok ? 'text-[#FFD23F]' : ''}>
                    {ok ? '★' : '☆'} {label}
                  </span>
                ))}
              </div>
              {summary.treasureFound && (
                <div className="text-xs font-semibold text-[#FFE07A]">{t('treasureFound')}</div>
              )}
              {(newCount > 0 || newBest) && (
                <div className="text-xs font-semibold text-[#6EE7B7]">
                  {[newCount > 0 && (newCount > 1 ? t('newStars', { n: newCount }) : t('newStar')), newBest && t('newStageBest')]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              )}
            </div>
          );
        })()}

        {leaderboardEnabled && summary && !summary.assist && (isStageClear || isVictory) && (
          <LeaderboardSubmit summary={summary} />
        )}

        {/* Summary Metrics for Clear / Victory / Game Over */}
        {summary && !isPaused && !inTrial && !inRush && (
          <div className="mt-6 grid grid-cols-3 gap-3 border-y border-[#FFF6D8]/12 py-4">
            <div>
              <div className="text-xs font-medium text-[#C4AD8B]">{t('score')}</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#FFD23F]">
                {summary.score.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-[#C4AD8B]">{t('bananas')}</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#FFF6D8]">
                {summary.bananasCollected}/{summary.bananasTotal}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-[#C4AD8B]">{t('time')}</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#FFF6D8]">
                {summary.elapsedSeconds}s
              </div>
            </div>
          </div>
        )}

        {/* The all-time best belongs to adventure runs, not the daily challenge */}
        {!isPaused && !inTrial && !inRush && !isDailyClear && bestScore > 0 && (
          <div className="mt-4 flex items-center justify-between text-xs font-medium text-[#E9D9B8]">
            <span>{t('bestScore')}</span>
            <span className="font-mono-tabular font-bold text-[#FFD23F]">
              {bestScore.toLocaleString()}
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col gap-2.5">
          {isPaused && (
            <button
              type="button"
              onClick={onResume}
              className="min-h-[46px] w-full rounded-xl bg-[#FFD23F] px-5 py-2.5 font-display text-base font-bold text-[#24170F] transition-colors duration-150 hover:bg-[#FFE07A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF6D8]"
            >
              {t('resume')}
            </button>
          )}

          {isDailyClear && (
            <button
              type="button"
              onClick={onRestartStage}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#FFD23F] px-5 py-2.5 font-display text-base font-bold text-[#24170F] transition-colors duration-150 hover:bg-[#FFE07A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF6D8]"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {t('dailyAgain')}
            </button>
          )}

          {isTrialClear && (
            <button
              type="button"
              onClick={onRestartStage}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#FFD23F] px-5 py-2.5 font-display text-base font-bold text-[#24170F] transition-colors duration-150 hover:bg-[#FFE07A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF6D8]"
            >
              <Timer className="h-4 w-4" aria-hidden="true" />
              {t('raceAgain')}
            </button>
          )}

          {isRushClear && (
            <button
              type="button"
              onClick={onRestartStage}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#FFD23F] px-5 py-2.5 font-display text-base font-bold text-[#24170F] transition-colors duration-150 hover:bg-[#FFE07A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF6D8]"
            >
              <Swords className="h-4 w-4" aria-hidden="true" />
              {t('rushAgain')}
            </button>
          )}

          {isStageClear && (
            <button
              type="button"
              onClick={onNextStage}
              className="min-h-[46px] w-full rounded-xl bg-[#FFD23F] px-5 py-2.5 font-display text-base font-bold text-[#24170F] transition-colors duration-150 hover:bg-[#FFE07A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF6D8]"
            >
              {t('nextStage')}
            </button>
          )}

          {isVictory && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="min-h-[46px] w-full rounded-xl bg-[#FFD23F] px-5 py-2.5 font-display text-base font-bold text-[#24170F] transition-colors duration-150 hover:bg-[#FFE07A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF6D8]"
            >
              {t('playAgain')}
            </button>
          )}

          {(isPaused || isGameOver) && (
            <button
              type="button"
              onClick={onRestartStage}
              className={`min-h-[44px] w-full rounded-xl px-5 py-2.5 font-display text-base font-bold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F] ${
                isGameOver
                  ? 'bg-[#FFD23F] text-[#24170F] hover:bg-[#FFE07A]'
                  : 'border border-[#FFF6D8]/20 bg-[#4A2F1F] text-[#FFF6D8] hover:bg-[#5E3D28]'
              }`}
            >
              {inRush ? t('rushRetry') : inTrial ? t('retryTrial') : t('restartStage')}
            </button>
          )}

          {onOpenLeaderboard && (isStageClear || isVictory || isTrialClear || isDailyClear || isRushClear) && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#FFF6D8]/20 bg-[#4A2F1F] px-5 py-2.5 font-display text-base font-bold text-[#FFF6D8] transition-colors duration-150 hover:bg-[#5E3D28] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]"
            >
              <Trophy className="h-4 w-4 text-[#FFD23F]" aria-hidden="true" />
              {t('leaderboard')}
            </button>
          )}

          <button
            type="button"
            onClick={onBackToTitle}
            className="min-h-[44px] w-full rounded-xl border border-[#FFF6D8]/18 bg-transparent px-5 py-2.5 text-sm font-semibold text-[#E9D9B8] transition-colors duration-150 hover:bg-[#4A2F1F]/60 hover:text-[#FFF6D8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]"
          >
            {t('backToTitle')}
          </button>
        </div>
      </div>
    </div>
  );
}
