import { Grid3X3, Play, Settings, Volume2, VolumeX } from 'lucide-react';
import type { GameSnapshot } from '../game/types';
import { AdSlot } from './AdSlot';

interface TitleOverlayProps {
  snapshot: GameSnapshot;
  onPlay: () => void;
  onOpenLevels: () => void;
  onOpenSettings: () => void;
  onToggleSfx: () => void;
}

export function TitleOverlay({
  snapshot,
  onPlay,
  onOpenLevels,
  onOpenSettings,
  onToggleSfx,
}: TitleOverlayProps) {
  const hasResume = snapshot.unlockedLevel > 0;
  const clearedCount = snapshot.completedLevels.length;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
      {/* Upper-left calm white negative-space emblem & primary menu */}
      <div className="flex flex-col items-start max-w-xl pt-3 sm:pt-8 pointer-events-auto">
        <svg
          viewBox="0 0 288 122"
          className="w-[250px] sm:w-[320px] h-auto"
          role="img"
          aria-label="TRAP DEVIL"
        >
          {/* Red pixel spike accents above T */}
          <polygon points="8,24 18,4 28,24" fill="#FF3333" />
          <polygon points="18,4 21,14 15,14" fill="#FF9E9E" />
          <polygon points="32,24 40,10 48,24" fill="#FF3333" />
          <polygon points="40,10 42,16 38,16" fill="#FF9E9E" />

          {/* Bright blue horned crown accent matching Pip */}
          <rect x="196" y="14" width="34" height="9" rx="2" fill="#2563EB" />
          <rect x="200" y="6" width="7" height="9" fill="#60A5FA" />
          <rect x="219" y="6" width="7" height="9" fill="#60A5FA" />

          <text
            x="4"
            y="66"
            fontFamily="Silkscreen, monospace"
            fontWeight="700"
            fontSize="54"
            fill="#171717"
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
            fill="#F4B942"
            stroke="#171717"
            strokeWidth="6"
            paintOrder="stroke fill"
            letterSpacing="2"
          >
            DEVIL
          </text>

          {/* Red fang underline */}
          <rect x="6" y="112" width="234" height="4" rx="1" fill="#FF3333" />
          <polygon points="28,116 34,122 40,116" fill="#FF3333" />
          <polygon points="204,116 210,122 216,116" fill="#FF3333" />
        </svg>

        <p className="mt-3 text-sm sm:text-base text-[#777777] max-w-sm leading-relaxed">
          Infinite procedural stages built from 12 deceptive trap templates — Easy to Endless Mode.
        </p>

        {/* Primary Play CTA + clean secondary buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="btn-primary inline-flex items-center gap-2.5 font-pixel text-sm sm:text-base font-bold px-6 py-3.5 rounded-md cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>{hasResume ? `Play Level ${snapshot.unlockedLevel + 1}` : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className="btn-secondary inline-flex items-center gap-2 text-sm font-medium px-4 py-3.5 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Grid3X3 className="w-4 h-4" aria-hidden="true" />
            <span>Levels</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="btn-secondary inline-flex items-center gap-2 text-sm font-medium px-4 py-3.5 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            aria-label={snapshot.sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="btn-secondary inline-flex items-center justify-center w-12 h-12 rounded-md cursor-pointer shrink-0"
            title={snapshot.sfxEnabled ? 'Sound On' : 'Sound Off'}
          >
            {snapshot.sfxEnabled ? (
              <Volume2 className="w-4.5 h-4.5 text-[#20B86A]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4.5 h-4.5 text-[#FF3333]" aria-hidden="true" />
            )}
          </button>
        </div>

        <AdSlot placement="main_menu" />
      </div>

      {/* Flat borderless bottom hint */}
      <div className="flex items-center justify-between gap-4 text-xs text-[#CFCFCF] pb-1">
        <p>
          A / D or Arrows Move · Space Jump · R Restart · Esc Pause
        </p>
        {(clearedCount > 0 || snapshot.skippedLevels.length > 0) && (
          <p className="font-pixel text-[11px] text-[#34D399] whitespace-nowrap shrink-0">
            {clearedCount} Cleared · Best LVL {snapshot.unlockedLevel + 1}
          </p>
        )}
      </div>
    </div>
  );
}
