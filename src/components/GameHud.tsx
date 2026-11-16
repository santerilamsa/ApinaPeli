import { ChevronLeft, ChevronRight, ArrowUp, Pause, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onTouchInput: (control: 'left' | 'right' | 'jump', pressed: boolean) => void;
}

export function GameHud({
  hud,
  muted,
  onToggleMute,
  onPause,
  onTouchInput,
}: GameHudProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Perimeter Status Clusters (<15% viewport height, no backdrop-filter over canvas) */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Hearts, Bananas, Score */}
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#3C7A47]/50 bg-[#0B1D13]/88 px-4 py-2.5 text-sm shadow-md">
          {/* Hearts */}
          <div className="flex items-center gap-1.5" aria-label={`Hearts: ${hud.hearts} of ${hud.maxHearts}`}>
            {Array.from({ length: hud.maxHearts }).map((_, i) => {
              const filled = i < hud.hearts;
              return (
                <svg
                  key={i}
                  viewBox="0 0 24 24"
                  className={`h-5 w-5 transition-transform duration-150 ${
                    filled ? 'text-[#FB7185] scale-100' : 'text-[#475569]/55 scale-90'
                  }`}
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              );
            })}
            <span className="ml-1 font-mono-tabular text-xs font-bold text-[#E2E8F0]">
              {hud.hearts}/{hud.maxHearts}
            </span>
          </div>

          <span className="h-4 w-px bg-[#F7F9F2]/15" aria-hidden="true" />

          {/* Bananas */}
          <div className="flex items-center gap-1.5" aria-label={`Bananas: ${hud.bananasCollected} of ${hud.bananasTotal}`}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path
                d="M4 6 C14 3, 20 10, 19 19 C13 13, 8 10, 4 6 Z"
                fill="#FACC15"
                stroke="#92400E"
                strokeWidth="1.6"
              />
            </svg>
            <span className="font-mono-tabular font-bold text-[#FEF08A]">
              {hud.bananasCollected}/{hud.bananasTotal}
            </span>
          </div>

          <span className="h-4 w-px bg-[#F7F9F2]/15" aria-hidden="true" />

          {/* Score */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#B7CEBC]">Score</span>
            <span className="font-mono-tabular font-bold text-[#F7F9F2]">
              {hud.score.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Top-Center: Clean Unboxed Stage Indicator & Boss Health Bar */}
        <div className="hidden md:flex flex-col items-center gap-2">
          <div className="flex flex-col items-center rounded-xl border border-[#3C7A47]/40 bg-[#0B1D13]/82 px-4 py-2 text-center shadow-md">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F7F9F2]">
              <span>Stage {hud.stageIndex + 1}/{hud.stageCount}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#FACC15]">{hud.stageName}</span>
            </div>
            {hud.checkpointReached && (
              <span className="text-xs font-medium text-[#6EE7B7]">
                Checkpoint Reached
              </span>
            )}
          </div>

          {hud.bossName && (
            <div
              className="flex flex-col items-center gap-1.5 rounded-xl border border-[#FB7185]/45 bg-[#0B1D13]/90 px-4 py-2 shadow-lg"
              aria-label={`${hud.bossName} HP ${hud.bossHp} of ${hud.bossMaxHp}`}
            >
              <div className="flex items-center gap-3 text-xs font-bold tracking-wide text-[#F7F9F2]">
                <span>{hud.bossName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[#FB7185]">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: hud.bossMaxHp }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-2.5 w-7 rounded-sm transition-colors duration-150 ${
                      i < hud.bossHp ? 'bg-[#EF4444]' : 'bg-[#334155]/70'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Mute & Pause Interactive Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute (M)' : 'Mute (M)'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#3C7A47]/50 bg-[#0B1D13]/88 text-[#F7F9F2] shadow-md transition-colors duration-150 hover:bg-[#193B27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            title="Pause (Esc)"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#3C7A47]/50 bg-[#0B1D13]/88 text-[#F7F9F2] shadow-md transition-colors duration-150 hover:bg-[#193B27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            <Pause className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile / Touch Controls (hidden on desktop mouse screens) */}
      <div className="pointer-events-auto flex items-end justify-between desktop:hidden pb-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Move Left"
            onPointerDown={() => onTouchInput('left', true)}
            onPointerUp={() => onTouchInput('left', false)}
            onPointerCancel={() => onTouchInput('left', false)}
            onPointerLeave={() => onTouchInput('left', false)}
            className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F7F9F2]/25 bg-[#0B1D13]/80 text-[#F7F9F2] active:bg-[#FACC15] active:text-[#0B1D13]"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>
          <button
            type="button"
            aria-label="Move Right"
            onPointerDown={() => onTouchInput('right', true)}
            onPointerUp={() => onTouchInput('right', false)}
            onPointerCancel={() => onTouchInput('right', false)}
            onPointerLeave={() => onTouchInput('right', false)}
            className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F7F9F2]/25 bg-[#0B1D13]/80 text-[#F7F9F2] active:bg-[#FACC15] active:text-[#0B1D13]"
          >
            <ChevronRight className="h-7 w-7" />
          </button>
        </div>

        <button
          type="button"
          aria-label="Jump"
          onPointerDown={() => onTouchInput('jump', true)}
          onPointerUp={() => onTouchInput('jump', false)}
          onPointerCancel={() => onTouchInput('jump', false)}
          onPointerLeave={() => onTouchInput('jump', false)}
          className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#FACC15]/60 bg-[#FACC15]/90 text-[#0B1D13] shadow-lg active:scale-95"
        >
          <ArrowUp className="h-8 w-8 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}
