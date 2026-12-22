import { Check, Lock, RotateCcw, X } from 'lucide-react';
import { LEVELS } from '../game/levels';
import type { GameSnapshot } from '../game/types';

interface LevelSelectModalProps {
  snapshot: GameSnapshot;
  onSelectLevel: (idx: number) => void;
  onClose: () => void;
  onResetProgress: () => void;
}

export function LevelSelectModal({
  snapshot,
  onSelectLevel,
  onClose,
  onResetProgress,
}: LevelSelectModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0912]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="levels-heading"
    >
      <div className="w-full max-w-2xl bg-[#1a1628] border-2 border-[#453e63] rounded-lg pixel-shadow overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2e2945]">
          <div>
            <h2 id="levels-heading" className="font-pixel text-lg sm:text-xl text-[#fef3c7]">
              Select Level
            </h2>
            <p className="text-xs text-[#9f99b5] mt-0.5">
              {snapshot.completedLevels.length} of {snapshot.levelCount} cleared · {snapshot.totalDeaths} total KOs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level selection"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-[#262138] border border-[#4f4970] text-[#e7e3f2] hover:bg-[#322c4a] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-5 max-h-[62vh] overflow-y-auto">
          {LEVELS.map((lvl) => {
            const unlocked = lvl.index <= snapshot.unlockedLevel;
            const completed = snapshot.completedLevels.includes(lvl.index);
            const bestD = snapshot.bestDeaths[lvl.index];
            const bestT = snapshot.bestTimes[lvl.index];

            return (
              <button
                key={lvl.index}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectLevel(lvl.index)}
                className={`relative flex flex-col items-start justify-between min-h-[88px] p-3 rounded-md border text-left transition-colors ${
                  completed
                    ? 'bg-[#123228] border-[#10b981] text-[#ecfdf5] hover:bg-[#164234] cursor-pointer'
                    : unlocked
                      ? 'bg-[#262138] border-[#565078] text-[#fef3c7] hover:bg-[#322b4a] hover:border-[#f59e0b] cursor-pointer'
                      : 'bg-[#161321] border-[#28233a] text-[#66607f] cursor-not-allowed'
                }`}
              >
                <div className="w-full flex items-center justify-between">
                  <span className="font-pixel text-base font-bold leading-none">
                    {lvl.index + 1}
                  </span>
                  {completed ? (
                    <Check className="w-4 h-4 text-[#34d399]" aria-hidden="true" />
                  ) : !unlocked ? (
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : null}
                </div>

                <div className="mt-2 w-full">
                  <p className="text-xs font-medium truncate leading-tight">
                    {lvl.title}
                  </p>
                  {completed && bestT !== undefined ? (
                    <p className="text-[10px] font-pixel text-[#6ee7b7] mt-1 tabular-nums">
                      {bestT.toFixed(1)}s · {bestD ?? 0}KO
                    </p>
                  ) : unlocked ? (
                    <p className="text-[10px] text-[#9f99b5] mt-1">Ready</p>
                  ) : (
                    <p className="text-[10px] text-[#565075] mt-1">Locked</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#2e2945] bg-[#151221]">
          <button
            type="button"
            onClick={onResetProgress}
            className="inline-flex items-center gap-1.5 text-xs text-[#9f99b5] hover:text-[#ff8fa3] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset progress</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="pixel-btn-secondary bg-[#262138] border border-[#4f4970] text-sm text-[#fef3c7] px-4 py-1.5 rounded-md cursor-pointer"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
