import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { formatTrialTime } from '../game/timeTrials';
import { StageSummary } from '../game/types';
import { loadNickname, saveNickname, submitTrialTime, TrialSubmitResult } from '../lib/leaderboard';
import { t, useLang } from '../i18n';
import { NicknameForm } from './NicknameForm';

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'done'; result: TrialSubmitResult }
  | { kind: 'error' };

/** Shown after a time trial: sends the time to the online time leaderboard. */
export function TrialSubmit({ summary }: { summary: StageSummary }) {
  useLang();
  const [nickname, setNickname] = useState<string | null>(() => loadNickname());
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const sentFor = useRef<StageSummary | null>(null);

  // Matches the 5 s minimum in firestore.rules.
  const rankable = summary.timeMs >= 5000;

  const send = (name: string) => {
    sentFor.current = summary;
    setStatus({ kind: 'sending' });
    submitTrialTime(summary.stageIndex, name, summary.timeMs)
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
    <div className="mt-4 flex items-center justify-center gap-2 text-sm text-[#C7DACB]" role="status" aria-live="polite">
      <Timer className="h-4 w-4 shrink-0 text-[#FACC15]" aria-hidden="true" />
      {status.kind === 'sending' && <span>{t('sendingTime')}</span>}
      {status.kind === 'done' && (
        <span>
          <span className="font-bold text-[#FACC15]">{t('fastestOnStage', { rank: status.result.rank })}</span>
          {!status.result.improved && t('yourBest', { best: formatTrialTime(status.result.bestMs) })}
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
