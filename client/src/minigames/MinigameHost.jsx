import React, { useEffect, useState } from 'react';
import { MINIGAME_COMPONENTS } from './registry.js';
import { CharacterAvatar } from '../components/svg/CharacterAvatar.jsx';
import { sound } from '../utils/sound.js';

function shortName(name = '') {
  const clean = name.replace(/\s*\(IA\)$/i, '').trim();
  const parts = clean.split(/\s+/);
  const picked =
    parts.length >= 2 && /^(don|doña|el|la)$/i.test(parts[0])
      ? parts[1]
      : parts[0] || clean;
  return picked.length > 8 ? `${picked.slice(0, 7)}.` : picked;
}

export function MinigameHost({
  room,
  localPlayerId,
  onProgress,
  onSubmit,
  musicMuted,
  onToggleMusic,
  sfxMuted,
  onToggleSfx,
}) {
  const mg = room.minigame;
  const [rouletteIdx, setRouletteIdx] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState(0);
  const [countdownLabel, setCountdownLabel] = useState('3');

  // Roulette spin animation
  useEffect(() => {
    if (!mg || mg.phase !== 'roulette') return;
    const list = mg.rouletteOrder || [];
    if (!list.length) return;
    let speed = 70;
    let timer;
    let step = 0;

    const tick = () => {
      step += 1;
      setRouletteIdx((prev) => (prev + 1) % list.length);
      sound.playStep();
      if (step < 15) {
        speed += 13;
        timer = setTimeout(tick, speed);
      } else {
        const target = list.findIndex((m) => m.id === mg.minigame.id);
        if (target !== -1) setRouletteIdx(target);
        sound.playGoSignal();
      }
    };
    timer = setTimeout(tick, speed);
    return () => clearTimeout(timer);
  }, [mg?.phase, mg?.minigame?.id]);

  // 4-second Intro countdown: 3 -> 2 -> 1 -> ¡YA!
  useEffect(() => {
    if (!mg || mg.phase !== 'intro') return;
    setCountdownLabel('3');
    sound.playCountdownTick();
    const t1 = setTimeout(() => {
      setCountdownLabel('2');
      sound.playCountdownTick();
    }, 1000);
    const t2 = setTimeout(() => {
      setCountdownLabel('1');
      sound.playCountdownTick();
    }, 2000);
    const t3 = setTimeout(() => {
      setCountdownLabel('¡YA!');
      sound.playGoSignal();
    }, 3000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [mg?.phase]);

  // Live timer bar during active play
  useEffect(() => {
    if (!mg || mg.phase !== 'playing' || !mg.endsAt) return;
    const update = () => {
      setTimeLeftMs(Math.max(0, mg.endsAt - Date.now()));
    };
    update();
    const id = setInterval(update, 100);
    return () => clearInterval(id);
  }, [mg?.phase, mg?.endsAt]);

  if (!mg) return null;

  const ActiveComponent = MINIGAME_COMPONENTS[mg.minigame.id];

  const audioBar = (
    <div className="flex gap-1.5">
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
    </div>
  );

  // Phase 1: Roulette
  if (mg.phase === 'roulette') {
    const list = mg.rouletteOrder || [];
    const highlighted = list[rouletteIdx] || mg.minigame;
    return (
      <div className="paper-bg h-full w-full flex flex-col justify-between p-4 max-w-md mx-auto safe-top safe-bottom">
        <div className="flex justify-end">{audioBar}</div>
        <div className="board-card rounded-2xl p-5 w-full text-center animate-pop my-auto">
          <span
            className="hard-badge px-3 py-1 rounded font-mono text-xs font-bold"
            style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
          >
            FIN DE RONDA {room.round}
          </span>
          <h2 className="font-poster text-2xl mt-3">RULETA DE MINIJUEGOS</h2>

          <div
            className="board-card rounded-xl py-5 px-4 mt-4"
            style={{ backgroundColor: '#C84B31', color: '#FFFDF7' }}
          >
            <div className="font-mono text-xs font-bold uppercase opacity-90">
              {highlighted.category}
            </div>
            <div className="font-poster text-2xl mt-1">{highlighted.name}</div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 mt-4">
            {list.map((m, i) => (
              <div
                key={m.id}
                className="rounded-lg border-2 border-[#1A1917] px-2 py-1 text-[10px] font-mono font-bold truncate"
                style={{
                  backgroundColor: i === rouletteIdx ? '#E9B44C' : 'var(--surface-2)',
                  color: i === rouletteIdx ? '#1A1917' : 'var(--ink)',
                }}
              >
                {m.name}
              </div>
            ))}
          </div>
        </div>
        <div className="h-6" />
      </div>
    );
  }

  // Phase 2: 4-second Clear Instructions Intro + 3-2-1-¡YA!
  if (mg.phase === 'intro') {
    return (
      <div className="paper-bg h-full w-full flex flex-col justify-between p-4 max-w-md mx-auto safe-top safe-bottom">
        <div className="flex justify-end">{audioBar}</div>
        <div className="board-card rounded-2xl p-5 w-full text-center animate-pop my-auto flex flex-col gap-3">
          <div>
            <span
              className="hard-badge px-3 py-1 rounded font-mono text-xs font-bold"
              style={{ backgroundColor: '#2A9D8F', color: '#FFFDF7' }}
            >
              {mg.minigame.category.toUpperCase()}
            </span>
            <h2 className="font-poster text-3xl mt-2.5 leading-tight" style={{ color: '#C84B31' }}>
              {mg.minigame.name}
            </h2>
          </div>

          <div
            className="board-card-sm rounded-xl p-3 text-left"
            style={{ backgroundColor: '#FBECC8', color: '#1A1917' }}
          >
            <div className="font-mono text-[10px] font-bold uppercase opacity-75">OBJETIVO</div>
            <div className="text-sm font-bold leading-snug mt-0.5">
              {mg.minigame.objective || mg.minigame.instructions}
            </div>
          </div>

          <div
            className="board-card-sm rounded-xl p-3 text-left"
            style={{ backgroundColor: '#2D6A4F', color: '#FFFDF7' }}
          >
            <div className="font-mono text-[10px] font-bold uppercase opacity-85">
              CÓMO SE JUEGA EN CELULAR
            </div>
            <div className="text-sm font-bold leading-snug mt-0.5">
              👆 {mg.minigame.control || mg.minigame.instructions}
            </div>
          </div>

          <div className="flex items-center justify-center pt-1">
            <div
              className="min-w-[92px] h-20 px-4 rounded-2xl border-[3px] border-[#1A1917] shadow-[4px_4px_0px_#1A1917] flex items-center justify-center font-poster text-4xl"
              style={{
                backgroundColor: countdownLabel === '¡YA!' ? '#2D6A4F' : '#E9B44C',
                color: countdownLabel === '¡YA!' ? '#FFFDF7' : '#1A1917',
              }}
            >
              {countdownLabel}
            </div>
          </div>

          <div className="font-mono text-[10px] font-bold opacity-75">
            Premios: 1° +3🪙 · 2° +1🪙 · 3° y 4° 0🪙
          </div>
        </div>
        <div className="h-6" />
      </div>
    );
  }

  // Phase 3: Transparent Podium / Results
  if (mg.phase === 'results') {
    const results = mg.results || [];
    return (
      <div className="paper-bg h-full w-full flex flex-col justify-between p-4 max-w-md mx-auto safe-top safe-bottom">
        <div className="flex justify-end">{audioBar}</div>
        <div className="board-card rounded-2xl p-5 w-full animate-pop my-auto">
          <div className="text-center mb-4">
            <span
              className="hard-badge px-3 py-0.5 rounded font-mono text-xs font-bold"
              style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
            >
              PODIO FINAL
            </span>
            <h2 className="font-poster text-2xl mt-2">{mg.minigame.name}</h2>
          </div>

          <div className="flex flex-col gap-2">
            {results.map((r) => (
              <div
                key={r.playerId}
                className="board-card-sm rounded-xl px-3 py-2.5 flex items-center justify-between gap-2"
                style={{
                  backgroundColor:
                    r.rank === 1 ? '#E9B44C' : r.rank === 2 ? '#EAE2D2' : 'var(--surface)',
                  color: r.rank <= 2 ? '#1A1917' : 'var(--ink)',
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-10 text-center shrink-0">
                    <div className="font-poster text-lg leading-none">{r.rank}°</div>
                    {r.tied && (
                      <div className="font-mono text-[8px] font-bold uppercase text-[#C84B31]">
                        EMPATE
                      </div>
                    )}
                  </div>
                  <CharacterAvatar characterId={r.characterId} size={36} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">
                      {r.name}
                      {r.playerId === localPlayerId ? ' (Tú)' : ''}
                    </div>
                    <div className="font-mono text-xs font-bold opacity-90">
                      {r.metricText || `${r.score} ${mg.minigame.unit}`}
                    </div>
                  </div>
                </div>
                <div
                  className="font-mono text-xs font-bold px-2 py-1 rounded-lg border-2 border-[#1A1917] shrink-0"
                  style={{
                    backgroundColor: r.coinsWon > 0 ? '#FFFDF7' : 'var(--surface-2)',
                    color: '#1A1917',
                  }}
                >
                  +{r.coinsWon}🪙
                </div>
              </div>
            ))}
          </div>

          <p className="text-center font-mono text-[11px] opacity-75 mt-4">
            Volviendo al tablero…
          </p>
        </div>
        <div className="h-6" />
      </div>
    );
  }

  // Phase 4: Playing with Live Multiplayer Bars
  const pct = Math.min(100, (timeLeftMs / mg.minigame.durationMs) * 100);
  const secondsLeft = Math.ceil(timeLeftMs / 1000);
  const maxLiveScore = Math.max(1, ...room.players.map((p) => mg.scores?.[p.id] ?? 0));
  const leaderScore = Math.max(...room.players.map((p) => mg.scores?.[p.id] ?? 0));

  return (
    <div className="paper-bg h-full w-full flex flex-col p-2.5 gap-2 max-w-md mx-auto safe-top safe-bottom">
      {/* Header + timer + audio */}
      <div className="board-card-sm rounded-xl p-2">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-poster text-sm truncate">{mg.minigame.name}</span>
          <div className="flex items-center gap-1.5">
            {audioBar}
            <span className="font-mono text-sm font-bold px-2 py-0.5 rounded bg-[#1A1917] text-[#FFFDF7]">
              {secondsLeft}s
            </span>
          </div>
        </div>
        <div className="w-full h-2.5 rounded-full border-2 border-[#1A1917] bg-[#FFFDF7] overflow-hidden">
          <div
            className="h-full transition-all duration-100"
            style={{ width: `${pct}%`, backgroundColor: pct < 25 ? '#C84B31' : '#2A9D8F' }}
          />
        </div>
      </div>

      {/* Live Multiplayer Race Bars */}
      <div className="grid grid-cols-2 gap-1.5">
        {room.players.map((p) => {
          const live = mg.live?.[p.id] || {};
          const score = mg.scores?.[p.id] ?? 0;
          const barPct =
            live.progress > 0
              ? Math.min(100, Math.round(live.progress * 100))
              : Math.min(100, Math.round((score / maxLiveScore) * 100));
          const isLeader = leaderScore > 0 && score === leaderScore;
          const isMe = p.id === localPlayerId;
          return (
            <div
              key={p.id}
              className="rounded-lg border-2 border-[#1A1917] px-2 py-1 flex flex-col gap-0.5"
              style={{
                backgroundColor: isMe ? '#FBECC8' : 'var(--surface)',
                color: isMe ? '#1A1917' : 'var(--ink)',
              }}
            >
              <div className="flex items-center justify-between gap-1 text-[10px] font-mono font-bold">
                <span className="flex items-center gap-1 truncate">
                  <CharacterAvatar characterId={p.characterId} size={18} />
                  {shortName(p.name)}
                  {isLeader ? '👑' : ''}
                </span>
                <span className="truncate">{live.metricText || `${score}`}</span>
              </div>
              <div className="w-full h-1.5 rounded-full border border-[#1A1917] bg-[#FFFDF7] overflow-hidden">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${barPct}%`,
                    backgroundColor: isMe ? '#C84B31' : '#2A9D8F',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Minigame Canvas/UI */}
      <div className="flex-1 min-h-0">
        {ActiveComponent ? (
          <ActiveComponent
            minigameState={mg}
            players={room.players}
            localPlayerId={localPlayerId}
            onProgress={onProgress}
            onSubmit={onSubmit}
            sound={sound}
          />
        ) : (
          <div className="board-card rounded-xl p-6 text-center">
            Minijuego no encontrado: {mg.minigame.id}
          </div>
        )}
      </div>
    </div>
  );
}
