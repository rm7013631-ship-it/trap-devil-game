import {
  AD_NO_REWARD_CALLBACK_MESSAGE,
  AD_NOT_VALUED_MESSAGE,
  AD_UNAVAILABLE_MESSAGE,
  monetagAds,
} from './ads';
import type { AdResult } from './ads';

export const INTERSTITIAL_LEVEL_INTERVAL = 2;

export type SkipFlowState =
  | { step: 'idle' }
  | { step: 'confirm'; levelIndex: number }
  | { step: 'loading'; levelIndex: number }
  | { step: 'notice'; levelIndex: number; message: string }
  | { step: 'error'; levelIndex: number; message: string };

/**
 * Pure helper for the automatic interstitial frequency rule:
 * Level 1 complete (count = 1) -> false
 * Level 2 complete (count = 2) -> true (triggers ad, then resets count to 0)
 * Level 3 complete (count = 1) -> false
 * Level 4 complete (count = 2) -> true
 */
export function shouldTriggerInterstitial(completedSinceLastAd: number): boolean {
  return completedSinceLastAd >= INTERSTITIAL_LEVEL_INTERVAL;
}

/**
 * Dedicated Skip Ad Controller module.
 * - Requires explicit player confirmation before loading/showing any ad.
 * - Grants the skip reward ONLY when `result.completed && result.rewarded`
 *   (backed strictly by Monetag `reward_event_type === 'valued'`).
 * - When using Monetag Tag Zone 12547659 (`al5sm.com/tag.min.js`), which has no verified
 *   reward-completion callback, surfaces an honest `notice` state and NEVER skips the level.
 */
export class SkipAdController {
  private requester: () => Promise<AdResult>;
  private inFlight = false;

  constructor(customRequester?: () => Promise<AdResult>) {
    this.requester = customRequester ?? (() => monetagAds.triggerSkipAd());
  }

  public isAvailable(): boolean {
    return monetagAds.isRewardedConfigured();
  }

  public openConfirmation(levelIndex: number): SkipFlowState {
    return { step: 'confirm', levelIndex };
  }

  public async attemptSkip(levelIndex: number): Promise<{ skipped: boolean; nextState: SkipFlowState }> {
    if (this.inFlight) {
      return {
        skipped: false,
        nextState: {
          step: 'error',
          levelIndex,
          message: AD_UNAVAILABLE_MESSAGE,
        },
      };
    }

    this.inFlight = true;
    try {
      const result = await this.requester();
      if (result.completed && result.rewarded) {
        return {
          skipped: true,
          nextState: { step: 'idle' },
        };
      }

      if (result.reason === 'no_reward_callback') {
        return {
          skipped: false,
          nextState: {
            step: 'notice',
            levelIndex,
            message: result.message ?? AD_NO_REWARD_CALLBACK_MESSAGE,
          },
        };
      }

      const message =
        result.reason === 'not_valued'
          ? result.message ?? AD_NOT_VALUED_MESSAGE
          : result.message ?? AD_UNAVAILABLE_MESSAGE;

      return {
        skipped: false,
        nextState: {
          step: 'error',
          levelIndex,
          message,
        },
      };
    } catch {
      return {
        skipped: false,
        nextState: {
          step: 'error',
          levelIndex,
          message: AD_UNAVAILABLE_MESSAGE,
        },
      };
    } finally {
      this.inFlight = false;
    }
  }
}

export const skipAdController = new SkipAdController();
