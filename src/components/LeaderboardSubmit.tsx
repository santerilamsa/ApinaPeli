import { useEffect, useRef, useState } from 'react';
import { Trophy } from 'lucide-react';
import { loadNickname, saveNickname, submitStageScore, SubmitResult } from '../lib/leaderboard';
import { StageSummary } from '../game/types';
import { NicknameForm } from './NicknameForm';

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'done'; result: SubmitResult }
  | { kind: 'error' };

/** Shown on the stage clear screen: sends this clear to the online leaderboard. */
export function LeaderboardSubmit({ summary }: { summary: StageSummary }) {
  const [nickname, setNickname] = useState<string | null>(() => loadNickname());
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const sentFor = useRef<StageSummary | null>(null);

  // The rules reject runs under 3 s; nothing sensible to rank there.
  const rankable = summary.elapsedSeconds >= 3;

  const send = (name: string) => {
    sentFor.current = summary;
    setStatus({ kind: 'sending' });
    submitStageScore(summary.stageIndex, name, summary.stageScore, summary.elapsedSeconds)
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
          submitLabel="Submit"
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
      {status.kind === 'sending' && <span>Sending to leaderboard…</span>}
      {status.kind === 'done' && (
        <span>
          <span className="font-bold text-[#FACC15]">#{status.result.rank}</span> on this stage
          {status.result.improved ? ' · new personal best!' : ` · your best ${status.result.bestScore.toLocaleString()}`}
        </span>
      )}
      {status.kind === 'error' && (
        <span>
          Couldn't reach the leaderboard.{' '}
          <button
            type="button"
            onClick={() => send(nickname)}
            className="font-semibold text-[#FACC15] underline-offset-2 hover:underline"
          >
            Retry
          </button>
        </span>
      )}
    </div>
  );
}
