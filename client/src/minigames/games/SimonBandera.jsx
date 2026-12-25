import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound.js';

/**
 * 2. Simón Bandera (Fintas)
 * Counts exact correct actions (obey real signals, dodge fake-outs).
 */
export function SimonBandera({ minigameState, onProgress, onSubmit }) {
  const prompts = minigameState.payload?.prompts || [];
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [finished, setFinished] = useState(false);
  const actedRef = useRef(false);
  const scoreRef = useRef(0);
  const submittedRef = useRef(false);

  const sendFinal = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    onSubmit({
      score: scoreRef.current,
      metricText: `${scoreRef.current} aciertos`,
      progress: prompts.length ? scoreRef.current / prompts.length : 0,
    });
  };

  const current = prompts[index] || null;

  useEffect(() => {
    if (finished) return;
    if (!current) {
      setFinished(true);
      sendFinal();
      return;
    }

    actedRef.current = false;
    setFeedback('');

    const timer = setTimeout(() => {
      if (!actedRef.current && current.isFake) {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        onProgress({
          score: scoreRef.current,
          metricText: `${scoreRef.current} aciertos`,
          progress: scoreRef.current / prompts.length,
        });
        setFeedback('¡Bien esquivada! +1');
        sound.playSuccess();
      }
      setIndex((prev) => prev + 1);
    }, current.displayMs || 1150);

    return () => clearTimeout(timer);
  }, [index, current, finished]);

  useEffect(() => {
    return () => sendFinal();
  }, []);

  const handlePress = (color) => {
    if (finished || !current || actedRef.current) return;
    actedRef.current = true;
    if (current.isFake) {
      scoreRef.current = Math.max(0, scoreRef.current - 1);
      setFeedback('¡FINTA! −1');
      sound.playError();
    } else if (color === current.color) {
      scoreRef.current += 1;
      setFeedback('¡BIEN! +1');
      sound.playSuccess();
    } else {
      scoreRef.current = Math.max(0, scoreRef.current - 1);
      setFeedback('¡ERROR! −1');
      sound.playError();
    }
    setScore(scoreRef.current);
    onProgress({
      score: scoreRef.current,
      metricText: `${scoreRef.current} aciertos`,
      progress: prompts.length ? scoreRef.current / prompts.length : 0,
    });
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
            <span
              className="hard-badge px-3 py-1 rounded font-mono text-xs font-bold mb-3"
              style={{
                backgroundColor: current.isFake ? '#1A1917' : '#E9B44C',
                color: current.isFake ? '#FFFDF7' : '#1A1917',
              }}
            >
              {current.isFake ? '⚠ ¡FINTA! NO TOQUES' : 'ORDEN REAL'} · {index + 1}/{prompts.length}
            </span>
            <div className="font-poster text-4xl leading-none">{current.label}</div>
            <div className="font-mono text-sm font-bold mt-4 h-5">{feedback}</div>
          </>
        ) : (
          <div className="font-poster text-3xl">¡FIN! {score} aciertos</div>
        )}
      </div>

      <div className="flex items-center justify-between font-mono text-xs font-bold px-1">
        <span>ACIERTOS: {score}</span>
        <span>Si dice FINTA, NO toques</span>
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
