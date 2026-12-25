import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound.js';

/**
 * 1. Duelo del Oeste (Reflejos)
 * Wait for "¡YA!" and tap fastest. Reports exact reaction ms.
 */
export function DueloOeste({ minigameState, onSubmit }) {
  const [stage, setStage] = useState('wait'); // wait | go | early | done
  const [reactionMs, setReactionMs] = useState(null);
  const goTimeRef = useRef(null);
  const submittedRef = useRef(false);

  const sendFinal = (payload) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    onSubmit(payload);
  };

  useEffect(() => {
    const delay = minigameState.payload?.goDelayMs || 3500;
    const t = setTimeout(() => {
      setStage((prev) => {
        if (prev === 'wait') {
          goTimeRef.current = performance.now();
          sound.playGoSignal();
          return 'go';
        }
        return prev;
      });
    }, delay);

    // Ensure non-tappers submit before server closes game
    const left = minigameState.endsAt ? Math.max(400, minigameState.endsAt - Date.now() - 250) : 14000;
    const safety = setTimeout(() => {
      sendFinal({ score: 0, metricText: 'Sin reacción', progress: 0 });
    }, left);

    return () => {
      clearTimeout(t);
      clearTimeout(safety);
    };
  }, [minigameState.payload, minigameState.endsAt]);

  const handleTap = () => {
    if (stage === 'early' || stage === 'done') return;
    if (stage === 'wait') {
      setStage('early');
      sound.playError();
      sendFinal({ score: 0, metricText: '¡Se adelantó!', progress: 0 });
      return;
    }
    if (stage === 'go') {
      const ms = Math.max(60, Math.round(performance.now() - (goTimeRef.current || performance.now())));
      setReactionMs(ms);
      setStage('done');
      sound.playSuccess();
      const score = Math.max(100, 1500 - ms);
      sendFinal({
        score,
        metricText: `${ms} ms`,
        progress: Math.max(0.2, Math.min(1, (1000 - ms) / 800)),
      });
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
              ? 'Te adelantaste (0 pts)'
              : 'Resultado enviado · Esperando rivales…'}
      </p>
    </button>
  );
}
