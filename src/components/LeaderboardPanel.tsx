import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Trophy, UserRound, X } from 'lucide-react';
import { STAGES } from '../game/levels';
import type { AccountState } from '../lib/account';
import {
  fetchTopScores,
  getMyUid,
  LeaderboardEntry,
  loadNickname,
  saveNickname,
} from '../lib/leaderboard';
import { NicknameForm } from './NicknameForm';

interface LeaderboardPanelProps {
  stageIndex: number;
  onStageChange: (idx: number) => void;
  onClose: () => void;
  account: AccountState;
  /** Present only when accounts are configured. */
  onOpenAccount?: () => void;
}

type Load =
  | { kind: 'loading' }
  | { kind: 'ready'; entries: LeaderboardEntry[] }
  | { kind: 'error' };

export function LeaderboardPanel({
  stageIndex,
  onStageChange,
  onClose,
  account,
  onOpenAccount,
}: LeaderboardPanelProps) {
  const [load, setLoad] = useState<Load>({ kind: 'loading' });
  const [myUid, setMyUid] = useState<string | null>(null);
  const [nickname, setNickname] = useState<string | null>(() => loadNickname());
  const [editing, setEditing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Re-read after signing in or out: the player's uid changes.
  const accountKey = account.kind === 'member' ? account.uid : account.kind;
  useEffect(() => {
    getMyUid().then(setMyUid);
    setNickname(loadNickname());
  }, [accountKey]);

  useEffect(() => {
    let cancelled = false;
    setLoad({ kind: 'loading' });
    fetchTopScores(stageIndex)
      .then((entries) => !cancelled && setLoad({ kind: 'ready', entries }))
      .catch(() => !cancelled && setLoad({ kind: 'error' }));
    return () => {
      cancelled = true;
    };
  }, [stageIndex, reloadKey]);

  const stage = STAGES[stageIndex];
  const iconBtn =
    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F7F9F2]/20 bg-[#193B27] text-[#F7F9F2] hover:bg-[#224E35] disabled:opacity-35 disabled:hover:bg-[#193B27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]';

  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#06110B]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#3C7A47]/60 bg-[#10261A] p-5 text-[#F7F9F2] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="leaderboard-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <Trophy className="h-6 w-6 text-[#FACC15]" aria-hidden="true" />
            Leaderboard
          </h2>
          <button type="button" onClick={onClose} aria-label="Close leaderboard" className={iconBtn}>
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stage switcher */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous stage"
            disabled={stageIndex === 0}
            onClick={() => onStageChange(stageIndex - 1)}
            className={iconBtn}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <div className="text-xs font-medium text-[#9CB8A3]">
              Stage {stageIndex + 1}/{STAGES.length}
            </div>
            <div className="truncate font-semibold text-[#FACC15]">{stage.name}</div>
          </div>
          <button
            type="button"
            aria-label="Next stage"
            disabled={stageIndex === STAGES.length - 1}
            onClick={() => onStageChange(stageIndex + 1)}
            className={iconBtn}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Table */}
        <div className="mt-4 min-h-[120px]">
          {load.kind === 'loading' && <p className="py-8 text-center text-sm text-[#9CB8A3]">Loading…</p>}
          {load.kind === 'error' && (
            <div className="py-8 text-center text-sm text-[#C7DACB]">
              Couldn't load the leaderboard. Are you online?{' '}
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="font-semibold text-[#FACC15] underline-offset-2 hover:underline"
              >
                Retry
              </button>
            </div>
          )}
          {load.kind === 'ready' && load.entries.length === 0 && (
            <p className="py-8 text-center text-sm text-[#9CB8A3]">No scores yet. Be the first!</p>
          )}
          {load.kind === 'ready' && load.entries.length > 0 && (
            <ol className="flex flex-col gap-1">
              {load.entries.map((e, i) => {
                const mine = e.uid === myUid;
                return (
                  <li
                    key={e.uid}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                      mine ? 'bg-[#FACC15]/15 ring-1 ring-[#FACC15]/50' : i % 2 === 0 ? 'bg-[#0B1D13]/60' : ''
                    }`}
                  >
                    <span
                      className={`w-6 shrink-0 text-right font-mono-tabular font-bold ${
                        i < 3 ? 'text-[#FACC15]' : 'text-[#9CB8A3]'
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {e.name}
                      {mine && <span className="ml-1.5 text-xs font-medium text-[#FACC15]">(you)</span>}
                    </span>
                    <span className="shrink-0 font-mono-tabular text-xs text-[#9CB8A3]">{e.time}s</span>
                    <span className="w-16 shrink-0 text-right font-mono-tabular font-bold text-[#F7F9F2]">
                      {e.score.toLocaleString()}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Nickname */}
        <div className="mt-4 border-t border-[#F7F9F2]/12 pt-4">
          {editing || !nickname ? (
            <NicknameForm
              initial={nickname ?? ''}
              submitLabel="Save"
              onSave={(name) => {
                saveNickname(name);
                setNickname(name);
                setEditing(false);
              }}
              onCancel={nickname ? () => setEditing(false) : undefined}
            />
          ) : (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#C7DACB]">
                Playing as <span className="font-semibold text-[#F7F9F2]">{nickname}</span>
              </span>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-[#FACC15] hover:bg-[#193B27]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Change
              </button>
            </div>
          )}
          <p className="mt-2 text-xs text-[#9CB8A3]">
            Clear a stage to post your best score for it. A new nickname shows up on your next clear.
          </p>
          {onOpenAccount && account.kind === 'guest' && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-3 text-sm font-semibold text-[#FACC15] hover:bg-[#FACC15]/20"
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              Sign in to keep your scores on every device
            </button>
          )}
          {onOpenAccount && account.kind === 'member' && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="mt-3 flex min-h-[44px] w-full items-center gap-2 rounded-lg px-1 text-left text-xs text-[#9CB8A3] hover:text-[#F7F9F2]"
            >
              <UserRound className="h-4 w-4 shrink-0 text-[#6EE7B7]" aria-hidden="true" />
              <span className="truncate">Signed in as {account.email}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
