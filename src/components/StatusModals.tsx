import { ArrowRight, Grid3X3, Home, Play, RotateCcw, Trophy } from 'lucide-react';
import type { GameSnapshot } from '../game/types';

interface StatusModalProps {
  snapshot: GameSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onOpenLevels: () => void;
  onGoTitle: () => void;
  onPlayFromStart: () => void;
}

export function StatusModals({
  snapshot,
  onResume,
  onRestart,
  onNextLevel,
  onOpenLevels,
  onGoTitle,
  onPlayFromStart,
}: StatusModalProps) {
  if (
    snapshot.mode !== 'paused' &&
    snapshot.mode !== 'levelcomplete' &&
    snapshot.mode !== 'gameover' &&
    snapshot.mode !== 'victory'
  ) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0912]/76 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm bg-[#1a1628] border-2 border-[#453e63] rounded-lg p-6 text-center pixel-shadow">
        {snapshot.mode === 'paused' && (
          <>
            <h2 className="font-pixel text-2xl text-[#fef3c7]">Paused</h2>
            <p className="text-sm text-[#b7b1cb] mt-1">
              Level {snapshot.levelIndex + 1} · {snapshot.levelTitle}
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="pixel-btn-primary w-full inline-flex items-center justify-center gap-2 bg-[#f59e0b] text-[#14111c] font-pixel text-sm font-bold py-3 rounded-md cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Resume</span>
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="pixel-btn-secondary w-full inline-flex items-center justify-center gap-2 bg-[#262138] border border-[#4f4970] text-[#f4f1ea] text-sm font-medium py-2.5 rounded-md cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Restart Level</span>
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenLevels}
                  className="pixel-btn-secondary inline-flex items-center justify-center gap-1.5 bg-[#262138] border border-[#4f4970] text-[#d8d3e6] text-sm py-2.5 rounded-md cursor-pointer"
                >
                  <Grid3X3 className="w-4 h-4" aria-hidden="true" />
                  <span>Levels</span>
                </button>
                <button
                  type="button"
                  onClick={onGoTitle}
                  className="pixel-btn-secondary inline-flex items-center justify-center gap-1.5 bg-[#262138] border border-[#4f4970] text-[#d8d3e6] text-sm py-2.5 rounded-md cursor-pointer"
                >
                  <Home className="w-4 h-4" aria-hidden="true" />
                  <span>Menu</span>
                </button>
              </div>
            </div>
          </>
        )}

        {snapshot.mode === 'levelcomplete' && (
          <>
            <p className="font-pixel text-xs text-[#34d399] tracking-wider">
              Level {snapshot.levelIndex + 1} Cleared
            </p>
            <h2 className="font-pixel text-2xl text-[#fef3c7] mt-1">
              Escaped!
            </h2>
            <p className="text-sm text-[#b7b1cb] mt-1">{snapshot.levelTitle}</p>

            <div className="mt-5 grid grid-cols-2 gap-3 py-3 border-y border-[#2f2947]">
              <div>
                <p className="text-[11px] text-[#9f99b5] uppercase tracking-wider">Time</p>
                <p className="font-pixel text-lg text-[#fef3c7] tabular-nums mt-0.5">
                  {snapshot.levelTime.toFixed(1)}s
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#9f99b5] uppercase tracking-wider">KOs</p>
                <p className="font-pixel text-lg text-[#f59e0b] tabular-nums mt-0.5">
                  {snapshot.deathsThisLevel}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onNextLevel}
                className="pixel-btn-primary w-full inline-flex items-center justify-center gap-2 bg-[#f59e0b] text-[#14111c] font-pixel text-sm font-bold py-3 rounded-md cursor-pointer"
              >
                <span>Next Level</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="pixel-btn-secondary inline-flex items-center justify-center gap-1.5 bg-[#262138] border border-[#4f4970] text-[#e7e3f2] text-sm py-2.5 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLevels}
                  className="pixel-btn-secondary inline-flex items-center justify-center gap-1.5 bg-[#262138] border border-[#4f4970] text-[#e7e3f2] text-sm py-2.5 rounded-md cursor-pointer"
                >
                  <Grid3X3 className="w-4 h-4" aria-hidden="true" />
                  <span>Levels</span>
                </button>
              </div>
            </div>
          </>
        )}

        {snapshot.mode === 'gameover' && (
          <>
            <p className="font-pixel text-xs text-[#ff3b5c] tracking-wider">
              Out of Hearts
            </p>
            <h2 className="font-pixel text-2xl text-[#fef3c7] mt-1">
              Game Over
            </h2>
            <p className="text-sm text-[#b7b1cb] mt-1">
              {snapshot.deathCause || 'The traps won this round.'}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 py-3 border-y border-[#2f2947]">
              <div>
                <p className="text-[11px] text-[#9f99b5] uppercase tracking-wider">Progress</p>
                <p className="font-pixel text-lg text-[#fef3c7] tabular-nums mt-0.5">
                  {snapshot.progress}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#9f99b5] uppercase tracking-wider">Level KOs</p>
                <p className="font-pixel text-lg text-[#ff3b5c] tabular-nums mt-0.5">
                  {snapshot.deathsThisLevel}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="pixel-btn-primary w-full inline-flex items-center justify-center gap-2 bg-[#f59e0b] text-[#14111c] font-pixel text-sm font-bold py-3 rounded-md cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Try Again</span>
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenLevels}
                  className="pixel-btn-secondary inline-flex items-center justify-center gap-1.5 bg-[#262138] border border-[#4f4970] text-[#e7e3f2] text-sm py-2.5 rounded-md cursor-pointer"
                >
                  <Grid3X3 className="w-4 h-4" aria-hidden="true" />
                  <span>Levels</span>
                </button>
                <button
                  type="button"
                  onClick={onGoTitle}
                  className="pixel-btn-secondary inline-flex items-center justify-center gap-1.5 bg-[#262138] border border-[#4f4970] text-[#e7e3f2] text-sm py-2.5 rounded-md cursor-pointer"
                >
                  <Home className="w-4 h-4" aria-hidden="true" />
                  <span>Menu</span>
                </button>
              </div>
            </div>
          </>
        )}

        {snapshot.mode === 'victory' && (
          <>
            <div className="mx-auto w-12 h-12 rounded-full bg-[#123228] border border-[#10b981] inline-flex items-center justify-center text-[#34d399]">
              <Trophy className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-pixel text-2xl text-[#fef3c7] mt-3">
              You Beat It!
            </h2>
            <p className="text-sm text-[#b7b1cb] mt-1">
              All {snapshot.levelCount} Trap Devil stages conquered.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 py-3 border-y border-[#2f2947]">
              <div>
                <p className="text-[11px] text-[#9f99b5] uppercase tracking-wider">Cleared</p>
                <p className="font-pixel text-lg text-[#34d399] tabular-nums mt-0.5">
                  {snapshot.completedLevels.length}/{snapshot.levelCount}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#9f99b5] uppercase tracking-wider">Total KOs</p>
                <p className="font-pixel text-lg text-[#f59e0b] tabular-nums mt-0.5">
                  {snapshot.totalDeaths}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onPlayFromStart}
                className="pixel-btn-primary w-full inline-flex items-center justify-center gap-2 bg-[#f59e0b] text-[#14111c] font-pixel text-sm font-bold py-3 rounded-md cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onOpenLevels}
                className="pixel-btn-secondary w-full inline-flex items-center justify-center gap-1.5 bg-[#262138] border border-[#4f4970] text-[#e7e3f2] text-sm py-2.5 rounded-md cursor-pointer"
              >
                <Grid3X3 className="w-4 h-4" aria-hidden="true" />
                <span>Choose Level</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
