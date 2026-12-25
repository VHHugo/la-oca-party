import React, { useEffect, useState } from 'react';
import { sound } from '../../utils/sound.js';

const ICONS = {
  oca: '🦆',
  nopal: '🌵',
  skull: '💀',
  star: '⭐',
};

/**
 * 10. Cuenta Exacta (Cálculo rápido)
 * Icons drift on screen for a few seconds; then enter exact Oca count!
 */
export function CuentaExacta({ minigameState, onSubmit }) {
  const sprites = minigameState.payload?.sprites || [];
  const ocaCount = minigameState.payload?.ocaCount || 0;
  const showMs = minigameState.payload?.showMs || 7500;

  const [phase, setPhase] = useState('count'); // count | answer | done
  const [guess, setGuess] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const int = setInterval(() => setTick((t) => t + 1), 120);
    const timer = setTimeout(() => {
      setPhase('answer');
      sound.playCountdownTick();
    }, showMs);
    return () => {
      clearInterval(int);
      clearTimeout(timer);
    };
  }, [showMs]);

  const handleConfirm = () => {
    if (phase === 'done') return;
    const diff = Math.abs(guess - ocaCount);
    const score = Math.max(0, 100 - diff * 25);
    setPhase('done');
    if (diff === 0) sound.playWinFanfare();
    else sound.playSuccess();
    onSubmit(score, { guess, answer: ocaCount });
  };

  if (phase === 'count') {
    return (
      <div className="w-full h-full flex flex-col gap-2">
        <div className="text-center font-poster text-base">
          ¿CUÁNTAS OCAS (🦆) HAY?
        </div>
        <div className="relative flex-1 rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] overflow-hidden bg-[#F5F0E6]">
          {sprites.map((sp) => {
            const x = ((sp.x + sp.vx * tick * 0.28) % 0.9 + 0.9) % 0.9 + 0.05;
            const y = ((sp.y + sp.vy * tick * 0.28) % 0.86 + 0.86) % 0.86 + 0.07;
            return (
              <span
                key={sp.id}
                className="absolute text-3xl select-none"
                style={{
                  left: `${x * 100}%`,
                  top: `${y * 100}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {ICONS[sp.kind]}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-5">
      <div className="text-center">
        <div className="font-poster text-2xl">¿CUÁNTAS OCAS VISTE?</div>
        <p className="font-mono text-xs opacity-75 mt-1">Solo cuentan las ocas (🦆)</p>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          disabled={phase === 'done'}
          onClick={() => {
            sound.playClick();
            setGuess((g) => Math.max(0, g - 1));
          }}
          className="board-btn w-16 h-16 rounded-2xl font-poster text-3xl"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
        >
          −
        </button>
        <div
          className="board-card w-24 h-20 rounded-2xl flex items-center justify-center font-mono text-4xl font-bold"
          style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
        >
          {guess}
        </div>
        <button
          type="button"
          disabled={phase === 'done'}
          onClick={() => {
            sound.playClick();
            setGuess((g) => Math.min(30, g + 1));
          }}
          className="board-btn w-16 h-16 rounded-2xl font-poster text-3xl"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
        >
          +
        </button>
      </div>

      {phase === 'answer' ? (
        <button
          type="button"
          onClick={handleConfirm}
          className="board-btn w-full max-w-xs py-4 rounded-2xl font-poster text-xl text-[#FFFDF7]"
          style={{ backgroundColor: '#2D6A4F' }}
        >
          CONFIRMAR
        </button>
      ) : (
        <div className="board-card-sm rounded-xl px-5 py-3 text-center">
          <div className="font-mono text-xs font-bold">Eran {ocaCount} ocas</div>
          <div className="font-poster text-lg mt-0.5" style={{ color: guess === ocaCount ? '#2D6A4F' : '#C84B31' }}>
            {guess === ocaCount ? '¡EXACTO! 100 pts' : `Diferencia: ${Math.abs(guess - ocaCount)}`}
          </div>
        </div>
      )}
    </div>
  );
}
