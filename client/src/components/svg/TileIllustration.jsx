import React from 'react';

const INK = '#1A1917';
const CREAM = '#FFFDF7';
const RED = '#C84B31';
const OCRE = '#E9B44C';
const TURQ = '#2A9D8F';
const NOPAL = '#2D6A4F';
const BLUE = '#1D4ED8';
const BROWN = '#7D4E2D';

/**
 * Engraving-style flat 2D SVG illustrations for EVERY tile (1..62) on the board.
 * Special squares faithfully mirror the traditional Mexican board photos.
 * Normal squares cycle through rich folk motifs so NO tile is ever empty.
 */
export function TileIllustration({ num, type, size = 32 }) {
  const renderIcon = () => {
    // Special squares first
    if (type === 'oca') {
      return (
        <g>
          {/* Flying goose / oca */}
          <path d="M5 17 Q12 6 19 14 L27 11 L21 18 Q16 25 8 22 Z" fill={CREAM} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M11 16 Q13 5 20 8 Q17 13 15 16" fill="#E8DCC6" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="24,10 30,9.5 25,13.5" fill="#E76F51" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="22.5" cy="11.5" r="1.2" fill={INK} />
        </g>
      );
    }
    if (type === 'puente') {
      return (
        <g>
          <rect x="2" y="13" width="28" height="4" fill={RED} stroke={INK} strokeWidth="1.6" />
          <path d="M3 26 L3 17 L9 17 Q16 10 23 17 L29 17 L29 26 L23 26 L23 22 Q16 16 9 22 L9 26 Z" fill={OCRE} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M5 26 Q16 22 27 26" fill="none" stroke={TURQ} strokeWidth="2.5" />
          <rect x="3" y="9" width="26" height="3" fill={CREAM} stroke={INK} strokeWidth="1.3" />
        </g>
      );
    }
    if (type === 'dados') {
      return (
        <g>
          <rect x="3" y="11" width="14" height="14" rx="2.5" fill={CREAM} stroke={INK} strokeWidth="1.8" />
          <circle cx="7" cy="15" r="1.5" fill={INK} />
          <circle cx="13" cy="21" r="1.5" fill={INK} />
          <circle cx="10" cy="18" r="1.4" fill={RED} />
          <rect x="14" y="6" width="15" height="15" rx="2.5" fill={OCRE} stroke={INK} strokeWidth="1.8" />
          <circle cx="18" cy="10" r="1.4" fill={INK} />
          <circle cx="25" cy="10" r="1.4" fill={INK} />
          <circle cx="18" cy="17" r="1.4" fill={INK} />
          <circle cx="25" cy="17" r="1.4" fill={INK} />
          <circle cx="21.5" cy="13.5" r="1.4" fill={INK} />
        </g>
      );
    }
    if (type === 'posada') {
      return (
        <g>
          <polygon points="16,4 3,13 29,13" fill={RED} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="5" y="13" width="22" height="14" fill={CREAM} stroke={INK} strokeWidth="1.8" />
          <rect x="12" y="18" width="8" height="9" fill={BROWN} stroke={INK} strokeWidth="1.6" />
          <rect x="7" y="16" width="3.5" height="4" fill={OCRE} stroke={INK} strokeWidth="1.2" />
          <rect x="21.5" y="16" width="3.5" height="4" fill={OCRE} stroke={INK} strokeWidth="1.2" />
          <line x1="6" y1="11.5" x2="26" y2="11.5" stroke={OCRE} strokeWidth="1.6" />
        </g>
      );
    }
    if (type === 'pozo') {
      return (
        <g>
          <path d="M5 13 L5 26 A11 4 0 0 0 27 26 L27 13" fill="#64748B" stroke={INK} strokeWidth="1.8" />
          <ellipse cx="16" cy="13" rx="11" ry="4" fill="#1E293B" stroke={INK} strokeWidth="1.8" />
          <path d="M7 13 L7 5 L25 5 L25 13" fill="none" stroke={BROWN} strokeWidth="2.2" />
          <rect x="13" y="9" width="6" height="5" fill={OCRE} stroke={INK} strokeWidth="1.3" />
          <line x1="16" y1="5" x2="16" y2="9" stroke={INK} strokeWidth="1.5" />
        </g>
      );
    }
    if (type === 'laberinto') {
      return (
        <g>
          <rect x="4" y="4" width="24" height="24" rx="4" fill={OCRE} stroke={INK} strokeWidth="1.8" />
          <path d="M8 28 L8 8 L24 8 L24 23 L12 23 L12 12 L20 12 L20 19 L16 19" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="square" />
        </g>
      );
    }
    if (type === 'carcel') {
      return (
        <g>
          <rect x="4" y="5" width="24" height="22" fill="#334155" stroke={INK} strokeWidth="1.8" />
          <line x1="9" y1="5" x2="9" y2="27" stroke={CREAM} strokeWidth="2.2" />
          <line x1="16" y1="5" x2="16" y2="27" stroke={CREAM} strokeWidth="2.2" />
          <line x1="23" y1="5" x2="23" y2="27" stroke={CREAM} strokeWidth="2.2" />
          <line x1="4" y1="16" x2="28" y2="16" stroke={INK} strokeWidth="2.4" />
          <circle cx="16" cy="16" r="2.2" fill={OCRE} stroke={INK} strokeWidth="1.2" />
        </g>
      );
    }
    if (type === 'muerte') {
      return (
        <g>
          <path d="M8 14 C8 5, 24 5, 24 14 C24 19, 21 20, 21 23 L21 27 L11 27 L11 23 C11 20, 8 19, 8 14 Z" fill={CREAM} stroke={INK} strokeWidth="1.8" />
          <circle cx="12.5" cy="14" r="2.6" fill={INK} />
          <circle cx="19.5" cy="14" r="2.6" fill={INK} />
          <polygon points="16,16.5 14.2,20 17.8,20" fill={INK} />
          <line x1="13.5" y1="23" x2="13.5" y2="27" stroke={INK} strokeWidth="1.5" />
          <line x1="16" y1="23" x2="16" y2="27" stroke={INK} strokeWidth="1.5" />
          <line x1="18.5" y1="23" x2="18.5" y2="27" stroke={INK} strokeWidth="1.5" />
        </g>
      );
    }

    // Specific iconic squares inspired by the 2 uploaded Mexican board photos
    switch (num) {
      case 1: // Fuente mexicana (fountain)
        return (
          <g>
            <ellipse cx="16" cy="24" rx="11" ry="4" fill={TURQ} stroke={INK} strokeWidth="1.6" />
            <rect x="13" y="13" width="6" height="10" fill={CREAM} stroke={INK} strokeWidth="1.6" />
            <path d="M16 13 Q9 6 7 19" fill="none" stroke="#E0F2FE" strokeWidth="2.2" />
            <path d="M16 13 Q23 6 25 19" fill="none" stroke="#E0F2FE" strokeWidth="2.2" />
          </g>
        );
      case 2: // Piña y frutas (tropical fruit)
        return (
          <g>
            <path d="M12 10 L16 4 L20 10" fill={NOPAL} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <ellipse cx="16" cy="19" rx="7" ry="8" fill={OCRE} stroke={INK} strokeWidth="1.8" />
            <line x1="11" y1="16" x2="21" y2="22" stroke={INK} strokeWidth="1.2" />
            <line x1="21" y1="16" x2="11" y2="22" stroke={INK} strokeWidth="1.2" />
          </g>
        );
      case 8: // Sombrero charro
        return (
          <g>
            <ellipse cx="16" cy="20" rx="13" ry="5" fill={OCRE} stroke={INK} strokeWidth="1.8" />
            <path d="M10 19 L12 8 Q16 5 20 8 L22 19 Z" fill={RED} stroke={INK} strokeWidth="1.7" />
            <rect x="10" y="16" width="12" height="3" fill={CREAM} stroke={INK} strokeWidth="1.2" />
          </g>
        );
      case 13: // Tren antiguo (train)
        return (
          <g>
            <rect x="5" y="13" width="20" height="10" fill={RED} stroke={INK} strokeWidth="1.7" />
            <rect x="17" y="7" width="8" height="6" fill={OCRE} stroke={INK} strokeWidth="1.6" />
            <rect x="7" y="8" width="4" height="5" fill={INK} />
            <circle cx="10" cy="24" r="3.2" fill={INK} />
            <circle cx="20" cy="24" r="3.2" fill={INK} />
          </g>
        );
      case 28: // Pirámide maya
        return (
          <g>
            <polygon points="3,26 16,6 29,26" fill={OCRE} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
            <line x1="7" y1="20" x2="25" y2="20" stroke={INK} strokeWidth="1.5" />
            <line x1="10" y1="15" x2="22" y2="15" stroke={INK} strokeWidth="1.5" />
            <rect x="13" y="20" width="6" height="6" fill={BROWN} stroke={INK} strokeWidth="1.3" />
          </g>
        );
      case 29: // Tigre / Jaguar
        return (
          <g>
            <circle cx="10" cy="11" r="4" fill={OCRE} stroke={INK} strokeWidth="1.6" />
            <circle cx="22" cy="11" r="4" fill={OCRE} stroke={INK} strokeWidth="1.6" />
            <circle cx="16" cy="18" r="9" fill={OCRE} stroke={INK} strokeWidth="1.8" />
            <circle cx="12.5" cy="16.5" r="1.6" fill={INK} />
            <circle cx="19.5" cy="16.5" r="1.6" fill={INK} />
            <polygon points="16,19 14,22 18,22" fill={RED} />
          </g>
        );
      case 30: // Pez rojo
        return (
          <g>
            <ellipse cx="14" cy="16" rx="9" ry="6" fill={RED} stroke={INK} strokeWidth="1.8" />
            <polygon points="22,16 29,10 29,22" fill={OCRE} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <circle cx="10" cy="14.5" r="1.6" fill={CREAM} />
            <circle cx="10" cy="14.5" r="0.8" fill={INK} />
          </g>
        );
      case 56: // Avión biplano
        return (
          <g>
            <rect x="4" y="13" width="24" height="5" rx="2" fill={OCRE} stroke={INK} strokeWidth="1.6" />
            <rect x="10" y="7" width="12" height="17" rx="3" fill={RED} stroke={INK} strokeWidth="1.6" />
            <circle cx="16" cy="15.5" r="2.2" fill={CREAM} stroke={INK} strokeWidth="1.2" />
          </g>
        );
      default:
        break;
    }

    // Rich cycling folk motifs for all remaining normal squares
    const motif = num % 16;
    switch (motif) {
      case 0: // Nopal
        return (
          <g>
            <ellipse cx="10" cy="17" rx="3.5" ry="5.5" transform="rotate(-20 10 17)" fill={NOPAL} stroke={INK} strokeWidth="1.5" />
            <ellipse cx="22" cy="17" rx="3.5" ry="5.5" transform="rotate(20 22 17)" fill={NOPAL} stroke={INK} strokeWidth="1.5" />
            <rect x="11" y="9" width="10" height="17" rx="5" fill={NOPAL} stroke={INK} strokeWidth="1.7" />
            <circle cx="16" cy="7.5" r="2.8" fill={RED} stroke={INK} strokeWidth="1.3" />
          </g>
        );
      case 1: // Sol Azteca
        return (
          <g>
            <circle cx="16" cy="16" r="7" fill={OCRE} stroke={INK} strokeWidth="1.7" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={a} x1="16" y1="4" x2="16" y2="7" stroke={INK} strokeWidth="2.2" transform={`rotate(${a} 16 16)`} />
            ))}
            <circle cx="16" cy="16" r="3" fill={RED} stroke={INK} strokeWidth="1.2" />
          </g>
        );
      case 2: // Guitarra
        return (
          <g>
            <line x1="20" y1="6" x2="26" y2="12" stroke={INK} strokeWidth="2" />
            <path d="M22 9 L14 17" stroke={BROWN} strokeWidth="3.5" />
            <circle cx="12" cy="20" r="6" fill={OCRE} stroke={INK} strokeWidth="1.7" />
            <circle cx="12" cy="20" r="2" fill={INK} />
          </g>
        );
      case 3: // Barco velero
        return (
          <g>
            <polygon points="16,5 16,20 7,20" fill={CREAM} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <polygon points="17,8 26,20 17,20" fill={OCRE} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M5 22 L27 22 L23 27 L9 27 Z" fill={RED} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        );
      case 4: // Flor cempasúchil
        return (
          <g>
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <circle key={a} cx="16" cy="9" r="4.2" fill={OCRE} stroke={INK} strokeWidth="1.3" transform={`rotate(${a} 16 16)`} />
            ))}
            <circle cx="16" cy="16" r="4.5" fill={RED} stroke={INK} strokeWidth="1.5" />
          </g>
        );
      case 5: // Piñata estrella
        return (
          <g>
            <polygon points="16,3 19.5,11.5 28.5,11.5 21.5,17 24,26 16,21 8,26 10.5,17 3.5,11.5 12.5,11.5" fill={RED} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <circle cx="16" cy="15.5" r="4.2" fill={OCRE} stroke={INK} strokeWidth="1.3" />
          </g>
        );
      case 6: // Maracas
        return (
          <g>
            <line x1="11" y1="16" x2="7" y2="27" stroke={BROWN} strokeWidth="3" strokeLinecap="round" />
            <circle cx="12" cy="13" r="6" fill={OCRE} stroke={INK} strokeWidth="1.6" />
            <line x1="21" y1="16" x2="25" y2="27" stroke={BROWN} strokeWidth="3" strokeLinecap="round" />
            <circle cx="20" cy="13" r="6" fill={RED} stroke={INK} strokeWidth="1.6" />
          </g>
        );
      case 7: // Chile rojo
        return (
          <g>
            <path d="M19 6 C22 14, 18 25, 8 26 C11 21, 14 14, 14 7 Z" fill={RED} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M16 7 L19 3" stroke={NOPAL} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        );
      case 8: // Jarrón de barro
        return (
          <g>
            <rect x="11" y="5" width="10" height="4" rx="1" fill={BROWN} stroke={INK} strokeWidth="1.5" />
            <ellipse cx="16" cy="18" rx="9" ry="9" fill={RED} stroke={INK} strokeWidth="1.7" />
            <line x1="8" y1="18" x2="24" y2="18" stroke={OCRE} strokeWidth="2.4" />
          </g>
        );
      case 9: // Palma tropical
        return (
          <g>
            <path d="M16 27 Q14 19 16 11" fill="none" stroke={BROWN} strokeWidth="4" strokeLinecap="round" />
            <path d="M16 11 Q8 5 4 12" fill="none" stroke={NOPAL} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M16 11 Q24 5 28 12" fill="none" stroke={NOPAL} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M16 11 Q11 3 16 4" fill="none" stroke={NOPAL} strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      case 10: // Trompeta / Corneta
        return (
          <g>
            <rect x="4" y="13.5" width="16" height="5" fill={OCRE} stroke={INK} strokeWidth="1.6" />
            <polygon points="19,12 28,6 28,26 19,20" fill={OCRE} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          </g>
        );
      case 11: // Campana
        return (
          <g>
            <path d="M16 5 C10 5 8 11 8 18 L5 23 L27 23 L24 18 C24 11 22 5 16 5 Z" fill={OCRE} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
            <circle cx="16" cy="25" r="2.6" fill={INK} />
          </g>
        );
      case 12: // Ancla
        return (
          <g>
            <circle cx="16" cy="7" r="3" fill="none" stroke={INK} strokeWidth="2.2" />
            <line x1="16" y1="10" x2="16" y2="25" stroke={INK} strokeWidth="2.5" />
            <line x1="10" y1="14" x2="22" y2="14" stroke={INK} strokeWidth="2.5" />
            <path d="M7 20 A9 7 0 0 0 25 20" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 13: // Luna creciente
        return (
          <g>
            <path d="M19 5 A11 11 0 1 0 25 22 A9 9 0 1 1 19 5 Z" fill={CREAM} stroke={INK} strokeWidth="1.7" />
            <circle cx="22" cy="11" r="2.2" fill={OCRE} stroke={INK} strokeWidth="1.2" />
          </g>
        );
      case 14: // Corona / Premio
        return (
          <g>
            <polygon points="4,24 6,9 12,15 16,6 20,15 26,9 28,24" fill={OCRE} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
            <circle cx="16" cy="19" r="2" fill={RED} />
          </g>
        );
      default: // Agave / Maguey
        return (
          <g>
            <polygon points="16,4 19,24 13,24" fill={TURQ} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="8,8 16,24 11,24" fill={NOPAL} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="24,8 21,24 16,24" fill={NOPAL} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
            <rect x="8" y="23" width="16" height="4" fill={BROWN} stroke={INK} strokeWidth="1.4" />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 32 32" width={size} height={size} style={{ overflow: 'visible' }} aria-hidden="true">
      {renderIcon()}
    </svg>
  );
}
