import { Music, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import type { GameSnapshot } from '../game/types';

interface SettingsModalProps {
  snapshot: GameSnapshot;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onChangeSfxVolume: (v: number) => void;
  onChangeMusicVolume: (v: number) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  snapshot,
  onToggleSfx,
  onToggleMusic,
  onChangeSfxVolume,
  onChangeMusicVolume,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#FFFFFF]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-heading"
    >
      <div className="w-full max-w-sm bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg ui-card-shadow overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E5E5]">
          <h2 id="settings-heading" className="font-pixel text-lg text-[#171717]">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E5E5E5] text-[#171717] hover:bg-[#F5F5F5] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5 bg-[#FFFFFF]">
          {/* Sound Effects */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-[#171717]">
                {snapshot.sfxEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#20B86A]" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#FF3333]" aria-hidden="true" />
                )}
                <span>Sound Effects</span>
              </div>
              <button
                type="button"
                onClick={onToggleSfx}
                className={`px-3 py-1 rounded text-xs font-pixel border cursor-pointer ${
                  snapshot.sfxEnabled
                    ? 'bg-[#20B86A] border-[#15803D] text-[#FFFFFF]'
                    : 'bg-[#F5F5F5] border-[#E5E5E5] text-[#777777]'
                }`}
              >
                {snapshot.sfxEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <label className="flex items-center gap-3 text-xs text-[#777777]">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(snapshot.sfxVolume * 100)}
                onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                className="w-full accent-[#2563EB] cursor-pointer"
                aria-label="Sound effects volume"
              />
              <span className="font-pixel w-9 text-right tabular-nums text-[#171717]">
                {Math.round(snapshot.sfxVolume * 100)}%
              </span>
            </label>
          </div>

          <div className="h-px bg-[#E5E5E5]" />

          {/* Background Music */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-[#171717]">
                <Music
                  className={`w-4 h-4 ${snapshot.musicEnabled ? 'text-[#2563EB]' : 'text-[#AAAAAA]'}`}
                  aria-hidden="true"
                />
                <span>Background Music</span>
              </div>
              <button
                type="button"
                onClick={onToggleMusic}
                className={`px-3 py-1 rounded text-xs font-pixel border cursor-pointer ${
                  snapshot.musicEnabled
                    ? 'bg-[#2563EB] border-[#1D4ED8] text-[#FFFFFF]'
                    : 'bg-[#F5F5F5] border-[#E5E5E5] text-[#777777]'
                }`}
              >
                {snapshot.musicEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <label className="flex items-center gap-3 text-xs text-[#777777]">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(snapshot.musicVolume * 100)}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                className="w-full accent-[#2563EB] cursor-pointer"
                aria-label="Background music volume"
              />
              <span className="font-pixel w-9 text-right tabular-nums text-[#171717]">
                {Math.round(snapshot.musicVolume * 100)}%
              </span>
            </label>
          </div>

          <div className="h-px bg-[#E5E5E5]" />

          {/* Reset Save */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#777777]">Saved progress</span>
            <button
              type="button"
              onClick={onResetProgress}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FF3333] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset All</span>
            </button>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E5E5E5] bg-[#FAFAFA] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-primary font-pixel text-xs font-bold px-5 py-2 rounded-md cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
