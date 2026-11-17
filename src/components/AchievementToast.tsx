import { useEffect } from 'react';
import { Award } from 'lucide-react';
import { AchievementId } from '../game/achievements';
import { t, TKey, useLang } from '../i18n';
import { soundFX } from '../game/audio';

/** Shows newly unlocked achievements one at a time at the top of the screen. */
export function AchievementToast({ queue, onDone }: { queue: AchievementId[]; onDone: () => void }) {
  useLang();
  const current = queue[0];

  useEffect(() => {
    if (!current) return;
    soundFX.playCheckpoint();
    const id = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(id);
  }, [current, onDone]);

  if (!current) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4" role="status" aria-live="polite">
      <div
        key={current}
        className="animate-toast-in flex max-w-sm items-center gap-3 rounded-2xl border border-[#FACC15]/60 bg-[#10261A]/95 px-4 py-3 text-[#F7F9F2] shadow-2xl"
      >
        <Award className="h-8 w-8 shrink-0 text-[#FACC15]" aria-hidden="true" />
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#FACC15]">{t('achUnlocked')}</div>
          <div className="truncate font-display text-base font-bold">{t(`ach_${current}` as TKey)}</div>
          <div className="truncate text-xs text-[#C7DACB]">{t(`ach_${current}_d` as TKey)}</div>
        </div>
      </div>
    </div>
  );
}
