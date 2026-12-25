import React, { useEffect } from 'react';
import { CharacterAvatar } from './svg/CharacterAvatar.jsx';
import { Rosette } from './svg/Rosette.jsx';
import { sound } from '../utils/sound.js';

export function VictoryScreen({ room, onPlayAgain, onLeave }) {
  const winner = room.players.find((p) => p.id === room.winnerId);
  const standings = [...room.players].sort((a, b) => b.position - a.position);
  const medals = room.medals ? Object.entries(room.medals) : [];

  useEffect(() => {
    sound.playWinFanfare();
  }, []);

  return (
    <div className="paper-bg min-h-full w-full flex flex-col justify-between p-4 gap-3 max-w-md mx-auto safe-top safe-bottom">
      <div className="board-card rounded-2xl p-5 text-center animate-pop">
        <div className="flex items-center justify-between mb-2">
          <Rosette size={32} />
          <span
            className="hard-badge px-3 py-0.5 rounded font-mono text-xs font-bold"
            style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
          >
            ¡FIN DE PARTIDA!
          </span>
          <Rosette size={32} />
        </div>

        {winner && (
          <div className="flex flex-col items-center gap-2 mt-2">
            <CharacterAvatar characterId={winner.characterId} size={86} />
            <h1 className="font-poster text-3xl" style={{ color: '#C84B31' }}>
              {winner.name}
            </h1>
            <p className="font-mono text-xs font-bold">
              Llegó exacto a la Meta (63) en {room.round} rondas
            </p>
          </div>
        )}
      </div>

      {/* Surprise Medals */}
      {room.mode === 'party' && medals.length > 0 && (
        <div className="board-card rounded-2xl p-3 flex flex-col gap-2">
          <h2 className="font-poster text-sm text-center">MEDALLAS SORPRESA</h2>
          <div className="grid grid-cols-3 gap-2">
            {medals.map(([key, m]) => (
              <div
                key={key}
                className="board-card-sm rounded-xl p-2 text-center flex flex-col items-center gap-1"
                style={{ backgroundColor: '#FBECC8', color: '#1A1917' }}
              >
                <span className="text-xl">
                  {m.icon === 'crown' ? '👑' : m.icon === 'skull' ? '💀' : '🦆'}
                </span>
                <div className="font-mono text-[9px] font-bold leading-tight">{m.title}</div>
                <div className="text-[10px] font-bold truncate w-full">
                  {m.result ? `${m.result.names.join(', ')} (${m.result.value})` : '—'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Standings */}
      <div className="board-card rounded-2xl p-3 flex flex-col gap-2">
        <h2 className="font-mono text-xs font-bold uppercase">Tabla final</h2>
        {standings.map((p, idx) => (
          <div
            key={p.id}
            className="board-card-sm rounded-xl px-3 py-2 flex items-center justify-between"
            style={{ backgroundColor: idx === 0 ? '#E9B44C' : 'var(--surface)', color: idx === 0 ? '#1A1917' : 'var(--ink)' }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono font-bold text-sm w-5">#{idx + 1}</span>
              <CharacterAvatar characterId={p.characterId} size={32} />
              <span className="font-bold text-sm truncate">{p.name}</span>
            </div>
            <div className="font-mono text-xs font-bold text-right">
              <div>Cas. {p.position}</div>
              {room.mode === 'party' && <div className="opacity-80">🪙{p.coins}</div>}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onLeave();
          }}
          className="board-btn px-4 py-3.5 rounded-xl font-mono text-sm font-bold"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
        >
          INICIO
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onPlayAgain();
          }}
          className="board-btn flex-1 py-3.5 rounded-xl font-poster text-base text-[#FFFDF7]"
          style={{ backgroundColor: '#2D6A4F' }}
        >
          VOLVER AL LOBBY
        </button>
      </div>
    </div>
  );
}
