import React, { useCallback, useEffect, useRef, useState } from 'react';
import { socket } from './utils/socket.js';
import { sound } from './utils/sound.js';
import { isBoardImageReady, preloadBoardImage } from './utils/boardPreload.js';
import { HomeScreen } from './components/HomeScreen.jsx';
import { LobbyScreen } from './components/LobbyScreen.jsx';
import { TurnOrderScreen } from './components/TurnOrderScreen.jsx';
import { GameScreen } from './components/GameScreen.jsx';
import { VictoryScreen } from './components/VictoryScreen.jsx';
import { MinigameHost } from './minigames/MinigameHost.jsx';

export default function App() {
  const [connected, setConnected] = useState(socket.connected);
  const [room, setRoom] = useState(null);
  const [localPlayerId, setLocalPlayerId] = useState(socket.id || null);
  const [displayPositions, setDisplayPositions] = useState({});
  const [rolling, setRolling] = useState(false);
  const [rollOverlay, setRollOverlay] = useState(null);
  const [eventPopup, setEventPopup] = useState(null);
  const [hoppingPlayer, setHoppingPlayer] = useState(null);
  const [isSpecialJumpAnim, setIsSpecialJumpAnim] = useState(false);
  const [boardReady, setBoardReady] = useState(isBoardImageReady());
  const [sfxMuted, setSfxMuted] = useState(sound.isSfxMuted());
  const [musicMuted, setMusicMuted] = useState(sound.isMusicMuted());
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('la_oca_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const animTimersRef = useRef([]);
  const spinIntervalRef = useRef(null);
  const eventTimerRef = useRef(null);
  const rollingRef = useRef(false);
  const roomRef = useRef(null);
  const sessionRef = useRef({ code: null, playerId: null });
  const hopSeqRef = useRef(0);

  const showEventPopup = useCallback((type, message, durationMs = 2000) => {
    if (!message) return;
    if (eventTimerRef.current) clearTimeout(eventTimerRef.current);
    setEventPopup({ type, message, key: `${type}-${Date.now()}-${Math.random()}` });
    eventTimerRef.current = setTimeout(() => {
      setEventPopup(null);
      eventTimerRef.current = null;
    }, durationMs);
  }, []);

  const setRollingSafe = (val) => {
    rollingRef.current = val;
    setRolling(val);
  };

  // Unlock mobile Web Audio API on first user gesture
  useEffect(() => {
    const unlockOnce = () => {
      sound.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  // Switch background music track automatically between Board and Minigame
  useEffect(() => {
    sound.setMusicTrack(room?.phase === 'minigame' ? 'minigame' : 'board');
  }, [room?.phase]);

  // Preload & decode board image immediately on app startup
  useEffect(() => {
    preloadBoardImage().then(() => setBoardReady(true));
  }, []);

  // Notify server once this client has decoded the board image and entered 'playing'
  useEffect(() => {
    if (room?.phase === 'playing' && room.waitingForBoard && boardReady) {
      socket.emit('game:boardReady');
    }
  }, [room?.phase, room?.waitingForBoard, boardReady]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('la_oca_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const clearAnimTimers = () => {
    animTimersRef.current.forEach(clearTimeout);
    animTimersRef.current = [];
    if (spinIntervalRef.current) {
      clearInterval(spinIntervalRef.current);
      spinIntervalRef.current = null;
    }
  };

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      const { code, playerId } = sessionRef.current;
      if (code && playerId && socket.id !== playerId) {
        socket.emit('room:rejoin', { code, previousPlayerId: playerId }, (res) => {
          if (res?.ok && res.playerId) {
            sessionRef.current = { code: res.code, playerId: res.playerId };
            setLocalPlayerId(res.playerId);
          }
        });
      } else {
        setLocalPlayerId(socket.id);
      }
    };
    const onDisconnect = () => setConnected(false);

    const onRoomState = (nextRoom) => {
      roomRef.current = nextRoom;
      setRoom(nextRoom);
      if (!rollingRef.current) {
        const map = {};
        for (const p of nextRoom.players) {
          map[p.id] = p.position;
        }
        setDisplayPositions(map);
      }
    };

    const onRolled = ({ roll, resolution }) => {
      clearAnimTimers();
      setRollingSafe(true);
      setIsSpecialJumpAnim(false);
      sound.playDiceRoll();

      const playerId = roll.playerId;
      const roller = roomRef.current?.players?.find((p) => p.id === playerId);
      const characterId = roller?.characterId || 'oca';
      const playerName = roll.playerName || roller?.name || 'Jugador';
      const dieCount = Math.max(1, roll.values?.length || 1);

      // Anchor token at startPos immediately so it never teleports before walking!
      setDisplayPositions((prev) => ({
        ...prev,
        [playerId]: resolution.startPos,
      }));

      // 1) Dice spin (0 -> 800ms)
      const randomFaces = () =>
        Array.from({ length: dieCount }, () => Math.floor(Math.random() * 6) + 1);

      setRollOverlay({
        phase: 'spinning',
        playerId,
        playerName,
        characterId,
        diceType: roll.diceType,
        values: randomFaces(),
        total: null,
      });

      spinIntervalRef.current = setInterval(() => {
        setRollOverlay((prev) =>
          prev && prev.phase === 'spinning'
            ? { ...prev, values: randomFaces() }
            : prev
        );
      }, 95);

      const finishAll = () => {
        clearAnimTimers();
        setRollingSafe(false);
        setRollOverlay(null);
        setIsSpecialJumpAnim(false);
        setHoppingPlayer(null);

        const evList = resolution.events || [];
        const types = evList.map((e) => e.type);
        if (types.includes('win')) {
          sound.playWinFanfare();
          const winEv = evList.find((e) => e.type === 'win');
          showEventPopup('win', winEv?.message, 2300);
        } else if (types.includes('swap')) {
          sound.playSwap();
          const swapEv = evList.find((e) => e.type === 'swap');
          showEventPopup('swap', swapEv?.message, 2200);
        } else if (types.includes('shield_saved')) {
          sound.playShield();
          const shEv = evList.find((e) => e.type === 'shield_saved');
          showEventPopup('shield_saved', shEv?.message, 2100);
        } else if (types.includes('freed_well') || types.includes('freed_jail')) {
          sound.playSuccess();
          const fEv = evList.find((e) => e.type === 'freed_well' || e.type === 'freed_jail');
          showEventPopup(fEv.type, fEv.message, 2100);
        } else if (
          types.includes('venta') ||
          types.includes('pozo') ||
          types.includes('carcel')
        ) {
          sound.playBadSquare();
          const badEv = evList.find((e) => ['venta', 'pozo', 'carcel'].includes(e.type));
          showEventPopup(badEv.type, badEv.message, 2100);
        } else if (types.includes('dados')) {
          sound.playBridge();
          const dEv = evList.find((e) => e.type === 'dados');
          showEventPopup('dados', dEv.message, 1900);
        }

        setDisplayPositions((prev) => {
          const copy = { ...prev, [playerId]: resolution.finalPosition };
          if (resolution.swaps && resolution.swaps.length > 0) {
            for (const sw of resolution.swaps) {
              copy[sw.occupantId] = sw.occupantTo;
            }
          }
          return copy;
        });
      };

      // 2) Reveal rolled number (800 -> 1400ms)
      animTimersRef.current.push(
        setTimeout(() => {
          if (spinIntervalRef.current) {
            clearInterval(spinIntervalRef.current);
            spinIntervalRef.current = null;
          }
          sound.playSuccess();
          setRollOverlay({
            phase: 'reveal',
            playerId,
            playerName,
            characterId,
            diceType: roll.diceType,
            values: roll.values || [roll.total],
            total: roll.total,
          });
        }, 800)
      );

      // 3) Step-by-step walk segments (including chained Pato repeats!)
      const segments =
        Array.isArray(resolution.walkSegments) && resolution.walkSegments.length > 0
          ? resolution.walkSegments
          : (resolution.walkSteps || []).length > 0
            ? [{ kind: 'walk', steps: resolution.walkSteps, message: null }]
            : [];

      const stepMs = 220;
      let cursorMs = 1400;

      if (segments.length > 0) {
        animTimersRef.current.push(
          setTimeout(() => setRollOverlay(null), cursorMs)
        );
      }

      for (const seg of segments) {
        if (seg.kind === 'pato') {
          const bannerAt = cursorMs;
          animTimersRef.current.push(
            setTimeout(() => {
              sound.playOca();
              showEventPopup('oca', seg.message, 1800);
            }, bannerAt)
          );
          cursorMs += 580; // Pause briefly so players see the Pato repeat!
        }

        for (const sq of seg.steps || []) {
          const at = cursorMs;
          animTimersRef.current.push(
            setTimeout(() => {
              hopSeqRef.current += 1;
              setHoppingPlayer({ id: playerId, seq: hopSeqRef.current });
              setDisplayPositions((prev) => ({ ...prev, [playerId]: sq }));
              sound.playStep();
            }, at)
          );
          cursorMs += stepMs;
        }
      }

      cursorMs += 160;

      // 4) Special jump (Laberinto / Muerte)
      const specialJump = resolution.specialJump || null;
      if (specialJump) {
        const atBanner = cursorMs;
        animTimersRef.current.push(
          setTimeout(() => {
            if (specialJump.type === 'muerte') sound.playDeath();
            else sound.playBadSquare();
            const fullMsg =
              (resolution.events || []).find((e) => e.type === specialJump.type)?.message ||
              specialJump.message;
            showEventPopup(specialJump.type, fullMsg, 2000);
          }, atBanner)
        );
        animTimersRef.current.push(
          setTimeout(() => {
            setIsSpecialJumpAnim(true);
            setDisplayPositions((prev) => ({ ...prev, [playerId]: specialJump.to }));
          }, atBanner + 500)
        );
        const doneMs = atBanner + 500 + 480;
        animTimersRef.current.push(setTimeout(finishAll, doneMs));
        animTimersRef.current.push(setTimeout(finishAll, doneMs + 900));
      } else {
        const doneMs = Math.max(1700, cursorMs);
        animTimersRef.current.push(setTimeout(finishAll, doneMs));
        animTimersRef.current.push(setTimeout(finishAll, doneMs + 900));
      }
    };

    const onGameEvent = (ev) => {
      if (!ev) return;
      if (ev.type === 'trampa') sound.playBadSquare();
      if (ev.type === 'shop' || ev.type === 'minigame_prize') sound.playCoin();
      if (['trampa', 'shop', 'dado_doble', 'dado_trucado', 'minigame_prize'].includes(ev.type)) {
        showEventPopup(ev.type, ev.message, ev.type === 'minigame_prize' ? 2400 : 1900);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:state', onRoomState);
    socket.on('game:rolled', onRolled);
    socket.on('game:event', onGameEvent);

    return () => {
      clearAnimTimers();
      if (eventTimerRef.current) clearTimeout(eventTimerRef.current);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:state', onRoomState);
      socket.off('game:rolled', onRolled);
      socket.off('game:event', onGameEvent);
    };
  }, [showEventPopup]);

  const emitAck = useCallback((event, payload = {}) => {
    return new Promise((resolve) => {
      socket.emit(event, payload, (res) => resolve(res));
    });
  }, []);

  const handleToggleTheme = () => {
    sound.playClick();
    setDarkMode((d) => !d);
  };

  const handleToggleSfx = () => {
    const next = sound.toggleSfx();
    setSfxMuted(next);
  };

  const handleToggleMusic = () => {
    const next = sound.toggleMusic();
    setMusicMuted(next);
  };

  const handleCreateRoom = async (nickname) => {
    sound.unlock();
    const res = await emitAck('room:create', { nickname });
    if (res?.ok && res.playerId) {
      sessionRef.current = { code: res.code, playerId: res.playerId };
      setLocalPlayerId(res.playerId);
    }
    return res;
  };
  const handleJoinRoom = async (code, nickname) => {
    sound.unlock();
    const res = await emitAck('room:join', { code, nickname });
    if (res?.ok && res.playerId) {
      sessionRef.current = { code: res.code, playerId: res.playerId };
      setLocalPlayerId(res.playerId);
    }
    return res;
  };
  const handleLeave = () => {
    clearAnimTimers();
    sessionRef.current = { code: null, playerId: null };
    socket.emit('room:leave');
    setRoom(null);
    setDisplayPositions({});
    setRollOverlay(null);
    setEventPopup(null);
    setHoppingPlayer(null);
    setRollingSafe(false);
  };

  const handleMinigameProgress = useCallback((payload) => {
    socket.emit('minigame:progress', payload);
  }, []);

  const handleMinigameSubmit = useCallback((payload) => {
    socket.emit('minigame:submit', payload);
  }, []);

  const audioProps = {
    musicMuted,
    onToggleMusic: handleToggleMusic,
    sfxMuted,
    onToggleSfx: handleToggleSfx,
    muted: sfxMuted,
    onToggleMute: handleToggleSfx,
  };

  if (!room) {
    return (
      <HomeScreen
        connected={connected}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        {...audioProps}
      />
    );
  }

  if (room.phase === 'lobby') {
    return (
      <LobbyScreen
        room={room}
        localPlayerId={localPlayerId}
        onUpdateConfig={(cfg) => emitAck('room:updateConfig', cfg)}
        onSelectCharacter={(characterId) => emitAck('room:selectCharacter', { characterId })}
        onAddBot={() => emitAck('room:addBot')}
        onRemoveBot={(botId) => emitAck('room:removeBot', { botId })}
        onStart={() => emitAck('room:start')}
        onLeave={handleLeave}
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        {...audioProps}
      />
    );
  }

  if (room.phase === 'turn_order') {
    return (
      <TurnOrderScreen
        room={room}
        localPlayerId={localPlayerId}
        onRollTurnOrder={() => emitAck('game:rollTurnOrder')}
        onLeave={handleLeave}
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        {...audioProps}
      />
    );
  }

  if (room.phase === 'minigame') {
    return (
      <MinigameHost
        room={room}
        localPlayerId={localPlayerId}
        onProgress={handleMinigameProgress}
        onSubmit={handleMinigameSubmit}
        {...audioProps}
      />
    );
  }

  if (room.phase === 'finished') {
    return (
      <VictoryScreen
        room={room}
        onPlayAgain={() => emitAck('room:playAgain')}
        onLeave={handleLeave}
      />
    );
  }

  return (
    <GameScreen
      room={room}
      localPlayerId={localPlayerId}
      displayPositions={displayPositions}
      rolling={rolling}
      rollOverlay={rollOverlay}
      eventPopup={eventPopup}
      hoppingPlayer={hoppingPlayer}
      isSpecialJumpAnim={isSpecialJumpAnim}
      boardReady={boardReady}
      onRoll={(opts) => emitAck('game:roll', opts)}
      onUseItem={(opts) => emitAck('game:useItem', opts)}
      onBuyItem={(itemId) => emitAck('game:buyItem', { itemId })}
      onLeave={handleLeave}
      darkMode={darkMode}
      onToggleTheme={handleToggleTheme}
      {...audioProps}
    />
  );
}
