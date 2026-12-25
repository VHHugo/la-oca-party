import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSquareType } from '../utils/constants.js';
import { Rosette } from './svg/Rosette.jsx';
import { TileIllustration } from './svg/TileIllustration.jsx';
import { CharacterAvatar } from './svg/CharacterAvatar.jsx';

const BOARD_W = 1060;
const BOARD_H = 720;

const CX = 530;
const CY = 360;
const LX = 320; // left straight start
const RX = 740; // right straight end
const STRAIGHT_W = RX - LX; // 420

// Ring radii from center line of the stadium
const R_OUT = 276;
const R_MID = 198;
const R_IN = 122;

// Alternating traditional Mexican board colors (zero blank white tiles)
const PALETTE = ['#2A9D8F', '#C84B31', '#E9B44C', '#2D6A4F'];

function specialFill(type, num) {
  switch (type) {
    case 'oca':
      return '#E9B44C';
    case 'puente':
      return '#2A9D8F';
    case 'dados':
      return '#38998D';
    case 'posada':
      return '#C84B31';
    case 'pozo':
      return '#2D6A4F';
    case 'laberinto':
      return '#D89B35';
    case 'carcel':
      return '#475569';
    case 'muerte':
      return '#B53824';
    default:
      return PALETTE[(num - 1) % PALETTE.length];
  }
}

function makeRectTile(num, x, y, w, h) {
  const type = getSquareType(num);
  return {
    num,
    type,
    fill: specialFill(type, num),
    d: `M ${x} ${y} H ${x + w} V ${y + h} H ${x} Z`,
    cx: x + w / 2,
    cy: y + h / 2,
    lx: x + 13,
    ly: y + 14,
  };
}

/**
 * Generates an annular curved wedge tile around center (ox, oy).
 * Angles in radians: 0 = right (+X), +PI/2 = bottom (+Y), -PI/2 = top (-Y).
 */
function makeArcTile(num, ox, oy, rIn, rOut, a0, a1) {
  const type = getSquareType(num);
  const p1x = ox + Math.cos(a0) * rOut;
  const p1y = oy + Math.sin(a0) * rOut;
  const p2x = ox + Math.cos(a1) * rOut;
  const p2y = oy + Math.sin(a1) * rOut;
  const p3x = ox + Math.cos(a1) * rIn;
  const p3y = oy + Math.sin(a1) * rIn;
  const p4x = ox + Math.cos(a0) * rIn;
  const p4y = oy + Math.sin(a0) * rIn;
  const sweep = a1 > a0 ? 1 : 0;

  const d = [
    `M ${p1x.toFixed(1)} ${p1y.toFixed(1)}`,
    `A ${rOut} ${rOut} 0 0 ${sweep} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`,
    `L ${p3x.toFixed(1)} ${p3y.toFixed(1)}`,
    `A ${rIn} ${rIn} 0 0 ${sweep ? 0 : 1} ${p4x.toFixed(1)} ${p4y.toFixed(1)}`,
    'Z',
  ].join(' ');

  const aMid = (a0 + a1) / 2;
  const rMid = (rIn + rOut) / 2;
  const rNum = rOut - 18;

  return {
    num,
    type,
    fill: specialFill(type, num),
    d,
    cx: ox + Math.cos(aMid) * rMid,
    cy: oy + Math.sin(aMid) * rMid,
    lx: ox + Math.cos(aMid) * rNum,
    ly: oy + Math.sin(aMid) * rNum,
  };
}

/**
 * Continuous oval/stadium spiral faithfully modeled after the 2 attached Mexican board photos:
 *   Outer lap (1..32):  bottom 1..8, right curve 9..17, top 18..26, left curve 27..32
 *   Inner lap (33..58): bottom 33..41, right curve 42..46, top 47..54, left curve 55..58
 *   Final stretch (59..62) leading into central oval Meta 63 / "Juego de la Oca"
 */
function buildOvalSpiralTiles() {
  const tiles = [];

  // ── Outer Lap (1..32) ──
  // Bottom straight left->right: 1..8
  const w1 = STRAIGHT_W / 8;
  for (let i = 0; i < 8; i++) {
    tiles.push(makeRectTile(1 + i, LX + i * w1, CY + R_MID, w1, R_OUT - R_MID));
  }
  // Right curve bottom->top (+PI/2 -> -PI/2): 9..17 (9 wedges)
  for (let i = 0; i < 9; i++) {
    const a0 = Math.PI / 2 - (i * Math.PI) / 9;
    const a1 = Math.PI / 2 - ((i + 1) * Math.PI) / 9;
    tiles.push(makeArcTile(9 + i, RX, CY, R_MID, R_OUT, a0, a1));
  }
  // Top straight right->left: 18..26 (9 tiles)
  const w2 = STRAIGHT_W / 9;
  for (let i = 0; i < 9; i++) {
    tiles.push(makeRectTile(18 + i, RX - (i + 1) * w2, CY - R_OUT, w2, R_OUT - R_MID));
  }
  // Left curve top->bottom (-PI/2 -> -3*PI/2): 27..32 (6 wedges)
  for (let i = 0; i < 6; i++) {
    const a0 = -Math.PI / 2 - (i * Math.PI) / 6;
    const a1 = -Math.PI / 2 - ((i + 1) * Math.PI) / 6;
    tiles.push(makeArcTile(27 + i, LX, CY, R_MID, R_OUT, a0, a1));
  }

  // ── Inner Lap (33..58) ──
  // Bottom straight left->right: 33..41 (9 tiles)
  const w3 = STRAIGHT_W / 9;
  for (let i = 0; i < 9; i++) {
    tiles.push(makeRectTile(33 + i, LX + i * w3, CY + R_IN, w3, R_MID - R_IN));
  }
  // Right curve bottom->top (+PI/2 -> -PI/2): 42..46 (5 wedges)
  for (let i = 0; i < 5; i++) {
    const a0 = Math.PI / 2 - (i * Math.PI) / 5;
    const a1 = Math.PI / 2 - ((i + 1) * Math.PI) / 5;
    tiles.push(makeArcTile(42 + i, RX, CY, R_IN, R_MID, a0, a1));
  }
  // Top straight right->left: 47..54 (8 tiles)
  const w4 = STRAIGHT_W / 8;
  for (let i = 0; i < 8; i++) {
    tiles.push(makeRectTile(47 + i, RX - (i + 1) * w4, CY - R_MID, w4, R_MID - R_IN));
  }
  // Left curve top->bottom (-PI/2 -> -3*PI/2): 55..58 (4 wedges)
  for (let i = 0; i < 4; i++) {
    const a0 = -Math.PI / 2 - (i * Math.PI) / 4;
    const a1 = -Math.PI / 2 - ((i + 1) * Math.PI) / 4;
    tiles.push(makeArcTile(55 + i, LX, CY, R_IN, R_MID, a0, a1));
  }

  // ── Final Straight (59..62) inside central oval leading right to Meta 63 ──
  for (let i = 0; i < 4; i++) {
    tiles.push(makeRectTile(59 + i, 290 + i * 64, 404, 64, 70));
  }

  return tiles;
}

// External Salida (0) staging plaque at bottom-left outside square 1
const SALIDA_ANCHOR = { x: 162, y: 650 };
const META_ANCHOR = { x: 642, y: 416 };

function getTokenOffset(idx, total) {
  if (total === 1) return { dx: 0, dy: 0 };
  if (total === 2) return idx === 0 ? { dx: -14, dy: 0 } : { dx: 14, dy: 0 };
  if (total === 3) {
    return [
      { dx: 0, dy: -11 },
      { dx: -14, dy: 11 },
      { dx: 14, dy: 11 },
    ][idx];
  }
  return [
    { dx: -14, dy: -11 },
    { dx: 14, dy: -11 },
    { dx: -14, dy: 11 },
    { dx: 14, dy: 11 },
  ][idx];
}

export function BoardSVG({
  players,
  displayPositions,
  activePlayerId,
  darkMode,
}) {
  const tiles = useMemo(() => buildOvalSpiralTiles(), []);
  const tileMap = useMemo(() => {
    const map = { 0: { cx: SALIDA_ANCHOR.x, cy: SALIDA_ANCHOR.y } };
    for (const t of tiles) map[t.num] = t;
    map[63] = { cx: META_ANCHOR.x, cy: META_ANCHOR.y };
    return map;
  }, [tiles]);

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
    const fitScale = Math.min(rect.width / BOARD_W, rect.height / BOARD_H) * 0.98;
    const clamped = Math.max(0.32, Math.min(1.15, fitScale));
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
      const pt = tileMap[targetPos] || tileMap[0];
      const targetScale = Math.max(scale, Math.min(1.05, Math.min(rect.width, rect.height) / 360));
      setScale(targetScale);
      setOffset({
        x: rect.width / 2 - pt.cx * targetScale,
        y: rect.height / 2 - pt.cy * targetScale,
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
      const next = Math.max(0.32, Math.min(2.3, prev * factor));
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
          0.32,
          Math.min(2.3, gestureRef.current.pinchScale * (dist / gestureRef.current.pinchDist))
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

  const ink = '#1A1917';
  const spandrelBg = darkMode ? '#332C1E' : '#F3CA52';
  const centerCream = darkMode ? '#2B2823' : '#F6EFDF';

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden touch-game-area cursor-grab active:cursor-grabbing board-card rounded-xl"
      style={{ backgroundColor: spandrelBg }}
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
          <defs>
            {/* Folk geometric repeating border pattern inspired by the attached vintage board */}
            <pattern id="folkBorder" width="22" height="22" patternUnits="userSpaceOnUse">
              <rect width="22" height="22" fill="#F5E6D3" />
              <path d="M11 2 L20 11 L11 20 L2 11 Z" fill="none" stroke="#C84B31" strokeWidth="2.2" />
              <circle cx="11" cy="11" r="3" fill="#C84B31" />
            </pattern>
          </defs>

          {/* Outer printed folk border */}
          <rect x="0" y="0" width={BOARD_W} height={BOARD_H} fill="url(#folkBorder)" />
          <rect
            x="22"
            y="22"
            width={BOARD_W - 44}
            height={BOARD_H - 44}
            rx="16"
            fill={spandrelBg}
            stroke={ink}
            strokeWidth="4.5"
          />
          <rect
            x="30"
            y="30"
            width={BOARD_W - 60}
            height={BOARD_H - 60}
            rx="12"
            fill="none"
            stroke="#C84B31"
            strokeWidth="3"
          />

          {/* 4 traditional Mexican corner rosettes */}
          <g transform="translate(36, 36)"><Rosette size={86} /></g>
          <g transform={`translate(${BOARD_W - 122}, 36)`}><Rosette size={86} /></g>
          <g transform={`translate(36, ${BOARD_H - 122})`}><Rosette size={86} /></g>
          <g transform={`translate(${BOARD_W - 122}, ${BOARD_H - 122})`}><Rosette size={86} /></g>

          {/* Stadium spiral shadow & outer dark ribbon */}
          <rect
            x={LX - R_OUT - 4}
            y={CY - R_OUT - 4}
            width={STRAIGHT_W + (R_OUT + 4) * 2}
            height={(R_OUT + 4) * 2}
            rx={R_OUT + 4}
            fill={ink}
          />

          {/* 62 track tiles (every tile colored & illustrated!) */}
          {tiles.map((tile) => {
            const isOca = tile.type === 'oca';
            const isDeath = tile.type === 'muerte';
            return (
              <g key={tile.num}>
                <path
                  d={tile.d}
                  fill={tile.fill}
                  stroke={ink}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                {/* Subtle inner frame line for woodblock print richness */}
                {isOca && (
                  <path
                    d={tile.d}
                    fill="none"
                    stroke="#FFFDF7"
                    strokeWidth="1.6"
                    opacity="0.6"
                  />
                )}
                {/* Tile illustration */}
                <g transform={`translate(${tile.cx - 17}, ${tile.cy - 15})`}>
                  <TileIllustration num={tile.num} type={tile.type} size={34} />
                </g>
                {/* Crisp number pill */}
                <g transform={`translate(${tile.lx}, ${tile.ly})`}>
                  <rect
                    x="-11.5"
                    y="-9.5"
                    width="23"
                    height="17"
                    rx="4"
                    fill={isDeath ? '#1A1917' : '#FFFDF7'}
                    stroke={ink}
                    strokeWidth="1.6"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fontFamily="Space Mono, monospace"
                    fontWeight="700"
                    fontSize="11.5"
                    fill={isDeath ? '#FFFDF7' : ink}
                  >
                    {tile.num}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Gold divider ring between outer lap and inner lap with red folk stars */}
          <rect
            x={LX - R_MID}
            y={CY - R_MID}
            width={STRAIGHT_W + R_MID * 2}
            height={R_MID * 2}
            rx={R_MID}
            fill="none"
            stroke="#E9B44C"
            strokeWidth="5"
          />
          <rect
            x={LX - R_MID}
            y={CY - R_MID}
            width={STRAIGHT_W + R_MID * 2}
            height={R_MID * 2}
            rx={R_MID}
            fill="none"
            stroke={ink}
            strokeWidth="1.8"
          />

          {/* Red divider star accents along the ring like the reference photos */}
          {[320, 460, 600, 740].map((x) => (
            <g key={`st-t-${x}`}>
              <circle cx={x} cy={CY - R_MID} r="5.5" fill="#C84B31" stroke={ink} strokeWidth="1.5" />
              <circle cx={x} cy={CY + R_MID} r="5.5" fill="#C84B31" stroke={ink} strokeWidth="1.5" />
            </g>
          ))}

          {/* ── Central Oval: Vintage Plaque + "Juego de la Oca" + Meta 63 ── */}
          <rect
            x={LX - R_IN + 10}
            y={CY - R_IN + 10}
            width={STRAIGHT_W + (R_IN - 10) * 2}
            height={(R_IN - 10) * 2}
            rx={R_IN - 10}
            fill={centerCream}
            stroke={ink}
            strokeWidth="3.5"
          />

          {/* Vintage rules summary box (upper-left of center oval, matching photo) */}
          <g>
            <rect
              x="266"
              y="264"
              width="290"
              height="128"
              rx="14"
              fill={darkMode ? '#24221F' : '#FBF6EA'}
              stroke={ink}
              strokeWidth="2.5"
            />
            <text
              x="411"
              y="286"
              textAnchor="middle"
              fontFamily="Archivo Black, sans-serif"
              fontSize="16"
              fill="#C84B31"
            >
              INDICACIONES
            </text>
            <line x1="290" y1="294" x2="532" y2="294" stroke={ink} strokeWidth="1.6" />
            <g fontFamily="Space Mono, monospace" fontSize="9.8" fontWeight="700" fill={darkMode ? '#EFE9DC' : ink}>
              <text x="282" y="311">• Oca (5,9,14...): siguiente oca y tira</text>
              <text x="282" y="326">• Puente (6↔12) y Dados (26↔53): salta</text>
              <text x="282" y="341">• Posada 19: −1 · Cárcel 52: −2 turnos</text>
              <text x="282" y="356">• Pozo 31: espera · Lab. 42 → 39</text>
              <text x="282" y="371">• Muerte 58 → 1 · Meta 63 exacta</text>
            </g>
          </g>

          {/* Golden acanthus flourish around Meta 63 & Title (right side of oval) */}
          <path
            d="M570 264 C615 248, 668 258, 706 286 C754 274, 796 314, 790 364 C804 404, 774 446, 728 456 C672 478, 594 470, 566 440 Z"
            fill="#E9B44C"
            stroke={ink}
            strokeWidth="2.8"
          />

          {/* Port / industrial silhouette accent like the vintage Mexico City board */}
          <path
            d="M584 446 L584 378 L612 378 L612 396 L640 396 L640 366 L660 366 L660 446 Z"
            fill="#2D6A4F"
            opacity="0.35"
          />

          {/* Prominent Meta 63 Medallion */}
          <g transform={`translate(${META_ANCHOR.x}, ${META_ANCHOR.y})`}>
            <circle cx="3" cy="3" r="44" fill={ink} />
            <circle cx="0" cy="0" r="44" fill="#C84B31" stroke={ink} strokeWidth="3.5" />
            <circle cx="0" cy="0" r="35" fill="#E9B44C" stroke={ink} strokeWidth="2.2" />
            <text
              x="0"
              y="-14"
              textAnchor="middle"
              fontFamily="Space Mono, monospace"
              fontWeight="700"
              fontSize="11"
              fill={ink}
            >
              META
            </text>
            <text
              x="0"
              y="22"
              textAnchor="middle"
              fontFamily="Archivo Black, sans-serif"
              fontSize="38"
              fill={ink}
            >
              63
            </text>
          </g>

          {/* "Juego de la Oca" Classic Centerpiece Title */}
          <g transform="translate(718, 344)">
            <text
              x="0"
              y="-34"
              textAnchor="middle"
              fontFamily="Archivo Black, sans-serif"
              fontSize="26"
              fill="#FFFDF7"
              stroke={ink}
              strokeWidth="4.5"
              paintOrder="stroke fill"
            >
              Juego
            </text>
            <text
              x="0"
              y="-8"
              textAnchor="middle"
              fontFamily="Space Mono, monospace"
              fontWeight="700"
              fontSize="15"
              fill={ink}
            >
              de la
            </text>
            <text
              x="0"
              y="26"
              textAnchor="middle"
              fontFamily="Archivo Black, sans-serif"
              fontSize="34"
              fill="#C84B31"
              stroke={ink}
              strokeWidth="4.5"
              paintOrder="stroke fill"
            >
              Oca
            </text>
          </g>

          {/* Arrow from 62 straight into Meta 63 */}
          <polygon
            points="552,430 578,430 578,420 594,438 578,456 578,446 552,446"
            fill="#2D6A4F"
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* ── External SALIDA (0) Staging Zone right outside square 1 ── */}
          <g>
            <rect
              x="66"
              y="622"
              width="196"
              height="68"
              rx="14"
              fill={ink}
              transform="translate(3,3)"
            />
            <rect
              x="66"
              y="622"
              width="196"
              height="68"
              rx="14"
              fill="#2D6A4F"
              stroke={ink}
              strokeWidth="3.2"
            />
            <text
              x="164"
              y="640"
              textAnchor="middle"
              fontFamily="Archivo Black, sans-serif"
              fontSize="13"
              fill="#FFFDF7"
              letterSpacing="1"
            >
              SALIDA (POS. 0)
            </text>
            {/* Arrow pointing right into tile 1 */}
            <polygon
              points="266,646 294,646 294,638 314,654 294,670 294,662 266,662"
              fill="#E9B44C"
              stroke={ink}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>

          {/* ── Player Tokens (0..63) ── */}
          {Object.entries(playersBySquare).map(([sqStr, group]) => {
            const pt = tileMap[Number(sqStr)] || tileMap[0];
            return group.map((p, idx) => {
              const { dx, dy } = getTokenOffset(idx, group.length);
              const isActive = p.id === activePlayerId;
              const tokenSize = group.length > 2 ? 32 : 38;
              return (
                <g
                  key={p.id}
                  style={{
                    transform: `translate(${pt.cx + dx - tokenSize / 2}px, ${pt.cy + dy - tokenSize / 2 + (Number(sqStr) === 0 ? 12 : 0)}px)`,
                    transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {isActive && (
                    <circle
                      cx={tokenSize / 2}
                      cy={tokenSize / 2}
                      r={tokenSize / 2 + 5}
                      fill="none"
                      stroke="#FFFDF7"
                      strokeWidth="4"
                    />
                  )}
                  <circle
                    cx={tokenSize / 2 + 2}
                    cy={tokenSize / 2 + 2}
                    r={tokenSize / 2}
                    fill={ink}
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
