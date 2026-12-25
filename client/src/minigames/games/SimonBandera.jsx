import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound.js';

/**
 * 2. Simón Bandera (Fintas)
 * Two buttons (Rojo/Azul): obey real signals, ignore fake-outs (fintas).
 */
export function SimonBandera({ minigameState, onProgress, onSubmit }) {
  const prompts = minigameState.payload?.prompts || [];
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(false);
  const actedRef = useRef(false);
  const scoreRef = useRef(0);

  const current = prompts[index] || null;

  useEffect(() => {
    if (finished) return;
    if (!current) {
      setFinished(true);
      onSubmit(scoreRef.current);
      return;
    }

    actedRef.current = false;
    setFeedback('');

    const timer = setTimeout(() => {
      // Did not tap
      if (!actedRef.current && current.isFake) {
        scoreRef.current += 10;
        setScore(scoreRef.current);
        onProgress(scoreRef.current);
        setFeedback('¡Bien esquivada!');
        sound.playSuccess();
      }
      setIndex((prev) => prev + 1);
    }, current.displayMs || 1100);

    return () => clearTimeout(timer);
  }, [index, current, finished, onProgress, onSubmit]);

  const handlePress = (color) => {
    if (finished || !current || actedRef.current) return;
    actedRef.current = true;
    if (current.isFake) {
      scoreRef.current = Math.max(0, scoreRef.current - 10);
      setScore(scoreRef.current);
      onProgress(scoreRef.current);
      setFeedback('¡FINTA! −10');
      sound.playError();
    } else if (color === current.color) {
      scoreRef.current += 12;
      setScore(scoreRef.current);
      onProgress(scoreRef.current);
      setFeedback('¡EXACTO! +12');
      sound.playSuccess();
    } else {
      scoreRef.current = Math.max(0, scoreRef.current - 8);
      setScore(scoreRef.current);
      onProgress(scoreRef.current);
      setFeedback('¡EQUIVOCADO! −8');
      sound.playError();
    }
    setTimeout(() => setIndex((prev) => prev + 1), 180);
  };

  return (
    <div className="w-full h-full flex flex-col justify-between gap-3">
      <div
        className="flex-1 rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] flex flex-col items-center justify-center p-4 text-center"
        style={{
          backgroundColor: current
            ? current.color === 'red'
              ? '#C84B31'
              : '#1D4ED8'
            : '#2D6A4F',
          color: '#FFFDF7',
        }}
      >
        {current ? (
          <>
            <span className="hard-badge px-3 py-1 rounded font-mono text-xs font-bold mb-3" style={{ backgroundColor: current.isFake ? '#1A1917' : '#E9B44C', color: current.isFake ? '#FFFDF7' : '#1A1917' }}>
              {current.isFake ? '⚠ ¡FINTA!' : 'SEÑAL REAL'} · {index + 1}/{prompts.length}
            </span>
            <div className="font-poster text-4xl leading-none">{current.label}</div>
            <div className="font-mono text-sm font-bold mt-4 h-5">{feedback}</div>
          </>
        ) : (
          <div className="font-poster text-3xl">¡FIN! {score} pts</div>
        )}
      </div>

      <div className="flex items-center justify-between font-mono text-xs font-bold px-1">
        <span>PUNTOS: {score}</span>
        <span>NO caigas en fintas</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onPointerDown={() => handlePress('red')}
          className="board-btn h-28 rounded-2xl font-poster text-2xl text-[#FFFDF7]"
          style={{ backgroundColor: '#C84B31' }}
        >
          ROJO
        </button>
        <button
          type="button"
          onPointerDown={() => handlePress('blue')}
          className="board-btn h-28 rounded-2xl font-poster text-2xl text-[#FFFDF7]"
          style={{ backgroundColor: '#1D4ED8' }}
        >
          AZUL
        </button>
      </div>
    </div>
  );
}
