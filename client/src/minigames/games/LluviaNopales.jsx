import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound.js';

/**
 * 5. Lluvia de Nopales (Supervivencia)
 * Drag your character left/right on Canvas to dodge falling nopales!
 */
export function LluviaNopales({ minigameState, onProgress, onSubmit }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    px: 0.5,
    hits: 0,
    score: 0,
    aliveTime: 0,
    invuln: 0,
    spawnIdx: 0,
    hazards: [],
  });
  const [hud, setHud] = useState({ score: 0, hits: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const spawns = minigameState.payload?.spawns || [];
    const startMs = performance.now();
    let lastMs = startMs;
    let lastHud = 0;
    let rafId;

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastMs) / 1000);
      lastMs = now;
      const elapsed = now - startMs;
      const st = stateRef.current;

      // Spawn falling nopales from shared schedule
      while (st.spawnIdx < spawns.length && spawns[st.spawnIdx].t <= elapsed) {
        const s = spawns[st.spawnIdx];
        st.hazards.push({ x: s.x, y: -0.08, size: s.size, speed: s.speed });
        st.spawnIdx += 1;
      }

      if (st.invuln > 0) st.invuln -= dt;
      st.score = Math.max(0, Math.round(elapsed / 95) - st.hits * 18);

      const w = canvas.width;
      const h = canvas.height;
      const playerY = 0.84;

      // Update hazards
      const next = [];
      for (const hz of st.hazards) {
        hz.y += hz.speed * dt;
        const dist = Math.hypot((hz.x - st.px) * w, (hz.y - playerY) * h);
        const collideDist = hz.size * w * 0.5 + 18;
        if (dist < collideDist && st.invuln <= 0) {
          st.hits += 1;
          st.invuln = 0.65;
          sound.playError();
          continue;
        }
        if (hz.y < 1.12) next.push(hz);
      }
      st.hazards = next;

      // Draw
      ctx.fillStyle = '#F5F0E6';
      ctx.fillRect(0, 0, w, h);

      // Ground
      ctx.fillStyle = '#E9B44C';
      ctx.fillRect(0, h * 0.9, w, h * 0.1);
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.9);
      ctx.lineTo(w, h * 0.9);
      ctx.stroke();

      // Falling nopales
      for (const hz of st.hazards) {
        const hx = hz.x * w;
        const hy = hz.y * h;
        const r = hz.size * w * 0.52;
        ctx.fillStyle = '#2D6A4F';
        ctx.strokeStyle = '#1A1917';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(hx, hy, r * 0.78, r * 1.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Red tuna dot
        ctx.fillStyle = '#C84B31';
        ctx.beginPath();
        ctx.arc(hx, hy - r * 0.95, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player
      const cx = st.px * w;
      const cy = playerY * h;
      ctx.fillStyle = st.invuln > 0 ? '#C84B31' : '#2A9D8F';
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (now - lastHud > 200) {
        lastHud = now;
        setHud({ score: st.score, hits: st.hits });
        onProgress(st.score);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      onSubmit(stateRef.current.score);
    };
  }, [minigameState.payload, onProgress, onSubmit]);

  const movePlayer = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width;
    stateRef.current.px = Math.max(0.08, Math.min(0.92, x));
  };

  return (
    <div className="w-full h-full flex flex-col gap-2 touch-game-area">
      <div className="flex justify-between font-mono text-xs font-bold px-1">
        <span>PTS: {hud.score}</span>
        <span>GOLPES: {hud.hits}</span>
      </div>
      <div
        className="flex-1 min-h-0 rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] overflow-hidden"
        onPointerDown={movePlayer}
        onPointerMove={(e) => e.buttons > 0 || e.pointerType === 'touch' ? movePlayer(e) : null}
      >
        <canvas ref={canvasRef} width={340} height={420} className="w-full h-full block" />
      </div>
      <div className="text-center font-mono text-[11px] font-bold opacity-80">
        Arrastra el dedo de izquierda a derecha
      </div>
    </div>
  );
}
