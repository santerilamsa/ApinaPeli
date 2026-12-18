import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { formatTrialTime } from '../game/timeTrials';
import { StageSummary } from '../game/types';
import { RUSH_MIN_MS } from '../game/bossRush';
import { loadNickname, saveNickname, submitRushTime, submitTrialTime, TrialSubmitResult } from '../lib/leaderboard';
import { t, useLang } from '../i18n';
import { NicknameForm } from './NicknameForm';

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'done'; result: TrialSubmitResult }
  | { kind: 'error' };

/** Shown after a time trial or a boss rush win: sends the time to its online time leaderboard. */
export function TrialSubmit({ summary }: { summary: StageSummary }) {
  useLang();
  const [nickname, setNickname] = useState<string | null>(() => loadNickname());
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const sentFor = useRef<StageSummary | null>(null);

  // Matches the minimums in firestore.rules (5 s a stage, 30 s a boss rush).
  const rush = Boolean(summary.rush);
  const rankable = summary.timeMs >= (rush ? RUSH_MIN_MS : 5000);

  const send = (name: string) => {
    sentFor.current = summary;
    setStatus({ kind: 'sending' });
    (rush ? submitRushTime(name, summary.timeMs) : submitTrialTime(summary.stageIndex, name, summary.timeMs))
      .then((result) => setStatus({ kind: 'done', result }))
      .catch(() => setStatus({ kind: 'error' }));
  };

  useEffect(() => {
    // sentFor guards against sending the same run twice (re-render, dev StrictMode).
    if (nickname && rankable && sentFor.current !== summary) send(nickname);
  }, [summary, nickname, rankable]);

  if (!rankable) return null;

  if (!nickname) {
    return (
      <div className="mt-4 rounded-xl border border-[#8A5A33]/50 bg-[#24170F]/60 p-3">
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
    <div className="mt-4 flex items-center justify-center gap-2 text-sm text-[#E9D9B8]" role="status" aria-live="polite">
      <Timer className="h-4 w-4 shrink-0 text-[#FFD23F]" aria-hidden="true" />
      {status.kind === 'sending' && <span>{t('sendingTime')}</span>}
      {status.kind === 'done' && (
        <span>
          <span className="font-bold text-[#FFD23F]">{t(rush ? 'fastestRush' : 'fastestOnStage', { rank: status.result.rank })}</span>
          {!status.result.improved && t('yourBest', { best: formatTrialTime(status.result.bestMs) })}
        </span>
      )}
      {status.kind === 'error' && (
        <span>
          {t('reachError')}{' '}
          <button
            type="button"
            onClick={() => send(nickname)}
            className="font-semibold text-[#FFD23F] underline-offset-2 hover:underline"
          >
            {t('retry')}
          </button>
        </span>
      )}
    </div>
  );
}
