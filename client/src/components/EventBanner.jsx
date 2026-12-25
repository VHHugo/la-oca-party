import React from 'react';

const EVENT_STYLES = {
  swap: { title: '¡CHOQUE!', icon: '💥', bg: '#C84B31', fg: '#FFFDF7' },
  oca: { title: '¡PATO! AVANZA DE NUEVO', icon: '🦆', bg: '#E9B44C', fg: '#1A1917' },
  dados: { title: '¡DADOS! VUELVES A TIRAR', icon: '🎲', bg: '#2A9D8F', fg: '#FFFDF7' },
  venta: { title: 'LA VENTA', icon: '🏠', bg: '#B85D3B', fg: '#FFFDF7' },
  posada: { title: 'LA VENTA', icon: '🏠', bg: '#B85D3B', fg: '#FFFDF7' },
  pozo: { title: '¡ATRAPADO EN EL POZO!', icon: '🕳️', bg: '#334155', fg: '#FFFDF7' },
  laberinto: { title: 'EL LABERINTO', icon: '🌀', bg: '#B85D3B', fg: '#FFFDF7' },
  carcel: { title: '¡ATRAPADO EN LA CÁRCEL!', icon: '⛓️', bg: '#334155', fg: '#FFFDF7' },
  muerte: { title: '¡LA MUERTE!', icon: '💀', bg: '#B53824', fg: '#FFFDF7' },
  bounce: { title: '¡REBOTE EN LA META!', icon: '↩️', bg: '#E9B44C', fg: '#1A1917' },
  shield_saved: { title: '¡ESCUDO SALVADOR!', icon: '🛡️', bg: '#2A9D8F', fg: '#FFFDF7' },
  freed_well: { title: '¡RESCATE!', icon: '🤝', bg: '#2D6A4F', fg: '#FFFDF7' },
  freed_jail: { title: '¡RESCATE!', icon: '🔓', bg: '#2D6A4F', fg: '#FFFDF7' },
  trampa: { title: '¡TRAMPA AL LÍDER!', icon: '🪤', bg: '#B53824', fg: '#FFFDF7' },
  dado_doble: { title: '¡DADO DOBLE!', icon: '🎲', bg: '#E9B44C', fg: '#1A1917' },
  dado_trucado: { title: '¡DADO TRUCADO!', icon: '🎯', bg: '#2D6A4F', fg: '#FFFDF7' },
  shop: { title: '¡COMPRA EN TIENDA!', icon: '🛒', bg: '#E9B44C', fg: '#1A1917' },
  minigame_prize: { title: '¡PREMIOS DEL MINIJUEGO!', icon: '🏆', bg: '#E9B44C', fg: '#1A1917' },
  win: { title: '¡VICTORIA!', icon: '👑', bg: '#2D6A4F', fg: '#FFFDF7' },
};

/**
 * Printed Mexican board-game style event banner/popup.
 * Non-blocking (pointer-events-none) so controls stay responsive.
 */
export function EventBanner({ event }) {
  if (!event || !event.message) return null;
  const style = EVENT_STYLES[event.type] || {
    title: 'AVISO',
    icon: '📣',
    bg: '#E9B44C',
    fg: '#1A1917',
  };

  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 flex justify-center z-30">
      <div
        key={event.key || event.message}
        className="w-full max-w-xs rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 animate-pop"
        style={{
          backgroundColor: style.bg,
          color: style.fg,
          border: '3px solid #1A1917',
          boxShadow: '4px 4px 0px #1A1917',
        }}
      >
        <div
          className="w-9 h-9 rounded-lg border-2 border-[#1A1917] flex items-center justify-center text-xl shrink-0"
          style={{ backgroundColor: '#FFFDF7' }}
        >
          {style.icon}
        </div>
        <div className="min-w-0 flex-1 text-left">
          <div className="font-poster text-xs tracking-wide leading-tight">{style.title}</div>
          <div className="text-[11px] font-bold leading-snug mt-0.5 opacity-95">
            {event.message}
          </div>
        </div>
      </div>
    </div>
  );
}
