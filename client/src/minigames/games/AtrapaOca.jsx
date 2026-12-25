import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound.js';

/**
 * 9. Atrapa la Oca (Puntería)
 * 3x3 whack-a-mole grid: tap Ocas (+10), avoid Calaveras (-15).
 */
export function AtrapaOca({ minigameState, onProgress, onSubmit }) {
  const spawns = minigameState.payload?.spawns || [];
  const [activeCells, setActiveCells] = useState({});
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);

  useEffect(() => {
    const timers = [];
    for (const sp of spawns) {
      timers.push(
        setTimeout(() => {
          setActiveCells((prev) => ({
            ...prev,
            [sp.cell]: { id: sp.id, kind: sp.kind },
          }));
          timers.push(
            setTimeout(() => {
              setActiveCells((prev) => {
                if (prev[sp.cell]?.id !== sp.id) return prev;
                const copy = { ...prev };
                delete copy[sp.cell];
                return copy;
              });
            }, sp.lifeMs || 950)
          );
        }, sp.t)
      );
    }

    return () => {
      timers.forEach(clearTimeout);
      onSubmit(scoreRef.current);
    };
  }, [spawns, onSubmit]);

  const handleTap = (cellIdx) => {
    const item = activeCells[cellIdx];
    if (!item) return;

    if (item.kind === 'oca') {
      scoreRef.current += 10;
      sound.playSuccess();
    } else {
      scoreRef.current = Math.max(0, scoreRef.current - 15);
      sound.playError();
    }
    setScore(scoreRef.current);
    onProgress(scoreRef.current);

    setActiveCells((prev) => {
      const copy = { ...prev };
      delete copy[cellIdx];
      return copy;
    });
  };

  return (
    <div className="w-full h-full flex flex-col gap-3 touch-game-area">
      <div className="flex justify-between font-mono text-xs font-bold px-1">
        <span>PUNTOS: {score}</span>
        <span>🦆 +10 · 💀 −15</span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 flex-1">
        {Array.from({ length: 9 }).map((_, idx) => {
          const item = activeCells[idx];
          return (
            <button
              key={idx}
              type="button"
              onPointerDown={() => handleTap(idx)}
              className="rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] flex items-center justify-center text-5xl active:translate-y-0.5"
              style={{
                backgroundColor: item
                  ? item.kind === 'oca'
                    ? '#E9B44C'
                    : '#C84B31'
                  : 'var(--surface-2)',
              }}
            >
              {item ? (item.kind === 'oca' ? '🦆' : '💀') : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
