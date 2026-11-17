import { useEffect, useRef, useState } from 'react';
import { Trophy } from 'lucide-react';
import { loadNickname, saveNickname, submitDailyScore, submitStageScore, SubmitResult } from '../lib/leaderboard';
import { StageSummary } from '../game/types';
import { t, useLang } from '../i18n';
import { NicknameForm } from './NicknameForm';

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'done'; result: SubmitResult }
  | { kind: 'error' };

/** Shown on the stage clear screen: sends this clear to the online leaderboard. */
export function LeaderboardSubmit({ summary, dailyKey }: { summary: StageSummary; dailyKey?: string }) {
  useLang();
  const [nickname, setNickname] = useState<string | null>(() => loadNickname());
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const sentFor = useRef<StageSummary | null>(null);

  // The rules reject runs under 3 s; nothing sensible to rank there.
  const rankable = summary.elapsedSeconds >= 3;

  const send = (name: string) => {
    sentFor.current = summary;
    setStatus({ kind: 'sending' });
    (dailyKey
      ? submitDailyScore(dailyKey, name, summary.stageScore, summary.elapsedSeconds)
      : submitStageScore(summary.stageIndex, name, summary.stageScore, summary.elapsedSeconds)
    )
      .then((result) => setStatus({ kind: 'done', result }))
      .catch(() => setStatus({ kind: 'error' }));
  };

  useEffect(() => {
    // sentFor guards against sending the same clear twice (re-render, dev StrictMode).
    if (nickname && rankable && sentFor.current !== summary) send(nickname);
  }, [summary, nickname, rankable]);

  if (!rankable) return null;

  if (!nickname) {
    return (
      <div className="mt-4 rounded-xl border border-[#3C7A47]/50 bg-[#0B1D13]/60 p-3">
        <NicknameForm
          submitLabel={t('submit')}
          onSave={(name) => {
            saveNickname(name);
            setNickname(name);
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="mt-4 flex items-center gap-2 text-sm text-[#C7DACB]"
      role="status"
      aria-live="polite"
    >
      <Trophy className="h-4 w-4 shrink-0 text-[#FACC15]" aria-hidden="true" />
      {status.kind === 'sending' && <span>{t('sendingScore')}</span>}
      {status.kind === 'done' && (
        <span>
          <span className="font-bold text-[#FACC15]">{t('rankOnStage', { rank: status.result.rank })}</span>
          {status.result.improved
            ? t('newPersonalBest')
            : t('yourBest', { best: status.result.bestScore.toLocaleString() })}
        </span>
      )}
      {status.kind === 'error' && (
        <span>
          {t('reachError')}{' '}
          <button
            type="button"
            onClick={() => send(nickname)}
            className="font-semibold text-[#FACC15] underline-offset-2 hover:underline"
          >
            {t('retry')}
          </button>
        </span>
      )}
    </div>
  );
}
