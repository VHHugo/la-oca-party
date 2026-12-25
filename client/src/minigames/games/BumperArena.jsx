import React, { useEffect, useRef, useState } from 'react';
import { CHARACTER_MAP } from '../../utils/constants.js';
import { sound } from '../../utils/sound.js';

/**
 * 7. Bumper Arena (Empuje)
 * Syncs live human positions via minigameState.live while keeping crisp local physics.
 */
export function BumperArena({ minigameState, players, localPlayerId, onProgress, onSubmit }) {
  const canvasRef = useRef(null);
  const bodiesRef = useRef([]);
  const liveRef = useRef(minigameState.live || {});
  const scoreRef = useRef(0);
  const koRef = useRef(0);
  const submittedRef = useRef(false);
  const dragRef = useRef({ active: false, x: 0, y: 0 });
  const [hud, setHud] = useState({ score: 0, kos: 0, alive: true });

  useEffect(() => {
    liveRef.current = minigameState.live || {};
  }, [minigameState.live]);

  const sendFinal = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const sc = Math.round(scoreRef.current);
    onSubmit({
      score: sc,
      metricText: `${sc} pts (${koRef.current} KO)`,
      progress: Math.min(1, sc / 100),
    });
  };

  useEffect(() => {
    const cx = 170;
    const cy = 180;
    const ringR = 130;
    const w = 340;
    const h = 360;

    bodiesRef.current = players.map((p, i) => {
      const ang = (i / Math.max(1, players.length)) * Math.PI * 2 - Math.PI / 2;
      const char = CHARACTER_MAP[p.characterId];
      return {
        id: p.id,
        name: p.name.replace(/\s*\(IA\)$/i, ''),
        isBot: p.isBot,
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

      for (const b of bodies) {
        if (b.out) continue;
        if (b.id !== localPlayerId) {
          if (!b.isBot) {
            // Smoothly blend live human rival position reported by server
            const lv = liveRef.current?.[b.id];
            if (lv && typeof lv.x === 'number' && typeof lv.y === 'number') {
              b.x += (lv.x * w - b.x) * 0.2;
              b.y += (lv.y * h - b.y) * 0.2;
              b.out = lv.alive === false;
            }
          } else {
            // Fair humanized bot steering
            const target = bodies.find((o) => o.id !== b.id && !o.out);
            if (target) {
              const dx = target.x - b.x;
              const dy = target.y - b.y;
              const d = Math.hypot(dx, dy) || 1;
              b.vx += (dx / d) * 145 * dt;
              b.vy += (dy / d) * 145 * dt;
            }
            const dc = Math.hypot(b.x - cx, b.y - cy);
            if (dc > ringR - 26) {
              b.vx += ((cx - b.x) / dc) * 230 * dt;
              b.vy += ((cy - b.y) / dc) * 230 * dt;
            }
          }
        }
      }

      for (const b of bodies) {
        if (b.out) continue;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 0.94;
        b.vy *= 0.94;
      }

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

      for (const b of bodies) {
        if (b.out) continue;
        if (Math.hypot(b.x - cx, b.y - cy) > ringR + 4) {
          b.out = true;
          if (b.id !== localPlayerId) {
            koRef.current += 1;
            scoreRef.current += 30;
            sound.playSuccess();
          } else {
            sound.playError();
          }
        }
      }

      const me = bodies.find((b) => b.id === localPlayerId);
      if (me && !me.out) {
        scoreRef.current += dt * 4;
      }

      ctx.fillStyle = '#2A9D8F';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#1A1917';
      ctx.beginPath();
      ctx.arc(cx + 4, cy + 4, ringR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F5F0E6';
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#C84B31';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, ringR * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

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
        ctx.font = 'bold 10px Space Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.id === localPlayerId ? 'TÚ' : b.name.slice(0, 4), b.x, b.y + 4);
      }

      if (dragRef.current.active && me && !me.out) {
        ctx.strokeStyle = '#C84B31';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(me.x, me.y);
        ctx.lineTo(dragRef.current.x, dragRef.current.y);
        ctx.stroke();
      }

      if (now - lastHud > 160) {
        lastHud = now;
        const sc = Math.round(scoreRef.current);
        setHud({ score: sc, kos: koRef.current, alive: me ? !me.out : false });
        onProgress({
          score: sc,
          metricText: `${sc} pts (${koRef.current} KO)`,
          progress: Math.min(1, sc / 100),
          x: me ? Math.max(0, Math.min(1, me.x / w)) : 0.5,
          y: me ? Math.max(0, Math.min(1, me.y / h)) : 0.5,
          alive: me ? !me.out : false,
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    const msLeft = minigameState.endsAt ? Math.max(400, minigameState.endsAt - Date.now() - 250) : 21000;
    const endTimer = setTimeout(sendFinal, msLeft);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(endTimer);
      sendFinal();
    };
  }, [players, localPlayerId]);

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
      me.vx += (p.x - me.x) * 0.25;
      me.vy += (p.y - me.y) * 0.25;
    }
  };

  const handleUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="w-full h-full flex flex-col gap-2 touch-game-area">
      <div className="flex justify-between font-mono text-xs font-bold px-1">
        <span>PTS: {hud.score} · KO: {hud.kos}</span>
        <span>{hud.alive ? '¡SIGUES DENTRO!' : '¡FUERA!'}</span>
      </div>
      <div
        className="flex-1 min-h-0 rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] overflow-hidden"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerLeave={handleUp}
      >
        <canvas ref={canvasRef} width={340} height={360} className="w-full h-full block" />
      </div>
      <div className="text-center font-mono text-[11px] font-bold opacity-80">
        Mantén y arrastra hacia los rivales para sacarlos
      </div>
    </div>
  );
}
