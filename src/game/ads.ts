/**
 * Official Monetag Advertisement Integration Module
 *
 * ARCHITECTURE & POLICY NOTES:
 * - Two strictly separated full-screen placements:
 *     1. `automatic_interstitial` — Monetag In-App Interstitial (`type: 'inApp'`), shown ONLY
 *        on the Level Complete screen after every 2 completed levels.
 *     2. `rewarded_skip` — Monetag Rewarded Interstitial, triggered ONLY when the player
 *        explicitly clicks SKIP LEVEL -> WATCH AD & SKIP.
 * - Rewards are granted ONLY when the official Monetag SDK Promise resolves with
 *   `result?.reward_event_type === 'valued'`.
 * - NEVER substitutes OnClick/Popunder for rewarded full-screen ads.
 * - NEVER invents Zone IDs, SDK URLs, or fake reward confirmations.
 * - NOTE: Standard website Monetag Vignette Banner (`https://n6wxm.com/vignette.min.js`,
 *   zone `12547327`) is loaded ONCE inside `index.html`. It manages its own display cadence
 *   automatically and does NOT expose a `show_<ZONE_ID>()` Promise or `reward_event_type`.
 *   Therefore it is strictly kept SEPARATE from the Skip Level rewarded placement.
 */

export const MONETAG_VIGNETTE_ZONE_ID = '12547327';
export const MONETAG_VIGNETTE_SCRIPT_URL = 'https://n6wxm.com/vignette.min.js';
export const MONETAG_SKIP_TAG_ZONE_ID = '12547659';
export const MONETAG_SKIP_TAG_SCRIPT_URL = 'https://al5sm.com/tag.min.js';

export type AdPlacement = 'main_menu' | 'level_select' | 'game_over' | 'level_complete';
export type FullScreenPlacement = 'automatic_interstitial' | 'rewarded_skip';
export type AdSdkStatus = 'disabled' | 'idle' | 'loading' | 'ready' | 'error';

export interface MonetagConfig {
  enabled: boolean;
  scriptUrl: string;
  mainZoneId: string;
  sdkFunctionName: string;
  interstitialZoneId: string;
  rewardedZoneId: string;
  inPagePushZoneId: string;
}

export interface MonetagSdkResponse {
  reward_event_type?: 'valued' | 'non_valued' | string;
  [key: string]: unknown;
}

export type MonetagSdkFunction = (
  options?:
    | {
        type: 'inApp';
        inAppSettings: {
          frequency: number;
          capping: number;
          interval: number;
          timeout: number;
          everyPage: boolean;
        };
      }
    | {
        ymid?: string;
        requestVar?: string;
      }
) => Promise<MonetagSdkResponse | undefined | void>;

export interface AdResult {
  completed: boolean;
  rewarded: boolean;
  rewardEventType?: string;
  reason?:
    | 'disabled'
    | 'unavailable'
    | 'blocked'
    | 'duplicate'
    | 'timeout'
    | 'not_valued'
    | 'no_reward_callback'
    | 'vignette_auto_managed'
    | 'failed';
  message?: string;
}

export const AD_UNAVAILABLE_MESSAGE = 'Advertisement unavailable. Please try again later.';
export const AD_NOT_VALUED_MESSAGE =
  'Ad closed early or reward was not confirmed. Level was not skipped.';
export const AD_NO_REWARD_CALLBACK_MESSAGE =
  'The advertisement was loaded, but Monetag Zone 12547659 does not provide a verified reward callback. This level was not skipped.';
const SCRIPT_LOAD_TIMEOUT_MS = 10000;
const AD_DISPLAY_TIMEOUT_MS = 30000;

function readEnv(key: string): string {
  try {
    const val = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[key];
    return typeof val === 'string' ? val.trim() : '';
  } catch {
    return '';
  }
}

function isNumericZoneId(value: string): boolean {
  return /^\d+$/.test(value);
}

function isValidSdkFnName(value: string): boolean {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]{1,64}$/.test(value);
}

function isValidHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function readMonetagConfig(): MonetagConfig {
  const mainZoneId = readEnv('VITE_MONETAG_MAIN_ZONE_ID');
  const explicitFn = readEnv('VITE_MONETAG_SDK_FN');
  const interstitialZoneId = readEnv('VITE_MONETAG_INTERSTITIAL_ZONE_ID') || mainZoneId;
  const rewardedZoneId = readEnv('VITE_MONETAG_REWARDED_ZONE_ID') || mainZoneId;
  const sdkFunctionName =
    explicitFn || (isNumericZoneId(mainZoneId) ? `show_${mainZoneId}` : '');

  return {
    enabled: readEnv('VITE_MONETAG_ENABLED') === 'true',
    scriptUrl: readEnv('VITE_MONETAG_SCRIPT_URL'),
    mainZoneId,
    sdkFunctionName,
    interstitialZoneId,
    rewardedZoneId,
    inPagePushZoneId: readEnv('VITE_MONETAG_INPAGE_ZONE_ID'),
  };
}

export const MONETAG_CONFIG: MonetagConfig = readMonetagConfig();

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = globalThis.setTimeout(() => {
      reject(new Error('ad_timeout'));
    }, ms);
    promise.then(
      (val) => {
        globalThis.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        globalThis.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export class MonetagAdService {
  private config: MonetagConfig;
  private status: AdSdkStatus;
  private scriptPromise: Promise<boolean> | null = null;
  private skipTagPromise: Promise<'loaded' | 'already_loaded' | 'blocked_or_failed'> | null = null;
  private interstitialInFlight = false;
  private rewardedInFlight = false;
  private handledInterstitialEvents = new Set<string>();
  private winOverride?: Record<string, unknown>;
  private skipTagLoaderOverride?: () => Promise<'loaded' | 'already_loaded' | 'blocked_or_failed'>;

  constructor(
    config: MonetagConfig = MONETAG_CONFIG,
    winOverride?: Record<string, unknown>,
    skipTagLoaderOverride?: () => Promise<'loaded' | 'already_loaded' | 'blocked_or_failed'>
  ) {
    this.config = config;
    this.winOverride = winOverride;
    this.skipTagLoaderOverride = skipTagLoaderOverride;
    this.status = config.enabled ? 'idle' : 'disabled';
  }

  private getTargetWindow(): Record<string, unknown> | null {
    if (this.winOverride) return this.winOverride;
    if (typeof window === 'undefined') return null;
    return window as unknown as Record<string, unknown>;
  }

  /** Placement-specific SDK function resolution (supports separate zone IDs cleanly) */
  public getSdkFunctionName(placement: FullScreenPlacement): string {
    const zoneId =
      placement === 'automatic_interstitial'
        ? this.config.interstitialZoneId
        : this.config.rewardedZoneId;

    if (zoneId && zoneId === this.config.mainZoneId && isValidSdkFnName(this.config.sdkFunctionName)) {
      return this.config.sdkFunctionName;
    }
    if (isNumericZoneId(zoneId)) {
      return `show_${zoneId}`;
    }
    if (isValidSdkFnName(this.config.sdkFunctionName)) {
      return this.config.sdkFunctionName;
    }
    return '';
  }

  public getSdkStatus(): AdSdkStatus {
    return this.status;
  }

  /** Automatic full-screen In-App Interstitial placement check (separate from Vignette & Skip Tag) */
  public isInterstitialConfigured(): boolean {
    return (
      this.config.enabled &&
      isNumericZoneId(this.config.interstitialZoneId) &&
      this.config.interstitialZoneId !== MONETAG_VIGNETTE_ZONE_ID &&
      this.config.interstitialZoneId !== MONETAG_SKIP_TAG_ZONE_ID &&
      Boolean(this.getSdkFunctionName('automatic_interstitial'))
    );
  }

  /** Manual Skip Level Rewarded Interstitial placement check (never uses Vignette 12547327 or Tag 12547659) */
  public isRewardedConfigured(): boolean {
    return (
      this.config.enabled &&
      isNumericZoneId(this.config.rewardedZoneId) &&
      this.config.rewardedZoneId !== MONETAG_VIGNETTE_ZONE_ID &&
      this.config.rewardedZoneId !== MONETAG_SKIP_TAG_ZONE_ID &&
      Boolean(this.getSdkFunctionName('rewarded_skip'))
    );
  }

  /** True when the official Monetag Vignette Banner script is present in index.html */
  public isVignetteLoadedInDom(): boolean {
    if (typeof document === 'undefined') return false;
    return Boolean(
      document.querySelector(`script[data-zone="${MONETAG_VIGNETTE_ZONE_ID}"]`) ||
        document.querySelector(`script[src="${MONETAG_VIGNETTE_SCRIPT_URL}"]`)
    );
  }

  /** True when the Monetag Skip tag script (zone 12547659) has already been inserted into the DOM */
  public isSkipTagLoadedInDom(): boolean {
    if (typeof document === 'undefined') return false;
    return Boolean(
      document.querySelector(`script[data-zone="${MONETAG_SKIP_TAG_ZONE_ID}"]`) ||
        document.querySelector(`script[src="${MONETAG_SKIP_TAG_SCRIPT_URL}"]`)
    );
  }

  /** Display-only banner/in-page push check (never blocks active gameplay) */
  public isPlacementConfigured(placement: AdPlacement): boolean {
    if (!this.config.enabled) return false;
    if (placement === 'main_menu' || placement === 'level_select') {
      return isNumericZoneId(this.config.inPagePushZoneId);
    }
    return isNumericZoneId(this.config.inPagePushZoneId);
  }

  public isSdkReady(placement: FullScreenPlacement): boolean {
    const win = this.getTargetWindow();
    const fnName = this.getSdkFunctionName(placement);
    if (!win || !fnName) return false;
    return typeof win[fnName] === 'function';
  }

  /**
   * Injects the official Monetag SDK script tag strictly ONCE into document.head.
   * Safe against duplicate calls, blocked scripts, and offline mode.
   */
  public loadOfficialScript(): Promise<boolean> {
    if (!this.config.enabled) {
      this.status = 'disabled';
      return Promise.resolve(false);
    }

    if (this.isSdkReady('rewarded_skip') || this.isSdkReady('automatic_interstitial')) {
      this.status = 'ready';
      return Promise.resolve(true);
    }

    if (this.scriptPromise) return this.scriptPromise;

    if (
      typeof document === 'undefined' ||
      !isValidHttpsUrl(this.config.scriptUrl) ||
      !isNumericZoneId(this.config.mainZoneId) ||
      this.config.scriptUrl === MONETAG_SKIP_TAG_SCRIPT_URL ||
      this.config.mainZoneId === MONETAG_SKIP_TAG_ZONE_ID
    ) {
      this.status = 'error';
      return Promise.resolve(false);
    }

    this.status = 'loading';
    const sdkFn = this.config.sdkFunctionName || `show_${this.config.mainZoneId}`;

    this.scriptPromise = new Promise<boolean>((resolve) => {
      try {
        const existing =
          document.querySelector('script[data-monetag-sdk="true"]') ||
          document.querySelector(`script[src="${this.config.scriptUrl}"]`) ||
          (this.config.scriptUrl === MONETAG_VIGNETTE_SCRIPT_URL && this.isVignetteLoadedInDom());

        if (existing) {
          this.status =
            this.isSdkReady('rewarded_skip') || this.isSdkReady('automatic_interstitial')
              ? 'ready'
              : 'idle';
          resolve(this.status === 'ready');
          return;
        }

        const script = document.createElement('script');
        script.src = this.config.scriptUrl;
        script.async = true;
        script.dataset.monetagSdk = 'true';
        script.dataset.zone = this.config.mainZoneId;
        script.dataset.sdk = sdkFn;
        script.dataset.cfasync = 'false';

        let settled = false;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          globalThis.clearTimeout(timer);
          this.status = ok ? 'ready' : 'error';
          if (!ok) {
            // Allow future retry on explicit user Skip action without hammering automatically
            this.scriptPromise = null;
          }
          resolve(ok);
        };

        const timer = globalThis.setTimeout(() => finish(false), SCRIPT_LOAD_TIMEOUT_MS);
        script.onload = () => {
          const ready =
            this.isSdkReady('rewarded_skip') || this.isSdkReady('automatic_interstitial');
          finish(ready);
        };
        script.onerror = () => finish(false);

        document.head.appendChild(script);
      } catch {
        this.status = 'error';
        this.scriptPromise = null;
        resolve(false);
      }
    });

    return this.scriptPromise;
  }

  /**
   * Placement 1: Automatic Full-Screen In-App Interstitial (every 2 completed levels).
   * - Runs strictly once per `completionEventId`.
   * - Never retries repeatedly on failure.
   * - Uses official Monetag `type: 'inApp'` with required `inAppSettings`.
   */
  public async showInterstitialAd(completionEventId: string): Promise<AdResult> {
    if (!this.isInterstitialConfigured()) {
      return {
        completed: false,
        rewarded: false,
        reason: this.isVignetteLoadedInDom() ? 'vignette_auto_managed' : 'disabled',
      };
    }

    if (this.interstitialInFlight || this.handledInterstitialEvents.has(completionEventId)) {
      return { completed: false, rewarded: false, reason: 'duplicate' };
    }

    // Mark event handled immediately so failed ads never retry-loop for the same level completion
    this.handledInterstitialEvents.add(completionEventId);
    this.interstitialInFlight = true;

    try {
      if (!this.isSdkReady('automatic_interstitial')) {
        await this.loadOfficialScript();
      }

      const win = this.getTargetWindow();
      const fnName = this.getSdkFunctionName('automatic_interstitial');
      const showFn = win?.[fnName];

      if (typeof showFn !== 'function') {
        return { completed: false, rewarded: false, reason: 'blocked' };
      }

      await withTimeout(
        Promise.resolve(
          (showFn as MonetagSdkFunction)({
            type: 'inApp',
            inAppSettings: {
              frequency: 1,
              capping: 0.1,
              interval: 30,
              timeout: 0,
              everyPage: false,
            },
          })
        ),
        AD_DISPLAY_TIMEOUT_MS
      );

      return { completed: true, rewarded: false };
    } catch (err) {
      const isTimeout = err instanceof Error && err.message === 'ad_timeout';
      return {
        completed: false,
        rewarded: false,
        reason: isTimeout ? 'timeout' : 'failed',
      };
    } finally {
      this.interstitialInFlight = false;
    }
  }

  /**
   * Placement 2: Manual Skip Level Rewarded Interstitial.
   * - Grants reward (`rewarded: true`) STRICTLY when Monetag resolves with
   *   `result?.reward_event_type === 'valued'`.
   * - Early closes or non-valued events NEVER grant a skip.
   */
  public async showRewardedAd(requestVar = 'skip_level'): Promise<AdResult> {
    if (!this.isRewardedConfigured()) {
      return {
        completed: false,
        rewarded: false,
        reason: 'disabled',
        message: AD_UNAVAILABLE_MESSAGE,
      };
    }

    if (this.rewardedInFlight) {
      return {
        completed: false,
        rewarded: false,
        reason: 'duplicate',
        message: AD_UNAVAILABLE_MESSAGE,
      };
    }

    this.rewardedInFlight = true;
    try {
      if (!this.isSdkReady('rewarded_skip')) {
        await this.loadOfficialScript();
      }

      const win = this.getTargetWindow();
      const fnName = this.getSdkFunctionName('rewarded_skip');
      const showFn = win?.[fnName];

      if (typeof showFn !== 'function') {
        return {
          completed: false,
          rewarded: false,
          reason: 'blocked',
          message: AD_UNAVAILABLE_MESSAGE,
        };
      }

      const rawResult = await withTimeout(
        Promise.resolve((showFn as MonetagSdkFunction)({ requestVar })),
        AD_DISPLAY_TIMEOUT_MS
      );

      const rewardEventType =
        rawResult && typeof rawResult === 'object' && 'reward_event_type' in rawResult
          ? String(rawResult.reward_event_type ?? '')
          : '';

      if (rewardEventType === 'valued') {
        return {
          completed: true,
          rewarded: true,
          rewardEventType,
        };
      }

      return {
        completed: false,
        rewarded: false,
        rewardEventType: rewardEventType || undefined,
        reason: 'not_valued',
        message: AD_NOT_VALUED_MESSAGE,
      };
    } catch (err) {
      const isTimeout = err instanceof Error && err.message === 'ad_timeout';
      return {
        completed: false,
        rewarded: false,
        reason: isTimeout ? 'timeout' : 'failed',
        message: AD_UNAVAILABLE_MESSAGE,
      };
    } finally {
      this.rewardedInFlight = false;
    }
  }

  /**
   * Loads the official Monetag Tag script (zone 12547659, https://al5sm.com/tag.min.js)
   * strictly ONCE and strictly on explicit user confirmation (never on page load).
   */
  public loadSkipTagScript(): Promise<'loaded' | 'already_loaded' | 'blocked_or_failed'> {
    if (this.skipTagLoaderOverride) {
      return this.skipTagLoaderOverride();
    }

    if (typeof document === 'undefined') {
      return Promise.resolve('blocked_or_failed');
    }

    if (this.isSkipTagLoadedInDom()) {
      return Promise.resolve('already_loaded');
    }

    if (this.skipTagPromise) {
      return this.skipTagPromise;
    }

    this.skipTagPromise = new Promise<'loaded' | 'already_loaded' | 'blocked_or_failed'>((resolve) => {
      try {
        const container = [document.documentElement, document.body].filter(Boolean).pop();
        if (!container) {
          this.skipTagPromise = null;
          resolve('blocked_or_failed');
          return;
        }

        const script = document.createElement('script');
        script.dataset.zone = MONETAG_SKIP_TAG_ZONE_ID;
        script.src = MONETAG_SKIP_TAG_SCRIPT_URL;
        script.async = true;

        let settled = false;
        const finish = (outcome: 'loaded' | 'blocked_or_failed') => {
          if (settled) return;
          settled = true;
          globalThis.clearTimeout(timer);
          if (outcome === 'blocked_or_failed') {
            // Remove failed tag so an explicit Retry button can re-attempt safely later
            script.remove();
            this.skipTagPromise = null;
          }
          resolve(outcome);
        };

        const timer = globalThis.setTimeout(() => finish('blocked_or_failed'), SCRIPT_LOAD_TIMEOUT_MS);
        script.onload = () => finish('loaded');
        script.onerror = () => finish('blocked_or_failed');

        container.appendChild(script);
      } catch {
        this.skipTagPromise = null;
        resolve('blocked_or_failed');
      }
    });

    return this.skipTagPromise;
  }

  /**
   * Entry point for the SKIP LEVEL button after explicit user confirmation.
   * - If a genuinely rewarded Promise-based Monetag SDK zone is configured, uses `showRewardedAd()`
   *   and requires `reward_event_type === 'valued'`.
   * - Otherwise loads the publisher's official Monetag tag script (`12547659`, `al5sm.com/tag.min.js`)
   *   strictly ONCE on demand and NEVER invents a reward callback or fakes a level skip.
   */
  public async triggerSkipAd(): Promise<AdResult> {
    if (this.isRewardedConfigured()) {
      return this.showRewardedAd('skip_level');
    }

    const outcome = await this.loadSkipTagScript();
    if (outcome === 'blocked_or_failed') {
      return {
        completed: false,
        rewarded: false,
        reason: 'blocked',
        message: AD_UNAVAILABLE_MESSAGE,
      };
    }

    return {
      completed: true,
      rewarded: false,
      reason: 'no_reward_callback',
      message: AD_NO_REWARD_CALLBACK_MESSAGE,
    };
  }
}

export const monetagAds = new MonetagAdService();
