import { Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { GameSnapshot } from '../game/types';

interface GameHudProps {
  snapshot: GameSnapshot;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
}

function HeartSocket({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 sm:w-5.5 sm:h-5.5 shrink-0"
      aria-hidden="true"
    >
      <path
        d="M12 20.5l-1.45-1.32C5.4 14.5 2 11.4 2 7.5 2 4.5 4.4 2 7.5 2c1.74 0 3.41.81 4.5 2.09C13.09 2.81 14.76 2 16.5 2 19.6 2 22 4.5 22 7.5c0 3.9-3.4 7-8.55 11.68L12 20.5z"
        fill={filled ? '#ff3b5c' : '#262138'}
        stroke="#0e0c15"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M6.5 6.8c.4-1.2 1.4-2 2.7-2"
          stroke="#ff9eb0"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </svg>
  );
}

export function GameHud({
  snapshot,
  onTogglePause,
  onRestart,
  onToggleMute,
}: GameHudProps) {
  return (
    <div className="fixed inset-x-0 top-0 z-10 pointer-events-none flex flex-col">
      {/* Slim world-edge level progress bar */}
      <div className="w-full h-1.5 bg-[#1b1729]" aria-hidden="true">
        <div
          className="h-full bg-[#10b981] transition-[width] duration-150 ease-out"
          style={{ width: `${snapshot.progress}%` }}
        />
      </div>

      {/* Compact perimeter corner clusters (no backdrop-blur over live canvas) */}
      <div className="flex items-start justify-between gap-4 px-3.5 sm:px-5 pt-3">
        {/* Top-left: Level number, title, hearts, deaths */}
        <div className="flex flex-col gap-1.5 bg-[#181525]/88 border border-[#3a3454] rounded-md px-3 py-2 pixel-shadow">
          <div className="flex items-baseline gap-2.5">
            <span className="font-pixel text-sm sm:text-base font-bold text-[#fef3c7] leading-tight whitespace-nowrap">
              LVL {snapshot.levelIndex + 1}/{snapshot.levelCount}
            </span>
            <span className="text-xs text-[#b7b1cb] truncate max-w-[115px] sm:max-w-[200px]">
              {snapshot.levelTitle}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-0.5"
              role="img"
              aria-label={`${snapshot.hearts} of ${snapshot.maxHearts} hearts remaining`}
            >
              {Array.from({ length: snapshot.maxHearts }).map((_, i) => (
                <HeartSocket key={i} filled={i < snapshot.hearts} />
              ))}
            </div>
            <span className="text-xs text-[#9f99b5] font-pixel tabular-nums whitespace-nowrap" data-testid="hud-deaths">
              {snapshot.deathsThisLevel} KO
            </span>
            <span className="hidden sm:inline text-xs text-[#34d399] font-pixel tabular-nums whitespace-nowrap" data-testid="hud-progress">
              {snapshot.progress}%
            </span>
          </div>
        </div>

        {/* Top-right: compact utility icon buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={snapshot.muted ? 'Unmute sound' : 'Mute sound'}
            title="Sound (M)"
            className="w-10 h-10 sm:w-11 sm:h-11 inline-flex items-center justify-center bg-[#1e1a2e]/90 border border-[#453e63] rounded-md text-[#e7e3f2] hover:bg-[#2c2642] active:translate-y-0.5 transition-transform cursor-pointer pixel-shadow"
          >
            {snapshot.muted ? (
              <VolumeX className="w-4 h-4 text-[#ff3b5c]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart level"
            title="Restart (R)"
            className="w-10 h-10 sm:w-11 sm:h-11 inline-flex items-center justify-center bg-[#1e1a2e]/90 border border-[#453e63] rounded-md text-[#e7e3f2] hover:bg-[#2c2642] active:translate-y-0.5 transition-transform cursor-pointer pixel-shadow"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            aria-label="Pause game"
            title="Pause (Esc / P)"
            className="w-10 h-10 sm:w-11 sm:h-11 inline-flex items-center justify-center bg-[#1e1a2e]/90 border border-[#453e63] rounded-md text-[#fef3c7] hover:bg-[#2c2642] active:translate-y-0.5 transition-transform cursor-pointer pixel-shadow"
          >
            <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
