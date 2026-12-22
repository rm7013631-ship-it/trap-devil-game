import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { LevelSelectModal } from './components/LevelSelectModal';
import { MobileControls } from './components/MobileControls';
import { StatusModals } from './components/StatusModals';
import { TitleOverlay } from './components/TitleOverlay';
import { GameEngine } from './game/engine';
import type { GameSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [levelsOpen, setLevelsOpen] = useState(false);

  // Mount the canvas engine exactly once; never recreate on HUD updates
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
    const engine = engineRef.current;
    if (!engine) return;
    engine.startPlay(snapshot ? Math.min(snapshot.unlockedLevel, snapshot.levelCount - 1) : 0);
  }, [snapshot]);

  const handleSelectLevel = useCallback((idx: number) => {
    setLevelsOpen(false);
    engineRef.current?.startPlay(idx);
  }, []);

  const handleTouchControl = useCallback((control: 'left' | 'right' | 'jump', pressed: boolean) => {
    engineRef.current?.setTouchControl(control, pressed);
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#13111c]">
      {/* Isolated full-bleed HTML5 Canvas surface */}
      <div className="absolute inset-0 w-full h-full">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          tabIndex={0}
          className="block w-full h-full outline-none touch-none"
          aria-label="Trap Devil game canvas"
        />
      </div>

      {/* Title Screen */}
      {snapshot && snapshot.mode === 'title' && !levelsOpen && (
        <TitleOverlay
          snapshot={snapshot}
          onPlay={handlePlay}
          onOpenLevels={() => setLevelsOpen(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {/* Active Gameplay HUD */}
      {snapshot && snapshot.mode !== 'title' && (
        <GameHud
          snapshot={snapshot}
          onTogglePause={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.restartLevel()}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {/* Responsive Android / Mobile Touch Controls */}
      {snapshot && snapshot.mode === 'playing' && !levelsOpen && (
        <MobileControls
          visible={snapshot.isTouchDevice}
          onControl={handleTouchControl}
        />
      )}

      {/* Pause / Level Complete / Game Over / Victory Modals */}
      {snapshot && !levelsOpen && (
        <StatusModals
          snapshot={snapshot}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.restartLevel()}
          onNextLevel={() => engineRef.current?.nextLevel()}
          onOpenLevels={() => setLevelsOpen(true)}
          onGoTitle={() => engineRef.current?.goToTitle()}
          onPlayFromStart={() => engineRef.current?.startPlay(0)}
        />
      )}

      {/* Level Selection Modal */}
      {snapshot && levelsOpen && (
        <LevelSelectModal
          snapshot={snapshot}
          onSelectLevel={handleSelectLevel}
          onClose={() => setLevelsOpen(false)}
          onResetProgress={() => engineRef.current?.resetAllProgress()}
        />
      )}
    </main>
  );
}
