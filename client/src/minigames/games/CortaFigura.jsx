import React, { useEffect, useMemo, useRef, useState } from 'react';
import { sound } from '../../utils/sound.js';

function getTemplatePoints(shape) {
  const pts = [];
  if (shape === 'star') {
    const cx = 160;
    const cy = 165;
    const outer = 112;
    const inner = 48;
    const verts = [];
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? outer : inner;
      verts.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
    }
    for (let i = 0; i < verts.length; i++) {
      const a = verts[i];
      const b = verts[(i + 1) % verts.length];
      for (let s = 0; s < 10; s++) {
        pts.push({ x: a.x + ((b.x - a.x) * s) / 10, y: a.y + ((b.y - a.y) * s) / 10 });
      }
    }
  } else {
    const outline = [
      { x: 100, y: 230 },
      { x: 220, y: 230 },
      { x: 235, y: 185 },
      { x: 195, y: 165 },
      { x: 195, y: 105 },
      { x: 235, y: 95 },
      { x: 195, y: 78 },
      { x: 155, y: 78 },
      { x: 145, y: 165 },
      { x: 90, y: 175 },
    ];
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i];
      const b = outline[(i + 1) % outline.length];
      for (let s = 0; s < 10; s++) {
        pts.push({ x: a.x + ((b.x - a.x) * s) / 10, y: a.y + ((b.y - a.y) * s) / 10 });
      }
    }
  }
  return pts;
}

/**
 * 6. Corta la Figura (Precisión)
 * Reports exact decimal percentage (e.g., 78.4%) with live updates.
 */
export function CortaFigura({ minigameState, onProgress, onSubmit }) {
  const shape = minigameState.payload?.shape || 'star';
  const template = useMemo(() => getTemplatePoints(shape), [shape]);
  const canvasRef = useRef(null);
  const drawnRef = useRef([]);
  const submittedRef = useRef(false);
  const [accuracy, setAccuracy] = useState(0);
  const [done, setDone] = useState(false);

  const computeAccuracy = (drawn) => {
    if (drawn.length < 6) return 0;
    let closeCount = 0;
    for (const d of drawn) {
      let minD = Infinity;
      for (const t of template) {
        const dist = Math.hypot(d.x - t.x, d.y - t.y);
        if (dist < minD) minD = dist;
      }
      if (minD < 26) closeCount += 1;
    }
    const precision = closeCount / drawn.length;

    let covered = 0;
    for (const t of template) {
      let hit = false;
      for (const d of drawn) {
        if (Math.hypot(d.x - t.x, d.y - t.y) < 30) {
          hit = true;
          break;
        }
      }
      if (hit) covered += 1;
    }
    const coverage = covered / template.length;
    return Number(((precision * 0.55 + coverage * 0.45) * 100).toFixed(1));
  };

  const sendFinal = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const acc = computeAccuracy(drawnRef.current);
    setAccuracy(acc);
    setDone(true);
    onSubmit({
      score: acc,
      metricText: `${acc.toFixed(1)}%`,
      progress: acc / 100,
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const drawScene = () => {
      ctx.fillStyle = '#F5F0E6';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.strokeStyle = '#C84B31';
      ctx.lineWidth = 10;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      template.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      const pts = drawnRef.current;
      if (pts.length > 1) {
        ctx.strokeStyle = '#1A1917';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
      }
    };
    drawScene();
    canvas._redraw = drawScene;

    const msLeft = minigameState.endsAt ? Math.max(400, minigameState.endsAt - Date.now() - 250) : 14000;
    const endTimer = setTimeout(sendFinal, msLeft);
    return () => {
      clearTimeout(endTimer);
      sendFinal();
    };
  }, [template]);

  const addPoint = (e) => {
    if (done) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    drawnRef.current.push({ x, y });
    canvas._redraw?.();
    if (drawnRef.current.length % 4 === 0) {
      const acc = computeAccuracy(drawnRef.current);
      setAccuracy(acc);
      onProgress({
        score: acc,
        metricText: `${acc.toFixed(1)}%`,
        progress: acc / 100,
      });
    }
  };

  const handleFinish = () => {
    if (done) return;
    sound.playSuccess();
    sendFinal();
  };

  const handleClear = () => {
    if (done) return;
    drawnRef.current = [];
    setAccuracy(0);
    canvasRef.current?._redraw?.();
    sound.playClick();
  };

  return (
    <div className="w-full h-full flex flex-col gap-2 touch-game-area">
      <div className="flex justify-between font-mono text-xs font-bold px-1">
        <span>FIGURA: {shape === 'star' ? 'ESTRELLA' : 'OCA'}</span>
        <span>PRECISIÓN: {accuracy.toFixed(1)}%</span>
      </div>
      <div
        className="flex-1 min-h-0 rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] overflow-hidden"
        onPointerDown={addPoint}
        onPointerMove={(e) => (e.buttons > 0 || e.pointerType === 'touch' ? addPoint(e) : null)}
      >
        <canvas ref={canvasRef} width={320} height={320} className="w-full h-full block" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={done}
          onClick={handleClear}
          className="board-btn py-3 rounded-xl font-mono text-xs font-bold"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
        >
          BORRAR
        </button>
        <button
          type="button"
          disabled={done}
          onClick={handleFinish}
          className="board-btn py-3 rounded-xl font-poster text-sm text-[#FFFDF7]"
          style={{ backgroundColor: '#2D6A4F' }}
        >
          {done ? `ENVIADO (${accuracy.toFixed(1)}%)` : '¡LISTO!'}
        </button>
      </div>
    </div>
  );
}
