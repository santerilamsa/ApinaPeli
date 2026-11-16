import { Timer, Trophy } from 'lucide-react';
import { categoryOf } from '../game/levels';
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
  bestScore,
  onResume,
  onRestartStage,
  onNextStage,
  onPlayAgain,
  onBackToTitle,
  onOpenLeaderboard,
}: GameModalProps) {
  if (gameState === 'PLAYING' || gameState === 'TITLE_MENU') {
    return null;
  }

  const isPaused = gameState === 'PAUSED';
  const isStageClear = gameState === 'STAGE_CLEAR';
  const isVictory = gameState === 'VICTORY';
  const isGameOver = gameState === 'GAME_OVER';
  const isTrialClear = gameState === 'TRIAL_CLEAR';
  const inTrial = Boolean(summary?.timeTrial);
  const newRecord =
    isTrialClear && summary !== null && (trialPrevBestMs === null || summary.timeMs < trialPrevBestMs);

  const heading = isTrialClear
    ? newRecord
      ? trialPrevBestMs === null
        ? 'Time Set!'
        : 'New Record!'
      : 'Time Trial Done'
    : isPaused
    ? 'Game Paused'
    : isStageClear
      ? 'Stage Clear'
      : isVictory
        ? `${summary ? categoryOf(summary.stageIndex).name : ''} Complete!`
        : 'Out of Hearts';

  const subtitle = isTrialClear
    ? `${summary?.stageName ?? 'Stage'} · ${
        newRecord ? 'your ghost will race this run next time.' : 'race your ghost again to beat it.'
      }`
    : isPaused
    ? 'Catch your breath in the canopy before leaping back in.'
    : isStageClear
      ? `You cleared ${summary?.stageName ?? 'this stage'}.`
      : isVictory
        ? `You cleared all ${summary ? categoryOf(summary.stageIndex).stages.length : 5} ${
            summary ? categoryOf(summary.stageIndex).name : ''
          } stages. ${
            summary && categoryOf(summary.stageIndex).id !== 'hard'
              ? 'Ready for a tougher category?'
              : 'The whole jungle bows to you.'
          }`
        : 'The jungle hazards got the best of you this run.';

  return (
    <div
      className="fixed inset-0 z-30 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#06110B]/76 p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-modal-title"
    >
      {/* m-auto centres the card but lets it scroll from the top when taller than a landscape phone screen. */}
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#3C7A47]/60 bg-[#10261A] p-7 text-[#F7F9F2] shadow-2xl">
        <h2
          id="game-modal-title"
          className={`font-display text-3xl font-extrabold tracking-tight ${
            isVictory || isStageClear || isTrialClear
              ? 'text-[#FACC15]'
              : isGameOver
                ? 'text-[#FB7185]'
                : 'text-[#F7F9F2]'
          }`}
        >
          {heading}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#C7DACB]">{subtitle}</p>

        {isTrialClear && summary && (
          <div className="mt-5 flex flex-col items-center gap-1 text-center">
            <div className="flex items-center gap-2 font-mono-tabular text-4xl font-bold text-[#F7F9F2]">
              <Timer className="h-7 w-7 text-[#FACC15]" aria-hidden="true" />
              {formatTrialTime(summary.timeMs)}
            </div>
            {trialPrevBestMs !== null && (
              <div className="font-mono-tabular text-sm font-semibold">
                {summary.timeMs < trialPrevBestMs ? (
                  <span className="text-[#6EE7B7]">
                    −{formatTrialTime(trialPrevBestMs - summary.timeMs)} faster than your best
                  </span>
                ) : (
                  <span className="text-[#FB7185]">
                    +{formatTrialTime(summary.timeMs - trialPrevBestMs)} behind your best (
                    {formatTrialTime(trialPrevBestMs)})
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {leaderboardEnabled && summary && isTrialClear && <TrialSubmit summary={summary} />}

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
            ['Clear', run.cleared],
            ['All bananas', run.allBananas],
            ['No hits', run.noHit],
          ];
          return (
            <div className="mt-5 flex flex-col items-center gap-2 text-[#F7F9F2]">
              <StarRow earned={earned} fresh={fresh} size="lg" />
              <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs font-medium text-[#9CB8A3]">
                {criteria.map(([label, ok]) => (
                  <span key={label} className={ok ? 'text-[#FACC15]' : ''}>
                    {ok ? '★' : '☆'} {label}
                  </span>
                ))}
              </div>
              {(newCount > 0 || newBest) && (
                <div className="text-xs font-semibold text-[#6EE7B7]">
                  {[newCount > 0 && `+${newCount} new star${newCount > 1 ? 's' : ''}`, newBest && 'New stage best!']
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              )}
            </div>
          );
        })()}

        {leaderboardEnabled && summary && (isStageClear || isVictory) && (
          <LeaderboardSubmit summary={summary} />
        )}

        {/* Summary Metrics for Clear / Victory / Game Over */}
        {summary && !isPaused && !inTrial && (
          <div className="mt-6 grid grid-cols-3 gap-3 border-y border-[#F7F9F2]/12 py-4">
            <div>
              <div className="text-xs font-medium text-[#9CB8A3]">Score</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#FACC15]">
                {summary.score.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-[#9CB8A3]">Bananas</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#F7F9F2]">
                {summary.bananasCollected}/{summary.bananasTotal}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-[#9CB8A3]">Time</div>
              <div className="mt-1 font-mono-tabular text-lg font-bold text-[#F7F9F2]">
                {summary.elapsedSeconds}s
              </div>
            </div>
          </div>
        )}

        {!isPaused && !inTrial && bestScore > 0 && (
          <div className="mt-4 flex items-center justify-between text-xs font-medium text-[#B7CEBC]">
            <span>Best Score</span>
            <span className="font-mono-tabular font-bold text-[#FACC15]">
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
              className="min-h-[46px] w-full rounded-xl bg-[#FACC15] px-5 py-2.5 font-display text-base font-bold text-[#0B1D13] transition-colors duration-150 hover:bg-[#FDE047] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F9F2]"
            >
              Resume
            </button>
          )}

          {isTrialClear && (
            <button
              type="button"
              onClick={onRestartStage}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#FACC15] px-5 py-2.5 font-display text-base font-bold text-[#0B1D13] transition-colors duration-150 hover:bg-[#FDE047] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F9F2]"
            >
              <Timer className="h-4 w-4" aria-hidden="true" />
              Race Again
            </button>
          )}

          {isStageClear && (
            <button
              type="button"
              onClick={onNextStage}
              className="min-h-[46px] w-full rounded-xl bg-[#FACC15] px-5 py-2.5 font-display text-base font-bold text-[#0B1D13] transition-colors duration-150 hover:bg-[#FDE047] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F9F2]"
            >
              Next Stage
            </button>
          )}

          {isVictory && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="min-h-[46px] w-full rounded-xl bg-[#FACC15] px-5 py-2.5 font-display text-base font-bold text-[#0B1D13] transition-colors duration-150 hover:bg-[#FDE047] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F9F2]"
            >
              Play Again
            </button>
          )}

          {(isPaused || isGameOver) && (
            <button
              type="button"
              onClick={onRestartStage}
              className={`min-h-[44px] w-full rounded-xl px-5 py-2.5 font-display text-base font-bold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] ${
                isGameOver
                  ? 'bg-[#FACC15] text-[#0B1D13] hover:bg-[#FDE047]'
                  : 'border border-[#F7F9F2]/20 bg-[#193B27] text-[#F7F9F2] hover:bg-[#224E35]'
              }`}
            >
              {inTrial ? 'Retry Time Trial' : 'Restart Stage'}
            </button>
          )}

          {onOpenLeaderboard && (isStageClear || isVictory || isTrialClear) && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#F7F9F2]/20 bg-[#193B27] px-5 py-2.5 font-display text-base font-bold text-[#F7F9F2] transition-colors duration-150 hover:bg-[#224E35] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
            >
              <Trophy className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
              Leaderboard
            </button>
          )}

          <button
            type="button"
            onClick={onBackToTitle}
            className="min-h-[44px] w-full rounded-xl border border-[#F7F9F2]/18 bg-transparent px-5 py-2.5 text-sm font-semibold text-[#D8E6D9] transition-colors duration-150 hover:bg-[#193B27]/60 hover:text-[#F7F9F2] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            Back to Title
          </button>
        </div>
      </div>
    </div>
  );
}
