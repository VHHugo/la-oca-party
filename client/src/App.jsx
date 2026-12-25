import React, { useCallback, useEffect, useRef, useState } from 'react';
import { socket } from './utils/socket.js';
import { sound } from './utils/sound.js';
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
  const [muted, setMuted] = useState(sound.isMuted());
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('la_oca_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const animTimersRef = useRef([]);
  const rollingRef = useRef(false);
  const sessionRef = useRef({ code: null, playerId: null });

  const setRollingSafe = (val) => {
    rollingRef.current = val;
    setRolling(val);
  };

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
      setRoom(nextRoom);
      // Sync display positions whenever not actively stepping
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
      sound.playDiceRoll();

      const steps = resolution.steps || [];
      const playerId = roll.playerId;

      const finishAnim = () => {
        clearAnimTimers();
        setRollingSafe(false);
        // Play thematic sound for final event
        const types = (resolution.events || []).map((e) => e.type);
        if (types.includes('win')) sound.playWinFanfare();
        else if (types.includes('shield_saved')) sound.playShield();
        else if (types.includes('muerte')) sound.playDeath();
        else if (types.includes('oca')) sound.playOca();
        else if (types.includes('puente') || types.includes('dados')) sound.playBridge();
        else if (types.includes('swap')) sound.playSwap();
        else if (
          types.includes('posada') ||
          types.includes('pozo') ||
          types.includes('carcel') ||
          types.includes('laberinto')
        ) {
          sound.playBadSquare();
        }

        // Always sync final active position + any swap target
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

      if (steps.length === 0) {
        animTimersRef.current.push(setTimeout(finishAnim, 550));
        return;
      }

      steps.forEach((sq, i) => {
        const t = setTimeout(() => {
          setDisplayPositions((prev) => ({ ...prev, [playerId]: sq }));
          sound.playStep();
        }, 280 + i * 125);
        animTimersRef.current.push(t);
      });

      const endDelay = Math.min(2800, 340 + steps.length * 125);
      animTimersRef.current.push(setTimeout(finishAnim, endDelay));
      // Hard safety fallback so rollingRef can never stay stuck true
      animTimersRef.current.push(setTimeout(() => setRollingSafe(false), 3200));
    };

    const onGameEvent = (ev) => {
      if (ev.type === 'trampa') sound.playBadSquare();
      if (ev.type === 'shop') sound.playCoin();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:state', onRoomState);
    socket.on('game:rolled', onRolled);
    socket.on('game:event', onGameEvent);

    return () => {
      clearAnimTimers();
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:state', onRoomState);
      socket.off('game:rolled', onRolled);
      socket.off('game:event', onGameEvent);
    };
  }, []);

  const emitAck = useCallback((event, payload = {}) => {
    return new Promise((resolve) => {
      socket.emit(event, payload, (res) => resolve(res));
    });
  }, []);

  const handleToggleTheme = () => {
    sound.playClick();
    setDarkMode((d) => !d);
  };

  const handleToggleMute = () => {
    const next = sound.toggleMute();
    setMuted(next);
  };

  const handleCreateRoom = async (nickname) => {
    const res = await emitAck('room:create', { nickname });
    if (res?.ok && res.playerId) {
      sessionRef.current = { code: res.code, playerId: res.playerId };
      setLocalPlayerId(res.playerId);
    }
    return res;
  };
  const handleJoinRoom = async (code, nickname) => {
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
    setRollingSafe(false);
  };

  const handleMinigameProgress = useCallback((score) => {
    socket.emit('minigame:progress', { score });
  }, []);

  const handleMinigameSubmit = useCallback((score, meta = {}) => {
    socket.emit('minigame:submit', { score, meta });
  }, []);

  if (!room) {
    return (
      <HomeScreen
        connected={connected}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        muted={muted}
        onToggleMute={handleToggleMute}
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
        muted={muted}
        onToggleMute={handleToggleMute}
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
        muted={muted}
        onToggleMute={handleToggleMute}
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
      onRoll={(opts) => emitAck('game:roll', opts)}
      onUseItem={(opts) => emitAck('game:useItem', opts)}
      onBuyItem={() => emitAck('game:buyItem')}
      onLeave={handleLeave}
      darkMode={darkMode}
      onToggleTheme={handleToggleTheme}
      muted={muted}
      onToggleMute={handleToggleMute}
    />
  );
}
