import { Gem, Lock, Skull, Star } from 'lucide-react';
import { StageCategory, STAGES } from '../game/levels';
import { categoryTreasures, getStageRecord, Progress } from '../game/progress';
import { formatTrialTime, TrialBests } from '../game/timeTrials';
import { categoryName, t, TKey } from '../i18n';

/** Node spots along the winding path, in the 360 x 150 map box. */
const NODES: [number, number][] = [
  [40, 106],
  [110, 62],
  [180, 100],
  [250, 58],
  [320, 94],
];
const PATH = 'M40 106 Q75 58 110 62 T180 100 T250 58 T320 94';

/** Background silhouettes per world (jungle, swamp, mountains, temple). */
function Scenery({ id, hill, dark }: { id: StageCategory['id']; hill: string; dark: string }) {
  if (id === 'easy') {
    return (
      <g>
        <path d="M0 150 L0 110 Q60 80 120 108 T240 100 T360 104 L360 150 Z" fill={hill} opacity="0.75" />
        {[30, 95, 170, 230, 300, 345].map((x, i) => (
          <g key={x}>
            <rect x={x - 3} y={60 + (i % 2) * 10} width="6" height="60" fill={dark} opacity="0.55" />
            <circle cx={x} cy={56 + (i % 2) * 10} r={18 + (i % 3) * 3} fill={dark} opacity="0.5" />
          </g>
        ))}
      </g>
    );
  }
  if (id === 'medium') {
    return (
      <g>
        <rect x="0" y="118" width="360" height="32" fill={hill} opacity="0.6" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={20 + i * 62} y={124 + (i % 2) * 6} width="26" height="2" fill="#CCFBF1" opacity="0.45" />
        ))}
        {[22, 140, 290].map((x, i) => (
          <g key={x} stroke={dark} strokeLinecap="round" opacity="0.6">
            <line x1={x} y1="125" x2={x + 6 - i * 4} y2="40" strokeWidth="7" />
            <line x1={x + 3} y1="70" x2={x + 28} y2="52" strokeWidth="4" />
            <line x1={x + 4} y1="88" x2={x - 18} y2="74" strokeWidth="4" />
          </g>
        ))}
      </g>
    );
  }
  if (id === 'hard') {
    return (
      <g>
        {[
          [-20, 150, 70, 30, 160],
          [90, 150, 170, 18, 250],
          [200, 150, 290, 26, 380],
        ].map(([x1, y1, px, py, x2]) => (
          <g key={px}>
            <polygon points={`${x1},${y1} ${px},${py} ${x2},${y1}`} fill={hill} opacity="0.75" />
            <polygon
              points={`${px},${py} ${px + 16},${py + 22} ${px + 4},${py + 17} ${px - 8},${py + 24} ${px - 15},${py + 20}`}
              fill="#F8FAFC"
              opacity="0.9"
            />
          </g>
        ))}
      </g>
    );
  }
  return (
    <g fill={dark} opacity="0.55">
      {[0, 1, 2, 3, 4].map((k) => (
        <rect key={k} x={210 + k * 12} y={120 - k * 16} width={130 - k * 24} height="17" />
      ))}
      {[30, 80, 130].map((x, i) => (
        <g key={x}>
          <rect x={x} y={i === 1 ? 74 : 54} width="12" height={i === 1 ? 76 : 96} />
          <rect x={x + 34} y="54" width="12" height="96" />
          {i !== 1 && <rect x={x - 6} y="46" width="58" height="9" />}
        </g>
      ))}
    </g>
  );
}

interface WorldMapProps {
  category: StageCategory;
  progress: Progress;
  selectedStage: number;
  trial: boolean;
  trialBests: TrialBests;
  playable: (idx: number) => boolean;
  onSelectStage: (idx: number) => void;
}

/**
 * The stages of a category as a little illustrated world: a winding path with
 * five stops, the last one the boss. Locked stops show a padlock.
 */
export function WorldMap({ category, progress, selectedStage, trial, trialBests, playable, onSelectStage }: WorldMapProps) {
  const theme = STAGES[category.stages[0]].theme;
  const gradId = `wm-sky-${category.id}`;
  return (
    <div
      className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-[#F7F9F2]/15"
      role="group"
      aria-label={t('categoryStages', { category: categoryName(category.id) })}
    >
      <svg viewBox="0 0 360 150" className="block h-auto w-full" aria-hidden="true" preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={theme.skyTop} />
            <stop offset="1" stopColor={theme.skyBottom} />
          </linearGradient>
        </defs>
        <rect width="360" height="150" fill={`url(#${gradId})`} />
        <circle cx="300" cy="30" r="16" fill={theme.sunColor} opacity="0.7" />
        <Scenery id={category.id} hill={theme.midHillColor} dark={theme.trunkColor} />
        <path d={PATH} fill="none" stroke="#0B1D13" strokeOpacity="0.45" strokeWidth="9" strokeLinecap="round" />
        <path d={PATH} fill="none" stroke="#FDE68A" strokeWidth="3" strokeDasharray="7 7" strokeLinecap="round" />
      </svg>
      <div className="absolute left-2 top-1.5 rounded-md bg-[#0B1D13]/75 px-2 py-0.5 text-xs font-bold text-[#F7F9F2]">
        {t(`world_${category.id}` as TKey)}
      </div>
      <div className="absolute right-2 top-1.5 flex items-center gap-1 rounded-md bg-[#0B1D13]/75 px-2 py-0.5 text-xs font-bold text-[#FACC15]">
        <Gem className="h-3 w-3" aria-hidden="true" />
        {t('treasureCount', { n: categoryTreasures(progress, category.id), max: category.stages.length })}
      </div>

      {category.stages.map((idx, pos) => {
        const st = STAGES[idx];
        const [x, y] = NODES[pos];
        const unlocked = playable(idx);
        const active = selectedStage === idx;
        const rec = getStageRecord(progress, idx);
        const best = trialBests[idx];
        const boss = pos === category.stages.length - 1;
        const label = unlocked
          ? `${pos + 1}. ${st.name}`
          : trial
            ? t('stageLockedTrial', { n: pos + 1, name: st.name })
            : t('stageLocked', {
                n: pos + 1,
                name: st.name,
                prev: STAGES[category.stages[pos - 1]]?.name ?? t('previousStage'),
              });
        return (
          <div
            key={st.id}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: `${(x / 360) * 100}%`, top: `${(y / 150) * 100}%` }}
          >
            <button
              type="button"
              disabled={!unlocked}
              onClick={() => onSelectStage(idx)}
              aria-pressed={unlocked ? active : undefined}
              aria-label={label}
              title={st.name}
              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-base font-extrabold shadow-lg transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] disabled:cursor-not-allowed ${
                !unlocked
                  ? 'border-[#F7F9F2]/30 bg-[#0B1D13]/80 text-[#D8E6D9]/50'
                  : active
                    ? 'scale-110 border-[#FFFFFF] bg-[#FACC15] text-[#0B1D13]'
                    : rec.cleared
                      ? 'border-[#FACC15] bg-[#14532D] text-[#F7F9F2] hover:scale-105'
                      : 'border-[#F7F9F2] bg-[#193B27] text-[#F7F9F2] hover:scale-105'
              }`}
            >
              {!unlocked ? (
                <Lock className="h-4 w-4" aria-hidden="true" />
              ) : boss ? (
                <Skull className="h-5 w-5" aria-hidden="true" />
              ) : (
                pos + 1
              )}
            </button>
            {unlocked && (
              <div className="mt-0.5 rounded-md bg-[#0B1D13]/75 px-1 py-px">
                {trial ? (
                  <span className="font-mono-tabular text-[10px] font-semibold text-[#F7F9F2]">
                    {best ? formatTrialTime(best.timeMs) : '–:––'}
                  </span>
                ) : (
                  <span className="flex items-center gap-px" aria-hidden="true">
                    {[rec.cleared, rec.allBananas, rec.noHit].map((on, i) => (
                      <Star
                        key={i}
                        className={`h-2.5 w-2.5 ${on ? 'fill-[#FACC15] text-[#FACC15]' : 'text-[#F7F9F2]/40'}`}
                      />
                    ))}
                    {rec.treasure && <Gem className="ml-0.5 h-2.5 w-2.5 text-[#FDE047]" />}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
