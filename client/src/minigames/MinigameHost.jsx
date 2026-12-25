import React, { useEffect, useState } from 'react';
import { MINIGAME_COMPONENTS } from './registry.js';
import { CharacterAvatar } from '../components/svg/CharacterAvatar.jsx';
import { ITEMS } from '../utils/constants.js';
import { sound } from '../utils/sound.js';

export function MinigameHost({ room, localPlayerId, onProgress, onSubmit }) {
  const mg = room.minigame;
  const [rouletteIdx, setRouletteIdx] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState(0);
  const [countdown, setCountdown] = useState(3);

  // Roulette wheel spin animation
  useEffect(() => {
    if (!mg || mg.phase !== 'roulette') return;
    const list = mg.rouletteOrder || [];
    if (!list.length) return;
    let speed = 75;
    let timer;
    let step = 0;

    const tick = () => {
      step += 1;
      setRouletteIdx((prev) => (prev + 1) % list.length);
      sound.playStep();
      if (step < 16) {
        speed += 14;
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

  // Intro 3-2-1 countdown
  useEffect(() => {
    if (!mg || mg.phase !== 'intro') return;
    setCountdown(3);
    sound.playCountdownTick();
    const t1 = setTimeout(() => {
      setCountdown(2);
      sound.playCountdownTick();
    }, 850);
    const t2 = setTimeout(() => {
      setCountdown(1);
      sound.playCountdownTick();
    }, 1700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [mg?.phase]);

  // Timer bar during active play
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

  // Phase 1: Roulette
  if (mg.phase === 'roulette') {
    const list = mg.rouletteOrder || [];
    const highlighted = list[rouletteIdx] || mg.minigame;
    return (
      <div className="paper-bg h-full w-full flex flex-col items-center justify-center p-4 max-w-md mx-auto safe-top safe-bottom">
        <div className="board-card rounded-2xl p-5 w-full text-center animate-pop">
          <span className="hard-badge px-3 py-1 rounded font-mono text-xs font-bold" style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}>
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
      </div>
    );
  }

  // Phase 2: Intro
  if (mg.phase === 'intro') {
    return (
      <div className="paper-bg h-full w-full flex flex-col items-center justify-center p-4 max-w-md mx-auto safe-top safe-bottom">
        <div className="board-card rounded-2xl p-6 w-full text-center animate-pop">
          <span className="hard-badge px-3 py-1 rounded font-mono text-xs font-bold" style={{ backgroundColor: '#2A9D8F', color: '#FFFDF7' }}>
            {mg.minigame.category.toUpperCase()}
          </span>
          <h2 className="font-poster text-3xl mt-3" style={{ color: '#C84B31' }}>
            {mg.minigame.name}
          </h2>
          <p className="text-sm font-bold mt-3 leading-snug">{mg.minigame.instructions}</p>

          <div
            className="w-20 h-20 rounded-full border-[3px] border-[#1A1917] shadow-[3px_3px_0px_#1A1917] mx-auto mt-5 flex items-center justify-center font-poster text-5xl"
            style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}
          >
            {countdown}
          </div>
        </div>
      </div>
    );
  }

  // Phase 3: Results
  if (mg.phase === 'results') {
    const results = mg.results || [];
    return (
      <div className="paper-bg h-full w-full flex flex-col items-center justify-center p-4 max-w-md mx-auto safe-top safe-bottom">
        <div className="board-card rounded-2xl p-5 w-full animate-pop">
          <div className="text-center mb-4">
            <span className="hard-badge px-3 py-0.5 rounded font-mono text-xs font-bold" style={{ backgroundColor: '#E9B44C', color: '#1A1917' }}>
              RESULTADOS
            </span>
            <h2 className="font-poster text-2xl mt-2">{mg.minigame.name}</h2>
          </div>

          <div className="flex flex-col gap-2">
            {results.map((r) => (
              <div
                key={r.playerId}
                className="board-card-sm rounded-xl px-3 py-2.5 flex items-center justify-between"
                style={{
                  backgroundColor: r.rank === 1 ? '#E9B44C' : 'var(--surface)',
                  color: r.rank === 1 ? '#1A1917' : 'var(--ink)',
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-poster text-lg w-6">#{r.rank}</span>
                  <CharacterAvatar characterId={r.characterId} size={34} />
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">{r.name}</div>
                    <div className="font-mono text-[10px] opacity-80">{r.score} pts</div>
                  </div>
                </div>
                <div className="text-right font-mono text-xs font-bold shrink-0">
                  <div>+{r.coinsWon}🪙</div>
                  {r.itemWon && (
                    <div className="text-[9px] text-[#C84B31]">
                      +{ITEMS[r.itemWon]?.name || r.itemWon}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <p className="text-center font-mono text-[11px] opacity-75 mt-4">
            Volviendo al tablero…
          </p>
        </div>
      </div>
    );
  }

  // Phase 4: Playing
  const pct = Math.min(100, (timeLeftMs / mg.minigame.durationMs) * 100);
  const secondsLeft = Math.ceil(timeLeftMs / 1000);

  return (
    <div className="paper-bg h-full w-full flex flex-col p-3 gap-2 max-w-md mx-auto safe-top safe-bottom">
      {/* Header + timer */}
      <div className="board-card-sm rounded-xl p-2">
        <div className="flex items-center justify-between mb-1">
          <span className="font-poster text-sm truncate">{mg.minigame.name}</span>
          <span className="font-mono text-sm font-bold px-2 py-0.5 rounded bg-[#1A1917] text-[#FFFDF7]">
            {secondsLeft}s
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full border-2 border-[#1A1917] bg-[#FFFDF7] overflow-hidden">
          <div
            className="h-full transition-all duration-100"
            style={{ width: `${pct}%`, backgroundColor: pct < 25 ? '#C84B31' : '#2A9D8F' }}
          />
        </div>
      </div>

      {/* Live mini scoreboard */}
      <div className="grid grid-cols-4 gap-1">
        {room.players.map((p) => (
          <div
            key={p.id}
            className="rounded-lg border-2 border-[#1A1917] px-1.5 py-1 flex items-center justify-between text-[10px] font-mono font-bold"
            style={{
              backgroundColor: p.id === localPlayerId ? '#E9B44C' : 'var(--surface)',
              color: p.id === localPlayerId ? '#1A1917' : 'var(--ink)',
            }}
          >
            <span className="truncate">{p.name.slice(0, 4)}</span>
            <span>{mg.scores?.[p.id] ?? 0}</span>
          </div>
        ))}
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
