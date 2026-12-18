import { useState } from 'react';
import { Check, ShoppingBag, X } from 'lucide-react';
import { OutfitId } from '../game/outfits';
import { SHOP_ITEMS } from '../game/shop';
import { t, TKey, useLang } from '../i18n';
import { MonkeyPreview } from './MonkeyPreview';

/** The HUD's banana, for prices and the wallet. */
export function BananaIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4 6 C14 3, 20 10, 19 19 C13 13, 8 10, 4 6 Z" fill="#FFD23F" stroke="#92400E" strokeWidth="1.6" />
    </svg>
  );
}

interface ShopPanelProps {
  /** Bananas left to spend. */
  balance: number;
  /** Bananas counted so far (best run of each stage) and the most there are. */
  earned: number;
  maxBananas: number;
  owned: OutfitId[];
  current: OutfitId;
  onBuy: (id: OutfitId) => void;
  onWear: (id: OutfitId) => void;
  onClose: () => void;
}

/** Tähtikauppa: buy outfits with bananas. Buying takes two taps (buy, then confirm). */
export function ShopPanel({ balance, earned, maxBananas, owned, current, onBuy, onWear, onClose }: ShopPanelProps) {
  useLang();
  const [confirming, setConfirming] = useState<OutfitId | null>(null);
  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto overscroll-contain [touch-action:pan-y] bg-[#140C07]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="m-auto w-full max-w-md rounded-2xl border border-[#8A5A33]/60 bg-[#2E1D14] p-5 text-[#FFF6D8] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="shop-title" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <ShoppingBag className="h-6 w-6 text-[#FFD23F]" aria-hidden="true" />
            {t('shopTitle')}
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
        <p className="mt-2 text-sm text-[#E9D9B8]">{t('shopPitch')}</p>

        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#FFD23F]/40 bg-[#24170F]/70 px-3 py-2">
          <span className="flex flex-col">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[#C4AD8B]">{t('shopBalance')}</span>
            <span className="flex items-center gap-1.5">
              <BananaIcon className="h-6 w-6" />
              <span className="font-mono-tabular font-display text-2xl text-[#FEF08A]" data-testid="shop-balance">
                {balance.toLocaleString()}
              </span>
            </span>
          </span>
          <span className="text-right text-xs font-semibold text-[#C4AD8B]">
            {t('shopEarned', { n: earned.toLocaleString(), max: maxBananas.toLocaleString() })}
          </span>
        </div>

        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SHOP_ITEMS.map((o) => {
            const price = o.price ?? 0;
            const have = owned.includes(o.id);
            const wearing = o.id === current;
            const affordable = balance >= price;
            const asking = confirming === o.id;
            return (
              <li
                key={o.id}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-center ${
                  wearing ? 'border-[#FFD23F] bg-[#FFD23F]/12' : 'border-[#FFF6D8]/12 bg-[#24170F]/60'
                }`}
              >
                <MonkeyPreview outfit={o.id} size={72} animate={wearing || asking} dim={!have && !affordable} />
                <span className="text-sm font-bold">{t(`outfit_${o.id}` as TKey)}</span>
                {!have && (
                  <span className="flex items-center gap-1 text-xs font-bold text-[#FEF08A]">
                    <BananaIcon className="h-4 w-4" />
                    <span className="font-mono-tabular">{price.toLocaleString()}</span>
                  </span>
                )}
                {have ? (
                  <button
                    type="button"
                    disabled={wearing}
                    onClick={() => onWear(o.id)}
                    className="flex min-h-[40px] w-full items-center justify-center gap-1 rounded-lg border border-[#6EE7B7]/40 bg-[#14532D]/50 px-2 text-xs font-bold text-[#D1FAE5] hover:bg-[#14532D] disabled:cursor-default disabled:hover:bg-[#14532D]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6EE7B7]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {wearing ? t('outfitWearing') : t('shopWear')}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => {
                      if (asking) {
                        setConfirming(null);
                        onBuy(o.id);
                      } else {
                        setConfirming(o.id);
                      }
                    }}
                    onBlur={() => asking && setConfirming(null)}
                    className={`min-h-[40px] w-full rounded-lg px-2 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD23F] disabled:cursor-not-allowed ${
                      asking
                        ? 'bg-[#FFD23F] text-[#3B2414] hover:bg-[#FDE68A]'
                        : 'border border-[#FFD23F]/50 bg-[#4A2F1F] text-[#FFF6D8] hover:bg-[#5E3D28] disabled:border-[#FFF6D8]/10 disabled:bg-transparent disabled:text-[#C4AD8B]'
                    }`}
                  >
                    {asking
                      ? t('shopConfirm', { n: price.toLocaleString() })
                      : affordable
                        ? t('shopBuy')
                        : t('shopNeedMore', { n: (price - balance).toLocaleString() })}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
