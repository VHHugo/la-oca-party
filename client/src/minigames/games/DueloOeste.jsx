import React, { useEffect, useState } from 'react';
import { sound } from '../../utils/sound.js';

/**
 * 1. Duelo del Oeste (Reflejos)
 * Wait for "¡YA!" signal and tap first. Early tap penalizes!
 */
export function DueloOeste({ minigameState, onSubmit }) {
  const [stage, setStage] = useState('wait'); // wait | go | early | done
  const [goTime, setGoTime] = useState(null);
  const [reactionMs, setReactionMs] = useState(null);

  useEffect(() => {
    const delay = minigameState.payload?.goDelayMs || 3500;
    const t = setTimeout(() => {
      setStage((prev) => {
        if (prev === 'wait') {
          setGoTime(performance.now());
          sound.playGoSignal();
          return 'go';
        }
        return prev;
      });
    }, delay);
    return () => clearTimeout(t);
  }, [minigameState.payload]);

  const handleTap = () => {
    if (stage === 'early' || stage === 'done') return;
    if (stage === 'wait') {
      setStage('early');
      sound.playError();
      onSubmit(100, { early: true });
      return;
    }
    if (stage === 'go') {
      const ms = Math.max(80, Math.round(performance.now() - goTime));
      setReactionMs(ms);
      setStage('done');
      sound.playSuccess();
      const score = Math.max(200, 1200 - ms);
      onSubmit(score, { reactionMs: ms });
    }
  };

  const bg =
    stage === 'go'
      ? '#2D6A4F'
      : stage === 'early'
        ? '#C84B31'
        : stage === 'done'
          ? '#E9B44C'
          : '#24221F';

  return (
    <button
      type="button"
      onPointerDown={handleTap}
      className="w-full h-full rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] flex flex-col items-center justify-center p-6 text-center touch-game-area transition-colors"
      style={{ backgroundColor: bg, color: stage === 'done' ? '#1A1917' : '#FFFDF7' }}
    >
      <div className="text-6xl mb-4">
        {stage === 'wait' ? '🤠' : stage === 'go' ? '⚡' : stage === 'early' ? '❌' : '🎯'}
      </div>
      <div className="font-poster text-4xl tracking-wide">
        {stage === 'wait'
          ? 'ESPERA…'
          : stage === 'go'
            ? '¡YA!'
            : stage === 'early'
              ? '¡MUY PRONTO!'
              : `${reactionMs} ms`}
      </div>
      <p className="font-mono text-xs font-bold mt-3 opacity-90">
        {stage === 'wait'
          ? 'No toques todavía…'
          : stage === 'go'
            ? '¡TOCA LA PANTALLA AHORA!'
            : stage === 'early'
              ? 'Te adelantaste (100 pts)'
              : '¡Buen reflejo! Esperando rivales…'}
      </p>
    </button>
  );
}
