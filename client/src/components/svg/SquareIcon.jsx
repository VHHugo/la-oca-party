import React from 'react';

/**
 * Flat geometric SVG icons for special board squares.
 * Works both inside the SVG spiral board and inside UI badges.
 */
export function SquareIcon({ type, size = 24 }) {
  const s = '#1A1917';
  switch (type) {
    case 'oca':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <path d="M9 24 C9 16, 22 16, 22 24 Z" fill="#FFFDF7" stroke={s} strokeWidth="2" />
          <path d="M13 21 L13 10 C13 6, 20 6, 20 10 L20 21" fill="#FFFDF7" stroke={s} strokeWidth="2" />
          <polygon points="20,9 28,11 20,13.5" fill="#E76F51" stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="17.5" cy="9.5" r="1.4" fill={s} />
        </svg>
      );
    case 'puente':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <rect x="3" y="14" width="26" height="4" fill="#C84B31" stroke={s} strokeWidth="1.8" />
          <path d="M4 25 L4 18 L10 18 Q16 11 22 18 L28 18 L28 25 L23 25 L23 22 Q16 16 9 22 L9 25 Z" fill="#E9B44C" stroke={s} strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="3" y="10" width="26" height="3" fill="#2A9D8F" stroke={s} strokeWidth="1.4" />
        </svg>
      );
    case 'dados':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <rect x="4" y="10" width="14" height="14" rx="2.5" fill="#FFFDF7" stroke={s} strokeWidth="1.8" />
          <circle cx="8" cy="14" r="1.5" fill={s} />
          <circle cx="14" cy="20" r="1.5" fill={s} />
          <rect x="14" y="6" width="14" height="14" rx="2.5" fill="#E9B44C" stroke={s} strokeWidth="1.8" />
          <circle cx="18" cy="10" r="1.4" fill={s} />
          <circle cx="21" cy="13" r="1.4" fill={s} />
          <circle cx="24" cy="16" r="1.4" fill={s} />
        </svg>
      );
    case 'posada':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <polygon points="16,4 4,14 28,14" fill="#C84B31" stroke={s} strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="7" y="14" width="18" height="13" fill="#FFFDF7" stroke={s} strokeWidth="1.8" />
          <rect x="13" y="19" width="6" height="8" fill="#E9B44C" stroke={s} strokeWidth="1.6" />
        </svg>
      );
    case 'pozo':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <ellipse cx="16" cy="13" rx="11" ry="4.5" fill="#1E293B" stroke={s} strokeWidth="2" />
          <path d="M5 13 L5 23 A11 4.5 0 0 0 27 23 L27 13" fill="#64748B" stroke={s} strokeWidth="2" />
          <ellipse cx="16" cy="13" rx="7" ry="2.2" fill="#0F172A" />
        </svg>
      );
    case 'laberinto':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <rect x="4" y="4" width="24" height="24" fill="#E9B44C" stroke={s} strokeWidth="2" />
          <path d="M9 28 L9 9 L23 9 L23 23 L14 23 L14 14 L18 14" fill="none" stroke={s} strokeWidth="2.4" strokeLinecap="square" />
        </svg>
      );
    case 'carcel':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <rect x="5" y="5" width="22" height="22" fill="#475569" stroke={s} strokeWidth="2" />
          <line x1="10" y1="5" x2="10" y2="27" stroke="#E2E8F0" strokeWidth="2.4" />
          <line x1="16" y1="5" x2="16" y2="27" stroke="#E2E8F0" strokeWidth="2.4" />
          <line x1="22" y1="5" x2="22" y2="27" stroke="#E2E8F0" strokeWidth="2.4" />
          <line x1="5" y1="16" x2="27" y2="16" stroke={s} strokeWidth="2.2" />
        </svg>
      );
    case 'muerte':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <path d="M8 14 C8 6, 24 6, 24 14 C24 18, 21 20, 21 23 L21 26 L11 26 L11 23 C11 20, 8 18, 8 14 Z" fill="#FFFDF7" stroke={s} strokeWidth="2" />
          <circle cx="13" cy="14.5" r="2.6" fill={s} />
          <circle cx="19" cy="14.5" r="2.6" fill={s} />
          <line x1="14" y1="22" x2="14" y2="25.5" stroke={s} strokeWidth="1.6" />
          <line x1="18" y1="22" x2="18" y2="25.5" stroke={s} strokeWidth="1.6" />
        </svg>
      );
    case 'meta':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <polygon
            points="16,3 20,12 29,12 22,18 25,28 16,22 7,28 10,18 3,12 12,12"
            fill="#E9B44C"
            stroke={s}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'salida':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <polygon points="8,6 26,16 8,26" fill="#2D6A4F" stroke={s} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    default:
      return null;
  }
}
