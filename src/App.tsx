/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameModal } from './components/GameModal';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TitleScreen } from './components/TitleScreen';
import { soundFX } from './game/audio';
import { PlatformerEngine } from './game/engine';
import { STAGES } from './game/levels';
import {
  getStageRecord,
  isStageUnlocked,
  loadProgress,
  nextStageToPlay,
  Progress,
  recordStageClear,
  saveProgress,
  StageRecord,
} from './game/progress';
import { GameState, HudSnapshot, StageSummary } from './game/types';
import { leaderboardEnabled } from './lib/leaderboard';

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

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PlatformerEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  // The saved record as it was before the latest clear, so the modal can mark newly earned stars.
  const [recordBeforeClear, setRecordBeforeClear] = useState<StageRecord | null>(null);
  const [selectedStage, setSelectedStage] = useState<number>(() => nextStageToPlay(loadProgress()));
  const [bestScore, setBestScore] = useState<number>(() => readStoredBestScore());
  const [muted, setMuted] = useState<boolean>(false);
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
  });

  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  const selectedStageRef = useRef<number>(selectedStage);
  selectedStageRef.current = selectedStage;

  // Stage shown in the leaderboard panel; null while the panel is closed.
  const [leaderboardStage, setLeaderboardStage] = useState<number | null>(null);
  const leaderboardOpenRef = useRef(false);
  leaderboardOpenRef.current = leaderboardStage !== null;

  // Engine callbacks are registered once, so they read the latest progress through a ref.
  const progressRef = useRef<Progress>(progress);
  progressRef.current = progress;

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
    };

    const engine = new PlatformerEngine(
      canvas,
      {
        onStateChange: (nextState) => {
          setGameState(nextState);
        },
        onHudUpdate: (nextHud) => {
          setHud(nextHud);
          setBestScore((prev) => (nextHud.bestScore > prev ? nextHud.bestScore : prev));
        },
        onStageClear: (stageSummary) => {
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
          setSummary(stageSummary);
          setBestScore((prev) => (stageSummary.score > prev ? stageSummary.score : prev));
        },
      },
      initialBest
    );

    engineRef.current = engine;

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

  const handleToggleMute = useCallback(() => {
    const nowMuted = soundFX.toggleMute();
    setMuted(nowMuted);
  }, []);

  const handleStart = useCallback((stageIdx: number) => {
    if (!isStageUnlocked(progressRef.current, stageIdx)) return;
    setSummary(null);
    engineRef.current?.startNewGame(stageIdx);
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

  const handlePlayAgain = useCallback(() => {
    setSummary(null);
    engineRef.current?.startNewGame(0);
  }, []);

  const handleBackToTitle = useCallback(() => {
    setSummary(null);
    setSelectedStage(nextStageToPlay(progressRef.current));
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
      // Let text fields (leaderboard nickname) receive Space/Enter/M normally.
      if (isTyping(e)) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'KeyM' && !e.repeat) {
        handleToggleMute();
        return;
      }

      const current = gameStateRef.current;

      if (current === 'TITLE_MENU') {
        if (leaderboardOpenRef.current) {
          if (e.code === 'Escape') setLeaderboardStage(null);
          return;
        }
        if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          handleStart(selectedStageRef.current);
        }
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
  }, [handleNextStage, handlePlayAgain, handleRestartStage, handleStart, handleToggleMute]);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#0B1D13] select-none">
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
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenLeaderboard={leaderboardEnabled ? () => setLeaderboardStage(selectedStage) : undefined}
        />
      )}

      {gameState === 'TITLE_MENU' && leaderboardStage !== null && (
        <LeaderboardPanel
          stageIndex={leaderboardStage}
          onStageChange={setLeaderboardStage}
          onClose={() => setLeaderboardStage(null)}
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
        bestScore={bestScore}
        onResume={handleResume}
        onRestartStage={handleRestartStage}
        onNextStage={handleNextStage}
        onPlayAgain={handlePlayAgain}
        onBackToTitle={handleBackToTitle}
      />

      <OfflineIndicator />
    </main>
  );
}
