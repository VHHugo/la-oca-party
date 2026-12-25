import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOARD_COORDS, BOARD_H, BOARD_W } from '../utils/boardCoords.js';
import { CharacterAvatar } from './svg/CharacterAvatar.jsx';

function getTokenOffset(idx, total) {
  if (total === 1) return { dx: 0, dy: 0 };
  if (total === 2) return idx === 0 ? { dx: -24, dy: 0 } : { dx: 24, dy: 0 };
  if (total === 3) {
    return [
      { dx: 0, dy: -20 },
      { dx: -24, dy: 18 },
      { dx: 24, dy: 18 },
    ][idx];
  }
  return [
    { dx: -24, dy: -20 },
    { dx: 24, dy: -20 },
    { dx: -24, dy: 20 },
    { dx: 24, dy: 20 },
  ][idx];
}

export function BoardSVG({
  players,
  displayPositions,
  activePlayerId,
  hoppingPlayer,
  isSpecialJumpAnim,
  darkMode,
}) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(0.5);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const gestureRef = useRef({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    pinchDist: 0,
    pinchScale: 1,
  });

  const fitBoard = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const fitScale = Math.min(rect.width / BOARD_W, rect.height / BOARD_H) * 0.99;
    const clamped = Math.max(0.18, Math.min(1.0, fitScale));
    setScale(clamped);
    setOffset({
      x: (rect.width - BOARD_W * clamped) / 2,
      y: (rect.height - BOARD_H * clamped) / 2,
    });
  }, []);

  const centerOnPlayer = useCallback(
    (targetId = activePlayerId) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const targetPos =
        displayPositions?.[targetId] ??
        players.find((p) => p.id === targetId)?.position ??
        0;
      const pt = BOARD_COORDS[targetPos] || BOARD_COORDS[0];
      const targetScale = Math.max(scale, Math.min(0.75, Math.min(rect.width, rect.height) / 560));
      setScale(targetScale);
      setOffset({
        x: rect.width / 2 - pt.x * targetScale,
        y: rect.height / 2 - pt.y * targetScale,
      });
    },
    [activePlayerId, displayPositions, players, scale]
  );

  useEffect(() => {
    fitBoard();
    window.addEventListener('resize', fitBoard);
    return () => window.removeEventListener('resize', fitBoard);
  }, [fitBoard]);

  const zoomBy = (factor) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    setScale((prev) => {
      const next = Math.max(0.18, Math.min(1.8, prev * factor));
      setOffset((o) => ({
        x: cx - ((cx - o.x) / prev) * next,
        y: cy - ((cy - o.y) / prev) * next,
      }));
      return next;
    });
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      gestureRef.current = {
        ...gestureRef.current,
        dragging: true,
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        origX: offset.x,
        origY: offset.y,
      };
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      gestureRef.current = {
        ...gestureRef.current,
        dragging: false,
        pinchDist: Math.hypot(dx, dy),
        pinchScale: scale,
      };
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 1 && gestureRef.current.dragging) {
      setOffset({
        x: gestureRef.current.origX + (e.touches[0].clientX - gestureRef.current.startX),
        y: gestureRef.current.origY + (e.touches[0].clientY - gestureRef.current.startY),
      });
    } else if (e.touches.length === 2 && gestureRef.current.pinchDist > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      setScale(
        Math.max(
          0.18,
          Math.min(1.8, gestureRef.current.pinchScale * (dist / gestureRef.current.pinchDist))
        )
      );
    }
  };

  const handleTouchEnd = () => {
    gestureRef.current.dragging = false;
  };

  const handleMouseDown = (e) => {
    gestureRef.current = {
      ...gestureRef.current,
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handleMouseMove = (e) => {
    if (!gestureRef.current.dragging) return;
    setOffset({
      x: gestureRef.current.origX + (e.clientX - gestureRef.current.startX),
      y: gestureRef.current.origY + (e.clientY - gestureRef.current.startY),
    });
  };

  const handleMouseUp = () => {
    gestureRef.current.dragging = false;
  };

  const handleWheel = (e) => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.12 : 0.89);
  };

  // Group players by their displayed position (0..63)
  const playersBySquare = useMemo(() => {
    const map = {};
    for (const p of players) {
      const sq = displayPositions?.[p.id] ?? p.position ?? 0;
      if (!map[sq]) map[sq] = [];
      map[sq].push(p);
    }
    return map;
  }, [players, displayPositions]);

  const frameBg = darkMode ? '#191816' : '#E8DCC6';
  const salidaPt = BOARD_COORDS[0];

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden touch-game-area cursor-grab active:cursor-grabbing board-card rounded-xl"
      style={{ backgroundColor: frameBg }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      <div
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          transformOrigin: '0 0',
          width: BOARD_W,
          height: BOARD_H,
          position: 'absolute',
          top: 0,
          left: 0,
        }}
      >
        <svg
          width={BOARD_W}
          height={BOARD_H}
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          style={{ display: 'block' }}
        >
          {/* High-res 3x Lanczos-upscaled traditional Mexican board */}
          <image
            href="/tablero-oca.webp"
            x="0"
            y="0"
            width={BOARD_W}
            height={BOARD_H}
            preserveAspectRatio="none"
          />

          {/* Subtle solid ink border around printed board */}
          <rect
            x="3"
            y="3"
            width={BOARD_W - 6}
            height={BOARD_H - 6}
            fill="none"
            stroke="#1A1917"
            strokeWidth="6"
          />

          {/* External SALIDA (0) marker badge outside square 1 */}
          <g transform={`translate(${salidaPt.x}, ${salidaPt.y})`}>
            <rect
              x="-86"
              y="-102"
              width="172"
              height="38"
              rx="10"
              fill="#1A1917"
              transform="translate(4,4)"
            />
            <rect
              x="-86"
              y="-102"
              width="172"
              height="38"
              rx="10"
              fill="#E9B44C"
              stroke="#1A1917"
              strokeWidth="4"
            />
            <text
              x="0"
              y="-76"
              textAnchor="middle"
              fontFamily="Space Mono, monospace"
              fontWeight="700"
              fontSize="20"
              fill="#1A1917"
            >
              SALIDA (0) →
            </text>
          </g>

          {/* Player Tokens (0..63) */}
          {Object.entries(playersBySquare).map(([sqStr, group]) => {
            const sq = Number(sqStr);
            const pt = BOARD_COORDS[sq] || BOARD_COORDS[0];
            return group.map((p, idx) => {
              const { dx, dy } = getTokenOffset(idx, group.length);
              const isActive = p.id === activePlayerId;
              const tokenSize = group.length > 2 ? 54 : 66;
              const isHopping = hoppingPlayer && hoppingPlayer.id === p.id;
              return (
                <g
                  key={p.id}
                  style={{
                    transform: `translate(${pt.x + dx - tokenSize / 2}px, ${pt.y + dy - tokenSize / 2}px)`,
                    transition: isSpecialJumpAnim
                      ? 'transform 430ms cubic-bezier(0.22, 1, 0.36, 1)'
                      : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <g
                    key={isHopping ? `hop-${hoppingPlayer.seq}` : 'idle'}
                    className={isHopping ? 'animate-token-hop' : ''}
                  >
                    {isActive && (
                      <>
                        <circle
                          cx={tokenSize / 2}
                          cy={tokenSize / 2}
                          r={tokenSize / 2 + 11}
                          fill="none"
                          stroke="#1A1917"
                          strokeWidth="11"
                        />
                        <circle
                          cx={tokenSize / 2}
                          cy={tokenSize / 2}
                          r={tokenSize / 2 + 11}
                          fill="none"
                          stroke="#E9B44C"
                          strokeWidth="6"
                        />
                      </>
                    )}
                    <circle
                      cx={tokenSize / 2 + 4}
                      cy={tokenSize / 2 + 4}
                      r={tokenSize / 2}
                      fill="#1A1917"
                    />
                    <foreignObject x="0" y="0" width={tokenSize} height={tokenSize}>
                      <CharacterAvatar characterId={p.characterId} size={tokenSize} />
                    </foreignObject>
                  </g>
                </g>
              );
            });
          })}
        </svg>
      </div>

      {/* Floating camera controls */}
      <div className="absolute right-2.5 bottom-2.5 flex flex-col gap-1.5 z-10">
        <button
          type="button"
          onClick={() => zoomBy(1.25)}
          className="board-btn w-9 h-9 rounded-lg font-mono font-bold text-lg flex items-center justify-center"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
          aria-label="Acercar"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => zoomBy(0.8)}
          className="board-btn w-9 h-9 rounded-lg font-mono font-bold text-lg flex items-center justify-center"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
          aria-label="Alejar"
        >
          −
        </button>
        <button
          type="button"
          onClick={fitBoard}
          className="board-btn px-2 h-9 rounded-lg font-mono font-bold text-[10px] flex items-center justify-center"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
          aria-label="Ver todo"
        >
          TODO
        </button>
        <button
          type="button"
          onClick={() => centerOnPlayer(activePlayerId)}
          className="board-btn px-2 h-9 rounded-lg font-mono font-bold text-[10px] flex items-center justify-center"
          style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
          aria-label="Centrar en jugador activo"
        >
          TURNO
        </button>
      </div>
    </div>
  );
}
