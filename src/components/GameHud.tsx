import { Pause, RotateCcw, Settings, Volume2, VolumeX } from 'lucide-react';
import type { GameSnapshot } from '../game/types';

interface GameHudProps {
  snapshot: GameSnapshot;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleSfx: () => void;
  onOpenSettings: () => void;
}

function HeartSocket({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        d="M12 20.5l-1.45-1.32C5.4 14.5 2 11.4 2 7.5 2 4.5 4.4 2 7.5 2c1.74 0 3.41.81 4.5 2.09C13.09 2.81 14.76 2 16.5 2 19.6 2 22 4.5 22 7.5c0 3.9-3.4 7-8.55 11.68L12 20.5z"
        fill={filled ? '#FF3333' : '#F3F3F3'}
        stroke={filled ? '#B91C1C' : '#D4D4D4'}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M6.5 6.8c.4-1.2 1.4-2 2.7-2"
          stroke="#FFA4A4"
          strokeWidth="1.6"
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
  onToggleSfx,
  onOpenSettings,
}: GameHudProps) {
  return (
    <div className="fixed inset-x-0 top-0 z-10 pointer-events-none flex flex-col">
      {/* Crisp level progress indicator bar */}
      <div className="w-full h-1.5 bg-[#EFEFEF]" aria-hidden="true">
        <div
          className="h-full bg-[#20B86A] transition-[width] duration-150 ease-out"
          style={{ width: `${snapshot.progress}%` }}
        />
      </div>

      {/* Pure white perimeter HUD clusters */}
      <div className="flex items-start justify-between gap-3 px-3.5 sm:px-5 pt-3">
        <div className="flex flex-col gap-1 bg-[#FFFFFF] border border-[#E5E5E5] rounded-md px-3 py-2 ui-hud-shadow">
          <div className="flex items-baseline gap-2">
            <span className="font-pixel text-sm sm:text-base font-bold text-[#171717] leading-tight whitespace-nowrap">
              LVL {snapshot.levelIndex + 1}
            </span>
            <span className="text-xs text-[#777777] truncate max-w-[110px] sm:max-w-[220px]">
              {snapshot.difficultyTier} · {snapshot.levelTitle}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className="flex items-center gap-0.5"
              role="img"
              aria-label={`${snapshot.hearts} of ${snapshot.maxHearts} hearts remaining`}
            >
              {Array.from({ length: snapshot.maxHearts }).map((_, i) => (
                <HeartSocket key={i} filled={i < snapshot.hearts} />
              ))}
            </div>
            <span className="text-xs text-[#777777] font-pixel tabular-nums whitespace-nowrap" data-testid="hud-deaths">
              {snapshot.deathsThisLevel} KO
            </span>
            <span className="hidden sm:inline text-xs text-[#20B86A] font-pixel tabular-nums whitespace-nowrap" data-testid="hud-progress">
              {snapshot.progress}%
            </span>
          </div>
        </div>

        {/* Top-right compact utility icon buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSfx();
            }}
            aria-label={snapshot.sfxEnabled ? 'Mute sound' : 'Enable sound'}
            title="Sound (M)"
            className="w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center bg-[#FFFFFF] border border-[#E5E5E5] rounded-md text-[#171717] hover:bg-[#F5F5F5] active:translate-y-0.5 transition-transform cursor-pointer ui-hud-shadow"
          >
            {snapshot.sfxEnabled ? (
              <Volume2 className="w-4 h-4 text-[#20B86A]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#FF3333]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            aria-label="Open settings"
            title="Settings"
            className="hidden sm:inline-flex w-10 h-10 items-center justify-center bg-[#FFFFFF] border border-[#E5E5E5] rounded-md text-[#171717] hover:bg-[#F5F5F5] active:translate-y-0.5 transition-transform cursor-pointer ui-hud-shadow"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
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
            className="w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center bg-[#FFFFFF] border border-[#E5E5E5] rounded-md text-[#171717] hover:bg-[#F5F5F5] active:translate-y-0.5 transition-transform cursor-pointer ui-hud-shadow"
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
            className="w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center bg-[#171717] border border-[#171717] rounded-md text-[#FFFFFF] hover:bg-[#2E2E2E] active:translate-y-0.5 transition-transform cursor-pointer ui-hud-shadow"
          >
            <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Prominent banner notification for verified level skips */}
      {snapshot.bannerNotice && (
        <div className="mt-4 flex justify-center">
          <div className="bg-[#F4B942] border border-[#C78D1E] text-[#171717] font-pixel text-sm font-bold px-5 py-2 rounded-md ui-card-shadow">
            {snapshot.bannerNotice}
          </div>
        </div>
      )}
    </div>
  );
}
