import React, { useState } from 'react';
import { Rosette } from './svg/Rosette.jsx';
import { CharacterAvatar } from './svg/CharacterAvatar.jsx';
import { sound } from '../utils/sound.js';

export function HomeScreen({ onCreateRoom, onJoinRoom, connected, darkMode, onToggleTheme, musicMuted, onToggleMusic, sfxMuted, onToggleSfx }) {
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem('la_oca_nick') || '';
    } catch {
      return '';
    }
  });
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const persistNick = (val) => {
    setNickname(val);
    try {
      localStorage.setItem('la_oca_nick', val);
    } catch {
      // ignore
    }
  };

  const handleCreate = async () => {
    const clean = nickname.trim();
    if (!clean) {
      sound.playError();
      setError('Escribe tu apodo primero.');
      return;
    }
    setError('');
    setBusy(true);
    sound.playClick();
    const res = await onCreateRoom(clean);
    setBusy(false);
    if (!res?.ok) {
      sound.playError();
      setError(res?.error || 'No se pudo crear la sala.');
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    const clean = nickname.trim();
    const code = roomCode.trim().toUpperCase();
    if (!clean) {
      sound.playError();
      setError('Escribe tu apodo primero.');
      return;
    }
    if (code.length !== 4) {
      sound.playError();
      setError('El código debe tener 4 letras.');
      return;
    }
    setError('');
    setBusy(true);
    sound.playClick();
    const res = await onJoinRoom(code, clean);
    setBusy(false);
    if (!res?.ok) {
      sound.playError();
      setError(res?.error || 'No se pudo unir a la sala.');
    }
  };

  return (
    <div className="paper-bg min-h-full w-full flex flex-col justify-between p-4 max-w-md mx-auto safe-top safe-bottom">
      {/* Top utility bar */}
      <div className="flex items-center justify-between">
        <span
          className="hard-badge px-2.5 py-1 rounded-md font-mono text-[11px] font-bold flex items-center gap-1.5"
          style={{
            backgroundColor: connected ? '#2D6A4F' : '#C84B31',
            color: '#FFFDF7',
          }}
        >
          <span className="inline-block w-2 h-2 rounded-full bg-[#FFFDF7]" />
          {connected ? 'EN LÍNEA' : 'CONECTANDO'}
        </span>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={onToggleMusic}
            className="board-btn px-2 py-1.5 rounded-lg font-mono text-xs font-bold"
            style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
            aria-label="Música"
          >
            {musicMuted ? '🔇' : '🎵'}
          </button>
          <button
            type="button"
            onClick={onToggleSfx}
            className="board-btn px-2 py-1.5 rounded-lg font-mono text-xs font-bold"
            style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
            aria-label="Efectos"
          >
            {sfxMuted ? '🔕' : '🔊'}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="board-btn px-2 py-1.5 rounded-lg font-mono text-xs font-bold"
            style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
            aria-label="Cambiar tema"
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </div>

      {/* Hero card */}
      <div className="flex-1 flex flex-col justify-center gap-4 my-3">
        <div
          className="board-card rounded-2xl p-5 text-center relative overflow-hidden"
          style={{ backgroundColor: darkMode ? '#24221F' : '#FFFDF7' }}
        >
          <div className="flex items-center justify-between mb-2">
            <Rosette size={32} />
            <span
              className="hard-badge px-2.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase"
              style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
            >
              Edición Tablero
            </span>
            <Rosette size={32} />
          </div>

          <h1 className="font-poster text-4xl leading-none tracking-tight mt-2" style={{ color: '#C84B31' }}>
            LA OCA
          </h1>
          <div className="inline-block hard-badge px-4 py-1 rounded-lg mt-1.5" style={{ backgroundColor: '#2A9D8F' }}>
            <span className="font-poster text-2xl text-[#FFFDF7] tracking-wider">PARTY</span>
          </div>

          <p className="text-sm font-bold mt-3 opacity-80">
            El tablero tradicional mexicano con dados especiales, comodines y 10 minijuegos.
          </p>

          <div className="flex justify-center gap-2 mt-4">
            <CharacterAvatar characterId="oca" size={44} />
            <CharacterAvatar characterId="ajolote" size={44} />
            <CharacterAvatar characterId="luchador" size={44} />
            <CharacterAvatar characterId="calavera" size={44} />
          </div>
        </div>

        {/* Form card */}
        <div className="board-card rounded-2xl p-4 flex flex-col gap-3">
          <div>
            <label className="block font-mono text-xs font-bold uppercase mb-1">Tu apodo</label>
            <input
              type="text"
              maxLength={14}
              placeholder="Ej. Doña Oca"
              value={nickname}
              onChange={(e) => persistNick(e.target.value)}
              className="board-input w-full rounded-xl px-3.5 py-3 text-base font-bold"
            />
          </div>

          <button
            type="button"
            disabled={!connected || busy}
            onClick={handleCreate}
            className="board-btn w-full rounded-xl py-3.5 font-poster text-lg text-[#FFFDF7] tracking-wide"
            style={{ backgroundColor: '#C84B31' }}
          >
            CREAR SALA
          </button>

          <div className="flex items-center gap-2 my-0.5">
            <div className="flex-1 h-[2px]" style={{ backgroundColor: 'var(--border)', opacity: 0.25 }} />
            <span className="font-mono text-[11px] font-bold opacity-70">O ÚNETE</span>
            <div className="flex-1 h-[2px]" style={{ backgroundColor: 'var(--border)', opacity: 0.25 }} />
          </div>

          <form onSubmit={handleJoin} className="flex gap-2">
            <input
              type="text"
              maxLength={4}
              placeholder="ABCD"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
              className="board-input w-28 rounded-xl px-3 py-3 text-center font-mono text-xl font-bold tracking-widest uppercase"
            />
            <button
              type="submit"
              disabled={!connected || busy}
              className="board-btn flex-1 rounded-xl py-3 font-poster text-base text-[#FFFDF7]"
              style={{ backgroundColor: '#2A9D8F' }}
            >
              ENTRAR
            </button>
          </form>

          {error && (
            <div
              className="hard-badge rounded-lg px-3 py-2 text-xs font-bold text-[#FFFDF7]"
              style={{ backgroundColor: '#C84B31' }}
            >
              {error}
            </div>
          )}
        </div>
      </div>

      <p className="text-center font-mono text-[11px] opacity-65">
        2–4 jugadores · Bots IA · Red Wi-Fi local
      </p>
    </div>
  );
}
