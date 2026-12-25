import React, { useEffect, useState } from 'react';
import { BoardSVG } from './BoardSVG.jsx';
import { EventBanner } from './EventBanner.jsx';
import { CharacterAvatar } from './svg/CharacterAvatar.jsx';
import { CHARACTER_MAP, ITEMS, MAX_ITEMS } from '../utils/constants.js';
import { sound } from '../utils/sound.js';

function DieFace({ values, rolling }) {
  const displayVals = values && values.length > 0 ? values : [1];
  return (
    <div className={`flex items-center justify-center gap-1.5 ${rolling ? 'animate-dice' : ''}`}>
      {displayVals.map((val, idx) => (
        <div
          key={idx}
          className="w-11 h-11 rounded-xl border-[2.5px] border-[#1A1917] flex items-center justify-center font-mono text-2xl font-bold shadow-[2px_2px_0px_#1A1917]"
          style={{ backgroundColor: '#FFFDF7', color: '#1A1917' }}
        >
          {val}
        </div>
      ))}
    </div>
  );
}

export function GameScreen({
  room,
  localPlayerId,
  displayPositions,
  rolling,
  rollOverlay,
  eventPopup,
  hoppingPlayer,
  isSpecialJumpAnim,
  boardReady,
  onRoll,
  onUseItem,
  onBuyItem,
  onLeave,
  darkMode,
  onToggleTheme,
  musicMuted,
  onToggleMusic,
  sfxMuted,
  onToggleSfx,
}) {
  const [selectedDiceType, setSelectedDiceType] = useState('normal');
  const [showTrickPicker, setShowTrickPicker] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [toast, setToast] = useState('');

  const localPlayer = room.players.find((p) => p.id === localPlayerId);
  const activePlayer = room.players.find((p) => p.id === room.activePlayerId);
  const isMyTurn =
    room.activePlayerId === localPlayerId &&
    !room.busy &&
    !rolling &&
    !room.waitingForBoard &&
    boardReady;
  const char = CHARACTER_MAP[localPlayer?.characterId];

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const handleRollClick = async () => {
    if (!isMyTurn) return;
    sound.playDiceRoll();
    const res = await onRoll({ diceType: room.mode === 'party' ? selectedDiceType : 'normal' });
    if (!res?.ok) {
      sound.playError();
      setToast(res?.error || 'No se pudo tirar.');
    }
  };

  const handleItemClick = async (itemId) => {
    if (!isMyTurn) {
      setToast('Espera tu turno para usar comodines.');
      return;
    }
    if (itemId === 'escudo') {
      setToast('El Escudo es automático: te protege de Muerte, Cárcel y Pozo.');
      return;
    }
    if (room.itemUsedThisTurn) {
      sound.playError();
      setToast('Solo puedes usar máximo 1 comodín por turno.');
      return;
    }
    if (itemId === 'dado_trucado') {
      sound.playClick();
      setShowTrickPicker(true);
      return;
    }
    sound.playClick();
    const res = await onUseItem({
      itemId,
      diceType: itemId === 'dado_doble' ? selectedDiceType : 'normal',
    });
    if (!res?.ok) {
      sound.playError();
      setToast(res?.error || 'No se pudo usar el comodín.');
    }
  };

  const handlePickForced = async (num) => {
    setShowTrickPicker(false);
    sound.playDiceRoll();
    const res = await onUseItem({ itemId: 'dado_trucado', forcedValue: num });
    if (!res?.ok) {
      sound.playError();
      setToast(res?.error || 'Error con Dado Trucado.');
    }
  };

  const handleBuySpecific = async (itemId) => {
    if (!isMyTurn) return;
    const res = await onBuyItem(itemId);
    if (!res?.ok) {
      sound.playError();
      setToast(res?.error || 'No puedes comprar ese comodín.');
    } else {
      sound.playCoin();
      setShowShop(false);
    }
  };

  const canOpenShop =
    isMyTurn &&
    room.mode === 'party' &&
    localPlayer &&
    localPlayer.items.length < MAX_ITEMS;

  return (
    <div className="paper-bg h-full w-full flex flex-col max-w-md mx-auto p-2 gap-2 safe-top safe-bottom">
      {/* Compact top bar */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onLeave();
            }}
            className="board-btn px-2 py-1 rounded-lg font-mono text-[10px] font-bold"
            style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
          >
            SALIR
          </button>
          <span
            className="hard-badge px-2 py-1 rounded-lg font-mono text-[10px] font-bold"
            style={{ backgroundColor: room.mode === 'party' ? '#C84B31' : '#2D6A4F', color: '#FFFDF7' }}
          >
            {room.mode === 'party' ? 'PARTY' : 'CLÁSICO'} · R{room.round}
          </span>
          <span
            className="hard-badge px-2 py-1 rounded-lg font-mono text-[10px] font-bold"
            style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
          >
            {room.code}
          </span>
        </div>

        <div className="flex gap-1">
          <button
            type="button"
            onClick={onToggleMusic}
            className="board-btn px-2 py-1 rounded-lg text-xs"
            style={{ backgroundColor: 'var(--surface)' }}
            aria-label="Música"
          >
            {musicMuted ? '🔇' : '🎵'}
          </button>
          <button
            type="button"
            onClick={onToggleSfx}
            className="board-btn px-2 py-1 rounded-lg text-xs"
            style={{ backgroundColor: 'var(--surface)' }}
            aria-label="Efectos"
          >
            {sfxMuted ? '🔕' : '🔊'}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="board-btn px-2 py-1 rounded-lg text-xs"
            style={{ backgroundColor: 'var(--surface)' }}
            aria-label="Tema"
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </div>

      {/* Player status strip */}
      <div className="grid grid-cols-4 gap-1.5">
        {room.players.map((p) => {
          const isTurn = p.id === room.activePlayerId;
          const statusFlag = p.trappedInWell
            ? 'POZO'
            : p.trappedInJail || p.jailTurnsLeft > 0
              ? 'CÁRCEL'
              : p.skipTurns > 0
                ? 'LA VENTA'
                : null;
          return (
            <div
              key={p.id}
              className="rounded-lg p-1.5 flex flex-col items-center text-center border-2"
              style={{
                borderColor: isTurn ? '#E9B44C' : 'var(--border)',
                backgroundColor: isTurn
                  ? darkMode
                    ? '#3A3222'
                    : '#FBECC8'
                  : 'var(--surface)',
                boxShadow: isTurn ? '0 0 0 2px #1A1917' : '2px 2px 0px var(--shadow)',
              }}
            >
              <div className="flex items-center gap-1">
                <CharacterAvatar characterId={p.characterId} size={22} />
                <span className="font-mono text-xs font-bold">
                  {(displayPositions?.[p.id] ?? p.position) === 0
                    ? 'SAL'
                    : displayPositions?.[p.id] ?? p.position}
                </span>
              </div>
              <div className="text-[10px] font-bold truncate w-full leading-tight mt-0.5">{p.name}</div>
              {room.mode === 'party' && (
                <div className="font-mono text-[9px] font-bold opacity-85">
                  🪙{p.coins} · 🎒{p.items.length}
                </div>
              )}
              {statusFlag && (
                <span className="mt-0.5 px-1 rounded bg-[#C84B31] text-[#FFFDF7] font-mono text-[8px] font-bold">
                  {statusFlag}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Event Banner */}
      <div
        className="board-card-sm rounded-lg px-2.5 py-1.5 text-center text-xs font-bold leading-snug min-h-[34px] flex items-center justify-center"
        style={{ backgroundColor: darkMode ? '#24221F' : '#FFFDF7' }}
      >
        {toast || room.lastEvent?.message || `Turno de ${activePlayer?.name || '…'}`}
      </div>

      {/* Board viewport + Dice Spin / Special Event / Preload overlays */}
      <div className="flex-1 min-h-0 relative">
        <BoardSVG
          players={room.players}
          displayPositions={displayPositions}
          activePlayerId={room.activePlayerId}
          hoppingPlayer={hoppingPlayer}
          isSpecialJumpAnim={isSpecialJumpAnim}
          darkMode={darkMode}
        />

        {/* Board decode lock overlay */}
        {!boardReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45 rounded-xl z-20 p-4">
            <div className="board-card rounded-2xl px-6 py-5 text-center animate-pop">
              <div className="w-12 h-12 rounded-xl border-[2.5px] border-[#1A1917] bg-[#E9B44C] mx-auto mb-3 flex items-center justify-center text-2xl animate-dice-tumble">
                🎲
              </div>
              <div className="font-poster text-lg">Preparando tablero…</div>
              <div className="font-mono text-[11px] opacity-75 mt-1">Cargando imagen en alta nitidez</div>
            </div>
          </div>
        )}

        {/* Prominent Dice Spin / Reveal Overlay */}
        {rollOverlay && (rollOverlay.phase === 'spinning' || rollOverlay.phase === 'reveal') && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20 p-4">
            <div
              className="board-card rounded-2xl px-5 py-4 flex flex-col items-center gap-2 animate-pop"
              style={{
                backgroundColor: rollOverlay.phase === 'reveal' ? '#E9B44C' : 'var(--surface)',
                color: rollOverlay.phase === 'reveal' ? '#1A1917' : 'var(--ink)',
              }}
            >
              <div className="flex items-center gap-2">
                <CharacterAvatar characterId={rollOverlay.characterId} size={42} />
                <div className="text-left">
                  <div className="font-poster text-sm leading-tight">{rollOverlay.playerName}</div>
                  <div className="font-mono text-[10px] font-bold opacity-80">
                    {rollOverlay.phase === 'spinning' ? 'Tirando dado…' : `¡Avanza ${rollOverlay.total}!`}
                  </div>
                  {(rollOverlay.diceType === 'special' || rollOverlay.diceType === 'doble_especial') && (
                    <span
                      className="inline-block mt-0.5 px-1.5 py-0.5 rounded font-mono text-[9px] font-bold border border-[#1A1917]"
                      style={{ backgroundColor: '#2A9D8F', color: '#FFFDF7' }}
                    >
                      ¡DADO ESPECIAL!
                    </span>
                  )}
                </div>
              </div>

              <div
                className={`flex items-center gap-2.5 mt-1 ${
                  rollOverlay.phase === 'spinning' ? 'animate-dice-tumble' : ''
                }`}
              >
                {(rollOverlay.values || [1]).map((v, i) => (
                  <div
                    key={i}
                    className="w-16 h-16 rounded-2xl border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] flex items-center justify-center font-mono text-4xl font-bold"
                    style={{ backgroundColor: '#FFFDF7', color: '#1A1917' }}
                  >
                    {v}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Printed Board-Game Event Banner (swaps, special squares, items, prizes) */}
        <EventBanner event={eventPopup} />
      </div>

      {/* Bottom 1-hand thumb dock */}
      <div className="board-card rounded-xl p-2.5 flex flex-col gap-2">
        {/* Party dice switcher + items */}
        {room.mode === 'party' && localPlayer && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedDiceType('normal');
                }}
                className="board-btn flex-1 py-1.5 px-2 rounded-lg font-mono text-[10px] font-bold"
                style={{
                  backgroundColor: selectedDiceType === 'normal' ? '#2A9D8F' : 'var(--surface-2)',
                  color: selectedDiceType === 'normal' ? '#FFFDF7' : 'var(--ink)',
                }}
              >
                NORMAL (1–6)
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedDiceType('special');
                }}
                className="board-btn flex-1 py-1.5 px-2 rounded-lg font-mono text-[10px] font-bold truncate"
                style={{
                  backgroundColor: selectedDiceType === 'special' ? '#E9B44C' : 'var(--surface-2)',
                  color: '#1A1917',
                }}
              >
                {char ? `ESPECIAL [${char.specialDice.join(',')}]` : 'ESPECIAL'}
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {localPlayer.items.length === 0 ? (
                <span className="font-mono text-[10px] opacity-65 py-1 flex-1">
                  Sin comodines (máx. {MAX_ITEMS})
                </span>
              ) : (
                localPlayer.items.map((itemId, idx) => {
                  const item = ITEMS[itemId];
                  return (
                    <button
                      key={`${itemId}-${idx}`}
                      type="button"
                      onClick={() => handleItemClick(itemId)}
                      className="board-btn px-2 py-1 rounded-lg font-mono text-[10px] font-bold shrink-0 text-[#FFFDF7]"
                      style={{ backgroundColor: item?.color || '#2A9D8F' }}
                    >
                      {item?.name || itemId}
                      {itemId === 'escudo' ? ' (AUTO)' : ''}
                    </button>
                  );
                })
              )}

              <button
                type="button"
                disabled={!canOpenShop}
                onClick={() => {
                  sound.playClick();
                  setShowShop(true);
                }}
                className="board-btn px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold shrink-0"
                style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
              >
                🛒 TIENDA ({localPlayer.coins}🪙)
              </button>
            </div>
            {isMyTurn && room.itemUsedThisTurn && (
              <div className="font-mono text-[9px] font-bold text-[#C84B31]">
                Ya usaste 1 comodín este turno (máximo 1 por turno).
              </div>
            )}
          </div>
        )}

        {/* Main Roll Action Row */}
        <div className="flex items-center gap-3">
          <div className="shrink-0">
            <DieFace values={room.lastRoll?.values} rolling={rolling} />
          </div>

          <button
            type="button"
            disabled={!isMyTurn}
            onClick={handleRollClick}
            className="board-btn flex-1 rounded-xl py-3.5 font-poster text-lg tracking-wide text-[#FFFDF7]"
            style={{
              backgroundColor: isMyTurn ? '#C84B31' : '#78716C',
            }}
          >
            {isMyTurn
              ? '¡TIRAR DADO!'
              : rolling || (room.activePlayerId === localPlayerId && room.busy)
                ? 'MOVIENDO…'
                : `TURNO: ${activePlayer?.name?.split(' ')[0] || '…'}`}
          </button>
        </div>
      </div>

      {/* Dado Trucado Modal */}
      {showTrickPicker && (
        <div className="fixed inset-0 bg-black/55 flex items-center justify-center p-4 z-50">
          <div className="board-card rounded-2xl p-4 w-full max-w-xs animate-pop">
            <h3 className="font-poster text-lg text-center">DADO TRUCADO</h3>
            <p className="text-xs text-center opacity-80 mt-1 mb-3">Elige exactamente cuánto quieres avanzar:</p>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handlePickForced(n)}
                  className="board-btn py-3 rounded-xl font-mono text-2xl font-bold"
                  style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
                >
                  {n}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowTrickPicker(false)}
              className="board-btn w-full mt-3 py-2 rounded-xl font-mono text-xs font-bold"
              style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink)' }}
            >
              CANCELAR
            </button>
          </div>
        </div>
      )}

      {/* Tienda de Comodines Modal */}
      {showShop && localPlayer && (
        <div className="fixed inset-0 bg-black/55 flex items-center justify-center p-4 z-50">
          <div className="board-card rounded-2xl p-4 w-full max-w-xs animate-pop">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-poster text-lg">🛒 TIENDA</h3>
              <span
                className="hard-badge px-2 py-0.5 rounded font-mono text-xs font-bold"
                style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
              >
                {localPlayer.coins}🪙
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {Object.values(ITEMS).map((item) => {
                const alreadyShield = item.id === 'escudo' && localPlayer.items.includes('escudo');
                const canAfford = localPlayer.coins >= item.cost && !alreadyShield;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handleBuySpecific(item.id)}
                    className="board-btn rounded-xl px-3 py-2 flex items-center justify-between text-left"
                    style={{
                      backgroundColor: item.color,
                      color: item.id === 'dado_doble' ? '#1A1917' : '#FFFDF7',
                    }}
                  >
                    <div>
                      <div className="font-poster text-sm leading-none">{item.name}</div>
                      <div className="text-[10px] font-bold opacity-90 mt-0.5">
                        {alreadyShield ? 'Ya llevas Escudo' : item.shortDesc}
                      </div>
                    </div>
                    <span
                      className="font-mono text-xs font-bold px-2 py-1 rounded border-2 border-[#1A1917]"
                      style={{ backgroundColor: '#FFFDF7', color: '#1A1917' }}
                    >
                      {item.cost}🪙
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setShowShop(false)}
              className="board-btn w-full mt-3 py-2 rounded-xl font-mono text-xs font-bold"
              style={{ backgroundColor: 'var(--surface-2)', color: 'var(--ink)' }}
            >
              CERRAR
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
