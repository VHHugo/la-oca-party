import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound.js';

/**
 * 3. Salta la Cuerda (Ritmo)
 * Tracks exact jump count + combo with real-time live progress.
 */
export function SaltaCuerda({ minigameState, onProgress, onSubmit }) {
  const canvasRef = useRef(null);
  const submittedRef = useRef(false);
  const stateRef = useRef({
    angle: 0,
    speed: 2.2,
    jumpY: 0,
    vy: 0,
    jumps: 0,
    combo: 0,
    lastHitCycle: -1,
    stunTimer: 0,
    status: '¡Toca cuando la cuerda baje!',
  });
  const [hud, setHud] = useState({ jumps: 0, combo: 0, status: '¡Toca cuando la cuerda baje!' });

  const sendFinal = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const j = stateRef.current.jumps;
    onSubmit({
      score: j,
      metricText: `${j} saltos`,
      progress: Math.min(1, j / 10),
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;
    let lastTime = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const st = stateRef.current;

      const w = canvas.width;
      const h = canvas.height;
      const groundY = h * 0.72;
      const cx = w / 2;

      st.speed = Math.min(6.0, st.speed + dt * 0.16);
      const prevAngle = st.angle;
      st.angle += st.speed * dt;

      if (st.stunTimer > 0) st.stunTimer -= dt;

      if (st.jumpY > 0 || st.vy > 0) {
        st.jumpY += st.vy * dt;
        st.vy -= 980 * dt;
        if (st.jumpY <= 0) {
          st.jumpY = 0;
          st.vy = 0;
        }
      }

      const cycle = Math.floor((st.angle - Math.PI * 0.5) / (Math.PI * 2));
      const prevCycle = Math.floor((prevAngle - Math.PI * 0.5) / (Math.PI * 2));
      if (cycle > prevCycle && cycle !== st.lastHitCycle) {
        st.lastHitCycle = cycle;
        if (st.jumpY > 20 && st.stunTimer <= 0) {
          st.jumps += 1;
          st.combo += 1;
          st.status = `¡SALTO! x${st.combo}`;
          sound.playSuccess();
          onProgress({
            score: st.jumps,
            metricText: `${st.jumps} saltos`,
            progress: Math.min(1, st.jumps / 10),
          });
        } else {
          st.combo = 0;
          st.stunTimer = 0.5;
          st.status = '¡TROPIEZO!';
          sound.playError();
        }
        setHud({ jumps: st.jumps, combo: st.combo, status: st.status });
      }

      ctx.fillStyle = '#F5F0E6';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#E9B44C';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      const ropeY = groundY - 40 + Math.sin(st.angle) * 86;
      const inFront = Math.cos(st.angle) > 0;

      if (!inFront) {
        ctx.strokeStyle = '#C84B31';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(24, groundY - 44);
        ctx.quadraticCurveTo(cx, ropeY, w - 24, groundY - 44);
        ctx.stroke();
      }

      const shadowScale = Math.max(0.4, 1 - st.jumpY / 110);
      ctx.fillStyle = '#1A1917';
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 6, 26 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      const py = groundY - 28 - st.jumpY;
      ctx.fillStyle = st.stunTimer > 0 ? '#C84B31' : '#2A9D8F';
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, py, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.arc(cx - 7, py - 4, 4, 0, Math.PI * 2);
      ctx.arc(cx + 7, py - 4, 4, 0, Math.PI * 2);
      ctx.fill();

      if (inFront) {
        ctx.strokeStyle = '#C84B31';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(24, groundY - 44);
        ctx.quadraticCurveTo(cx, ropeY, w - 24, groundY - 44);
        ctx.stroke();
      }

      ctx.fillStyle = '#1A1917';
      ctx.fillRect(14, groundY - 54, 14, 54);
      ctx.fillRect(w - 28, groundY - 54, 14, 54);

      const nearBottom = Math.abs(Math.sin(st.angle) - 1) < 0.28;
      ctx.fillStyle = nearBottom ? '#2D6A4F' : '#EAE2D2';
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, 34, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = nearBottom ? '#FFFDF7' : '#1A1917';
      ctx.font = 'bold 9px Space Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(nearBottom ? '¡YA!' : '…', cx, 38);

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

  const handleJump = () => {
    const st = stateRef.current;
    if (st.jumpY === 0 && st.stunTimer <= 0) {
      st.vy = 450;
      sound.playStep();
    }
  };

  return (
    <div className="w-full h-full flex flex-col gap-2 touch-game-area" onPointerDown={handleJump}>
      <div className="flex justify-between font-mono text-xs font-bold px-1">
        <span>SALTOS: {hud.jumps}</span>
        <span>{hud.status}</span>
      </div>
      <div className="flex-1 min-h-0 rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] overflow-hidden bg-[#F5F0E6]">
        <canvas ref={canvasRef} width={360} height={360} className="w-full h-full block" />
      </div>
      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          handleJump();
        }}
        className="board-btn py-4 rounded-xl font-poster text-xl text-[#FFFDF7]"
        style={{ backgroundColor: '#2D6A4F' }}
      >
        ¡SALTAR!
      </button>
    </div>
  );
}
