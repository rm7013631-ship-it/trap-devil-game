import { monetagAds } from './ads';
import type { AdResult } from './ads';

export type SkipFlowState =
  | { step: 'idle' }
  | { step: 'confirm'; levelIndex: number }
  | { step: 'loading'; levelIndex: number }
  | { step: 'error'; levelIndex: number; message: string };

/**
 * Dedicated Skip Ad Controller module.
 * Ensures a player must explicitly confirm, requests a real verified Monetag rewarded ad,
 * and NEVER skips a level if the advertisement fails, is blocked, or is unconfigured.
 */
export class SkipAdController {
  private requester: () => Promise<AdResult>;

  constructor(customRequester?: () => Promise<AdResult>) {
    this.requester = customRequester ?? (() => monetagAds.showRewardedAd());
  }

  public isAvailable(): boolean {
    return monetagAds.isRewardedConfigured();
  }

  public openConfirmation(levelIndex: number): SkipFlowState {
    return { step: 'confirm', levelIndex };
  }

  public async attemptSkip(levelIndex: number): Promise<{ skipped: boolean; nextState: SkipFlowState }> {
    const result = await this.requester();
    if (result.completed) {
      return {
        skipped: true,
        nextState: { step: 'idle' },
      };
    }
    return {
      skipped: false,
      nextState: {
        step: 'error',
        levelIndex,
        message: result.message ?? 'Advertisement unavailable. Please try again later.',
      },
    };
  }
}

export const skipAdController = new SkipAdController();
