/**
 * Official Monetag Advertisement Integration Module
 *
 * IMPORTANT:
 * - Ads remain DISABLED until you provide real Monetag publisher configuration
 *   via environment variables (see .env.example and README.md).
 * - Never invent Publisher IDs or Zone IDs.
 * - Never simulate fake ads or trigger ads during active gameplay.
 * - Only official Monetag SDK calls with real completion callbacks may unlock rewards.
 */

export type AdPlacement = 'main_menu' | 'level_select' | 'game_over' | 'level_complete';

export interface MonetagConfig {
  /** Master switch — stays false until real publisher settings are supplied */
  enabled: boolean;
  /** Optional Monetag official tag script URL (e.g. from your Monetag dashboard) */
  scriptUrl: string;
  /** Optional Monetag In-Page Push zone ID (numeric string from your dashboard) */
  inPagePushZoneId: string;
  /** Optional Monetag OnClick / Popunder zone ID (menu/end screens only) */
  onClickZoneId: string;
  /**
   * Optional Monetag Rewarded Interstitial / Mini App SDK zone ID.
   * Required for verified Skip Level rewards (`window.show_<ZONE_ID>()`).
   */
  rewardedZoneId: string;
}

function readEnv(key: string): string {
  try {
    const val = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[key];
    return typeof val === 'string' ? val.trim() : '';
  } catch {
    return '';
  }
}

export const MONETAG_CONFIG: MonetagConfig = {
  enabled: readEnv('VITE_MONETAG_ENABLED') === 'true',
  scriptUrl: readEnv('VITE_MONETAG_SCRIPT_URL'),
  inPagePushZoneId: readEnv('VITE_MONETAG_INPAGE_ZONE_ID'),
  onClickZoneId: readEnv('VITE_MONETAG_ONCLICK_ZONE_ID'),
  rewardedZoneId: readEnv('VITE_MONETAG_REWARDED_ZONE_ID'),
};

export interface AdResult {
  completed: boolean;
  reason?: 'disabled' | 'unavailable' | 'blocked' | 'failed';
  message?: string;
}

class MonetagAdService {
  private scriptLoaded = false;

  /** True only when real Monetag config is enabled and a rewarded zone ID is configured */
  public isRewardedConfigured(): boolean {
    return MONETAG_CONFIG.enabled && /^\d+$/.test(MONETAG_CONFIG.rewardedZoneId);
  }

  /** True only when Monetag is enabled and at least one display format is configured */
  public isPlacementConfigured(placement: AdPlacement): boolean {
    if (!MONETAG_CONFIG.enabled) return false;
    if (placement === 'main_menu' || placement === 'level_select') {
      return Boolean(MONETAG_CONFIG.inPagePushZoneId);
    }
    return Boolean(MONETAG_CONFIG.inPagePushZoneId || MONETAG_CONFIG.onClickZoneId);
  }

  /** Safely injects the official Monetag script tag when explicitly enabled by the publisher */
  public loadOfficialScript(): void {
    if (typeof window === 'undefined' || !MONETAG_CONFIG.enabled) return;
    if (this.scriptLoaded || !MONETAG_CONFIG.scriptUrl) return;

    try {
      const existing = document.querySelector(`script[src="${MONETAG_CONFIG.scriptUrl}"]`);
      if (existing) {
        this.scriptLoaded = true;
        return;
      }
      const script = document.createElement('script');
      script.src = MONETAG_CONFIG.scriptUrl;
      script.async = true;
      script.dataset.cfasync = 'false';
      if (MONETAG_CONFIG.inPagePushZoneId) {
        script.dataset.zone = MONETAG_CONFIG.inPagePushZoneId;
      }
      script.onload = () => {
        this.scriptLoaded = true;
      };
      script.onerror = () => {
        this.scriptLoaded = false;
      };
      document.head.appendChild(script);
    } catch {
      this.scriptLoaded = false;
    }
  }

  /**
   * Requests an official Monetag rewarded full-screen ad using its completion Promise.
   *
   * If Monetag is unconfigured, blocked by an ad blocker, or does not expose the official
   * `window.show_<zoneId>` SDK callback, this returns `{ completed: false }` cleanly.
   * We NEVER simulate a fake ad or falsely mark an unverified event as completed.
   */
  public async showRewardedAd(): Promise<AdResult> {
    if (!this.isRewardedConfigured()) {
      return {
        completed: false,
        reason: 'disabled',
        message: 'Advertisement unavailable. Please try again later.',
      };
    }

    if (typeof window === 'undefined') {
      return {
        completed: false,
        reason: 'unavailable',
        message: 'Advertisement unavailable. Please try again later.',
      };
    }

    const sdkFnName = `show_${MONETAG_CONFIG.rewardedZoneId}`;
    const win = window as unknown as Record<string, unknown>;
    const showFn = win[sdkFnName];

    if (typeof showFn !== 'function') {
      return {
        completed: false,
        reason: 'blocked',
        message: 'Advertisement unavailable. Please try again later.',
      };
    }

    try {
      await (showFn as () => Promise<unknown>)();
      return { completed: true };
    } catch {
      return {
        completed: false,
        reason: 'failed',
        message: 'Advertisement unavailable. Please try again later.',
      };
    }
  }
}

export const monetagAds = new MonetagAdService();
