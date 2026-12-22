import { ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { useState } from 'react';

interface MobileControlsProps {
  visible: boolean;
  onControl: (control: 'left' | 'right' | 'jump', pressed: boolean) => void;
}

export function MobileControls({ visible, onControl }: MobileControlsProps) {
  const [active, setActive] = useState({ left: false, right: false, jump: false });

  if (!visible) return null;

  const setBtn = (control: 'left' | 'right' | 'jump', pressed: boolean) => {
    setActive((prev) => (prev[control] === pressed ? prev : { ...prev, [control]: pressed }));
    onControl(control, pressed);
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-5 pt-2 pointer-events-none select-none"
      style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-center gap-3 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Move left"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setBtn('left', true);
          }}
          onPointerUp={() => setBtn('left', false)}
          onPointerCancel={() => setBtn('left', false)}
          onLostPointerCapture={() => setBtn('left', false)}
          className={`w-16 h-16 rounded-xl border-2 inline-flex items-center justify-center touch-none transition-transform ui-hud-shadow ${
            active.left
              ? 'bg-[#2563EB] border-[#1D4ED8] text-[#FFFFFF] scale-95'
              : 'bg-[#FFFFFF]/95 border-[#222222] text-[#171717]'
          }`}
        >
          <ArrowLeft className="w-7 h-7 stroke-[2.5]" aria-hidden="true" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Move right"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setBtn('right', true);
          }}
          onPointerUp={() => setBtn('right', false)}
          onPointerCancel={() => setBtn('right', false)}
          onLostPointerCapture={() => setBtn('right', false)}
          className={`w-16 h-16 rounded-xl border-2 inline-flex items-center justify-center touch-none transition-transform ui-hud-shadow ${
            active.right
              ? 'bg-[#2563EB] border-[#1D4ED8] text-[#FFFFFF] scale-95'
              : 'bg-[#FFFFFF]/95 border-[#222222] text-[#171717]'
          }`}
        >
          <ArrowRight className="w-7 h-7 stroke-[2.5]" aria-hidden="true" />
        </button>
      </div>

      <div className="pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Jump"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setBtn('jump', true);
          }}
          onPointerUp={() => setBtn('jump', false)}
          onPointerCancel={() => setBtn('jump', false)}
          onLostPointerCapture={() => setBtn('jump', false)}
          className={`w-20 h-16 rounded-xl border-2 inline-flex flex-col items-center justify-center touch-none transition-transform ui-hud-shadow ${
            active.jump
              ? 'bg-[#20B86A] border-[#15803D] text-[#FFFFFF] scale-95'
              : 'bg-[#FFFFFF]/95 border-[#20B86A] text-[#15803D]'
          }`}
        >
          <ArrowUp className="w-7 h-7 stroke-[2.8]" aria-hidden="true" />
          <span className="font-pixel text-[9px] leading-none">JUMP</span>
        </button>
      </div>
    </div>
  );
}
