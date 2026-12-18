import { useEffect, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Pencil, Star, Swords, Timer, Trophy, UserRound, X } from 'lucide-react';
import type { LeaderboardBoard } from '../App';
import { CATEGORIES, categoryOf, positionInCategory, STAGES } from '../game/levels';
import { formatTrialTime } from '../game/timeTrials';
import { categoryName, t, useLang } from '../i18n';
import type { AccountState } from '../lib/account';
import { getDaily } from '../game/daily';
import { fetchDailyTop, fetchRushTimes, fetchTopScores, fetchTopTimes, getMyUid, loadNickname, saveNickname } from '../lib/leaderboard';
import { NicknameForm } from './NicknameForm';
import { MonkeyPreview } from './MonkeyPreview';
import { getOutfit } from '../game/outfits';

interface LeaderboardPanelProps {
  stageIndex: number;
  /** Which list: best scores (adventure) or fastest times (time trial). */
  board: LeaderboardBoard;
  onStageChange: (idx: number) => void;
  onBoardChange: (board: LeaderboardBoard) => void;
  onClose: () => void;
  account: AccountState;
  /** Present only when accounts are configured. */
  onOpenAccount?: () => void;
}

/** One row, already formatted for the chosen board. */
interface Row {
  uid: string;
  name: string;
  main: string;
  detail?: string;
  outfit?: string;
}

type Load = { kind: 'loading' } | { kind: 'ready'; rows: Row[] } | { kind: 'error' };

async function loadRows(board: LeaderboardBoard, stageIndex: number): Promise<Row[]> {
  if (board === 'daily') {
    const scores = await fetchDailyTop(getDaily().key);
    return scores.map((e) => ({ uid: e.uid, name: e.name, main: e.score.toLocaleString(), detail: `${e.time}s`, outfit: e.outfit }));
  }
  if (board === 'time' || board === 'rush') {
    const times = board === 'rush' ? await fetchRushTimes() : await fetchTopTimes(stageIndex);
    return times.map((t) => ({ uid: t.uid, name: t.name, main: formatTrialTime(t.timeMs), outfit: t.outfit }));
  }
  const scores = await fetchTopScores(stageIndex);
  return scores.map((e) => ({
    uid: e.uid,
    name: e.name,
    main: e.score.toLocaleString(),
    detail: `${e.time}s`,
    outfit: e.outfit,
  }));
}

export function LeaderboardPanel({
  stageIndex,
  board,
  onStageChange,
  onBoardChange,
  onClose,
  account,
  onOpenAccount,
}: LeaderboardPanelProps) {
  useLang();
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
    loadRows(board, stageIndex)
      .then((rows) => !cancelled && setLoad({ kind: 'ready', rows }))
      .catch(() => !cancelled && setLoad({ kind: 'error' }));
    return () => {
      cancelled = true;
    };
  }, [board, stageIndex, reloadKey]);

  const stage = STAGES[stageIndex] ?? STAGES[0];
  // Browse by category, then stage within it
  const cat = categoryOf(stageIndex);
  const posInCat = Math.max(0, cat.stages.indexOf(stageIndex));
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

        {/* Board switch: best scores or fastest time trial runs */}
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#24170F]/70 p-1 sm:grid-cols-4" role="tablist" aria-label={t('leaderboardType')}>
          {(
            [
              ['score', t('scoreTab'), Star],
              ['time', t('timeTab'), Timer],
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

        {/* Stage switcher (the daily board is just today's stage) */}
        {board === 'rush' ? (
          <div className="mt-4 text-center">
            <div className="font-semibold text-[#FFD23F]">{t('rushTitle')}</div>
          </div>
        ) : board === 'daily' ? (
          <div className="mt-4 text-center">
            <div className="text-xs font-medium text-[#C4AD8B]">{t('today')}</div>
            <div className="font-semibold text-[#FFD23F]">{t('dailyChallenge')}</div>
          </div>
        ) : (
        <>
        {/* Difficulty tabs, then the 5 stages of that category */}
        <div className="mt-4 grid grid-cols-4 gap-1" role="tablist" aria-label={t('difficulty')}>
          {CATEGORIES.map((c) => {
            const active = c.id === cat.id;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={active}
                // Keep the same position (2nd stage stays 2nd) when switching category
                onClick={() => onStageChange(c.stages[Math.min(posInCat, c.stages.length - 1)])}
                className={`min-h-[40px] truncate rounded-lg border px-1 text-xs font-bold ${
                  active
                    ? 'border-[#FFD23F] bg-[#FFD23F]/15 text-[#FFD23F]'
                    : 'border-[#FFF6D8]/12 text-[#E9D9B8] hover:bg-[#4A2F1F]'
                }`}
              >
                {categoryName(c.id)}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            aria-label={t('previousStageNav')}
            disabled={posInCat <= 0}
            onClick={() => onStageChange(cat.stages[posInCat - 1])}
            className={iconBtn}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <div className="text-xs font-medium text-[#C4AD8B]">
              {categoryName(categoryOf(stageIndex).id)} {positionInCategory(stageIndex) + 1}/{categoryOf(stageIndex).stages.length}
            </div>
            <div className="truncate font-semibold text-[#FFD23F]">{stage.name}</div>
          </div>
          <button
            type="button"
            aria-label={t('nextStageNav')}
            disabled={posInCat >= cat.stages.length - 1}
            onClick={() => onStageChange(cat.stages[posInCat + 1])}
            className={iconBtn}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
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
            <p className="py-8 text-center text-sm text-[#C4AD8B]">
              {board === 'time' || board === 'rush' ? t('noTimes') : t('noScores')}
            </p>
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
                    {e.detail && (
                      <span className="shrink-0 font-mono-tabular text-xs text-[#C4AD8B]">{e.detail}</span>
                    )}
                    <span className="w-16 shrink-0 text-right font-mono-tabular font-bold text-[#FFF6D8]">
                      {e.main}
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
            {board === 'rush' ? t('rushHelp') : board === 'daily' ? t('dailyHelp') : board === 'time' ? t('timeHelp') : t('scoreHelp')}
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
