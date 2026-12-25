import React, { useState } from 'react';
import { sound } from '../../utils/sound.js';

/**
 * 4. Infla la Piñata (Mash)
 * Rapidly tap the button to inflate and burst your piñata before everyone else!
 */
export function InflaPinata({ minigameState, onProgress, onSubmit }) {
  const target = minigameState.payload?.targetTaps || 42;
  const [taps, setTaps] = useState(0);
  const [burst, setBurst] = useState(false);

  const handleTap = () => {
    if (burst) return;
    const next = taps + 1;
    setTaps(next);
    sound.playStep();
    onProgress(next);
    if (next >= target) {
      setBurst(true);
      sound.playWinFanfare();
      onSubmit(target);
    }
  };

  const ratio = Math.min(1, taps / target);
  const scale = 0.65 + ratio * 0.72;

  return (
    <div className="w-full h-full flex flex-col items-center justify-between gap-3 touch-game-area">
      <div className="w-full">
        <div className="flex justify-between font-mono text-xs font-bold mb-1">
          <span>TOQUES: {taps}/{target}</span>
          <span>{Math.round(ratio * 100)}%</span>
        </div>
        <div className="w-full h-4 rounded-full border-2 border-[#1A1917] bg-[#FFFDF7] overflow-hidden">
          <div
            className="h-full transition-all duration-75"
            style={{ width: `${ratio * 100}%`, backgroundColor: burst ? '#2D6A4F' : '#E63980' }}
          />
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center">
        {burst ? (
          <div className="text-center animate-pop">
            <div className="text-7xl">🎉</div>
            <div className="font-poster text-3xl mt-2" style={{ color: '#C84B31' }}>
              ¡REVENTADA!
            </div>
          </div>
        ) : (
          <svg
            viewBox="0 0 160 160"
            width="180"
            height="180"
            style={{
              transform: `scale(${scale}) rotate(${taps % 2 === 0 ? -4 : 4}deg)`,
              transition: 'transform 60ms ease',
            }}
          >
            {/* 5-point Mexican star piñata */}
            <polygon points="80,8 96,52 146,52 106,84 122,134 80,104 38,134 54,84 14,52 64,52" fill="#E9B44C" stroke="#1A1917" strokeWidth="4" strokeLinejoin="round" />
            <polygon points="80,26 92,60 124,60 98,82 108,114 80,94 52,114 62,82 36,60 68,60" fill="#E63980" stroke="#1A1917" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="80" cy="76" r="24" fill="#2A9D8F" stroke="#1A1917" strokeWidth="3.5" />
            <circle cx="80" cy="76" r="10" fill="#FFFDF7" stroke="#1A1917" strokeWidth="3" />
          </svg>
        )}
      </div>

      <button
        type="button"
        disabled={burst}
        onPointerDown={handleTap}
        className="board-btn w-full h-24 rounded-2xl font-poster text-3xl text-[#FFFDF7]"
        style={{ backgroundColor: burst ? '#2D6A4F' : '#C84B31' }}
      >
        {burst ? '¡LISTO!' : '¡TOCA RÁPIDO!'}
      </button>
    </div>
  );
}
