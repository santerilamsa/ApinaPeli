import { Award, Lock, X } from 'lucide-react';
import { ACHIEVEMENTS, AchievementId, Stats } from '../game/achievements';
import { Progress } from '../game/progress';
import { TrialBests } from '../game/timeTrials';
import { t, TKey, useLang } from '../i18n';

interface AchievementsPanelProps {
  unlocked: AchievementId[];
  ctx: { stats: Stats; progress: Progress; trials: TrialBests };
  onClose: () => void;
}

/** All achievements, unlocked first, with a progress bar for the rest. */
export function AchievementsPanel({ unlocked, ctx, onClose }: AchievementsPanelProps) {
  useLang();
  const done = new Set(unlocked);
  const list = [...ACHIEVEMENTS].sort((a, b) => Number(done.has(b.id)) - Number(done.has(a.id)));

  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#06110B]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ach-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#3C7A47]/60 bg-[#10261A] p-5 text-[#F7F9F2] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="ach-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
              <Award className="h-6 w-6 text-[#FACC15]" aria-hidden="true" />
              {t('achievementsTitle')}
            </h2>
            <div className="mt-0.5 text-xs text-[#9CB8A3]">
              {t('achCount', { n: unlocked.length, max: ACHIEVEMENTS.length })}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F7F9F2]/20 bg-[#193B27] hover:bg-[#224E35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ul className="mt-4 flex flex-col gap-2">
          {list.map((a) => {
            const got = done.has(a.id);
            const [cur, max] = a.progress(ctx);
            const pct = Math.round((Math.min(cur, max) / max) * 100);
            return (
              <li
                key={a.id}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${
                  got ? 'bg-[#FACC15]/12 ring-1 ring-[#FACC15]/40' : 'bg-[#0B1D13]/60'
                }`}
              >
                {got ? (
                  <Award className="h-7 w-7 shrink-0 text-[#FACC15]" aria-hidden="true" />
                ) : (
                  <Lock className="h-6 w-6 shrink-0 text-[#9CB8A3]/70" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-bold ${got ? 'text-[#FDE68A]' : 'text-[#F7F9F2]'}`}>
                    {t(`ach_${a.id}` as TKey)}
                  </div>
                  <div className="text-xs text-[#9CB8A3]">{t(`ach_${a.id}_d` as TKey)}</div>
                  {!got && max > 1 && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F7F9F2]/10">
                        <div className="h-full rounded-full bg-[#FACC15]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="font-mono-tabular text-[11px] text-[#9CB8A3]">
                        {t('achProgress', { n: Math.min(cur, max).toLocaleString(), max: max.toLocaleString() })}
                      </span>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
