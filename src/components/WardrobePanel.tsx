import { Check, Lock, Shirt, Star, X } from 'lucide-react';
import { isOutfitUnlocked, OUTFITS, OutfitId, TreasureWorld } from '../game/outfits';
import { t, TKey, useLang } from '../i18n';
import { MonkeyPreview } from './MonkeyPreview';

interface WardrobePanelProps {
  stars: number;
  /** Worlds whose treasures are all found. */
  worlds: TreasureWorld[];
  current: OutfitId;
  onWear: (id: OutfitId) => void;
  onClose: () => void;
}

/** Outfits unlocked by stars; pick one to wear. */
export function WardrobePanel({ stars, worlds, current, onWear, onClose }: WardrobePanelProps) {
  useLang();
  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#06110B]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wardrobe-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#3C7A47]/60 bg-[#10261A] p-5 text-[#F7F9F2] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="wardrobe-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <Shirt className="h-6 w-6 text-[#FACC15]" aria-hidden="true" />
            {t('wardrobeTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#F7F9F2]/20 bg-[#193B27] hover:bg-[#224E35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 text-sm text-[#C7DACB]">{t('wardrobePitch')}</p>
        <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#FACC15]">
          <Star className="h-4 w-4 fill-current" aria-hidden="true" />
          <span className="font-mono-tabular">{stars}</span>
        </div>

        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {OUTFITS.map((o) => {
            const unlocked = isOutfitUnlocked(o.id, stars, worlds);
            const wearing = o.id === current;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  disabled={!unlocked}
                  aria-pressed={wearing}
                  onClick={() => onWear(o.id)}
                  className={`flex w-full flex-col items-center gap-1 rounded-xl border p-2 text-center disabled:cursor-not-allowed ${
                    wearing
                      ? 'border-[#FACC15] bg-[#FACC15]/12'
                      : 'border-[#F7F9F2]/12 bg-[#0B1D13]/60 hover:bg-[#193B27] disabled:hover:bg-[#0B1D13]/60'
                  }`}
                >
                  <MonkeyPreview outfit={o.id} size={64} animate={wearing} dim={!unlocked} />
                  <span className="text-xs font-bold">{t(`outfit_${o.id}` as TKey)}</span>
                  <span className="flex items-center gap-1 text-[11px] text-[#9CB8A3]">
                    {wearing ? (
                      <>
                        <Check className="h-3 w-3 text-[#6EE7B7]" aria-hidden="true" />
                        {t('outfitWearing')}
                      </>
                    ) : unlocked ? (
                      t('outfitWear')
                    ) : (
                      <>
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        {o.world
                          ? t('outfitLockedWorld', { world: t(`world_${o.world}` as TKey) })
                          : t('outfitLocked', { n: o.stars })}
                      </>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
