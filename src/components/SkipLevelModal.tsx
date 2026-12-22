import { AlertCircle, FastForward, Info, Loader2, RefreshCw } from 'lucide-react';
import type { SkipFlowState } from '../game/skipController';

interface SkipLevelModalProps {
  flow: SkipFlowState;
  adConfigured: boolean;
  onConfirmWatch: () => void;
  onRetry: () => void;
  onCancel: () => void;
}

/**
 * Pure white Skip Level confirmation, honest ad-loaded notice, & error dialog.
 * Never falsely grants a skip reward unless a genuine Monetag reward callback confirms it.
 */
export function SkipLevelModal({
  flow,
  adConfigured,
  onConfirmWatch,
  onRetry,
  onCancel,
}: SkipLevelModalProps) {
  if (flow.step === 'idle') return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#FFFFFF]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skip-modal-title"
    >
      <div className="w-full max-w-sm bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg p-6 text-center ui-card-shadow">
        {flow.step === 'confirm' && (
          <>
            <div className="mx-auto w-11 h-11 rounded-full bg-[#FFFBEB] border border-[#F4B942] inline-flex items-center justify-center text-[#D97706]">
              <FastForward className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 id="skip-modal-title" className="font-pixel text-xl text-[#171717] mt-3">
              Skip This Level?
            </h2>
            <p className="text-sm text-[#777777] mt-2 leading-relaxed">
              {adConfigured
                ? 'Watch a full-screen advertisement to skip this level and unlock the next level.'
                : 'Open the Monetag advertisement (Zone 12547659)? Gameplay stays paused while it loads.'}
            </p>
            {!adConfigured && (
              <p className="text-xs text-[#B45309] bg-[#FFFBEB] border border-[#F4B942]/60 rounded px-3 py-2 mt-3">
                This Monetag tag format does not provide a verified reward callback, so opening this ad will not automatically unlock the next level.
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onConfirmWatch}
                className="btn-skip w-full inline-flex items-center justify-center gap-2 font-pixel text-xs font-bold py-3.5 rounded-md cursor-pointer"
              >
                <FastForward className="w-4 h-4" aria-hidden="true" />
                <span>{adConfigured ? 'WATCH AD & SKIP' : 'CONTINUE TO AD'}</span>
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="btn-secondary w-full text-sm font-medium py-2.5 rounded-md cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          </>
        )}

        {flow.step === 'loading' && (
          <>
            <div className="mx-auto w-11 h-11 rounded-full bg-[#FFFBEB] border border-[#F4B942] inline-flex items-center justify-center text-[#D97706]">
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            </div>
            <h2 id="skip-modal-title" className="font-pixel text-lg text-[#171717] mt-3">
              Loading Ad...
            </h2>
            <p className="text-sm text-[#777777] mt-2">
              Game paused while handling the advertisement.
            </p>
          </>
        )}

        {flow.step === 'notice' && (
          <>
            <div className="mx-auto w-11 h-11 rounded-full bg-[#EFF6FF] border border-[#2563EB] inline-flex items-center justify-center text-[#2563EB]">
              <Info className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 id="skip-modal-title" className="font-pixel text-lg text-[#171717] mt-3">
              Ad Loaded
            </h2>
            <p className="text-sm text-[#777777] mt-2 leading-relaxed">
              {flow.message}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                className="btn-secondary w-full font-pixel text-xs font-bold py-3 rounded-md cursor-pointer border-[#222222]"
              >
                CLOSE
              </button>
            </div>
          </>
        )}

        {flow.step === 'error' && (
          <>
            <div className="mx-auto w-11 h-11 rounded-full bg-[#FEF2F2] border border-[#FF3333] inline-flex items-center justify-center text-[#FF3333]">
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 id="skip-modal-title" className="font-pixel text-lg text-[#171717] mt-3">
              Ad Unavailable
            </h2>
            <p className="text-sm text-[#777777] mt-2 leading-relaxed">
              {flow.message}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRetry}
                className="btn-primary w-full inline-flex items-center justify-center gap-2 font-pixel text-xs font-bold py-3 rounded-md cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>RETRY</span>
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="btn-secondary w-full text-sm font-medium py-2.5 rounded-md cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
