import { Gem, Lock, Skull, Star } from 'lucide-react';
import { StageCategory, STAGES } from '../game/levels';
import { categoryTreasures, getStageRecord, Progress } from '../game/progress';
import { formatTrialTime, TrialBests } from '../game/timeTrials';
import { categoryName, t, TKey } from '../i18n';

/** Map box: 360 wide, 200 high (two rows of stops snake across it). */
const MAP_W = 360;
const MAP_H = 200;

/**
 * Stops along a winding path: one row for up to 5 stages, otherwise a snake of
 * two rows (left to right, then back) so the buttons never crowd on a phone.
 */
function layout(n: number): { nodes: [number, number][]; path: string } {
  if (n <= 5) {
    const nodes: [number, number][] = Array.from({ length: n }, (_, i) => [
      40 + (i * 280) / Math.max(1, n - 1),
      i % 2 === 0 ? 150 : 108,
    ]);
    const path = nodes.map(([x, y], i) => (i === 0 ? `M${x} ${y}` : `L${x} ${y}`)).join(' ');
    return { nodes, path };
  }
  const top = Math.ceil(n / 2);
  const bottom = n - top;
  const xs = (k: number, count: number) => 45 + (k * 270) / Math.max(1, count - 1);
  const nodes: [number, number][] = [];
  for (let i = 0; i < top; i++) nodes.push([xs(i, top), i % 2 === 0 ? 62 : 48]);
  for (let i = 0; i < bottom; i++) nodes.push([xs(bottom - 1 - i, bottom), i % 2 === 0 ? 158 : 144]);
  const pts = nodes.map(([x, y]) => `${x} ${y}`);
  const path = `M${pts[0]} ` + pts.slice(1).map((p, i) => (i === top - 1 ? `C 360 80 360 140 ${p}` : `L${p}`)).join(' ');
  return { nodes, path };
}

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
  if (id === 'dark') {
    return (
      <g>
        <rect x="0" y="-50" width="360" height="200" fill="#000000" opacity="0.45" />
        {[30, 90, 150, 210, 270, 330].map((x, i) => (
          <polygon key={x} points={`${x - 12},-50 ${x},${-10 + (i % 3) * 14} ${x + 12},-50`} fill={dark} opacity="0.9" />
        ))}
        {[[60, 120], [180, 110], [300, 125]].map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="22" fill="#FDBA74" opacity="0.25" />
            <rect x={x - 2} y={y} width="4" height="28" fill="#44403C" />
            <ellipse cx={x} cy={y - 3} rx="4" ry="7" fill="#F97316" />
          </g>
        ))}
        {[[120, 60], [240, 50], [330, 80]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3" fill="#D9F99D" />
        ))}
      </g>
    );
  }
  if (id === 'water') {
    return (
      <g>
        <rect x="0" y="95" width="360" height="55" fill="#0EA5E9" opacity="0.55" />
        <path d="M0 95 Q30 90 60 95 T120 95 T180 95 T240 95 T300 95 T360 95" stroke="#E0F2FE" strokeWidth="2" fill="none" />
        {[[50, 140], [140, 145], [260, 138]].map(([x, y]) => (
          <g key={x} fill="#F472B6" opacity="0.8">
            <rect x={x - 3} y={y - 22} width="6" height="22" />
            <rect x={x - 12} y={y - 14} width="5" height="14" />
            <rect x={x + 8} y={y - 18} width="5" height="18" />
          </g>
        ))}
        <ellipse cx="300" cy="95" rx="40" ry="10" fill="#E9D8A6" />
        <path d="M300 90 Q310 60 304 40" stroke="#7C5A3A" strokeWidth="4" fill="none" />
        <ellipse cx="304" cy="42" rx="18" ry="5" fill="#2E7D5B" />
      </g>
    );
  }
  if (id === 'climb') {
    return (
      <g>
        {['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'].map((c, k) => (
          <path key={c} d={`M ${70 + k * 6} 150 A ${110 - k * 6} ${110 - k * 6} 0 0 1 ${290 - k * 6} 150`} stroke={c} strokeWidth="5" fill="none" opacity="0.45" />
        ))}
        <path d="M0 150 L0 100 Q50 70 100 100 L100 150 Z" fill={hill} opacity="0.9" />
        <path d="M240 150 L240 60 Q300 30 360 60 L360 150 Z" fill={hill} opacity="0.9" />
        {[[40, 92], [80, 96], [270, 50], [320, 46]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="16" fill={dark} opacity="0.35" />
        ))}
        {[[150, 30], [200, 50]].map(([x, y]) => (
          <g key={x} fill="#FFFFFF" opacity="0.85">
            <circle cx={x} cy={y} r="12" />
            <circle cx={x + 14} cy={y - 6} r="15" />
            <circle cx={x + 30} cy={y} r="12" />
          </g>
        ))}
      </g>
    );
  }
  if (id === 'mythic') {
    return (
      <g>
        {[20, 70, 120, 170, 220, 270, 320].map((x, i) => (
          <polygon key={x} points={`${x - 10},0 ${x},${30 + (i % 3) * 14} ${x + 10},0`} fill="#E0F2FE" opacity="0.8" transform="translate(0 -50)" />
        ))}
        <rect x="140" y="20" width="50" height="130" fill="#F0F9FF" opacity="0.35" />
        {[60, 250, 310].map((x, i) => (
          <polygon key={x} points={`${x - 14},150 ${x},${95 - i * 10} ${x + 14},150`} fill={hill} opacity="0.85" />
        ))}
        <rect x="0" y="138" width="360" height="12" fill="#BAE6FD" opacity="0.5" />
      </g>
    );
  }
  if (id === 'legend') {
    return (
      <g>
        <polygon points="70,150 180,34 290,150" fill={hill} opacity="0.85" />
        <polygon points="160,40 200,40 190,60 170,60" fill="#F97316" opacity="0.9" />
        <path d="M180 40 Q175 80 160 150" stroke="#F97316" strokeWidth="4" fill="none" opacity="0.8" />
        <path d="M184 44 Q200 90 220 150" stroke="#FACC15" strokeWidth="3" fill="none" opacity="0.6" />
        {[150, 175, 200].map((x, i) => (
          <circle key={x} cx={x + i * 4} cy={22 - i * 6} r={8 + i * 3} fill="#57534E" opacity={0.5 - i * 0.1} />
        ))}
        <rect x="0" y="138" width="360" height="12" fill="#F97316" opacity="0.35" />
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
  const { nodes, path } = layout(category.stages.length);
  const gradId = `wm-sky-${category.id}`;
  return (
    <div
      className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-[#F7F9F2]/15"
      role="group"
      aria-label={t('categoryStages', { category: categoryName(category.id) })}
    >
      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="block h-auto w-full" aria-hidden="true" preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={theme.skyTop} />
            <stop offset="1" stopColor={theme.skyBottom} />
          </linearGradient>
        </defs>
        <rect width={MAP_W} height={MAP_H} fill={`url(#${gradId})`} />
        <circle cx="300" cy="30" r="16" fill={theme.sunColor} opacity="0.7" />
        <g transform={`translate(0 ${MAP_H - 150})`}>
          <Scenery id={category.id} hill={theme.midHillColor} dark={theme.trunkColor} />
        </g>
        <path d={path} fill="none" stroke="#0B1D13" strokeOpacity="0.45" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <path d={path} fill="none" stroke="#FDE68A" strokeWidth="3" strokeDasharray="7 7" strokeLinecap="round" strokeLinejoin="round" />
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
        const [x, y] = nodes[pos];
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
            style={{ left: `${(x / MAP_W) * 100}%`, top: `${(y / MAP_H) * 100}%` }}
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
