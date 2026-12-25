import React, { useEffect, useState } from 'react';
import { sound } from '../../utils/sound.js';

const LOTERIA_CARDS = [
  { id: 0, label: 'EL SOL', emoji: '☀️', color: '#E9B44C' },
  { id: 1, label: 'LA ROSA', emoji: '🌹', color: '#C84B31' },
  { id: 2, label: 'EL NOPAL', emoji: '🌵', color: '#2D6A4F' },
  { id: 3, label: 'LA SIRENA', emoji: '🐚', color: '#2A9D8F' },
];

/**
 * 8. Memoria de Lotería (Memoria)
 * Memorize and repeat growing sequences of 4 Lotería cards.
 */
export function MemoriaLoteria({ minigameState, onProgress, onSubmit }) {
  const sequence = minigameState.payload?.sequence || [0, 1, 2, 3, 0, 2];
  const [level, setLevel] = useState(1);
  const [showing, setShowing] = useState(true);
  const [activeCard, setActiveCard] = useState(null);
  const [inputIdx, setInputIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState('Observa la secuencia…');

  useEffect(() => {
    setShowing(true);
    setInputIdx(0);
    setMsg(`Nivel ${level}: Memoriza`);
    const sub = sequence.slice(0, level);
    let cancelled = false;

    const run = async () => {
      for (let i = 0; i < sub.length; i++) {
        if (cancelled) return;
        await new Promise((r) => setTimeout(r, 340));
        if (cancelled) return;
        setActiveCard(sub[i]);
        sound.tone(360 + sub[i] * 110, 0.16, 'square', 0.06);
        await new Promise((r) => setTimeout(r, 420));
        setActiveCard(null);
      }
      if (!cancelled) {
        setShowing(false);
        setMsg('¡Tu turno! Repite la secuencia');
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [level, sequence]);

  const handleTap = (cardId) => {
    if (showing) return;
    sound.tone(360 + cardId * 110, 0.1, 'square', 0.06);
    setActiveCard(cardId);
    setTimeout(() => setActiveCard(null), 160);

    if (sequence[inputIdx] === cardId) {
      const nextIdx = inputIdx + 1;
      const nextScore = score + 10;
      setScore(nextScore);
      onProgress(nextScore);

      if (nextIdx >= level) {
        if (level >= sequence.length) {
          sound.playWinFanfare();
          setMsg('¡MAESTRO DE LOTERÍA!');
          onSubmit(nextScore);
        } else {
          sound.playSuccess();
          setMsg('¡Bien! Siguiente nivel…');
          setTimeout(() => setLevel((l) => l + 1), 500);
        }
      } else {
        setInputIdx(nextIdx);
      }
    } else {
      sound.playError();
      setMsg('¡Error! Reiniciando nivel');
      setInputIdx(0);
    }
  };

  return (
    <div className="w-full h-full flex flex-col justify-between gap-3">
      <div className="board-card-sm rounded-xl p-3 text-center">
        <div className="font-mono text-xs font-bold">NIVEL {level} · PTS: {score}</div>
        <div className="font-bold text-sm mt-0.5">{msg}</div>
      </div>

      <div className="grid grid-cols-2 gap-3 flex-1">
        {LOTERIA_CARDS.map((card) => {
          const lit = activeCard === card.id;
          return (
            <button
              key={card.id}
              type="button"
              disabled={showing}
              onPointerDown={() => handleTap(card.id)}
              className="rounded-2xl border-[3px] border-[#1A1917] flex flex-col items-center justify-center gap-2 transition-transform touch-game-area"
              style={{
                backgroundColor: lit ? '#FFFDF7' : card.color,
                color: lit ? '#1A1917' : '#FFFDF7',
                transform: lit ? 'scale(0.95)' : 'scale(1)',
                boxShadow: lit ? '0 0 0 4px #1A1917' : '3px 3px 0px #1A1917',
              }}
            >
              <span className="text-4xl">{card.emoji}</span>
              <span className="font-poster text-sm">{card.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
