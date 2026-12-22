import { Check, ChevronLeft, ChevronRight, FastForward, Lock, RotateCcw, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { levelManager } from '../game/levelManager';
import { getDifficultyProfile } from '../game/rng';
import type { GameSnapshot } from '../game/types';
import { AdSlot } from './AdSlot';

interface LevelSelectModalProps {
  snapshot: GameSnapshot;
  onSelectLevel: (idx: number) => void;
  onClose: () => void;
  onResetProgress: () => void;
}

const PAGE_SIZE = 20;

export function LevelSelectModal({
  snapshot,
  onSelectLevel,
  onClose,
  onResetProgress,
}: LevelSelectModalProps) {
  const initialPage = Math.floor(snapshot.unlockedLevel / PAGE_SIZE);
  const [page, setPage] = useState(initialPage);

  // Allow browsing ahead smoothly with zero memory overhead (only 20 metadata cards rendered at once!)
  const pageItems = useMemo(() => {
    const startIdx = page * PAGE_SIZE;
    return Array.from({ length: PAGE_SIZE }, (_, i) => levelManager.getLevelMeta(startIdx + i));
  }, [page]);

  const startNum = page * PAGE_SIZE + 1;
  const endNum = startNum + PAGE_SIZE - 1;
  const rangeTier = getDifficultyProfile(startNum).tier;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#FFFFFF]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="levels-heading"
    >
      <div className="w-full max-w-2xl bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg ui-card-shadow overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E5E5]">
          <div>
            <h2 id="levels-heading" className="font-pixel text-lg sm:text-xl text-[#171717]">
              Levels {startNum}–{endNum}
            </h2>
            <p className="text-xs text-[#777777] mt-0.5">
              {rangeTier} · {snapshot.completedLevels.length} completed · {snapshot.skippedLevels.length} skipped · Infinite
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level selection"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-[#FFFFFF] border border-[#E5E5E5] text-[#171717] hover:bg-[#F5F5F5] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Paginated 20-level grid (supports unlimited levels without DOM bloat) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-5 max-h-[56vh] overflow-y-auto bg-[#FFFFFF]">
          {pageItems.map((meta) => {
            const idx = meta.levelNumber - 1;
            const unlocked = idx <= snapshot.unlockedLevel;
            const completed = snapshot.completedLevels.includes(idx);
            const skipped = snapshot.skippedLevels.includes(idx) && !completed;
            const bestD = snapshot.bestDeaths[idx];
            const bestT = snapshot.bestTimes[idx];

            return (
              <button
                key={meta.levelNumber}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectLevel(idx)}
                className={`relative flex flex-col items-start justify-between min-h-[82px] p-3 rounded-md border text-left transition-colors ${
                  completed
                    ? 'bg-[#F0FDF6] border-[#20B86A] text-[#171717] hover:bg-[#DCFCE9] cursor-pointer'
                    : skipped
                      ? 'bg-[#FFFBEB] border-[#F4B942] text-[#171717] hover:bg-[#FEF3C7] cursor-pointer'
                      : unlocked
                        ? 'bg-[#FFFFFF] border-[#222222] text-[#171717] hover:bg-[#F8F8F8] hover:border-[#2563EB] cursor-pointer'
                        : 'bg-[#F7F7F7] border-[#E5E5E5] text-[#9A9A9A] cursor-not-allowed'
                }`}
              >
                <div className="w-full flex items-center justify-between">
                  <span className="font-pixel text-base font-bold leading-none">
                    {meta.levelNumber}
                  </span>
                  {completed ? (
                    <Check className="w-4 h-4 text-[#20B86A]" aria-hidden="true" />
                  ) : skipped ? (
                    <FastForward className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  ) : !unlocked ? (
                    <Lock className="w-3.5 h-3.5 text-[#AAAAAA]" aria-hidden="true" />
                  ) : null}
                </div>

                <div className="mt-2 w-full">
                  <p className="text-[11px] font-medium truncate leading-tight">
                    {meta.title}
                  </p>
                  {completed && bestT !== undefined ? (
                    <p className="text-[10px] font-pixel text-[#15803D] mt-1 tabular-nums">
                      {bestT.toFixed(1)}s · {bestD ?? 0}KO
                    </p>
                  ) : skipped ? (
                    <p className="text-[10px] font-medium text-[#B45309] mt-1">Skipped</p>
                  ) : unlocked ? (
                    <p className="text-[10px] text-[#777777] mt-1">{meta.tier}</p>
                  ) : (
                    <p className="text-[10px] text-[#A0A0A0] mt-1">Locked</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Pagination bar for browsing infinite levels */}
        <div className="flex items-center justify-center gap-3 px-5 py-2.5 border-t border-[#E5E5E5] bg-[#FFFFFF]">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            aria-label="Previous levels"
            className="btn-secondary inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-md disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>
          <span className="font-pixel text-xs text-[#777777] tabular-nums">
            Page {page + 1}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            aria-label="Next levels"
            className="btn-secondary inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-md cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 pb-2">
          <AdSlot placement="level_select" />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#E5E5E5] bg-[#FAFAFA]">
          <button
            type="button"
            onClick={() => {
              setPage(0);
              onResetProgress();
            }}
            className="inline-flex items-center gap-1.5 text-xs text-[#777777] hover:text-[#FF3333] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset progress</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="btn-secondary text-sm px-4 py-1.5 rounded-md cursor-pointer"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
