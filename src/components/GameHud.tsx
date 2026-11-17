import { ChevronLeft, ChevronRight, ArrowUp, Magnet, Pause, Shield, Timer, Volume2, VolumeX, Zap } from 'lucide-react';
import { PointerEvent as ReactPointerEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { categoryOf, DAILY_INDEX, dailyTier, positionInCategory } from '../game/levels';
import { categoryName, t, TKey, useLang } from '../i18n';
import { formatTrialTime } from '../game/timeTrials';
import { HudSnapshot } from '../game/types';

type TouchControl = 'left' | 'right' | 'jump';

/**
 * An on-screen game button that holds while a finger is on it.
 * - The finger is captured on press, so sliding a little (or off the edge)
 *   does not release it; only lifting the finger or the system cancelling does.
 * - The hit area is bigger than the drawn button (invisible padding).
 * - No shrink-on-press: shrinking moved the edge out from under the finger,
 *   which used to release the jump instantly and cut it to a tiny hop.
 * - Long-press menus and focus are suppressed (they could cancel the touch on Android).
 */
function TouchButton({
  control,
  label,
  onTouchInput,
  children,
}: {
  control: TouchControl;
  label: string;
  onTouchInput: (control: TouchControl, pressed: boolean) => void;
  children: ReactNode;
}) {
  const [pressed, setPressed] = useState(false);
  const pointerId = useRef<number | null>(null);
  const isJump = control === 'jump';

  const release = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (pointerId.current !== e.pointerId) return;
    pointerId.current = null;
    setPressed(false);
    onTouchInput(control, false);
  };

  return (
    <button
      type="button"
      aria-label={label}
      tabIndex={-1}
      onPointerDown={(e) => {
        e.preventDefault();
        if (pointerId.current !== null) return; // already held by another finger
        pointerId.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Capture unsupported: up/cancel still release.
        }
        setPressed(true);
        onTouchInput(control, true);
        if (isJump) navigator.vibrate?.(8); // light tick on Android; ignored on iPhone
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      className="select-none p-2 [touch-action:none] [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent]"
    >
      {/* Round, see-through buttons: the game stays visible underneath, and a
          circle is easy to hit with a thumb. They light up while pressed. */}
      <span
        className={`flex items-center justify-center rounded-full border-2 transition-[background-color,transform] duration-75 [filter:drop-shadow(0_1px_2px_rgba(0,0,0,0.45))] ${
          isJump ? 'h-[84px] w-[84px]' : 'h-[72px] w-[72px]'
        } ${pressed ? 'scale-[1.04]' : ''} ${
          isJump
            ? pressed
              ? 'border-[#FEF08A] bg-[#FACC15]/70 text-[#0B1D13]'
              : 'border-[#FACC15]/80 bg-[#FACC15]/25 text-[#FEF9C3]'
            : pressed
              ? 'border-white bg-white/45 text-[#0B1D13]'
              : 'border-white/55 bg-white/12 text-white'
        }`}
      >
        {children}
      </span>
    </button>
  );
}

/** Small chips for the power-ups that are on right now. */
function PowerUpBadges({ hud }: { hud: HudSnapshot }) {
  const badges = [
    hud.magnetSeconds > 0 && {
      key: 'magnet',
      Icon: Magnet,
      label: `${hud.magnetSeconds}s`,
      aria: t('magnetLeft', { n: hud.magnetSeconds }),
      tone: 'border-[#FB7185]/60 text-[#FDA4AF]',
      warn: hud.magnetSeconds <= 2,
    },
    hud.speedSeconds > 0 && {
      key: 'speed',
      Icon: Zap,
      label: `${hud.speedSeconds}s`,
      aria: t('speedLeft', { n: hud.speedSeconds }),
      tone: 'border-[#F59E0B]/60 text-[#FCD34D]',
      warn: hud.speedSeconds <= 2,
    },
    hud.shield && {
      key: 'shield',
      Icon: Shield,
      label: t('shield'),
      aria: t('shieldReady'),
      tone: 'border-[#38BDF8]/60 text-[#7DD3FC]',
      warn: false,
    },
  ].filter(Boolean) as {
    key: string;
    Icon: typeof Magnet;
    label: string;
    aria: string;
    tone: string;
    warn: boolean;
  }[];

  if (badges.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2" role="status" aria-live="polite">
      {badges.map(({ key, Icon, label, aria, tone, warn }) => (
        <span
          key={key}
          aria-label={aria}
          className={`flex items-center gap-1.5 rounded-lg border bg-[#0B1D13]/88 px-2.5 py-1 text-xs font-bold shadow-md ${tone} ${
            warn ? 'animate-pulse' : ''
          }`}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono-tabular">{label}</span>
        </span>
      ))}
    </div>
  );
}

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onTouchInput: (control: 'left' | 'right' | 'jump', pressed: boolean) => void;
}

/** Card shown for a few seconds when a boss fight starts: name, title and how to hit it. */
function BossIntro({ hud }: { hud: HudSnapshot }) {
  const [shownFor, setShownFor] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const name = hud.bossName;

  useEffect(() => {
    if (!name) {
      setShownFor(null);
      return;
    }
    if (shownFor === name) return;
    setShownFor(name);
    setVisible(true);
    const id = window.setTimeout(() => setVisible(false), 2800);
    return () => window.clearTimeout(id);
    // Only a new boss (name appearing) starts the card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  if (!visible || !name || !hud.bossSpecies) return null;
  const species = hud.bossSpecies;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[22%] z-20 flex justify-center px-4" role="status" aria-live="polite">
      <div className="animate-toast-in flex max-w-sm flex-col items-center gap-1 rounded-2xl border-2 border-[#FB7185]/70 bg-[#0B1D13]/92 px-6 py-4 text-center shadow-2xl">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#FB7185]">
          {t('bossIntroLabel')}
          {hud.bossMega && <span className="rounded bg-[#FACC15] px-1.5 py-0.5 text-[10px] tracking-wider text-[#0B1D13]">MEGA</span>}
        </div>
        <div className="font-display text-2xl font-extrabold text-[#F7F9F2]">{name}</div>
        <div className="text-sm font-semibold text-[#FACC15]">{t(`bossTitle_${species}` as TKey)}</div>
        <div className="mt-1 text-xs text-[#C7DACB]">{t(`bossHint_${species}` as TKey)}</div>
      </div>
    </div>
  );
}

export function GameHud({
  hud,
  muted,
  onToggleMute,
  onPause,
  onTouchInput,
}: GameHudProps) {
  useLang();
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      <BossIntro hud={hud} />
      {/* Top Perimeter Status Clusters (<15% viewport height, no backdrop-filter over canvas) */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Hearts, Bananas, Score, then active power-ups */}
        <div className="flex flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#3C7A47]/50 bg-[#0B1D13]/88 px-4 py-2.5 text-sm shadow-md">
          {/* Hearts */}
          <div className="flex items-center gap-1.5" aria-label={t('hearts', { n: hud.hearts, max: hud.maxHearts })}>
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
          <div className="flex items-center gap-1.5" aria-label={t('bananasOf', { n: hud.bananasCollected, max: hud.bananasTotal })}>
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
            <span className="text-xs font-medium text-[#B7CEBC]">{t('score')}</span>
            <span className="font-mono-tabular font-bold text-[#F7F9F2]">
              {hud.score.toLocaleString()}
            </span>
          </div>
        </div>

        <PowerUpBadges hud={hud} />
        </div>

        {/* Top-Center: stage indicator (time trial: the clock, shown on phones too) and boss health */}
        <div className={`${hud.timeTrial ? 'flex' : 'hidden md:flex'} flex-col items-center gap-2`}>
          {hud.timeTrial && (
            <div
              className="flex flex-col items-center rounded-xl border border-[#F7F9F2]/30 bg-[#0B1D13]/90 px-4 py-1.5 text-center shadow-md"
              role="timer"
              aria-label={t('timeIs', { time: formatTrialTime(hud.trialMs) })}
            >
              <span className="flex items-center gap-1.5 font-mono-tabular text-xl font-bold text-[#F7F9F2]">
                <Timer className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
                {formatTrialTime(hud.trialMs).slice(0, -1)}
              </span>
              {hud.trialBestMs !== null && (
                <span
                  className={`font-mono-tabular text-xs font-semibold ${
                    hud.trialMs <= hud.trialBestMs ? 'text-[#6EE7B7]' : 'text-[#FB7185]'
                  }`}
                >
                  Best {formatTrialTime(hud.trialBestMs)}
                </span>
              )}
            </div>
          )}
          <div className={`${hud.timeTrial ? 'hidden' : 'flex'} flex-col items-center rounded-xl border border-[#3C7A47]/40 bg-[#0B1D13]/82 px-4 py-2 text-center shadow-md`}>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F7F9F2]">
              <span>
                {hud.stageIndex === DAILY_INDEX
                  ? t('dailyChallenge')
                  : `${categoryName(categoryOf(hud.stageIndex).id)} ${positionInCategory(hud.stageIndex) + 1}/${
                      categoryOf(hud.stageIndex).stages.length
                    }`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#FACC15]">
                {hud.stageIndex === DAILY_INDEX ? categoryName(dailyTier()) : hud.stageName}
              </span>
            </div>
            {hud.checkpointReached && (
              <span className="text-xs font-medium text-[#6EE7B7]">
                Checkpoint Reached
              </span>
            )}
          </div>

          {hud.bossName && (
            <div
              className={`${hud.timeTrial ? 'hidden md:flex' : 'flex'} flex-col items-center gap-1.5 rounded-xl border border-[#FB7185]/45 bg-[#0B1D13]/90 px-4 py-2 shadow-lg`}
              aria-label={t('bossHp', { name: hud.bossName, hp: hud.bossHp, max: hud.bossMaxHp })}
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
            aria-label={muted ? t('unmuteAudio') : t('muteAudio')}
            title={muted ? t('unmuteHint') : t('muteHint')}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#3C7A47]/50 bg-[#0B1D13]/88 text-[#F7F9F2] shadow-md transition-colors duration-150 hover:bg-[#193B27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label={t('pauseGame')}
            title={t('pauseHint')}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#3C7A47]/50 bg-[#0B1D13]/88 text-[#F7F9F2] shadow-md transition-colors duration-150 hover:bg-[#193B27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            <Pause className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile / Touch Controls (hidden on desktop mouse screens) */}
      <div className="pointer-events-auto flex items-end justify-between desktop:hidden">
        <div className="flex items-center">
          <TouchButton control="left" label={t('moveLeft')} onTouchInput={onTouchInput}>
            <ChevronLeft className="h-8 w-8" />
          </TouchButton>
          <TouchButton control="right" label={t('moveRight')} onTouchInput={onTouchInput}>
            <ChevronRight className="h-8 w-8" />
          </TouchButton>
        </div>

        <TouchButton control="jump" label={t('jump')} onTouchInput={onTouchInput}>
          <ArrowUp className="h-9 w-9 stroke-[2.5]" />
        </TouchButton>
      </div>
    </div>
  );
}
