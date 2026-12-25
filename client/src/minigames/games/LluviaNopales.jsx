import React, { useEffect, useRef, useState } from 'react';
import { CHARACTER_MAP } from '../../utils/constants.js';
import { sound } from '../../utils/sound.js';

/**
 * 5. Lluvia de Nopales (Supervivencia)
 * Shows live rival positions on the Canvas so you feel the real-time race!
 */
export function LluviaNopales({ minigameState, players, localPlayerId, onProgress, onSubmit }) {
  const canvasRef = useRef(null);
  const liveRef = useRef(minigameState.live || {});
  const submittedRef = useRef(false);
  const stateRef = useRef({
    px: 0.5,
    hits: 0,
    score: 0,
    elapsedSec: 0,
    invuln: 0,
    spawnIdx: 0,
    hazards: [],
  });
  const [hud, setHud] = useState({ survived: '0.0', hits: 0 });

  useEffect(() => {
    liveRef.current = minigameState.live || {};
  }, [minigameState.live]);

  const sendFinal = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const st = stateRef.current;
    onSubmit({
      score: st.score,
      metricText: `${st.elapsedSec.toFixed(1)}s (${st.hits} golpes)`,
      progress: Math.min(1, st.elapsedSec / 20),
    });
  };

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

      while (st.spawnIdx < spawns.length && spawns[st.spawnIdx].t <= elapsed) {
        const s = spawns[st.spawnIdx];
        st.hazards.push({ x: s.x, y: -0.08, size: s.size, speed: s.speed });
        st.spawnIdx += 1;
      }

      if (st.invuln > 0) st.invuln -= dt;
      st.elapsedSec = elapsed / 1000;
      st.score = Math.max(0, Math.round(st.elapsedSec * 10 - st.hits * 15));

      const w = canvas.width;
      const h = canvas.height;
      const playerY = 0.84;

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

      ctx.fillStyle = '#F5F0E6';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#E9B44C';
      ctx.fillRect(0, h * 0.9, w, h * 0.1);
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.9);
      ctx.lineTo(w, h * 0.9);
      ctx.stroke();

      // Render live rival tokens slightly translucent behind the local player
      for (const p of players) {
        if (p.id === localPlayerId) continue;
        const rv = liveRef.current?.[p.id];
        const rx = (rv?.x ?? 0.5) * w;
        const ry = playerY * h;
        const char = CHARACTER_MAP[p.characterId];
        ctx.save();
        ctx.globalAlpha = 0.52;
        ctx.fillStyle = char?.color || '#C84B31';
        ctx.strokeStyle = '#1A1917';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(rx, ry, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1A1917';
        ctx.font = 'bold 9px Space Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.name.slice(0, 3), rx, ry - 20);
        ctx.restore();
      }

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
        ctx.fillStyle = '#C84B31';
        ctx.beginPath();
        ctx.arc(hx, hy - r * 0.95, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Local player
      const cx = st.px * w;
      const cy = playerY * h;
      ctx.fillStyle = st.invuln > 0 ? '#C84B31' : '#2A9D8F';
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF7';
      ctx.font = 'bold 10px Space Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TÚ', cx, cy + 4);

      if (now - lastHud > 160) {
        lastHud = now;
        const surv = st.elapsedSec.toFixed(1);
        setHud({ survived: surv, hits: st.hits });
        onProgress({
          score: st.score,
          metricText: `${surv}s (${st.hits} golpes)`,
          progress: Math.min(1, st.elapsedSec / 20),
          x: st.px,
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    const msLeft = minigameState.endsAt ? Math.max(400, minigameState.endsAt - Date.now() - 250) : 19000;
    const endTimer = setTimeout(sendFinal, msLeft);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(endTimer);
      sendFinal();
    };
  }, []);

  const movePlayer = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width;
    stateRef.current.px = Math.max(0.08, Math.min(0.92, x));
  };

  return (
    <div className="w-full h-full flex flex-col gap-2 touch-game-area">
      <div className="flex justify-between font-mono text-xs font-bold px-1">
        <span>TIEMPO: {hud.survived}s</span>
        <span>GOLPES: {hud.hits}</span>
      </div>
      <div
        className="flex-1 min-h-0 rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] overflow-hidden"
        onPointerDown={movePlayer}
        onPointerMove={(e) => (e.buttons > 0 || e.pointerType === 'touch' ? movePlayer(e) : null)}
      >
        <canvas ref={canvasRef} width={340} height={380} className="w-full h-full block" />
      </div>
      <div className="text-center font-mono text-[11px] font-bold opacity-80">
        Arrastra el dedo · Los fantasmas son tus rivales en vivo
      </div>
    </div>
  );
}
