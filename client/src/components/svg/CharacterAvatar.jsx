import React from 'react';

/**
 * Flat geometric 2D SVG illustrations for the 8 Mexican characters.
 * Solid ink strokes, no gradients, no blurs — printed board game look.
 */
export function CharacterAvatar({ characterId, size = 48, className = '' }) {
  const stroke = '#1A1917';
  const sw = 2.6;

  const renderArtwork = () => {
    switch (characterId) {
      case 'oca':
        return (
          <g>
            {/* Background disc */}
            <circle cx="32" cy="32" r="28" fill="#FFFDF7" stroke={stroke} strokeWidth={sw} />
            {/* Wing / body */}
            <path d="M16 42 C16 26, 46 26, 46 42 Z" fill="#F2E9DC" stroke={stroke} strokeWidth={sw} />
            {/* Neck & head */}
            <path d="M26 42 L26 20 C26 12, 39 12, 39 20 L39 42" fill="#FFFDF7" stroke={stroke} strokeWidth={sw} />
            {/* Orange beak */}
            <polygon points="39,18 52,21 39,25" fill="#E76F51" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            {/* Eye */}
            <circle cx="34" cy="18" r="2.2" fill={stroke} />
            {/* Scarf / neck ribbon */}
            <rect x="24" y="34" width="17" height="5" rx="2" fill="#E76F51" stroke={stroke} strokeWidth="2" />
          </g>
        );
      case 'ajolote':
        return (
          <g>
            <circle cx="32" cy="32" r="28" fill="#FFB3D1" stroke={stroke} strokeWidth={sw} />
            {/* External gills left */}
            <line x1="16" y1="24" x2="8" y2="20" stroke="#C2185B" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="15" y1="30" x2="6" y2="30" stroke="#C2185B" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="16" y1="36" x2="8" y2="40" stroke="#C2185B" strokeWidth="4.5" strokeLinecap="round" />
            {/* External gills right */}
            <line x1="48" y1="24" x2="56" y2="20" stroke="#C2185B" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="49" y1="30" x2="58" y2="30" stroke="#C2185B" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="48" y1="36" x2="56" y2="40" stroke="#C2185B" strokeWidth="4.5" strokeLinecap="round" />
            {/* Head */}
            <rect x="16" y="18" width="32" height="28" rx="14" fill="#E63980" stroke={stroke} strokeWidth={sw} />
            {/* Face highlight */}
            <rect x="20" y="25" width="24" height="17" rx="9" fill="#FF85B3" stroke="none" />
            {/* Eyes */}
            <circle cx="25" cy="30" r="2.6" fill={stroke} />
            <circle cx="39" cy="30" r="2.6" fill={stroke} />
            {/* Smile */}
            <path d="M27 36 Q32 41 37 36" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
      case 'luchador':
        return (
          <g>
            <circle cx="32" cy="32" r="28" fill="#1D4ED8" stroke={stroke} strokeWidth={sw} />
            {/* Mask base */}
            <path d="M18 32 C18 14, 46 14, 46 32 L44 48 Q32 54 20 48 Z" fill="#1E40AF" stroke={stroke} strokeWidth={sw} />
            {/* Gold forehead lightning/crown */}
            <polygon points="32,14 25,25 39,25" fill="#FACC15" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
            {/* Eye cutouts */}
            <ellipse cx="25" cy="31" rx="6" ry="4.5" fill="#F5CBA7" stroke="#FACC15" strokeWidth="2.2" />
            <ellipse cx="39" cy="31" rx="6" ry="4.5" fill="#F5CBA7" stroke="#FACC15" strokeWidth="2.2" />
            {/* Fierce eyes */}
            <circle cx="26" cy="31" r="2" fill={stroke} />
            <circle cx="38" cy="31" r="2" fill={stroke} />
            {/* Mouth cutout */}
            <rect x="25" y="40" width="14" height="7" rx="3" fill="#F5CBA7" stroke="#FACC15" strokeWidth="2" />
            <line x1="28" y1="43.5" x2="36" y2="43.5" stroke={stroke} strokeWidth="2" />
          </g>
        );
      case 'calavera':
        return (
          <g>
            <circle cx="32" cy="32" r="28" fill="#6D28D9" stroke={stroke} strokeWidth={sw} />
            {/* Skull */}
            <path d="M17 28 C17 12, 47 12, 47 28 C47 36, 42 40, 41 44 L41 49 L23 49 L23 44 C22 40, 17 36, 17 28 Z" fill="#FFFDF7" stroke={stroke} strokeWidth={sw} />
            {/* Marigold forehead dot */}
            <circle cx="32" cy="19" r="3.5" fill="#E9B44C" stroke={stroke} strokeWidth="1.6" />
            <circle cx="25" cy="20" r="1.8" fill="#E63980" />
            <circle cx="39" cy="20" r="1.8" fill="#E63980" />
            {/* Eye sockets */}
            <circle cx="25" cy="30" r="5" fill="#6D28D9" stroke={stroke} strokeWidth="2" />
            <circle cx="39" cy="30" r="5" fill="#6D28D9" stroke={stroke} strokeWidth="2" />
            <circle cx="25" cy="30" r="2" fill="#E9B44C" />
            <circle cx="39" cy="30" r="2" fill="#E9B44C" />
            {/* Nose */}
            <polygon points="32,33 29.5,38 34.5,38" fill={stroke} />
            {/* Teeth */}
            <line x1="27" y1="43" x2="27" y2="48" stroke={stroke} strokeWidth="2" />
            <line x1="32" y1="43" x2="32" y2="48" stroke={stroke} strokeWidth="2" />
            <line x1="37" y1="43" x2="37" y2="48" stroke={stroke} strokeWidth="2" />
          </g>
        );
      case 'xolo':
        return (
          <g>
            <circle cx="32" cy="32" r="28" fill="#E9B44C" stroke={stroke} strokeWidth={sw} />
            {/* Tall pointed ears */}
            <polygon points="18,30 14,10 27,22" fill="#7D3C27" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            <polygon points="46,30 50,10 37,22" fill="#7D3C27" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
            {/* Face */}
            <path d="M18 28 C18 20, 46 20, 46 28 L42 46 Q32 52 22 46 Z" fill="#B85D3B" stroke={stroke} strokeWidth={sw} />
            {/* Mohawk tuft */}
            <polygon points="28,21 32,14 36,21" fill="#FFFDF7" stroke={stroke} strokeWidth="1.8" />
            {/* Eyes */}
            <circle cx="26" cy="31" r="2.6" fill={stroke} />
            <circle cx="38" cy="31" r="2.6" fill={stroke} />
            {/* Snout & nose */}
            <ellipse cx="32" cy="40" rx="7" ry="5" fill="#D98B66" stroke={stroke} strokeWidth="2" />
            <polygon points="32,37 29,40 35,40" fill={stroke} />
          </g>
        );
      case 'nopal':
        return (
          <g>
            <circle cx="32" cy="32" r="28" fill="#95D5B2" stroke={stroke} strokeWidth={sw} />
            {/* Side pads */}
            <ellipse cx="16" cy="33" rx="6" ry="9" transform="rotate(-24 16 33)" fill="#2D6A4F" stroke={stroke} strokeWidth={sw} />
            <ellipse cx="48" cy="33" rx="6" ry="9" transform="rotate(24 48 33)" fill="#2D6A4F" stroke={stroke} strokeWidth={sw} />
            {/* Main pad */}
            <rect x="21" y="18" width="22" height="31" rx="11" fill="#2D6A4F" stroke={stroke} strokeWidth={sw} />
            {/* Tuna flower on top */}
            <circle cx="32" cy="15" r="5" fill="#C84B31" stroke={stroke} strokeWidth="2" />
            <circle cx="32" cy="15" r="2" fill="#E9B44C" />
            {/* Eyes */}
            <circle cx="28" cy="32" r="2.4" fill="#FFFDF7" stroke={stroke} strokeWidth="1.5" />
            <circle cx="36" cy="32" r="2.4" fill="#FFFDF7" stroke={stroke} strokeWidth="1.5" />
            {/* Tiny spines */}
            <line x1="25" y1="26" x2="23" y2="24" stroke="#1A1917" strokeWidth="1.6" />
            <line x1="39" y1="26" x2="41" y2="24" stroke="#1A1917" strokeWidth="1.6" />
            {/* Smile */}
            <path d="M28 39 Q32 42 36 39" fill="none" stroke="#FFFDF7" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'gallo':
        return (
          <g>
            <circle cx="32" cy="32" r="28" fill="#F4A261" stroke={stroke} strokeWidth={sw} />
            {/* Crest / comb */}
            <path d="M22 22 C20 12, 28 12, 29 17 C31 10, 39 10, 38 18 C43 13, 47 19, 41 24 Z" fill="#C84B31" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
            {/* Head */}
            <circle cx="32" cy="33" r="14" fill="#FFFDF7" stroke={stroke} strokeWidth={sw} />
            {/* Wattle */}
            <circle cx="35" cy="43" r="4.5" fill="#C84B31" stroke={stroke} strokeWidth="2" />
            {/* Beak */}
            <polygon points="41,30 53,34 41,38" fill="#E9B44C" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            {/* Eye */}
            <circle cx="35" cy="29" r="2.6" fill={stroke} />
            {/* Eyebrow */}
            <line x1="31" y1="25" x2="39" y2="27" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'jaguar':
      default:
        return (
          <g>
            <circle cx="32" cy="32" r="28" fill="#E9B44C" stroke={stroke} strokeWidth={sw} />
            {/* Round ears */}
            <circle cx="19" cy="18" r="6" fill="#C88D2A" stroke={stroke} strokeWidth={sw} />
            <circle cx="45" cy="18" r="6" fill="#C88D2A" stroke={stroke} strokeWidth={sw} />
            {/* Face */}
            <circle cx="32" cy="34" r="16" fill="#E9B44C" stroke={stroke} strokeWidth={sw} />
            {/* Spots */}
            <circle cx="24" cy="25" r="2.4" fill="#3B2F1D" />
            <circle cx="40" cy="25" r="2.4" fill="#3B2F1D" />
            <circle cx="32" cy="22" r="2" fill="#3B2F1D" />
            {/* Eyes */}
            <circle cx="26" cy="32" r="2.7" fill="#2D6A4F" stroke={stroke} strokeWidth="1.6" />
            <circle cx="38" cy="32" r="2.7" fill="#2D6A4F" stroke={stroke} strokeWidth="1.6" />
            {/* Muzzle */}
            <ellipse cx="32" cy="40" rx="8" ry="5.5" fill="#FFFDF7" stroke={stroke} strokeWidth="2" />
            <polygon points="32,37 29,40 35,40" fill={stroke} />
            <path d="M29 42 Q32 45 35 42" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      aria-label={characterId}
    >
      {renderArtwork()}
    </svg>
  );
}
