import React, { useState } from 'react';
import { CharacterAvatar } from './svg/CharacterAvatar.jsx';
import { Rosette } from './svg/Rosette.jsx';
import { sound } from '../utils/sound.js';

export function TurnOrderScreen({
  room,
  localPlayerId,
  onRollTurnOrder,
  onLeave,
  darkMode,
  onToggleTheme,
  musicMuted,
  onToggleMusic,
  sfxMuted,
  onToggleSfx,
}) {
  const [rolling, setRolling] = useState(false);
  const [error, setError] = useState('');

  const turnOrder = room.turnOrder || { rolls: {}, status: 'rolling', resolvedOrder: null };
  const myRoll = turnOrder.rolls?.[localPlayerId];
  const isResolved = turnOrder.status === 'resolved' && Array.isArray(turnOrder.resolvedOrder);

  const handleRoll = async () => {
    if (myRoll !== undefined || rolling || isResolved) return;
    setError('');
    setRolling(true);
    sound.playDiceRoll();
    const res = await onRollTurnOrder();
    setTimeout(() => setRolling(false), 320);
    if (!res?.ok) {
      sound.playError();
      setError(res?.error || 'No se pudo tirar el dado.');
    } else {
      sound.playSuccess();
    }
  };

  const rows = isResolved
    ? turnOrder.resolvedOrder
    : room.players.map((p) => ({
        playerId: p.id,
        name: p.name,
        characterId: p.characterId,
        isBot: p.isBot,
        roll: turnOrder.rolls?.[p.id] ?? null,
        tieBreak: 0,
        hadTie: false,
        rank: null,
      }));

  return (
    <div className="paper-bg min-h-full w-full flex flex-col justify-between p-4 gap-3 max-w-md mx-auto safe-top safe-bottom">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onLeave();
          }}
          className="board-btn px-3 py-1.5 rounded-lg font-mono text-xs font-bold"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
        >
          ← SALIR
        </button>

        <span
          className="hard-badge px-2.5 py-1 rounded-lg font-mono text-xs font-bold"
          style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
        >
          SALA {room.code}
        </span>

        <div className="flex gap-1">
          <button
            type="button"
            onClick={onToggleMusic}
            className="board-btn px-2 py-1.5 rounded-lg text-xs"
            style={{ backgroundColor: 'var(--surface)' }}
            aria-label="Música"
          >
            {musicMuted ? '🔇' : '🎵'}
          </button>
          <button
            type="button"
            onClick={onToggleSfx}
            className="board-btn px-2 py-1.5 rounded-lg text-xs"
            style={{ backgroundColor: 'var(--surface)' }}
            aria-label="Efectos"
          >
            {sfxMuted ? '🔕' : '🔊'}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="board-btn px-2 py-1.5 rounded-lg text-xs"
            style={{ backgroundColor: 'var(--surface)' }}
            aria-label="Tema"
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </div>

      {/* Main card */}
      <div className="board-card rounded-2xl p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="text-center">
          <div className="flex items-center justify-between mb-2">
            <Rosette size={30} />
            <span
              className="hard-badge px-3 py-0.5 rounded font-mono text-[10px] font-bold uppercase"
              style={{ backgroundColor: '#2A9D8F', color: '#FFFDF7' }}
            >
              Tirada Inicial
            </span>
            <Rosette size={30} />
          </div>
          <h1 className="font-poster text-2xl mt-1" style={{ color: '#C84B31' }}>
            {isResolved ? '¡ORDEN DE JUEGO!' : '¿QUIÉN EMPIEZA?'}
          </h1>
          <p className="text-xs font-bold opacity-80 mt-1">
            {isResolved
              ? 'Todos salen desde la posición 0 (afuera de la casilla 1).'
              : 'Tira el dado una vez. El número más alto tira primero.'}
          </p>
        </div>

        {/* Player roll list */}
        <div className="flex flex-col gap-2.5">
          {rows.map((row) => {
            const isMe = row.playerId === localPlayerId;
            return (
              <div
                key={row.playerId}
                className="board-card-sm rounded-xl px-3 py-2.5 flex items-center justify-between gap-2"
                style={{
                  backgroundColor:
                    row.rank === 1
                      ? '#E9B44C'
                      : isMe
                        ? darkMode
                          ? '#2F2C27'
                          : '#FBECC8'
                        : 'var(--surface)',
                  color: row.rank === 1 ? '#1A1917' : 'var(--ink)',
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {row.rank ? (
                    <span className="font-poster text-base w-7 text-center">{row.rank}°</span>
                  ) : null}
                  <CharacterAvatar characterId={row.characterId} size={38} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">
                      {row.name}
                      {isMe ? ' (Tú)' : ''}
                    </div>
                    <div className="font-mono text-[10px] opacity-80">
                      {row.roll === null
                        ? row.isBot
                          ? 'Tirando…'
                          : 'Pendiente'
                        : row.hadTie && isResolved
                          ? `Desempate: ${row.tieBreak}`
                          : 'Listo'}
                    </div>
                  </div>
                </div>

                <div
                  className={`w-11 h-11 rounded-xl border-[2.5px] border-[#1A1917] flex items-center justify-center font-mono text-xl font-bold shadow-[2px_2px_0px_#1A1917] shrink-0 ${
                    isMe && rolling ? 'animate-dice' : ''
                  }`}
                  style={{
                    backgroundColor: row.roll === null ? 'var(--surface-2)' : '#FFFDF7',
                    color: '#1A1917',
                  }}
                >
                  {row.roll === null ? '?' : row.roll}
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <div
            className="hard-badge rounded-lg px-3 py-2 text-xs font-bold text-[#FFFDF7]"
            style={{ backgroundColor: '#C84B31' }}
          >
            {error}
          </div>
        )}

        {/* Action */}
        {isResolved ? (
          <div
            className="board-card-sm rounded-xl py-3 text-center font-poster text-sm text-[#FFFDF7]"
            style={{ backgroundColor: '#2D6A4F' }}
          >
            ¡ENTRAMOS AL TABLERO!
          </div>
        ) : myRoll === undefined ? (
          <button
            type="button"
            disabled={rolling}
            onClick={handleRoll}
            className="board-btn w-full rounded-xl py-4 font-poster text-lg text-[#FFFDF7] tracking-wide"
            style={{ backgroundColor: '#C84B31' }}
          >
            {rolling ? 'TIRANDO…' : '¡TIRAR PARA ORDEN!'}
          </button>
        ) : (
          <div className="board-card-sm rounded-xl py-3 text-center font-mono text-xs font-bold">
            Sacaste {myRoll}. Esperando a los demás jugadores…
          </div>
        )}
      </div>
    </div>
  );
}
