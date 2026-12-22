import { ArrowRight, FastForward, Grid3X3, Home, Play, RotateCcw, Settings, Trophy } from 'lucide-react';
import type { GameSnapshot } from '../game/types';
import { AdSlot } from './AdSlot';

interface StatusModalProps {
  snapshot: GameSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onOpenLevels: () => void;
  onOpenSettings: () => void;
  onRequestSkip: () => void;
  onGoTitle: () => void;
  onPlayFromStart: () => void;
}

function SkipLevelButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-skip w-full inline-flex flex-col items-center justify-center py-2.5 px-4 rounded-md cursor-pointer"
    >
      <span className="inline-flex items-center gap-2 font-pixel text-xs font-bold leading-tight">
        <FastForward className="w-4 h-4 fill-current" aria-hidden="true" />
        <span>SKIP LEVEL</span>
      </span>
      <span className="text-[10px] font-medium tracking-wide text-[#5C4008] mt-0.5">
        WATCH AD &amp; CONTINUE
      </span>
    </button>
  );
}

export function StatusModals({
  snapshot,
  onResume,
  onRestart,
  onNextLevel,
  onOpenLevels,
  onOpenSettings,
  onRequestSkip,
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
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#FFFFFF]/88 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg p-6 text-center ui-card-shadow">
        {snapshot.mode === 'paused' && (
          <>
            <h2 className="font-pixel text-2xl text-[#171717]">Paused</h2>
            <p className="text-sm text-[#777777] mt-1">
              Level {snapshot.levelIndex + 1} · {snapshot.levelTitle}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#171717] hover:bg-[#2E2E2E] text-[#FFFFFF] font-pixel text-sm font-bold py-3 rounded-md cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Resume</span>
              </button>

              <SkipLevelButton onClick={onRequestSkip} />

              <button
                type="button"
                onClick={onRestart}
                className="btn-secondary w-full inline-flex items-center justify-center gap-2 text-sm font-medium py-2.5 rounded-md cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Restart Level</span>
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={onOpenLevels}
                  className="btn-secondary inline-flex items-center justify-center gap-1 text-xs font-medium py-2.5 rounded-md cursor-pointer"
                >
                  <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Levels</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="btn-secondary inline-flex items-center justify-center gap-1 text-xs font-medium py-2.5 rounded-md cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Audio</span>
                </button>
                <button
                  type="button"
                  onClick={onGoTitle}
                  className="btn-secondary inline-flex items-center justify-center gap-1 text-xs font-medium py-2.5 rounded-md cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Menu</span>
                </button>
              </div>
            </div>
          </>
        )}

        {snapshot.mode === 'levelcomplete' && (
          <>
            <p className="font-pixel text-xs text-[#20B86A] tracking-wider">
              Level {snapshot.levelIndex + 1} Complete
            </p>
            <h2 className="font-pixel text-2xl text-[#171717] mt-1">
              Congratulations!
            </h2>
            <p className="text-sm text-[#777777] mt-1">{snapshot.levelTitle}</p>

            <div className="mt-5 grid grid-cols-2 gap-3 py-3 border-y border-[#E5E5E5]">
              <div>
                <p className="text-[11px] text-[#777777] uppercase tracking-wider">Time</p>
                <p className="font-pixel text-lg text-[#171717] tabular-nums mt-0.5">
                  {snapshot.levelTime.toFixed(1)}s
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#777777] uppercase tracking-wider">KOs</p>
                <p className="font-pixel text-lg text-[#2563EB] tabular-nums mt-0.5">
                  {snapshot.deathsThisLevel}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {snapshot.interstitialAdActive && (
                <p className="text-xs text-[#777777] bg-[#F7F7F7] border border-[#E5E5E5] rounded px-3 py-2">
                  Showing advertisement… gameplay resumes when it closes.
                </p>
              )}
              <button
                type="button"
                data-start="true"
                disabled={snapshot.interstitialAdActive}
                onClick={onNextLevel}
                className="btn-primary w-full inline-flex items-center justify-center gap-2 font-pixel text-sm font-bold py-3 rounded-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Next Level</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={snapshot.interstitialAdActive}
                  onClick={onRestart}
                  className="btn-secondary inline-flex items-center justify-center gap-1.5 text-sm py-2.5 rounded-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  disabled={snapshot.interstitialAdActive}
                  onClick={onOpenLevels}
                  className="btn-secondary inline-flex items-center justify-center gap-1.5 text-sm py-2.5 rounded-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Grid3X3 className="w-4 h-4" aria-hidden="true" />
                  <span>Levels</span>
                </button>
              </div>
            </div>

            <AdSlot placement="level_complete" />
          </>
        )}

        {snapshot.mode === 'gameover' && (
          <>
            <p className="font-pixel text-xs text-[#FF3333] tracking-wider">
              Level {snapshot.levelIndex + 1} · Out of Hearts
            </p>
            <h2 className="font-pixel text-2xl text-[#171717] mt-1">
              Game Over
            </h2>
            <p className="text-sm text-[#777777] mt-1">
              {snapshot.deathCause || 'The traps got you this time.'}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 py-3 border-y border-[#E5E5E5]">
              <div>
                <p className="text-[11px] text-[#777777] uppercase tracking-wider">Progress</p>
                <p className="font-pixel text-lg text-[#171717] tabular-nums mt-0.5">
                  {snapshot.progress}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#777777] uppercase tracking-wider">Level KOs</p>
                <p className="font-pixel text-lg text-[#FF3333] tabular-nums mt-0.5">
                  {snapshot.deathsThisLevel}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="btn-secondary w-full inline-flex items-center justify-center gap-2 font-pixel text-xs font-bold py-3 rounded-md cursor-pointer border-[#222222]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Retry</span>
              </button>

              <SkipLevelButton onClick={onRequestSkip} />

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenLevels}
                  className="btn-secondary inline-flex items-center justify-center gap-1.5 text-sm py-2 rounded-md cursor-pointer"
                >
                  <Grid3X3 className="w-4 h-4" aria-hidden="true" />
                  <span>Levels</span>
                </button>
                <button
                  type="button"
                  onClick={onGoTitle}
                  className="btn-secondary inline-flex items-center justify-center gap-1.5 text-sm py-2 rounded-md cursor-pointer"
                >
                  <Home className="w-4 h-4" aria-hidden="true" />
                  <span>Menu</span>
                </button>
              </div>
            </div>

            <AdSlot placement="game_over" />
          </>
        )}

        {snapshot.mode === 'victory' && (
          <>
            <div className="mx-auto w-12 h-12 rounded-full bg-[#F0FDF6] border border-[#20B86A] inline-flex items-center justify-center text-[#20B86A]">
              <Trophy className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-pixel text-2xl text-[#171717] mt-3">
              You Beat It!
            </h2>
            <p className="text-sm text-[#777777] mt-1">
              Infinite Trap Devil milestone cleared.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 py-3 border-y border-[#E5E5E5]">
              <div>
                <p className="text-[11px] text-[#777777] uppercase tracking-wider">Completed</p>
                <p className="font-pixel text-lg text-[#20B86A] tabular-nums mt-0.5">
                  {snapshot.completedLevels.length}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#777777] uppercase tracking-wider">Total KOs</p>
                <p className="font-pixel text-lg text-[#2563EB] tabular-nums mt-0.5">
                  {snapshot.totalDeaths}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onPlayFromStart}
                className="btn-primary w-full inline-flex items-center justify-center gap-2 font-pixel text-sm font-bold py-3 rounded-md cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onOpenLevels}
                className="btn-secondary w-full inline-flex items-center justify-center gap-1.5 text-sm py-2.5 rounded-md cursor-pointer"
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
