import { Check, Lock, Shirt, ShoppingBag, Star, X } from 'lucide-react';
import { isOutfitUnlocked, OUTFITS, OutfitId, TreasureWorld } from '../game/outfits';
import { t, TKey, useLang } from '../i18n';
import { MonkeyPreview } from './MonkeyPreview';

interface WardrobePanelProps {
  stars: number;
  /** Worlds whose treasures are all found. */
  worlds: TreasureWorld[];
  /** The boss rush has been won (unlocks its outfit). */
  rushWon: boolean;
  current: OutfitId;
  /** Outfits bought in the shop. */
  owned?: OutfitId[];
  /** Opens the shop (shown when given). */
  onOpenShop?: () => void;
  onWear: (id: OutfitId) => void;
  onClose: () => void;
}

/** Outfits unlocked by stars; pick one to wear. */
export function WardrobePanel({ stars, worlds, rushWon, current, owned = [], onOpenShop, onWear, onClose }: WardrobePanelProps) {
  useLang();
  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#140C07]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wardrobe-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#8A5A33]/60 bg-[#2E1D14] p-5 text-[#FFF6D8] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="wardrobe-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <Shirt className="h-6 w-6 text-[#FFD23F]" aria-hidden="true" />
            {t('wardrobeTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FFF6D8]/20 bg-[#4A2F1F] hover:bg-[#5E3D28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 text-sm text-[#E9D9B8]">{t('wardrobePitch')}</p>
        <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#FFD23F]">
          <Star className="h-4 w-4 fill-current" aria-hidden="true" />
          <span className="font-mono-tabular">{stars}</span>
        </div>
        {onOpenShop && (
          <button
            type="button"
            onClick={onOpenShop}
            className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#FFD23F]/50 bg-[#4A2F1F] px-3 text-sm font-bold hover:bg-[#5E3D28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F]"
          >
            <ShoppingBag className="h-4 w-4 text-[#FFD23F]" aria-hidden="true" />
            {t('shopTitle')}
          </button>
        )}

        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {OUTFITS.map((o) => {
            const unlocked = isOutfitUnlocked(o.id, stars, worlds, rushWon, owned);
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
                      ? 'border-[#FFD23F] bg-[#FFD23F]/12'
                      : 'border-[#FFF6D8]/12 bg-[#24170F]/60 hover:bg-[#4A2F1F] disabled:hover:bg-[#24170F]/60'
                  }`}
                >
                  <MonkeyPreview outfit={o.id} size={64} animate={wearing} dim={!unlocked} />
                  <span className="text-xs font-bold">{t(`outfit_${o.id}` as TKey)}</span>
                  <span className="flex items-center gap-1 text-[11px] text-[#C4AD8B]">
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
                        {o.price !== undefined
                          ? t('outfitInShop', { n: o.price })
                          : o.rush
                            ? t('outfitLockedRush')
                            : o.world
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
