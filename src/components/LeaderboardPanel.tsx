import { useEffect, useState } from 'react';
import { CalendarDays, Pencil, Skull, Swords, Timer, Trophy, UserRound, X } from 'lucide-react';
import type { LeaderboardBoard } from '../App';
import { formatTrialTime } from '../game/timeTrials';
import { getDaily3d } from '../game3d/challenges';
import { LEVELS, LEVELS_PER_WORLD } from '../game3d/level';
import { WORLD_NAMES, WORLD_ORDER } from '../game3d/themes3d';
import { getLang, t, useLang } from '../i18n';
import type { AccountState } from '../lib/account';
import { fetchTimes3d, getMyUid, loadNickname, saveNickname, TrialEntry } from '../lib/leaderboard';
import { NicknameForm } from './NicknameForm';
import { MonkeyPreview } from './MonkeyPreview';
import { getOutfit } from '../game/outfits';

interface LeaderboardPanelProps {
  /** Index in LEVELS (3D). */
  levelIndex: number;
  /** Which list of fastest times: a level, today's challenge or the boss rush. */
  board: LeaderboardBoard;
  onLevelChange: (idx: number) => void;
  onBoardChange: (board: LeaderboardBoard) => void;
  onClose: () => void;
  account: AccountState;
  /** Present only when accounts are configured. */
  onOpenAccount?: () => void;
}

type Load = { kind: 'loading' } | { kind: 'ready'; rows: TrialEntry[] } | { kind: 'error' };

const loadRows = (board: LeaderboardBoard, levelIndex: number): Promise<TrialEntry[]> =>
  fetchTimes3d(
    board === 'level' ? { kind: 'level', levelId: LEVELS[levelIndex].id } : board === 'daily' ? { kind: 'daily', day: getDaily3d().key } : { kind: 'rush' }
  );

export function LeaderboardPanel({
  levelIndex,
  board,
  onLevelChange,
  onBoardChange,
  onClose,
  account,
  onOpenAccount,
}: LeaderboardPanelProps) {
  useLang();
  const lang = getLang();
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
    loadRows(board, levelIndex)
      .then((rows) => !cancelled && setLoad({ kind: 'ready', rows }))
      .catch(() => !cancelled && setLoad({ kind: 'error' }));
    return () => {
      cancelled = true;
    };
  }, [board, levelIndex, reloadKey]);

  const level = LEVELS[levelIndex];
  const iconBtn =
    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FFF6D8]/20 bg-[#4A2F1F] text-[#FFF6D8] hover:bg-[#5E3D28] disabled:opacity-35 disabled:hover:bg-[#4A2F1F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]';

  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#140C07]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#8A5A33]/60 bg-[#2E1D14] p-5 text-[#FFF6D8] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="leaderboard-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <Trophy className="h-6 w-6 text-[#FFD23F]" aria-hidden="true" />
            {t('leaderboard')}
          </h2>
          <button type="button" onClick={onClose} aria-label={t('closeLeaderboard')} className={iconBtn}>
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Board switch */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-[#24170F]/70 p-1" role="tablist" aria-label={t('leaderboardType')}>
          {(
            [
              ['level', t('levelsTab'), Timer],
              ['daily', t('dailyTab'), CalendarDays],
              ['rush', t('rushTab'), Swords],
            ] as const
          ).map(([b, label, Icon]) => (
            <button
              key={b}
              type="button"
              role="tab"
              aria-selected={board === b}
              onClick={() => onBoardChange(b)}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold ${
                board === b ? 'bg-[#FFD23F] text-[#24170F]' : 'text-[#E9D9B8] hover:bg-[#4A2F1F]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {/* World and level, or what the other boards are about */}
        {board === 'rush' ? (
          <div className="mt-4 text-center font-semibold text-[#FFD23F]">{t('rushTitle')}</div>
        ) : board === 'daily' ? (
          <div className="mt-4 text-center">
            <div className="text-xs font-medium text-[#C4AD8B]">{t('today')}</div>
            <div className="font-semibold text-[#FFD23F]">{getDaily3d().entry.name[lang]}</div>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-3 gap-1" role="tablist" aria-label={t('worlds')}>
              {WORLD_ORDER.map((w) => {
                const active = w === level.world;
                return (
                  <button
                    key={w}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    // Keep the same place (2nd level stays 2nd) when switching worlds
                    onClick={() => onLevelChange(LEVELS.findIndex((l) => l.world === w && l.number === level.number))}
                    className={`min-h-[40px] truncate rounded-lg border px-1 text-xs font-bold ${
                      active ? 'border-[#FFD23F] bg-[#FFD23F]/15 text-[#FFD23F]' : 'border-[#FFF6D8]/12 text-[#E9D9B8] hover:bg-[#4A2F1F]'
                    }`}
                  >
                    {WORLD_NAMES[w][lang]}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex justify-center gap-2" role="group" aria-label={WORLD_NAMES[level.world][lang]}>
              {LEVELS.map((l, i) =>
                l.world !== level.world ? null : (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={i === levelIndex}
                    aria-label={l.name[lang]}
                    onClick={() => onLevelChange(i)}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border-2 font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F] ${
                      i === levelIndex ? 'border-white bg-[#FFD23F] text-[#24170F]' : 'border-[#FFF6D8]/40 bg-[#4A2F1F] hover:bg-[#5E3D28]'
                    }`}
                  >
                    {l.number === LEVELS_PER_WORLD - 1 ? <Skull className="h-5 w-5" aria-hidden="true" /> : l.number + 1}
                  </button>
                )
              )}
            </div>
          </>
        )}

        {/* Table */}
        <div className="mt-4 min-h-[120px]">
          {load.kind === 'loading' && <p className="py-8 text-center text-sm text-[#C4AD8B]">{t('loading')}</p>}
          {load.kind === 'error' && (
            <div className="py-8 text-center text-sm text-[#E9D9B8]">
              {t('loadError')}{' '}
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="font-semibold text-[#FFD23F] underline-offset-2 hover:underline"
              >
                {t('retry')}
              </button>
            </div>
          )}
          {load.kind === 'ready' && load.rows.length === 0 && (
            <p className="py-8 text-center text-sm text-[#C4AD8B]">{t('noTimes')}</p>
          )}
          {load.kind === 'ready' && load.rows.length > 0 && (
            <ol className="flex flex-col gap-1">
              {load.rows.map((e, i) => {
                const mine = e.uid === myUid;
                return (
                  <li
                    key={e.uid}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                      mine ? 'bg-[#FFD23F]/15 ring-1 ring-[#FFD23F]/50' : i % 2 === 0 ? 'bg-[#24170F]/60' : ''
                    }`}
                  >
                    <span
                      className={`w-6 shrink-0 text-right font-mono-tabular font-bold ${
                        i < 3 ? 'text-[#FFD23F]' : 'text-[#C4AD8B]'
                      }`}
                    >
                      {i + 1}
                    </span>
                    <MonkeyPreview outfit={getOutfit(e.outfit).id} size={26} />
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {e.name}
                      {mine && <span className="ml-1.5 text-xs font-medium text-[#FFD23F]">{t('you')}</span>}
                    </span>
                    <span className="w-16 shrink-0 text-right font-mono-tabular font-bold text-[#FFF6D8]">
                      {formatTrialTime(e.timeMs)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Nickname */}
        <div className="mt-4 border-t border-[#FFF6D8]/12 pt-4">
          {editing || !nickname ? (
            <NicknameForm
              initial={nickname ?? ''}
              submitLabel={t('save')}
              onSave={(name) => {
                saveNickname(name);
                setNickname(name);
                setEditing(false);
              }}
              onCancel={nickname ? () => setEditing(false) : undefined}
            />
          ) : (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#E9D9B8]">
                {t('playingAs')} <span className="font-semibold text-[#FFF6D8]">{nickname}</span>
              </span>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-[#FFD23F] hover:bg-[#4A2F1F]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                {t('change')}
              </button>
            </div>
          )}
          <p className="mt-2 text-xs text-[#C4AD8B]">
            {board === 'rush' ? t('rushHelp') : board === 'daily' ? t('dailyTimeHelp') : t('levelTimeHelp')}
          </p>
          {onOpenAccount && account.kind === 'guest' && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#FFD23F]/40 bg-[#FFD23F]/10 px-3 text-sm font-semibold text-[#FFD23F] hover:bg-[#FFD23F]/20"
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              {t('signInToKeep')}
            </button>
          )}
          {onOpenAccount && account.kind === 'member' && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="mt-3 flex min-h-[44px] w-full items-center gap-2 rounded-lg px-1 text-left text-xs text-[#C4AD8B] hover:text-[#FFF6D8]"
            >
              <UserRound className="h-4 w-4 shrink-0 text-[#6EE7B7]" aria-hidden="true" />
              <span className="truncate">{t('signedInAs', { email: account.email })}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
