import React, { useState } from 'react';
import { CHARACTERS } from '../utils/constants.js';
import { CharacterAvatar } from './svg/CharacterAvatar.jsx';
import { sound } from '../utils/sound.js';

export function LobbyScreen({
  room,
  localPlayerId,
  onUpdateConfig,
  onSelectCharacter,
  onAddBot,
  onRemoveBot,
  onStart,
  onLeave,
  darkMode,
  onToggleTheme,
  musicMuted,
  onToggleMusic,
  sfxMuted,
  onToggleSfx,
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const isHost = room.hostId === localPlayerId;
  const localPlayer = room.players.find((p) => p.id === localPlayerId);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      sound.playClick();
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const handleSelectChar = async (charId) => {
    setError('');
    const res = await onSelectCharacter(charId);
    if (!res?.ok) {
      sound.playError();
      setError(res?.error || 'Personaje ocupado.');
    } else {
      sound.playClick();
    }
  };

  const handleStart = async () => {
    setError('');
    const res = await onStart();
    if (!res?.ok) {
      sound.playError();
      setError(res?.error || 'No se pudo iniciar.');
    } else {
      sound.playGoSignal();
    }
  };

  return (
    <div className="paper-bg min-h-full w-full flex flex-col p-3 gap-3 max-w-md mx-auto safe-top safe-bottom">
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

        <button
          type="button"
          onClick={handleCopy}
          className="board-btn px-3.5 py-1.5 rounded-lg flex items-center gap-2"
          style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
        >
          <span className="font-mono text-[10px] font-bold">SALA</span>
          <span className="font-mono text-lg font-bold tracking-widest">{room.code}</span>
          <span className="font-mono text-[10px] font-bold">{copied ? '✓' : 'COPIAR'}</span>
        </button>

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

      {/* Mode & capacity config */}
      <div className="board-card rounded-xl p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold uppercase">Modo de juego</span>
          {!isHost && (
            <span className="font-mono text-[10px] opacity-70">Controla el anfitrión</span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!isHost}
            onClick={() => {
              sound.playClick();
              onUpdateConfig({ mode: 'classic' });
            }}
            className="board-btn py-2 px-2 rounded-lg text-left"
            style={{
              backgroundColor: room.mode === 'classic' ? '#2D6A4F' : 'var(--surface-2)',
              color: room.mode === 'classic' ? '#FFFDF7' : 'var(--ink)',
            }}
          >
            <div className="font-poster text-sm">CLÁSICO</div>
            <div className="text-[11px] opacity-90">Solo dado 1–6</div>
          </button>
          <button
            type="button"
            disabled={!isHost}
            onClick={() => {
              sound.playClick();
              onUpdateConfig({ mode: 'party' });
            }}
            className="board-btn py-2 px-2 rounded-lg text-left"
            style={{
              backgroundColor: room.mode === 'party' ? '#C84B31' : 'var(--surface-2)',
              color: room.mode === 'party' ? '#FFFDF7' : 'var(--ink)',
            }}
          >
            <div className="font-poster text-sm">PARTY</div>
            <div className="text-[11px] opacity-90">Dados, ítems y minijuegos</div>
          </button>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="font-mono text-xs font-bold uppercase">Cupo: {room.players.length}/{room.maxPlayers}</span>
          <div className="flex gap-1.5">
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                disabled={!isHost || n < room.players.length}
                onClick={() => {
                  sound.playClick();
                  onUpdateConfig({ maxPlayers: n });
                }}
                className="board-btn w-8 h-7 rounded font-mono text-xs font-bold"
                style={{
                  backgroundColor: room.maxPlayers === n ? '#2A9D8F' : 'var(--surface-2)',
                  color: room.maxPlayers === n ? '#FFFDF7' : 'var(--ink)',
                }}
              >
                {n}
              </button>
            ))}
            {isHost && room.players.length < room.maxPlayers && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onAddBot();
                }}
                className="board-btn px-2.5 h-7 rounded font-mono text-[11px] font-bold"
                style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
              >
                + BOT
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Player list */}
      <div className="board-card rounded-xl p-3 flex flex-col gap-2">
        <div className="font-mono text-xs font-bold uppercase">Jugadores ({room.players.length})</div>
        <div className="grid grid-cols-2 gap-2">
          {room.players.map((p) => (
            <div
              key={p.id}
              className="board-card-sm rounded-lg p-2 flex items-center gap-2 relative"
              style={{
                backgroundColor: p.id === localPlayerId ? (darkMode ? '#2F2C27' : '#F4EAD5') : 'var(--surface)',
              }}
            >
              <CharacterAvatar characterId={p.characterId} size={34} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold truncate">
                  {p.name}
                  {p.id === room.hostId ? ' ★' : ''}
                </div>
                <div className="font-mono text-[10px] opacity-70 truncate">
                  {p.isBot ? 'Bot IA' : p.id === localPlayerId ? 'Tú' : 'En sala'}
                </div>
              </div>
              {isHost && p.isBot && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onRemoveBot(p.id);
                  }}
                  className="w-5 h-5 rounded-full bg-[#C84B31] text-[#FFFDF7] font-mono text-[10px] font-bold flex items-center justify-center border border-[#1A1917]"
                  aria-label="Quitar bot"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 2x4 Character Grid */}
      <div className="board-card rounded-xl p-3 flex-1 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold uppercase">Elige tu personaje</span>
          <span className="font-mono text-[10px] opacity-70">Sin repetidos</span>
        </div>

        {/* Selected Character Spotlight Card */}
        {(() => {
          const selectedChar = CHARACTERS.find((c) => c.id === localPlayer?.characterId) || CHARACTERS[0];
          return (
            <div
              className="board-card-sm rounded-xl p-2.5 flex items-center gap-3"
              style={{ backgroundColor: darkMode ? '#2F2C27' : '#FBECC8', color: darkMode ? '#EFE9DC' : '#1A1917' }}
            >
              <CharacterAvatar characterId={selectedChar.id} size={58} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-poster text-sm leading-none">{selectedChar.name}</span>
                  <span
                    className="px-1.5 py-0.5 rounded font-mono text-[9px] font-bold uppercase border border-[#1A1917]"
                    style={{ backgroundColor: '#2A9D8F', color: '#FFFDF7' }}
                  >
                    {selectedChar.tag}
                  </span>
                </div>
                <p className="text-[11px] font-bold leading-snug mt-1 opacity-90">
                  {selectedChar.description}
                </p>
                {room.mode === 'party' && (
                  <div className="flex items-center gap-1 mt-1.5">
                    <span className="font-mono text-[9px] font-bold uppercase opacity-75">Dado:</span>
                    {selectedChar.specialDice.map((val, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center justify-center w-4 h-4 rounded font-mono text-[9px] font-bold border border-[#1A1917]"
                        style={{ backgroundColor: '#FFFDF7', color: '#1A1917' }}
                      >
                        {val}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        <div className="grid grid-cols-2 gap-2">
          {CHARACTERS.map((char) => {
            const owner = room.players.find((p) => p.characterId === char.id);
            const isMine = localPlayer?.characterId === char.id;
            const takenByOther = owner && !isMine;

            return (
              <button
                key={char.id}
                type="button"
                disabled={takenByOther}
                onClick={() => handleSelectChar(char.id)}
                className="board-btn rounded-xl p-2 flex items-center gap-2 text-left relative"
                style={{
                  backgroundColor: isMine
                    ? '#E9B44C'
                    : takenByOther
                      ? 'var(--surface-2)'
                      : 'var(--surface)',
                  color: isMine ? '#1A1917' : 'var(--ink)',
                  opacity: takenByOther ? 0.52 : 1,
                }}
              >
                <CharacterAvatar characterId={char.id} size={42} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-xs leading-tight truncate">{char.name}</div>
                  {room.mode === 'party' ? (
                    <div className="flex flex-wrap gap-0.5 mt-1">
                      {char.specialDice.map((val, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center justify-center w-4 h-4 rounded font-mono text-[9px] font-bold border border-[#1A1917]"
                          style={{ backgroundColor: '#FFFDF7', color: '#1A1917' }}
                        >
                          {val}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="font-mono text-[10px] opacity-75 mt-0.5">{char.tag}</div>
                  )}
                  {takenByOther && (
                    <div className="font-mono text-[9px] font-bold text-[#C84B31] truncate mt-0.5">
                      {owner.name}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="hard-badge rounded-lg px-3 py-2 text-xs font-bold text-[#FFFDF7]" style={{ backgroundColor: '#C84B31' }}>
          {error}
        </div>
      )}

      {/* Start button */}
      {isHost ? (
        <button
          type="button"
          onClick={handleStart}
          disabled={room.players.length < 2}
          className="board-btn w-full rounded-xl py-3.5 font-poster text-lg text-[#FFFDF7] tracking-wide"
          style={{ backgroundColor: '#2D6A4F' }}
        >
          {room.players.length < 2 ? 'AGREGA UN JUGADOR O BOT' : '¡EMPEZAR PARTIDA!'}
        </button>
      ) : (
        <div className="board-card rounded-xl py-3 text-center font-mono text-xs font-bold">
          Esperando a que el anfitrión inicie la partida…
        </div>
      )}
    </div>
  );
}
