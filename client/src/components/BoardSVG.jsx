import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOARD_COORDS, BOARD_H, BOARD_W } from '../utils/boardCoords.js';
import { CHARACTER_MAP } from '../utils/constants.js';
import { CharacterAvatar } from './svg/CharacterAvatar.jsx';

/**
 * Clean short display label for board token pills (e.g. "Doña Lupe (IA)" -> "Lupe").
 */
function shortName(name = '') {
  const clean = name.replace(/\s*\(IA\)$/i, '').trim();
  const parts = clean.split(/\s+/);
  const picked =
    parts.length >= 2 && /^(don|doña|el|la)$/i.test(parts[0])
      ? parts[1]
      : parts[0] || clean;
  return picked.length > 8 ? `${picked.slice(0, 7)}.` : picked;
}

/**
 * Generous fan/grid offsets on the 1893x1284 board so multiple tokens
 * sharing a square never cover each other's avatar or name label.
 */
function getTokenOffset(idx, total) {
  if (total === 1) return { dx: 0, dy: 0 };
  if (total === 2) return idx === 0 ? { dx: -42, dy: -6 } : { dx: 42, dy: 6 };
  if (total === 3) {
    return [
      { dx: 0, dy: -40 },
      { dx: -44, dy: 34 },
      { dx: 44, dy: 34 },
    ][idx];
  }
  return [
    { dx: -44, dy: -40 },
    { dx: 44, dy: -40 },
    { dx: -44, dy: 36 },
    { dx: 44, dy: 36 },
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

  // Group players by their displayed position (0..63) and render active player LAST (on top)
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

  // Flatten tokens so the active player always renders on top of siblings
  const renderList = useMemo(() => {
    const list = [];
    for (const [sqStr, group] of Object.entries(playersBySquare)) {
      const sq = Number(sqStr);
      const pt = BOARD_COORDS[sq] || BOARD_COORDS[0];
      group.forEach((p, idx) => {
        const { dx, dy } = getTokenOffset(idx, group.length);
        list.push({
          player: p,
          sq,
          cx: pt.x + dx,
          cy: pt.y + dy,
          count: group.length,
          isActive: p.id === activePlayerId,
        });
      });
    }
    list.sort((a, b) => (a.isActive === b.isActive ? 0 : a.isActive ? 1 : -1));
    return list;
  }, [playersBySquare, activePlayerId]);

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
          style={{ display: 'block', overflow: 'visible' }}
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
              x="-92"
              y="-128"
              width="184"
              height="40"
              rx="10"
              fill="#1A1917"
              transform="translate(4,4)"
            />
            <rect
              x="-92"
              y="-128"
              width="184"
              height="40"
              rx="10"
              fill="#E9B44C"
              stroke="#1A1917"
              strokeWidth="4.5"
            />
            <text
              x="0"
              y="-101"
              textAnchor="middle"
              fontFamily="Space Mono, monospace"
              fontWeight="700"
              fontSize="21"
              fill="#1A1917"
            >
              SALIDA (0) →
            </text>
          </g>

          {/* High-contrast Player Tokens (0..63) */}
          {renderList.map(({ player: p, cx, cy, count, isActive }) => {
            const char = CHARACTER_MAP[p.characterId];
            const ringColor = char?.color === '#FFFDF7' ? char?.accent || '#E76F51' : char?.color || '#2A9D8F';
            const tokenSize = count > 2 ? 56 : 70;
            const r = tokenSize / 2;
            const isHopping = hoppingPlayer && hoppingPlayer.id === p.id;
            const label = shortName(p.name);
            const pillW = Math.max(66, label.length * 12 + 18);

            return (
              <g
                key={p.id}
                style={{
                  transform: `translate(${cx - r}px, ${cy - r}px)`,
                  transition: isSpecialJumpAnim
                    ? 'transform 430ms cubic-bezier(0.22, 1, 0.36, 1)'
                    : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <g
                  key={isHopping ? `hop-${hoppingPlayer.seq}` : 'idle'}
                  className={isHopping ? 'animate-token-hop' : ''}
                >
                  {/* Active player bouncing downward pointer arrow */}
                  {isActive && (
                    <g className="animate-arrow-bob">
                      <polygon
                        points={`${r},-20 ${r - 17},-48 ${r + 17},-48`}
                        fill="#1A1917"
                        transform="translate(3,3)"
                      />
                      <polygon
                        points={`${r},-20 ${r - 17},-48 ${r + 17},-48`}
                        fill="#E9B44C"
                        stroke="#1A1917"
                        strokeWidth="4.5"
                        strokeLinejoin="round"
                      />
                    </g>
                  )}

                  {/* Active player pulsing outer halo */}
                  {isActive && (
                    <circle
                      cx={r}
                      cy={r}
                      r={r + 16}
                      fill="none"
                      stroke="#E9B44C"
                      strokeWidth="7"
                      className="animate-active-pulse"
                    />
                  )}

                  {/* Hard offset ink shadow */}
                  <circle cx={r + 5} cy={r + 6} r={r + 10} fill="#1A1917" />

                  {/* High-contrast triple ring: Black outer + Cream + Character color */}
                  <circle cx={r} cy={r} r={r + 10} fill="#1A1917" />
                  <circle cx={r} cy={r} r={r + 6} fill="#FFFDF7" />
                  <circle
                    cx={r}
                    cy={r}
                    r={r + 1.5}
                    fill={ringColor}
                    stroke="#1A1917"
                    strokeWidth="2.5"
                  />

                  {/* Character avatar medallion */}
                  <foreignObject x="0" y="0" width={tokenSize} height={tokenSize}>
                    <CharacterAvatar characterId={p.characterId} size={tokenSize} />
                  </foreignObject>

                  {/* Floating short-name pill below token */}
                  <g transform={`translate(${r}, ${tokenSize + 10})`}>
                    <rect
                      x={-pillW / 2 + 2.5}
                      y="-1"
                      width={pillW}
                      height="24"
                      rx="7"
                      fill="#1A1917"
                    />
                    <rect
                      x={-pillW / 2}
                      y="-3"
                      width={pillW}
                      height="24"
                      rx="7"
                      fill={isActive ? '#E9B44C' : '#FFFDF7'}
                      stroke="#1A1917"
                      strokeWidth="3"
                    />
                    <text
                      x="0"
                      y="14"
                      textAnchor="middle"
                      fontFamily="Space Mono, monospace"
                      fontWeight="700"
                      fontSize="14.5"
                      fill="#1A1917"
                    >
                      {label}
                    </text>
                  </g>
                </g>
              </g>
            );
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
