import { useMemo, useState } from 'react';
import { loadStats } from '../game/achievements';
import { isOutfitUnlocked, loadOutfit, markOutfitChanged, OutfitId, saveOutfit } from '../game/outfits';
import { loadProgress, totalStars, treasureWorlds } from '../game/progress';
import { bananasEarned, buyItem, loadOwned, MAX_BANANAS, saveOwned, walletBalance } from '../game/shop';
import type { Records } from './records';
import { bananas3d, bossWorlds, maxBananas3d, stars3d } from './rewards';

/** Outfits and the banana wallet, shared with the 2D game and saved on the device. */
export function useCloset(records: Records) {
  const [progress] = useState(loadProgress);
  const [rushWon] = useState(() => loadStats().rushClears > 0);
  const [owned, setOwned] = useState<OutfitId[]>(loadOwned);
  const [chosen, setChosen] = useState<OutfitId>(loadOutfit);

  const found = useMemo(
    () => ({
      bananas: bananas3d(records),
      stars: totalStars(progress) + stars3d(records),
      worlds: [...treasureWorlds(progress), ...bossWorlds(records)],
      max: MAX_BANANAS + maxBananas3d(),
    }),
    [records, progress]
  );
  const wear = (id: OutfitId) => {
    setChosen(id);
    saveOutfit(id);
    markOutfitChanged(true);
  };

  return {
    stars: found.stars,
    worlds: found.worlds,
    rushWon,
    owned,
    /** What the monkey wears: the chosen outfit, if it is really unlocked. */
    outfit: isOutfitUnlocked(chosen, found.stars, found.worlds, rushWon, owned) ? chosen : ('classic' as OutfitId),
    balance: walletBalance(progress, owned, found.bananas),
    earned: bananasEarned(progress) + found.bananas,
    maxBananas: found.max,
    wear,
    /** Buys and puts on. Returns false if it could not be bought. */
    buy(id: OutfitId): boolean {
      const r = buyItem(progress, owned, id, found.bananas);
      if (!r.ok) return false;
      saveOwned(r.owned);
      setOwned(r.owned);
      wear(id);
      return true;
    },
  };
}
