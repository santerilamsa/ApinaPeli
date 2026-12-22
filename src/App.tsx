/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { AccountPanel } from './components/AccountPanel';
import { GameModal } from './components/GameModal';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsPanel } from './components/SettingsPanel';
import { AchievementsPanel } from './components/AchievementsPanel';
import { WardrobePanel } from './components/WardrobePanel';
import { ShopPanel } from './components/ShopPanel';
import { bananasEarned, buyItem, loadOwned, MAX_BANANAS, mergeOwned, saveOwned, walletBalance } from './game/shop';
import { isOutfitUnlocked, loadOutfit, markOutfitChanged, outfitChanged, OutfitId, saveOutfit } from './game/outfits';
import { loadRecords } from './game3d/records';
import { bananas3d, bossWorlds, maxBananas3d, stars3d } from './game3d/rewards';
import { AchievementToast } from './components/AchievementToast';
import {
  AchievementId,
  evaluateAchievements,
  loadAchievements,
  loadStats,
  mergeStats,
  saveAchievements,
  saveStats,
  Stats,
} from './game/achievements';
import type { GameEvent } from './game/engine';
import { TitleScreen } from './components/TitleScreen';
import { soundFX } from './game/audio';
import { startGamepadSupport } from './game/gamepad';
import { PlatformerEngine } from './game/engine';
import { categoryOf, DAILY_INDEX, setDailyStage, STAGES } from './game/levels';
import { fasterRush, isBossRushUnlocked } from './game/bossRush';
import { getDaily, loadDailyBest, saveDailyBest } from './game/daily';
import {
  getStageRecord,
  isStageUnlocked,
  loadProgress,
  mergeProgress,
  nextStageInCategory,
  nextStageToPlay,
  Progress,
  recordStageClear,
  saveProgress,
  totalStars,
  treasureWorlds,
  StageRecord,
} from './game/progress';
import { loadTrialBests, recordTrialRun, TrialBests } from './game/timeTrials';
import { GameState, HudSnapshot, StageSummary } from './game/types';
import {
  AccountState,
  accountsEnabled,
  loadCloudSave,
  saveCloudSave,
  watchAccount,
} from './lib/account';
import { leaderboardEnabled, loadNickname, NICKNAME_EVENT, saveNickname } from './lib/leaderboard';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

/** Overlay panel shown above the title screen or the stage clear modal. */
type Panel =
  | { kind: 'leaderboard'; stage: number; board: LeaderboardBoard }
  | { kind: 'account' }
  | { kind: 'settings' }
  | { kind: 'achievements' }
  | { kind: 'wardrobe' }
  | { kind: 'shop' }
  | null;

export type LeaderboardBoard = 'score' | 'time' | 'daily' | 'rush';
export type PlayMode = 'adventure' | 'trial';

const BEST_SCORE_KEY = 'canopy_dash_best_score_v1';

function readStoredBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeStoredBestScore(score: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * On touch devices played in a browser tab (not the installed app), go full
 * screen so the status bar and address bar don't eat the view. Android Chrome
 * supports this; iPhone Safari doesn't, and there it simply does nothing.
 * Must run inside a tap handler.
 */
function enterFullscreenOnTouch(): void {
  try {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const installed = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
    const el = document.documentElement;
    if (!coarse || installed || document.fullscreenElement || !el.requestFullscreen) return;
    el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  } catch {
    // Not supported: keep playing in the normal view.
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PlatformerEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  // The saved record as it was before the latest clear, so the modal can mark newly earned stars.
  const [recordBeforeClear, setRecordBeforeClear] = useState<StageRecord | null>(null);
  const [selectedStage, setSelectedStage] = useState<number>(() => nextStageToPlay(loadProgress()));
  const [bestScore, setBestScore] = useState<number>(() => readStoredBestScore());
  const [muted, setMuted] = useState<boolean>(() => soundFX.isMuted());
  const [summary, setSummary] = useState<StageSummary | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    bestScore: readStoredBestScore(),
    hearts: 3,
    maxHearts: 3,
    bananasCollected: 0,
    bananasTotal: STAGES[0].bananas.length,
    stageIndex: 0,
    stageCount: STAGES.length,
    stageName: STAGES[0].name,
    checkpointReached: false,
    elapsedSeconds: 0,
    bossName: null,
    bossHp: 0,
    bossMaxHp: 0,
    magnetSeconds: 0,
    speedSeconds: 0,
    shield: false,
    timeTrial: false,
    trialMs: 0,
    trialBestMs: null,
    rush: null,
  });

  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  const selectedStageRef = useRef<number>(selectedStage);
  selectedStageRef.current = selectedStage;

  const [panel, setPanel] = useState<Panel>(null);

  // Time trial
  const [mode, setMode] = useState<PlayMode>('adventure');
  const modeRef = useRef<PlayMode>(mode);
  modeRef.current = mode;
  const [trialBests, setTrialBests] = useState<TrialBests>(() => loadTrialBests());
  const trialBestsRef = useRef<TrialBests>(trialBests);
  trialBestsRef.current = trialBests;
  // Best time before the run that just finished, so the result screen can compare.
  const [trialPrevBestMs, setTrialPrevBestMs] = useState<number | null>(null);
  // Today's daily challenge best on this device (null = not cleared today)
  const [dailyBest, setDailyBest] = useState<number | null>(() => loadDailyBest(getDaily().key));
  const panelOpenRef = useRef(false);
  panelOpenRef.current = panel !== null;

  const [account, setAccount] = useState<AccountState>({ kind: accountsEnabled ? 'loading' : 'guest' });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const accountRef = useRef<AccountState>(account);
  accountRef.current = account;

  const bestScoreRef = useRef<number>(bestScore);
  bestScoreRef.current = bestScore;

  // Engine callbacks are registered once, so they read the latest progress through a ref.
  const progressRef = useRef<Progress>(progress);
  progressRef.current = progress;

  // --- Stats & achievements ---
  const statsRef = useRef<Stats>(loadStats());
  const [achievements, setAchievements] = useState<AchievementId[]>(() => loadAchievements());
  const achievementsRef = useRef<AchievementId[]>(achievements);
  achievementsRef.current = achievements;
  const [toasts, setToasts] = useState<AchievementId[]>([]);

  // Boss rush: wins and best time (kept in stats, so the cloud save carries them)
  const [rushStats, setRushStats] = useState(() => ({ clears: statsRef.current.rushClears, bestMs: statsRef.current.rushBestMs }));
  const rushWonRef = useRef(rushStats.clears > 0);
  rushWonRef.current = rushStats.clears > 0;
  const [rushPrevBestMs, setRushPrevBestMs] = useState<number | null>(null);
  const [rushRewardNew, setRushRewardNew] = useState(false);

  // Outfit: chosen look, only if its star requirement is met
  const [outfit, setOutfit] = useState<OutfitId>(() => loadOutfit());
  // What the 3D levels have paid so far (they are played on another page)
  const [found3d] = useState(() => {
    const r = loadRecords();
    return { stars: stars3d(r), bananas: bananas3d(r), worlds: bossWorlds(r) };
  });
  // Shop outfits bought with bananas
  const [owned, setOwned] = useState<OutfitId[]>(() => loadOwned());
  const ownedRef = useRef<OutfitId[]>(owned);
  ownedRef.current = owned;

  // Experimental 2.5D look (saved on this device)
  const [depth, setDepth] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('canopy_dash_depth_v1') === '1';
    } catch {
      return false;
    }
  });
  const depthRef = useRef(depth);
  depthRef.current = depth;
  useEffect(() => {
    engineRef.current?.setDepth(depth);
    try {
      window.localStorage.setItem('canopy_dash_depth_v1', depth ? '1' : '0');
    } catch {
      // ignore
    }
  }, [depth]);
  // PS5 / Xbox controllers: buttons arrive as keyboard events
  useEffect(() => startGamepadSupport(), []);

  // Assist mode (saved on this device)
  const [assist, setAssist] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('canopy_dash_assist_v1') === '1';
    } catch {
      return false;
    }
  });
  const assistRef = useRef(assist);
  assistRef.current = assist;
  useEffect(() => {
    engineRef.current?.setAssist(assist);
    try {
      window.localStorage.setItem('canopy_dash_assist_v1', assist ? '1' : '0');
    } catch {
      // ignore
    }
  }, [assist]);
  const outfitRef = useRef<OutfitId>(outfit);
  outfitRef.current = outfit;
  const statsSavedAt = useRef(0);

  /** Unlocks any achievement whose rule is now met; `announce` shows a toast for each. */
  const checkAchievements = useCallback((announce: boolean) => {
    const met = evaluateAchievements({
      stats: statsRef.current,
      progress: progressRef.current,
      trials: trialBestsRef.current,
    });
    const fresh = met.filter((id) => !achievementsRef.current.includes(id));
    if (fresh.length === 0) return;
    const all = [...achievementsRef.current, ...fresh];
    achievementsRef.current = all;
    saveAchievements(all);
    setAchievements(all);
    if (announce) setToasts((q) => [...q, ...fresh]);
  }, []);

  const dismissToast = useCallback(() => setToasts((q) => q.slice(1)), []);

  const persistStats = useCallback((force: boolean) => {
    const now = Date.now();
    if (!force && now - statsSavedAt.current < 3000) return;
    statsSavedAt.current = now;
    saveStats(statsRef.current);
  }, []);

  const onGameEvent = useCallback(
    (ev: GameEvent) => {
      const s = statsRef.current;
      if (ev === 'banana') s.bananas += 1;
      else if (ev === 'enemyStomp') s.stomps += 1;
      else if (ev === 'bossDefeated') s.bosses += 1;
      else if (ev === 'wallJump') s.wallJumps += 1;
      else if (ev === 'shieldBlock') s.shieldBlocks += 1;
      persistStats(false);
      checkAchievements(true);
    },
    [checkAchievements, persistStats]
  );
  const onGameEventRef = useRef(onGameEvent);
  onGameEventRef.current = onGameEvent;

  useEffect(() => {
    const wearable = isOutfitUnlocked(outfit, totalStars(progress) + found3d.stars, [...treasureWorlds(progress), ...found3d.worlds], rushStats.clears > 0, owned)
      ? outfit
      : 'classic';
    engineRef.current?.setOutfit(wearable);
  }, [outfit, progress, rushStats, owned, found3d]);

  // Progress made before achievements existed unlocks them quietly (no toast flood).
  useEffect(() => {
    checkAchievements(false);
  }, [checkAchievements]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const initialBest = readStoredBestScore();

    const recordClear = (stageSummary: StageSummary) => {
      const before = progressRef.current;
      const after = recordStageClear(before, stageSummary);
      progressRef.current = after;
      saveProgress(after);
      setRecordBeforeClear(getStageRecord(before, stageSummary.stageIndex));
      setProgress(after);
      persistStats(true);
      checkAchievements(true);
      pushCloudSaveRef.current({ bestScore: Math.max(bestScoreRef.current, stageSummary.score) });
    };

    const engine = new PlatformerEngine(
      canvas,
      {
        onStateChange: (nextState) => {
          setGameState(nextState);
        },
        onEvent: (ev) => onGameEventRef.current(ev),
        onHudUpdate: (nextHud) => {
          setHud(nextHud);
          setBestScore((prev) => (nextHud.bestScore > prev ? nextHud.bestScore : prev));
        },
        onStageClear: (stageSummary) => {
          if (stageSummary.rush) {
            // Boss rush won: count it, keep the fastest time; the first win unlocks its outfit.
            const s = statsRef.current;
            setRushPrevBestMs(s.rushBestMs > 0 ? s.rushBestMs : null);
            setRushRewardNew(s.rushClears === 0);
            s.rushClears += 1;
            s.rushBestMs = fasterRush(s.rushBestMs, stageSummary.timeMs);
            setRushStats({ clears: s.rushClears, bestMs: s.rushBestMs });
            persistStats(true);
            checkAchievements(true);
            pushCloudSaveRef.current();
            setSummary(stageSummary);
            return;
          }
          if (stageSummary.daily) {
            // Daily challenge: its own best and leaderboard; no stars or unlocks.
            const key = getDaily().key;
            saveDailyBest(key, stageSummary.stageScore);
            setDailyBest(loadDailyBest(key));
            if (!statsRef.current.dailyDays.includes(key)) statsRef.current.dailyDays.push(key);
            persistStats(true);
            checkAchievements(true);
            setSummary(stageSummary);
            return;
          }
          if (stageSummary.timeTrial) {
            // Time trials don't award stars or score; they keep the fastest run.
            const prev = trialBestsRef.current[stageSummary.stageIndex];
            setTrialPrevBestMs(prev ? prev.timeMs : null);
            if (stageSummary.ghost) {
              const { bests, improved } = recordTrialRun(trialBestsRef.current, stageSummary.ghost);
              if (improved) {
                trialBestsRef.current = bests;
                setTrialBests(bests);
                engineRef.current?.setGhostToBeat(stageSummary.ghost);
              }
            }
            persistStats(true);
            checkAchievements(true);
            setSummary(stageSummary);
            return;
          }
          recordClear(stageSummary);
          setSummary(stageSummary);
          setBestScore((prev) => (stageSummary.score > prev ? stageSummary.score : prev));
        },
        onVictory: (stageSummary) => {
          recordClear(stageSummary);
          setSummary(stageSummary);
          setBestScore((prev) => (stageSummary.score > prev ? stageSummary.score : prev));
        },
        onGameOver: (stageSummary) => {
          persistStats(true);
          setSummary(stageSummary);
          setBestScore((prev) => (stageSummary.score > prev ? stageSummary.score : prev));
        },
      },
      initialBest
    );

    engineRef.current = engine;
    // Settings chosen earlier: the effects that sync them ran before the engine existed.
    engine.setDepth(depthRef.current);
    engine.setAssist(assistRef.current);
    engine.setOutfit(
      isOutfitUnlocked(
        outfitRef.current,
        totalStars(progressRef.current),
        treasureWorlds(progressRef.current),
        rushWonRef.current,
        ownedRef.current
      )
        ? outfitRef.current
        : 'classic'
    );

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (bestScore > 0) {
      writeStoredBestScore(bestScore);
    }
  }, [bestScore]);

  // --- Cloud save (signed-in players only) ---

  /** Uploads this device's progress, best score and nickname to the player's cloud save. */
  const pushCloudSave = useCallback((overrides?: { bestScore?: number }) => {
    const acc = accountRef.current;
    if (acc.kind !== 'member') return;
    setSyncStatus('syncing');
    saveCloudSave(acc.uid, {
      progress: progressRef.current,
      bestScore: overrides?.bestScore ?? bestScoreRef.current,
      nickname: loadNickname(),
      outfit: outfitRef.current,
      stats: statsRef.current,
      achievements: achievementsRef.current,
      shop: ownedRef.current,
    })
      .then(() => setSyncStatus('synced'))
      .catch(() => setSyncStatus('error'));
  }, []);
  // The engine callbacks are created once, so they reach the latest version through a ref.
  const pushCloudSaveRef = useRef(pushCloudSave);
  pushCloudSaveRef.current = pushCloudSave;

  /** On sign-in: merge this device and the cloud save, and keep the result on both. */
  const syncWithCloud = useCallback(async (uid: string) => {
    setSyncStatus('syncing');
    try {
      const cloud = await loadCloudSave(uid);
      const acc = accountRef.current;
      if (acc.kind !== 'member' || acc.uid !== uid) return;

      const merged = mergeProgress(progressRef.current, cloud?.progress ?? {});
      const best = Math.max(bestScoreRef.current, cloud?.bestScore ?? 0);
      // The account's nickname wins, so it is the same on every device.
      const nickname = cloud?.nickname ?? loadNickname();

      progressRef.current = merged;
      saveProgress(merged);
      setProgress(merged);
      setSelectedStage((sel) => (isStageUnlocked(merged, sel) ? sel : nextStageToPlay(merged)));
      bestScoreRef.current = best;
      setBestScore(best);
      engineRef.current?.raiseBestScore(best);
      if (nickname && nickname !== loadNickname()) saveNickname(nickname, { silent: true });

      // Stats: higher counters win; achievements: union; outfit: the account's choice.
      const stats = mergeStats(statsRef.current, cloud?.stats ?? statsRef.current);
      statsRef.current = stats;
      saveStats(stats);
      setRushStats({ clears: stats.rushClears, bestMs: stats.rushBestMs });
      const ach = Array.from(new Set([...achievementsRef.current, ...(cloud?.achievements ?? [])]));
      achievementsRef.current = ach;
      saveAchievements(ach);
      setAchievements(ach);
      // Shop: items bought on either device.
      const bought = mergeOwned(ownedRef.current, cloud?.shop ?? []);
      ownedRef.current = bought;
      saveOwned(bought);
      setOwned(bought);
      const look = outfitChanged() ? outfitRef.current : (cloud?.outfit ?? outfitRef.current);
      outfitRef.current = look;
      saveOutfit(look);
      setOutfit(look);

      await saveCloudSave(uid, {
        progress: merged,
        bestScore: best,
        nickname,
        outfit: look,
        stats,
        achievements: ach,
        shop: bought,
      });
      markOutfitChanged(false);
      setSyncStatus('synced');
    } catch {
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!accountsEnabled) return;
    let syncedUid: string | null = null;
    return watchAccount((state) => {
      accountRef.current = state;
      setAccount(state);
      if (state.kind === 'member') {
        if (state.uid !== syncedUid) {
          syncedUid = state.uid;
          void syncWithCloud(state.uid);
        }
      } else {
        syncedUid = null;
        setSyncStatus('idle');
      }
    });
  }, [syncWithCloud]);

  // A nickname change anywhere in the UI goes to the cloud save too.
  useEffect(() => {
    const onNickname = () => pushCloudSave();
    window.addEventListener(NICKNAME_EVENT, onNickname);
    return () => window.removeEventListener(NICKNAME_EVENT, onNickname);
  }, [pushCloudSave]);

  const handleToggleMute = useCallback(() => {
    const nowMuted = soundFX.toggleMute();
    setMuted(nowMuted);
  }, []);

  const handleStart = useCallback((stageIdx: number) => {
    if (!isStageUnlocked(progressRef.current, stageIdx)) return;
    enterFullscreenOnTouch();
    setSummary(null);
    engineRef.current?.startNewGame(stageIdx);
  }, []);

  /** Time trials open per stage once it has been cleared in adventure mode. */
  /** Today's generated stage, same for everyone. */
  const handleStartDaily = useCallback(() => {
    const daily = getDaily();
    setDailyStage(daily.stage, daily.tier);
    enterFullscreenOnTouch();
    setSummary(null);
    engineRef.current?.startNewGame(DAILY_INDEX);
  }, []);

  /** Every world's boss in a row; opens once a stage of every world is cleared. */
  const handleStartRush = useCallback(() => {
    if (!isBossRushUnlocked(progressRef.current)) return;
    enterFullscreenOnTouch();
    setSummary(null);
    setRushRewardNew(false);
    engineRef.current?.startBossRush();
  }, []);

  const handleStartTrial = useCallback((stageIdx: number) => {
    if (!getStageRecord(progressRef.current, stageIdx).cleared) return;
    enterFullscreenOnTouch();
    setSummary(null);
    engineRef.current?.startTimeTrial(stageIdx, trialBestsRef.current[stageIdx] ?? null);
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pause();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resume();
  }, []);

  const handleRestartStage = useCallback(() => {
    setSummary(null);
    engineRef.current?.restartCurrentStage();
  }, []);

  const handleNextStage = useCallback(() => {
    setSummary(null);
    engineRef.current?.advanceNextStage();
  }, []);

  const summaryRef = useRef<StageSummary | null>(null);
  summaryRef.current = summary;

  /** After finishing a category: replay it from its first stage. */
  const handlePlayAgain = useCallback(() => {
    const done = summaryRef.current;
    setSummary(null);
    engineRef.current?.startNewGame(done ? categoryOf(done.stageIndex).stages[0] : 0);
  }, []);

  const handleBackToTitle = useCallback(() => {
    const done = summaryRef.current;
    setSummary(null);
    // Stay in the category just played, on its next stage to play.
    setSelectedStage((sel) => {
      if (done?.timeTrial || done?.daily || done?.rush) return sel;
      const cat = categoryOf(done ? done.stageIndex : sel).id;
      return nextStageInCategory(progressRef.current, cat);
    });
    engineRef.current?.returnToTitle();
  }, []);

  const handleTouchInput = useCallback((control: 'left' | 'right' | 'jump', pressed: boolean) => {
    engineRef.current?.setTouchInput(control, pressed);
  }, []);

  useEffect(() => {
    const isTyping = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Let text fields (nickname, email, password) receive Space/Enter/M normally.
      if (isTyping(e)) return;
      // An open panel (leaderboard / account) takes the keyboard; Escape closes it.
      if (panelOpenRef.current) {
        if (e.code === 'Escape') setPanel(null);
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'KeyM' && !e.repeat) {
        handleToggleMute();
        return;
      }

      const current = gameStateRef.current;

      if (current === 'TITLE_MENU') {
        if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          if (modeRef.current === 'trial') handleStartTrial(selectedStageRef.current);
          else handleStart(selectedStageRef.current);
        }
        return;
      }

      if (current === 'DAILY_CLEAR' && !e.repeat) {
        if (e.code === 'Enter' || e.code === 'Space') handleRestartStage();
        return;
      }

      if ((current === 'TRIAL_CLEAR' || current === 'RUSH_CLEAR') && !e.repeat) {
        if (e.code === 'Enter' || e.code === 'Space') handleRestartStage();
        return;
      }

      if (current === 'PLAYING') {
        if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
          engineRef.current?.pause();
          return;
        }
        engineRef.current?.handleKeyDown(e.code);
        return;
      }

      if (current === 'PAUSED' && !e.repeat) {
        if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'Enter') {
          engineRef.current?.resume();
        }
        return;
      }

      if (current === 'STAGE_CLEAR' && !e.repeat) {
        if (e.code === 'Enter' || e.code === 'Space') {
          handleNextStage();
        }
        return;
      }

      if (current === 'VICTORY' && !e.repeat) {
        if (e.code === 'Enter' || e.code === 'Space') {
          handlePlayAgain();
        }
        return;
      }

      if (current === 'GAME_OVER' && !e.repeat) {
        if (e.code === 'Enter' || e.code === 'Space') {
          handleRestartStage();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.handleKeyUp(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleNextStage, handlePlayAgain, handleRestartStage, handleStart, handleStartTrial, handleToggleMute]);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#24170F] select-none">
      {/* Isolated Canvas Container (never re-renders on frame updates) */}
      <div
        className={`absolute inset-0 ${gameState === 'TITLE_MENU' ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
        aria-hidden={gameState === 'TITLE_MENU'}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* Title Screen */}
      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          bestScore={bestScore}
          progress={progress}
          selectedStage={selectedStage}
          onSelectStage={setSelectedStage}
          onStart={handleStart}
          mode={mode}
          onModeChange={setMode}
          trialBests={trialBests}
          onStartTrial={handleStartTrial}
          onStartDaily={handleStartDaily}
          dailyBest={dailyBest}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenLeaderboard={
            leaderboardEnabled
              ? () =>
                  setPanel({
                    kind: 'leaderboard',
                    stage: selectedStage,
                    board: mode === 'trial' ? 'time' : 'score',
                  })
              : undefined
          }
          account={accountsEnabled ? account : undefined}
          onOpenAccount={accountsEnabled ? () => setPanel({ kind: 'account' }) : undefined}
          onOpenSettings={() => setPanel({ kind: 'settings' })}
          onOpenAchievements={() => setPanel({ kind: 'achievements' })}
          onOpenWardrobe={() => setPanel({ kind: 'wardrobe' })}
          onOpenShop={() => setPanel({ kind: 'shop' })}
          bananas={walletBalance(progress, owned)}
          outfit={outfit}
          achievementCount={achievements.length}
          onStartRush={handleStartRush}
          rushBestMs={rushStats.bestMs}
        />
      )}

      {/* Active HUD */}
      {gameState !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onTouchInput={handleTouchInput}
        />
      )}

      {/* Pause / Stage Clear / Victory / Game Over Modal */}
      <GameModal
        gameState={gameState}
        summary={summary}
        recordBeforeClear={recordBeforeClear}
        trialPrevBestMs={trialPrevBestMs}
        rushPrevBestMs={rushPrevBestMs}
        rushRewardNew={rushRewardNew}
        rushActive={hud.rush !== null}
        bestScore={bestScore}
        onResume={handleResume}
        onRestartStage={handleRestartStage}
        onNextStage={handleNextStage}
        onPlayAgain={handlePlayAgain}
        onBackToTitle={handleBackToTitle}
        onOpenLeaderboard={
          leaderboardEnabled && summary
            ? () =>
                setPanel({
                  kind: 'leaderboard',
                  stage: summary.stageIndex,
                  board: summary.rush ? 'rush' : summary.daily ? 'daily' : summary.timeTrial ? 'time' : 'score',
                })
            : undefined
        }
      />

      {/* Panels sit above the title screen and the stage clear modal. */}
      {panel?.kind === 'leaderboard' && (
        <LeaderboardPanel
          stageIndex={panel.stage}
          board={panel.board}
          onStageChange={(stage) => setPanel({ ...panel, stage })}
          onBoardChange={(board) => setPanel({ ...panel, board })}
          onClose={() => setPanel(null)}
          account={account}
          onOpenAccount={accountsEnabled ? () => setPanel({ kind: 'account' }) : undefined}
        />
      )}
      {panel?.kind === 'wardrobe' && (
        <WardrobePanel
          stars={totalStars(progress) + found3d.stars}
          worlds={[...treasureWorlds(progress), ...found3d.worlds]}
          rushWon={rushStats.clears > 0}
          current={outfit}
          owned={owned}
          onOpenShop={() => setPanel({ kind: 'shop' })}
          onWear={(id) => {
            setOutfit(id);
            saveOutfit(id);
            pushCloudSave();
          }}
          onClose={() => setPanel(null)}
        />
      )}
      {panel?.kind === 'shop' && (
        <ShopPanel
          balance={walletBalance(progress, owned, found3d.bananas)}
          earned={bananasEarned(progress) + found3d.bananas}
          maxBananas={MAX_BANANAS + maxBananas3d()}
          owned={owned}
          current={outfit}
          onBuy={(id) => {
            const r = buyItem(progressRef.current, ownedRef.current, id, found3d.bananas);
            if (!r.ok) return;
            ownedRef.current = r.owned;
            saveOwned(r.owned);
            setOwned(r.owned);
            // A new look goes straight on.
            outfitRef.current = id;
            setOutfit(id);
            saveOutfit(id);
            soundFX.playTreasure();
            pushCloudSave();
          }}
          onWear={(id) => {
            setOutfit(id);
            saveOutfit(id);
            pushCloudSave();
          }}
          onClose={() => setPanel(null)}
        />
      )}
      {panel?.kind === 'achievements' && (
        <AchievementsPanel
          unlocked={achievements}
          ctx={{ stats: statsRef.current, progress, trials: trialBests }}
          onClose={() => setPanel(null)}
        />
      )}
      {panel?.kind === 'settings' && (
        <SettingsPanel
          muted={muted}
          onToggleMute={handleToggleMute}
          depth={depth}
          onDepthChange={setDepth}
          assist={assist}
          onAssistChange={setAssist}
          onClose={() => setPanel(null)}
        />
      )}
      {panel?.kind === 'account' && (
        <AccountPanel
          account={account}
          syncStatus={syncStatus}
          onRetrySync={() => {
            if (account.kind === 'member') void syncWithCloud(account.uid);
          }}
          onClose={() => setPanel(null)}
        />
      )}

      <AchievementToast queue={toasts} onDone={dismissToast} />

      <OfflineIndicator />
    </main>
  );
}
