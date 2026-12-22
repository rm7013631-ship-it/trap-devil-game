import { Grid3X3, Play, Volume2, VolumeX } from 'lucide-react';
import type { GameSnapshot } from '../game/types';

interface TitleOverlayProps {
  snapshot: GameSnapshot;
  onPlay: () => void;
  onOpenLevels: () => void;
  onToggleMute: () => void;
}

export function TitleOverlay({
  snapshot,
  onPlay,
  onOpenLevels,
  onToggleMute,
}: TitleOverlayProps) {
  const hasResume = snapshot.unlockedLevel > 0;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
      {/* Upper calm negative-space lockup */}
      <div className="flex flex-col items-start max-w-xl pt-4 sm:pt-10 pointer-events-auto">
        {/* Bespoke inline SVG title emblem */}
        <svg
          viewBox="0 0 288 122"
          className="w-[260px] sm:w-[320px] h-auto drop-shadow-[0_6px_0_rgba(10,8,16,0.85)]"
          role="img"
          aria-label="TRAP DEVIL"
        >
          {/* Left pixel spike accent above T */}
          <polygon points="8,24 18,4 28,24" fill="#ff3b5c" />
          <polygon points="18,4 21,14 15,14" fill="#ff9eb0" />
          <polygon points="32,24 40,10 48,24" fill="#ff3b5c" />
          <polygon points="40,10 42,16 38,16" fill="#ff9eb0" />

          {/* Tiny golden horned cap perched above P */}
          <rect x="196" y="14" width="34" height="9" rx="2" fill="#f59e0b" />
          <rect x="200" y="6" width="7" height="9" fill="#fef3c7" />
          <rect x="219" y="6" width="7" height="9" fill="#fef3c7" />

          {/* Main pixel-block headline */}
          <text
            x="4"
            y="66"
            fontFamily="Silkscreen, monospace"
            fontWeight="700"
            fontSize="54"
            fill="#fef3c7"
            stroke="#13111c"
            strokeWidth="8"
            paintOrder="stroke fill"
            letterSpacing="1"
          >
            TRAP
          </text>
          <text
            x="4"
            y="108"
            fontFamily="Silkscreen, monospace"
            fontWeight="700"
            fontSize="48"
            fill="#f59e0b"
            stroke="#13111c"
            strokeWidth="8"
            paintOrder="stroke fill"
            letterSpacing="2"
          >
            DEVIL
          </text>
          {/* Crimson jagged devil teeth underline beneath DEVIL */}
          <rect x="6" y="112" width="234" height="4" rx="1" fill="#ff3b5c" />
          <polygon points="28,116 34,122 40,116" fill="#ff3b5c" />
          <polygon points="204,116 210,122 216,116" fill="#ff3b5c" />
        </svg>

        <p className="mt-3 text-sm sm:text-base text-[#d8d3e6] max-w-sm leading-relaxed">
          {snapshot.levelCount} deceptive stages where the floor lies, spikes pop up, and doors run away.
        </p>

        {/* <= 3 clear primary menu actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="pixel-btn-primary inline-flex items-center gap-2.5 bg-[#f59e0b] text-[#14111c] font-pixel text-sm sm:text-base font-bold px-6 py-3.5 rounded-md cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef3c7]"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>{hasResume ? `Play Level ${snapshot.unlockedLevel + 1}` : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className="pixel-btn-secondary inline-flex items-center gap-2 bg-[#231e33] text-[#f4f1ea] border border-[#4f4970] font-medium text-sm px-4 py-3.5 rounded-md cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef3c7]"
          >
            <Grid3X3 className="w-4 h-4" aria-hidden="true" />
            <span>Levels</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={snapshot.muted ? 'Unmute sound' : 'Mute sound'}
            className="pixel-btn-secondary inline-flex items-center gap-2 bg-[#231e33] text-[#d8d3e6] border border-[#4f4970] font-medium text-sm px-3.5 py-3.5 rounded-md cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef3c7]"
          >
            {snapshot.muted ? (
              <VolumeX className="w-4 h-4 text-[#ff3b5c]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
            )}
            <span>{snapshot.muted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>
      </div>

      {/* Flat borderless bottom control hint */}
      <div className="flex items-center justify-between gap-4 text-xs text-[#9f99b5] pb-1">
        <p className="tracking-wide">
          A / D or Arrows Move · Space Jump · R Restart · Esc Pause
        </p>
        {snapshot.completedLevels.length > 0 && (
          <p className="font-pixel text-[11px] text-[#34d399] whitespace-nowrap shrink-0">
            {snapshot.completedLevels.length}/{snapshot.levelCount} Cleared
          </p>
        )}
      </div>
    </div>
  );
}
