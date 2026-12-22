import { useEffect, useRef, useState } from 'react';
import { formatTrialTime } from '../game/timeTrials';
import { t } from '../i18n';
import { Board3D, isRankable3d, leaderboardEnabled, loadNickname, saveNickname, submitTime3d, TrialSubmitResult } from '../lib/leaderboard';
import { NicknameForm } from '../components/NicknameForm';

type Status = { kind: 'sending' } | { kind: 'done'; result: TrialSubmitResult } | { kind: 'error' };

const RANK_TEXT = { level: 'fastestOnStage', daily: 'fastestToday', rush: 'fastestRush' } as const;

/**
 * Sends the time of a win to its online leaderboard. The first time it asks for a nickname,
 * later it sends on its own. Shown on the result screen, so it is mounted anew for every win.
 */
export function SubmitTime({ board, timeMs }: { board: Board3D; timeMs: number }) {
  const [nickname, setNickname] = useState<string | null>(loadNickname);
  const [status, setStatus] = useState<Status>({ kind: 'sending' });
  const sent = useRef(false);
  const rankable = leaderboardEnabled && isRankable3d(board, timeMs);

  const send = (name: string) => {
    setStatus({ kind: 'sending' });
    submitTime3d(board, name, timeMs)
      .then((result) => setStatus({ kind: 'done', result }))
      .catch(() => setStatus({ kind: 'error' }));
  };

  useEffect(() => {
    if (!nickname || !rankable || sent.current) return;
    sent.current = true;
    send(nickname);
  }, [nickname, rankable]);

  if (!rankable) return null;

  // data-own-keys: the game leaves the keys pressed in here alone
  return (
    <div data-own-keys className="mb-2 w-full max-w-sm rounded-xl border border-[#8A5A33]/60 bg-[#24170F]/80 p-3 text-sm text-[#E9D9B8]">
      {!nickname ? (
        <div className="text-left">
          <div className="mb-2 font-bold text-[#FFD23F]">{t('postTime')}</div>
          <NicknameForm
            submitLabel={t('submit')}
            onSave={(name) => {
              saveNickname(name);
              setNickname(name);
            }}
          />
        </div>
      ) : (
        <div role="status" aria-live="polite">
          {status.kind === 'sending' && t('sendingTime')}
          {status.kind === 'done' && (
            <>
              🏆 <span className="font-bold text-[#FFD23F]">{t(RANK_TEXT[board.kind], { rank: status.result.rank })}</span>
              {!status.result.improved && t('yourBest', { best: formatTrialTime(status.result.bestMs) })}
            </>
          )}
          {status.kind === 'error' && (
            <>
              {t('reachError')}{' '}
              <button type="button" onClick={() => send(nickname)} className="font-semibold text-[#FFD23F] underline-offset-2 hover:underline">
                {t('retry')}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
