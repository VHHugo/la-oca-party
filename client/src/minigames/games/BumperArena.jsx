import React, { useEffect, useRef, useState } from 'react';
import { CHARACTER_MAP } from '../../utils/constants.js';
import { sound } from '../../utils/sound.js';

/**
 * 7. Bumper Arena (Empuje)
 * Circular Canvas platform with simple 2D circle physics. Drag/flick to push rivals out!
 */
export function BumperArena({ players, localPlayerId, onProgress, onSubmit }) {
  const canvasRef = useRef(null);
  const bodiesRef = useRef([]);
  const scoreRef = useRef(0);
  const dragRef = useRef({ active: false, x: 0, y: 0 });
  const [hud, setHud] = useState({ score: 0, alive: true });

  useEffect(() => {
    const cx = 170;
    const cy = 190;
    const ringR = 132;

    bodiesRef.current = players.map((p, i) => {
      const ang = (i / Math.max(1, players.length)) * Math.PI * 2 - Math.PI / 2;
      const char = CHARACTER_MAP[p.characterId];
      return {
        id: p.id,
        name: p.name,
        color: char?.color || '#2A9D8F',
        x: cx + Math.cos(ang) * 68,
        y: cy + Math.sin(ang) * 68,
        vx: 0,
        vy: 0,
        r: 20,
        out: false,
      };
    });

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;
    let last = performance.now();
    let lastHud = 0;

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const bodies = bodiesRef.current;

      // Simple bot AI steering toward nearest rival inside ring
      for (const b of bodies) {
        if (b.out) continue;
        if (b.id !== localPlayerId) {
          const target = bodies.find((o) => o.id !== b.id && !o.out);
          if (target) {
            const dx = target.x - b.x;
            const dy = target.y - b.y;
            const d = Math.hypot(dx, dy) || 1;
            b.vx += (dx / d) * 170 * dt;
            b.vy += (dy / d) * 170 * dt;
          }
          // Pull gently away from edge
          const dc = Math.hypot(b.x - cx, b.y - cy);
          if (dc > ringR - 26) {
            b.vx += ((cx - b.x) / dc) * 260 * dt;
            b.vy += ((cy - b.y) / dc) * 260 * dt;
          }
        }
      }

      // Move & apply friction
      for (const b of bodies) {
        if (b.out) continue;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 0.94;
        b.vy *= 0.94;
      }

      // Elastic circle collisions
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          if (a.out || b.out) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r;
          if (dist < minDist && dist > 0.01) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            a.x -= nx * overlap * 0.5;
            a.y -= ny * overlap * 0.5;
            b.x += nx * overlap * 0.5;
            b.y += ny * overlap * 0.5;

            const impulse = 190;
            a.vx -= nx * impulse;
            a.vy -= ny * impulse;
            b.vx += nx * impulse;
            b.vy += ny * impulse;
            if (a.id === localPlayerId || b.id === localPlayerId) {
              scoreRef.current += 4;
              sound.playStep();
            }
          }
        }
      }

      // Check ring out
      for (const b of bodies) {
        if (b.out) continue;
        if (Math.hypot(b.x - cx, b.y - cy) > ringR + 4) {
          b.out = true;
          if (b.id !== localPlayerId) {
            scoreRef.current += 35;
            sound.playSuccess();
          } else {
            sound.playError();
          }
        }
      }

      const me = bodies.find((b) => b.id === localPlayerId);
      if (me && !me.out) {
        scoreRef.current += dt * 4.5;
      }

      // Render
      ctx.fillStyle = '#2A9D8F';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Arena shadow
      ctx.fillStyle = '#1A1917';
      ctx.beginPath();
      ctx.arc(cx + 4, cy + 4, ringR, 0, Math.PI * 2);
      ctx.fill();

      // Arena floor
      ctx.fillStyle = '#F5F0E6';
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner ring marking
      ctx.strokeStyle = '#C84B31';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, ringR * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw bodies
      for (const b of bodies) {
        if (b.out) continue;
        ctx.fillStyle = b.color;
        ctx.strokeStyle = b.id === localPlayerId ? '#E9B44C' : '#1A1917';
        ctx.lineWidth = b.id === localPlayerId ? 5 : 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1A1917';
        ctx.font = 'bold 11px Space Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.id === localPlayerId ? 'TÚ' : b.name.slice(0, 3), b.x, b.y + 4);
      }

      // Drag impulse line
      if (dragRef.current.active && me && !me.out) {
        ctx.strokeStyle = '#C84B31';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(me.x, me.y);
        ctx.lineTo(dragRef.current.x, dragRef.current.y);
        ctx.stroke();
      }

      if (now - lastHud > 200) {
        lastHud = now;
        const sc = Math.round(scoreRef.current);
        setHud({ score: sc, alive: me ? !me.out : false });
        onProgress(sc);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      onSubmit(Math.round(scoreRef.current));
    };
  }, [players, localPlayerId, onProgress, onSubmit]);

  const toCanvasCoords = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvasRef.current.width,
      y: ((e.clientY - rect.top) / rect.height) * canvasRef.current.height,
    };
  };

  const handleDown = (e) => {
    const p = toCanvasCoords(e);
    dragRef.current = { active: true, x: p.x, y: p.y };
  };

  const handleMove = (e) => {
    if (!dragRef.current.active) return;
    const p = toCanvasCoords(e);
    dragRef.current.x = p.x;
    dragRef.current.y = p.y;
    const me = bodiesRef.current.find((b) => b.id === localPlayerId);
    if (me && !me.out) {
      const dx = p.x - me.x;
      const dy = p.y - me.y;
      me.vx += dx * 0.25;
      me.vy += dy * 0.25;
    }
  };

  const handleUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="w-full h-full flex flex-col gap-2 touch-game-area">
      <div className="flex justify-between font-mono text-xs font-bold px-1">
        <span>PTS: {hud.score}</span>
        <span>{hud.alive ? '¡SIGUES DENTRO!' : '¡FUERA!'}</span>
      </div>
      <div
        className="flex-1 min-h-0 rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] overflow-hidden"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerLeave={handleUp}
      >
        <canvas ref={canvasRef} width={340} height={380} className="w-full h-full block" />
      </div>
      <div className="text-center font-mono text-[11px] font-bold opacity-80">
        Mantén y arrastra hacia los rivales para empujarlos
      </div>
    </div>
  );
}
