import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound.js';

/**
 * 3. Salta la Cuerda (Ritmo)
 * Accelerating spinning rope on Canvas; tap at bottom arc to jump!
 */
export function SaltaCuerda({ onProgress, onSubmit }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    angle: 0,
    speed: 2.3,
    jumpY: 0,
    vy: 0,
    score: 0,
    combo: 0,
    lastHitCycle: -1,
    stunTimer: 0,
    status: '¡Toca para saltar!',
  });
  const [hud, setHud] = useState({ score: 0, combo: 0, status: '¡Toca para saltar!' });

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

      // Update physics
      st.speed = Math.min(6.4, st.speed + dt * 0.19);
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

      // Check rope crossing bottom (angle crosses PI/2 mod 2PI)
      const cycle = Math.floor((st.angle - Math.PI * 0.5) / (Math.PI * 2));
      const prevCycle = Math.floor((prevAngle - Math.PI * 0.5) / (Math.PI * 2));
      if (cycle > prevCycle && cycle !== st.lastHitCycle) {
        st.lastHitCycle = cycle;
        if (st.jumpY > 22 && st.stunTimer <= 0) {
          st.combo += 1;
          st.score += 10 + Math.min(10, st.combo);
          st.status = `¡SALTO! x${st.combo}`;
          sound.playSuccess();
          onProgress(st.score);
        } else {
          st.combo = 0;
          st.stunTimer = 0.55;
          st.status = '¡TROPIEZO!';
          sound.playError();
        }
        setHud({ score: st.score, combo: st.combo, status: st.status });
      }

      // Draw background
      ctx.fillStyle = '#F5F0E6';
      ctx.fillRect(0, 0, w, h);

      // Floor strip
      ctx.fillStyle = '#E9B44C';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      // Target timing bar
      const ropeY = groundY - 40 + Math.sin(st.angle) * 86;
      const inFront = Math.cos(st.angle) > 0;

      // Rope behind player
      if (!inFront) {
        ctx.strokeStyle = '#C84B31';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(24, groundY - 44);
        ctx.quadraticCurveTo(cx, ropeY, w - 24, groundY - 44);
        ctx.stroke();
      }

      // Player shadow
      const shadowScale = Math.max(0.4, 1 - st.jumpY / 110);
      ctx.fillStyle = '#1A1917';
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 6, 26 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Player token
      const py = groundY - 28 - st.jumpY;
      ctx.fillStyle = st.stunTimer > 0 ? '#C84B31' : '#2A9D8F';
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, py, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Eyes
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.arc(cx - 7, py - 4, 4, 0, Math.PI * 2);
      ctx.arc(cx + 7, py - 4, 4, 0, Math.PI * 2);
      ctx.fill();

      // Rope in front of player
      if (inFront) {
        ctx.strokeStyle = '#C84B31';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(24, groundY - 44);
        ctx.quadraticCurveTo(cx, ropeY, w - 24, groundY - 44);
        ctx.stroke();
      }

      // Side holders
      ctx.fillStyle = '#1A1917';
      ctx.fillRect(14, groundY - 54, 14, 54);
      ctx.fillRect(w - 28, groundY - 54, 14, 54);

      // Rhythm indicator dot
      const nearBottom = Math.abs(Math.sin(st.angle) - 1) < 0.25;
      ctx.fillStyle = nearBottom ? '#2D6A4F' : '#EAE2D2';
      ctx.strokeStyle = '#1A1917';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, 34, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      onSubmit(stateRef.current.score);
    };
  }, [onProgress, onSubmit]);

  const handleJump = () => {
    const st = stateRef.current;
    if (st.jumpY === 0 && st.stunTimer <= 0) {
      st.vy = 450;
      sound.playStep();
    }
  };

  return (
    <div
      className="w-full h-full flex flex-col gap-2 touch-game-area"
      onPointerDown={handleJump}
    >
      <div className="flex justify-between font-mono text-xs font-bold px-1">
        <span>PTS: {hud.score}</span>
        <span>{hud.status}</span>
      </div>
      <div className="flex-1 min-h-0 rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] overflow-hidden bg-[#F5F0E6]">
        <canvas ref={canvasRef} width={360} height={380} className="w-full h-full block" />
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
