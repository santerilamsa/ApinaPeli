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
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#140C07]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ach-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#8A5A33]/60 bg-[#2E1D14] p-5 text-[#FFF6D8] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="ach-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
              <Award className="h-6 w-6 text-[#FFD23F]" aria-hidden="true" />
              {t('achievementsTitle')}
            </h2>
            <div className="mt-0.5 text-xs text-[#C4AD8B]">
              {t('achCount', { n: unlocked.length, max: ACHIEVEMENTS.length })}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FFF6D8]/20 bg-[#4A2F1F] hover:bg-[#5E3D28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]"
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
                  got ? 'bg-[#FFD23F]/12 ring-1 ring-[#FFD23F]/40' : 'bg-[#24170F]/60'
                }`}
              >
                {got ? (
                  <Award className="h-7 w-7 shrink-0 text-[#FFD23F]" aria-hidden="true" />
                ) : (
                  <Lock className="h-6 w-6 shrink-0 text-[#C4AD8B]/70" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-bold ${got ? 'text-[#FDE68A]' : 'text-[#FFF6D8]'}`}>
                    {t(`ach_${a.id}` as TKey)}
                  </div>
                  <div className="text-xs text-[#C4AD8B]">{t(`ach_${a.id}_d` as TKey)}</div>
                  {!got && max > 1 && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#FFF6D8]/10">
                        <div className="h-full rounded-full bg-[#FFD23F]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="font-mono-tabular text-[11px] text-[#C4AD8B]">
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
