import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { LevelSelectModal } from './components/LevelSelectModal';
import { MobileControls } from './components/MobileControls';
import { SettingsModal } from './components/SettingsModal';
import { SkipLevelModal } from './components/SkipLevelModal';
import { StatusModals } from './components/StatusModals';
import { TitleOverlay } from './components/TitleOverlay';
import { GameEngine } from './game/engine';
import { skipAdController } from './game/skipController';
import type { SkipFlowState } from './game/skipController';
import type { GameSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [skipFlow, setSkipFlow] = useState<SkipFlowState>({ step: 'idle' });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, (next) => {
      setSnapshot(next);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handlePlay = useCallback(() => {
    setLevelsOpen(false);
    setSettingsOpen(false);
    const engine = engineRef.current;
    if (!engine) return;
    engine.startPlay(snapshot ? snapshot.unlockedLevel : 0);
  }, [snapshot]);

  const handleSelectLevel = useCallback((idx: number) => {
    setLevelsOpen(false);
    setSettingsOpen(false);
    engineRef.current?.startPlay(idx);
  }, []);

  const handleTouchControl = useCallback((control: 'left' | 'right' | 'jump', pressed: boolean) => {
    engineRef.current?.setTouchControl(control, pressed);
  }, []);

  const handleRequestSkip = useCallback(() => {
    if (!snapshot) return;
    setSkipFlow(skipAdController.openConfirmation(snapshot.levelIndex));
  }, [snapshot]);

  const handleAttemptSkipAd = useCallback(async () => {
    if (skipFlow.step !== 'confirm' && skipFlow.step !== 'error') return;
    const targetLevel = skipFlow.levelIndex;
    setSkipFlow({ step: 'loading', levelIndex: targetLevel });

    const { skipped, nextState } = await skipAdController.attemptSkip(targetLevel);
    setSkipFlow(nextState);
    if (skipped) {
      engineRef.current?.applyVerifiedSkip(targetLevel);
    }
  }, [skipFlow]);

  const modalCovering = levelsOpen || settingsOpen || skipFlow.step !== 'idle';

  useEffect(() => {
    engineRef.current?.setInputLocked(skipFlow.step !== 'idle');
  }, [skipFlow.step]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#FFFFFF] text-[#171717]">
      {/* Isolated full-bleed HTML5 Canvas surface (always pure white #FFFFFF) */}
      <div className="absolute inset-0 w-full h-full bg-[#FFFFFF]">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          tabIndex={0}
          className="block w-full h-full outline-none touch-none bg-[#FFFFFF]"
          aria-label="Trap Devil game canvas"
        />
      </div>

      {/* Main Menu / Title Screen */}
      {snapshot && snapshot.mode === 'title' && !modalCovering && (
        <TitleOverlay
          snapshot={snapshot}
          onPlay={handlePlay}
          onOpenLevels={() => setLevelsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleSfx={() => engineRef.current?.toggleSfx()}
        />
      )}

      {/* Active Gameplay HUD */}
      {snapshot && snapshot.mode !== 'title' && (
        <GameHud
          snapshot={snapshot}
          onTogglePause={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.restartLevel()}
          onToggleSfx={() => engineRef.current?.toggleSfx()}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {/* Responsive Android / Mobile Touch Controls */}
      {snapshot && snapshot.mode === 'playing' && !modalCovering && (
        <MobileControls
          visible={snapshot.isTouchDevice}
          onControl={handleTouchControl}
        />
      )}

      {/* Pause / Level Complete / Game Over / Victory Modals */}
      {snapshot && !modalCovering && (
        <StatusModals
          snapshot={snapshot}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => {
            if (!snapshot.interstitialAdActive) engineRef.current?.restartLevel();
          }}
          onNextLevel={() => {
            if (!snapshot.interstitialAdActive) engineRef.current?.nextLevel();
          }}
          onOpenLevels={() => {
            if (!snapshot.interstitialAdActive) setLevelsOpen(true);
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onRequestSkip={handleRequestSkip}
          onGoTitle={() => engineRef.current?.goToTitle()}
          onPlayFromStart={() => engineRef.current?.startPlay(0)}
        />
      )}

      {/* Level Select Modal */}
      {snapshot && levelsOpen && !settingsOpen && (
        <LevelSelectModal
          snapshot={snapshot}
          onSelectLevel={handleSelectLevel}
          onClose={() => setLevelsOpen(false)}
          onResetProgress={() => engineRef.current?.resetAllProgress()}
        />
      )}

      {/* Settings Modal */}
      {snapshot && settingsOpen && (
        <SettingsModal
          snapshot={snapshot}
          onToggleSfx={() => engineRef.current?.toggleSfx()}
          onToggleMusic={() => engineRef.current?.toggleMusic()}
          onChangeSfxVolume={(v) => engineRef.current?.setSfxVolume(v)}
          onChangeMusicVolume={(v) => engineRef.current?.setMusicVolume(v)}
          onResetProgress={() => engineRef.current?.resetAllProgress()}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Skip Level Advertisement Confirmation / Error Modal */}
      {snapshot && (
        <SkipLevelModal
          flow={skipFlow}
          adConfigured={snapshot.skipAdConfigured}
          onConfirmWatch={handleAttemptSkipAd}
          onRetry={handleAttemptSkipAd}
          onCancel={() => setSkipFlow({ step: 'idle' })}
        />
      )}
    </main>
  );
}
