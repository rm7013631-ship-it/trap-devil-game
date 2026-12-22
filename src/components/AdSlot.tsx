import { monetagAds } from '../game/ads';
import type { AdPlacement } from '../game/ads';

interface AdSlotProps {
  placement: AdPlacement;
}

/**
 * Monetag advertisement placement slot.
 * Renders cleanly ONLY when real Monetag publisher configuration is enabled.
 * Never renders fake ads, never obscures gameplay controls, and never shows during active play.
 */
export function AdSlot({ placement }: AdSlotProps) {
  if (!monetagAds.isPlacementConfigured(placement)) {
    return null;
  }

  return (
    <div
      data-ad-placement={placement}
      className="w-full max-w-md mx-auto mt-3 pt-2 border-t border-[#E5E5E5] bg-[#FFFFFF] text-center"
      aria-label="Advertisement"
    >
      <p className="text-[10px] text-[#777777] tracking-wide mb-1">Advertisement</p>
      <div id={`monetag-slot-${placement}`} className="min-h-[50px] flex items-center justify-center" />
    </div>
  );
}
