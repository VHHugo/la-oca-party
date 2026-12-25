import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound.js';

/**
 * 4. Infla la Piñata (Mash)
 * Live multiplayer mash race with competitor progress bars right inside the arena!
 */
export function InflaPinata({ minigameState, players, localPlayerId, onProgress, onSubmit }) {
  const target = minigameState.payload?.targetTaps || 42;
  const [taps, setTaps] = useState(0);
  const [burst, setBurst] = useState(false);
  const tapsRef = useRef(0);
  const startedAtRef = useRef(performance.now());
  const submittedRef = useRef(false);

  const sendFinal = (finalTaps) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const elapsed = ((performance.now() - startedAtRef.current) / 1000).toFixed(1);
    onSubmit({
      score: finalTaps,
      metricText: finalTaps >= target ? `${finalTaps} toques (${elapsed}s)` : `${finalTaps} toques`,
      progress: Math.min(1, finalTaps / target),
    });
  };

  useEffect(() => {
    const msLeft = minigameState.endsAt ? Math.max(400, minigameState.endsAt - Date.now() - 250) : 14000;
    const endTimer = setTimeout(() => sendFinal(tapsRef.current), msLeft);
    return () => {
      clearTimeout(endTimer);
      sendFinal(tapsRef.current);
    };
  }, []);

  const handleTap = () => {
    if (burst) return;
    const next = tapsRef.current + 1;
    tapsRef.current = next;
    setTaps(next);
    sound.playStep();
    onProgress({
      score: next,
      metricText: `${next} toques`,
      progress: Math.min(1, next / target),
    });
    if (next >= target) {
      setBurst(true);
      sound.playWinFanfare();
      sendFinal(next);
    }
  };

  const ratio = Math.min(1, taps / target);
  const scale = 0.65 + ratio * 0.7;

  return (
    <div className="w-full h-full flex flex-col items-center justify-between gap-2.5 touch-game-area">
      {/* Live competitor piñata inflation meters */}
      <div className="w-full flex flex-col gap-1">
        {players.map((p) => {
          const isMe = p.id === localPlayerId;
          const pTaps = isMe ? taps : minigameState.scores?.[p.id] ?? 0;
          const pPct = Math.min(100, Math.round((pTaps / target) * 100));
          return (
            <div key={p.id} className="flex items-center gap-2 font-mono text-[10px] font-bold">
              <span className="w-14 truncate">{isMe ? 'TÚ' : p.name.replace(/\s*\(IA\)$/i, '').slice(0, 7)}</span>
              <div className="flex-1 h-2.5 rounded-full border-2 border-[#1A1917] bg-[#FFFDF7] overflow-hidden">
                <div
                  className="h-full transition-all duration-75"
                  style={{ width: `${pPct}%`, backgroundColor: isMe ? '#E63980' : '#2A9D8F' }}
                />
              </div>
              <span className="w-8 text-right">{pTaps}</span>
            </div>
          );
        })}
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
            width="165"
            height="165"
            style={{
              transform: `scale(${scale}) rotate(${taps % 2 === 0 ? -4 : 4}deg)`,
              transition: 'transform 60ms ease',
            }}
          >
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
