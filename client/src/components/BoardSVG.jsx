import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSquareType, SQUARE_LABELS } from '../utils/constants.js';
import { Rosette } from './svg/Rosette.jsx';
import { SquareIcon } from './svg/SquareIcon.jsx';
import { CharacterAvatar } from './svg/CharacterAvatar.jsx';

const COLS = 9;
const ROWS = 7;
const TILE = 68;
const GAP = 4;
const PAD = 56;
const BOARD_W = PAD * 2 + COLS * TILE + (COLS - 1) * GAP;
const BOARD_H = PAD * 2 + ROWS * TILE + (ROWS - 1) * GAP;

/**
 * Generates exact 9x7 rectangular spiral coordinates for squares 1..63.
 * Starts at bottom-left (square 1) and spirals clockwise to center (square 63).
 */
function buildSpiralTiles() {
  const coords = [];
  let top = 0;
  let bottom = ROWS - 1;
  let left = 0;
  let right = COLS - 1;

  while (left <= right && top <= bottom) {
    // Bottom row left -> right
    for (let c = left; c <= right; c++) coords.push({ r: bottom, c });
    bottom--;
    if (top > bottom) break;

    // Right col bottom -> top
    for (let r = bottom; r >= top; r--) coords.push({ r, c: right });
    right--;
    if (left > right) break;

    // Top row right -> left
    for (let c = right; c >= left; c--) coords.push({ r: top, c });
    top++;
    if (top > bottom) break;

    // Left col top -> bottom
    for (let r = top; r <= bottom; r++) coords.push({ r, c: left });
    left++;
  }

  return coords.slice(0, 63).map((pos, idx) => {
    const num = idx + 1;
    const x = PAD + pos.c * (TILE + GAP);
    const y = PAD + pos.r * (TILE + GAP);
    return {
      num,
      r: pos.r,
      c: pos.c,
      x,
      y,
      cx: x + TILE / 2,
      cy: y + TILE / 2,
      type: getSquareType(num),
    };
  });
}

const TILE_COLORS = {
  normal: '#FFFDF7',
  normalAlt: '#F2E9D8',
  salida: '#95D5B2',
  meta: '#E9B44C',
  oca: '#E9B44C',
  puente: '#64B5AC',
  dados: '#7CC6BC',
  posada: '#E5987F',
  pozo: '#94A3B8',
  laberinto: '#DFB062',
  carcel: '#94A3B8',
  muerte: '#C84B31',
};

function getTokenOffset(idx, total) {
  if (total === 1) return { dx: 0, dy: 4 };
  if (total === 2) {
    return idx === 0 ? { dx: -13, dy: 6 } : { dx: 13, dy: 6 };
  }
  if (total === 3) {
    return [
      { dx: 0, dy: -6 },
      { dx: -13, dy: 12 },
      { dx: 13, dy: 12 },
    ][idx];
  }
  return [
    { dx: -13, dy: -6 },
    { dx: 13, dy: -6 },
    { dx: -13, dy: 14 },
    { dx: 13, dy: 14 },
  ][idx];
}

export function BoardSVG({
  players,
  displayPositions,
  activePlayerId,
  darkMode,
}) {
  const tiles = useMemo(() => buildSpiralTiles(), []);
  const tileMap = useMemo(() => Object.fromEntries(tiles.map((t) => [t.num, t])), [tiles]);
  const containerRef = useRef(null);

  const [scale, setScale] = useState(0.58);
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
    const fitScale = Math.min(rect.width / BOARD_W, rect.height / BOARD_H) * 0.96;
    const clamped = Math.max(0.38, Math.min(1.15, fitScale));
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
      const targetPos = displayPositions?.[targetId] ?? players.find((p) => p.id === targetId)?.position ?? 1;
      const tile = tileMap[targetPos] || tileMap[1];
      const targetScale = Math.max(scale, Math.min(1.05, Math.min(rect.width, rect.height) / 360));
      setScale(targetScale);
      setOffset({
        x: rect.width / 2 - tile.cx * targetScale,
        y: rect.height / 2 - tile.cy * targetScale,
      });
    },
    [activePlayerId, displayPositions, players, scale, tileMap]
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
      const next = Math.max(0.38, Math.min(2.2, prev * factor));
      setOffset((o) => ({
        x: cx - ((cx - o.x) / prev) * next,
        y: cy - ((cy - o.y) / prev) * next,
      }));
      return next;
    });
  };

  // Pointer & touch handlers for 1-finger pan and 2-finger pinch zoom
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
      const dx = e.touches[0].clientX - gestureRef.current.startX;
      const dy = e.touches[0].clientY - gestureRef.current.startY;
      setOffset({ x: gestureRef.current.origX + dx, y: gestureRef.current.origY + dy });
    } else if (e.touches.length === 2 && gestureRef.current.pinchDist > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const nextScale = Math.max(
        0.38,
        Math.min(2.2, gestureRef.current.pinchScale * (dist / gestureRef.current.pinchDist))
      );
      setScale(nextScale);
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

  // Group players by their displayed square so tokens offset cleanly
  const playersBySquare = useMemo(() => {
    const map = {};
    for (const p of players) {
      const sq = displayPositions?.[p.id] ?? p.position ?? 1;
      if (!map[sq]) map[sq] = [];
      map[sq].push(p);
    }
    return map;
  }, [players, displayPositions]);

  // Decorative spiral connector path
  const spiralPath = useMemo(() => {
    return tiles.map((t, i) => `${i === 0 ? 'M' : 'L'} ${t.cx} ${t.cy}`).join(' ');
  }, [tiles]);

  const frameBg = darkMode ? '#204E3A' : '#2D6A4F';
  const boardBg = darkMode ? '#2B2823' : '#EDE4D1';
  const ink = '#1A1917';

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
          {/* Outer printed board frame */}
          <rect
            x="6"
            y="6"
            width={BOARD_W - 12}
            height={BOARD_H - 12}
            rx="16"
            fill={frameBg}
            stroke={ink}
            strokeWidth="4"
          />
          <rect
            x="20"
            y="20"
            width={BOARD_W - 40}
            height={BOARD_H - 40}
            rx="12"
            fill={boardBg}
            stroke={ink}
            strokeWidth="3"
          />

          {/* 4 traditional corner rosettes */}
          <g transform={`translate(10, 10)`}>
            <Rosette size={42} />
          </g>
          <g transform={`translate(${BOARD_W - 52}, 10)`}>
            <Rosette size={42} />
          </g>
          <g transform={`translate(10, ${BOARD_H - 52})`}>
            <Rosette size={42} />
          </g>
          <g transform={`translate(${BOARD_W - 52}, ${BOARD_H - 52})`}>
            <Rosette size={42} />
          </g>

          {/* Subtle board path spine */}
          <path
            d={spiralPath}
            fill="none"
            stroke="#C84B31"
            strokeWidth="5"
            strokeDasharray="6 8"
            opacity="0.35"
          />

          {/* 63 Tiles */}
          {tiles.map((tile) => {
            const fill =
              tile.type === 'normal'
                ? tile.num % 2 === 0
                  ? TILE_COLORS.normal
                  : TILE_COLORS.normalAlt
                : TILE_COLORS[tile.type];
            const isDanger = tile.type === 'muerte';
            const label = SQUARE_LABELS[tile.type];

            return (
              <g key={tile.num}>
                {/* Hard tile shadow */}
                <rect
                  x={tile.x + 2.5}
                  y={tile.y + 2.5}
                  width={TILE}
                  height={TILE}
                  rx="7"
                  fill={ink}
                />
                {/* Tile face */}
                <rect
                  x={tile.x}
                  y={tile.y}
                  width={TILE}
                  height={TILE}
                  rx="7"
                  fill={fill}
                  stroke={ink}
                  strokeWidth="2.5"
                />
                {/* Number top-left */}
                <text
                  x={tile.x + 6}
                  y={tile.y + 15}
                  fontFamily="Space Mono, monospace"
                  fontWeight="700"
                  fontSize="12.5"
                  fill={isDanger ? '#FFFDF7' : ink}
                >
                  {tile.num}
                </text>

                {/* Special icon center */}
                {tile.type !== 'normal' && (
                  <g transform={`translate(${tile.cx - 15}, ${tile.cy - 14})`}>
                    <SquareIcon type={tile.type} size={30} />
                  </g>
                )}

                {/* Tiny printed label at bottom */}
                {label && (
                  <text
                    x={tile.cx}
                    y={tile.y + TILE - 6}
                    textAnchor="middle"
                    fontFamily="Space Mono, monospace"
                    fontWeight="700"
                    fontSize="8.5"
                    fill={isDanger ? '#FFFDF7' : ink}
                  >
                    {label}
                  </text>
                )}

                {/* Jump hints for bridges/dice */}
                {tile.num === 6 && (
                  <text x={tile.x + TILE - 6} y={tile.y + 14} textAnchor="end" fontFamily="Space Mono, monospace" fontWeight="700" fontSize="9" fill={ink}>
                    →12
                  </text>
                )}
                {tile.num === 12 && (
                  <text x={tile.x + TILE - 6} y={tile.y + 14} textAnchor="end" fontFamily="Space Mono, monospace" fontWeight="700" fontSize="9" fill={ink}>
                    →6
                  </text>
                )}
                {tile.num === 26 && (
                  <text x={tile.x + TILE - 6} y={tile.y + 14} textAnchor="end" fontFamily="Space Mono, monospace" fontWeight="700" fontSize="9" fill={ink}>
                    →53
                  </text>
                )}
                {tile.num === 53 && (
                  <text x={tile.x + TILE - 6} y={tile.y + 14} textAnchor="end" fontFamily="Space Mono, monospace" fontWeight="700" fontSize="9" fill={ink}>
                    →26
                  </text>
                )}
                {tile.num === 42 && (
                  <text x={tile.x + TILE - 6} y={tile.y + 14} textAnchor="end" fontFamily="Space Mono, monospace" fontWeight="700" fontSize="9" fill={ink}>
                    →39
                  </text>
                )}
              </g>
            );
          })}

          {/* Player Tokens */}
          {Object.entries(playersBySquare).map(([sqStr, group]) => {
            const tile = tileMap[Number(sqStr)] || tileMap[1];
            return group.map((p, idx) => {
              const { dx, dy } = getTokenOffset(idx, group.length);
              const isActive = p.id === activePlayerId;
              const tokenSize = group.length > 2 ? 28 : 34;
              return (
                <g
                  key={p.id}
                  style={{
                    transform: `translate(${tile.cx + dx - tokenSize / 2}px, ${tile.cy + dy - tokenSize / 2}px)`,
                    transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {isActive && (
                    <circle
                      cx={tokenSize / 2}
                      cy={tokenSize / 2}
                      r={tokenSize / 2 + 4}
                      fill="none"
                      stroke="#E9B44C"
                      strokeWidth="3.5"
                    />
                  )}
                  <circle
                    cx={tokenSize / 2 + 2}
                    cy={tokenSize / 2 + 2}
                    r={tokenSize / 2}
                    fill="#1A1917"
                  />
                  <foreignObject x="0" y="0" width={tokenSize} height={tokenSize}>
                    <CharacterAvatar characterId={p.characterId} size={tokenSize} />
                  </foreignObject>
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
          onClick={() => zoomBy(1.22)}
          className="board-btn w-9 h-9 rounded-lg font-mono font-bold text-lg flex items-center justify-center"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
          aria-label="Acercar"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => zoomBy(0.82)}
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
