import { useEffect, useRef } from 'react';
import { Award } from 'lucide-react';
import { AchievementId } from '../game/achievements';
import { t, TKey, useLang } from '../i18n';
import { soundFX } from '../game/audio';

/** Shows newly unlocked achievements one at a time at the top of the screen. */
export function AchievementToast({ queue, onDone }: { queue: AchievementId[]; onDone: () => void }) {
  useLang();
  const current = queue[0];
  // Keep the latest callback without restarting the toast: the parent re-renders
  // on every banana, and a restart replayed the chime and reset the timer each time.
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!current) return;
    soundFX.playCheckpoint();
    const id = window.setTimeout(() => onDoneRef.current(), 3200);
    return () => window.clearTimeout(id);
  }, [current]);

  if (!current) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4" role="status" aria-live="polite">
      <div
        key={current}
        className="animate-toast-in flex max-w-sm items-center gap-3 rounded-2xl border border-[#FFD23F]/60 bg-[#2E1D14]/95 px-4 py-3 text-[#FFF6D8] shadow-2xl"
      >
        <Award className="h-8 w-8 shrink-0 text-[#FFD23F]" aria-hidden="true" />
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wide text-[#FFD23F]">{t('achUnlocked')}</div>
          <div className="truncate font-display text-base font-bold">{t(`ach_${current}` as TKey)}</div>
          <div className="truncate text-xs text-[#E9D9B8]">{t(`ach_${current}_d` as TKey)}</div>
        </div>
      </div>
    </div>
  );
}
