import React from 'react';

/**
 * Rich flat lithograph / lotería-style SVG medallions for the 8 Mexican characters.
 * Crisp ink strokes (#1A1917), 2-tone flat folk shading, zero blur/neon/gradients.
 */
export function CharacterAvatar({ characterId, size = 48, className = '' }) {
  const ink = '#1A1917';
  const cream = '#FFFDF7';

  const medallion = (bg, rim) => (
    <g>
      <circle cx="40" cy="40" r="36.5" fill={rim} stroke={ink} strokeWidth="3.2" />
      <circle cx="40" cy="40" r="32" fill={bg} stroke={ink} strokeWidth="2.2" />
      <circle cx="40" cy="40" r="29" fill="none" stroke={cream} strokeWidth="1.2" strokeDasharray="3 4" opacity="0.55" />
    </g>
  );

  const renderArtwork = () => {
    switch (characterId) {
      case 'oca':
        return (
          <g>
            {medallion('#2A9D8F', '#E9B44C')}
            {/* Rising sun arc */}
            <path d="M16 48 A24 24 0 0 1 64 48" fill="#E9B44C" stroke={ink} strokeWidth="1.8" opacity="0.9" />
            {/* Water ripple */}
            <path d="M12 56 Q26 51 40 56 Q54 61 68 56 L66 64 Q40 72 14 64 Z" fill="#1D6F66" stroke={ink} strokeWidth="2" />
            {/* Spread wing behind */}
            <path d="M16 46 Q18 28 34 32 L30 49 Z" fill="#E8DCC6" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
            {/* Feather lines */}
            <path d="M21 38 L29 38 M20 43 L28 42" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />
            {/* Body */}
            <path d="M19 52 C19 36, 48 34, 52 50 C44 58, 25 58, 19 52 Z" fill={cream} stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
            {/* Flat shadow on belly */}
            <path d="M24 52 C32 56, 44 55, 50 50" fill="none" stroke="#D5C8B0" strokeWidth="3.5" strokeLinecap="round" />
            {/* Wing front */}
            <path d="M23 47 Q31 38 42 44 Q35 52 24 50 Z" fill="#EFE4CE" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            {/* Graceful S-neck & head */}
            <path d="M37 42 C37 28, 34 18, 43 16 C51 15, 53 23, 47 28 L46 43" fill={cream} stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            {/* Tiny crest tuft */}
            <path d="M40 16 L38 11 L43 14 L46 10 L47 16" fill={cream} stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
            {/* Beak */}
            <polygon points="49,19 63,22 49,26.5" fill="#E76F51" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
            <line x1="49" y1="22.8" x2="60" y2="22.4" stroke={ink} strokeWidth="1.3" />
            {/* Eye + brow */}
            <circle cx="44.5" cy="21" r="2.6" fill={ink} />
            <circle cx="45.2" cy="20.2" r="0.9" fill={cream} />
            {/* Traditional embroidered red ribbon scarf */}
            <path d="M34 39 Q41 43 49 38 L50 44 Q41 49 33 44 Z" fill="#C84B31" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            <path d="M34 43 L27 49 L32 51 L38 45" fill="#C84B31" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
            <circle cx="41.5" cy="42.5" r="2" fill="#E9B44C" stroke={ink} strokeWidth="1.2" />
          </g>
        );

      case 'ajolote':
        return (
          <g>
            {medallion('#206A6B', '#FFB3D1')}
            {/* Lily pad / chinampa leaves */}
            <path d="M12 58 Q26 48 40 58 Q54 48 68 58 L64 66 Q40 73 16 66 Z" fill="#2D6A4F" stroke={ink} strokeWidth="2.2" />
            <path d="M18 62 L24 58 M56 58 L62 62" stroke="#95D5B2" strokeWidth="1.6" strokeLinecap="round" />
            {/* Left feathered external gills */}
            <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
              <path d="M22 33 Q12 28 9 20 Q15 19 24 28 Z" fill="#C2185B" />
              <path d="M21 39 Q10 38 7 33 Q13 30 23 34 Z" fill="#E63980" />
              <path d="M22 45 Q12 49 11 55 Q17 53 25 46 Z" fill="#C2185B" />
              {/* Right feathered external gills */}
              <path d="M58 33 Q68 28 71 20 Q65 19 56 28 Z" fill="#C2185B" />
              <path d="M59 39 Q70 38 73 33 Q67 30 57 34 Z" fill="#E63980" />
              <path d="M58 45 Q68 49 69 55 Q63 53 55 46 Z" fill="#C2185B" />
            </g>
            {/* Neck / body collar */}
            <path d="M26 51 L24 62 Q40 67 56 62 L54 51 Z" fill="#F48FB1" stroke={ink} strokeWidth="2.4" />
            {/* Small Aztec gold collar dots */}
            <circle cx="33" cy="57" r="2" fill="#E9B44C" stroke={ink} strokeWidth="1.2" />
            <circle cx="40" cy="59" r="2.2" fill="#E9B44C" stroke={ink} strokeWidth="1.2" />
            <circle cx="47" cy="57" r="2" fill="#E9B44C" stroke={ink} strokeWidth="1.2" />
            {/* Head */}
            <rect x="20" y="22" width="40" height="33" rx="16.5" fill="#F48FB1" stroke={ink} strokeWidth="2.8" />
            {/* Cheek shading & rosy spots */}
            <path d="M24 41 Q40 53 56 41" fill="none" stroke="#E63980" strokeWidth="3.5" opacity="0.35" strokeLinecap="round" />
            <ellipse cx="28" cy="40" rx="4.2" ry="2.6" fill="#E63980" opacity="0.7" />
            <ellipse cx="52" cy="40" rx="4.2" ry="2.6" fill="#E63980" opacity="0.7" />
            {/* Marigold crown bloom */}
            <circle cx="40" cy="21" r="6" fill="#E9B44C" stroke={ink} strokeWidth="2" />
            <circle cx="40" cy="21" r="2.5" fill="#C84B31" stroke={ink} strokeWidth="1.2" />
            {/* Expressive eyes */}
            <circle cx="31" cy="34" r="3.8" fill={ink} />
            <circle cx="32.2" cy="32.6" r="1.3" fill={cream} />
            <circle cx="49" cy="34" r="3.8" fill={ink} />
            <circle cx="50.2" cy="32.6" r="1.3" fill={cream} />
            {/* Iconic wide smile */}
            <path d="M31 42 Q40 49 49 42" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          </g>
        );

      case 'luchador':
        return (
          <g>
            {medallion('#C84B31', '#FACC15')}
            {/* Burst rays behind mask */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <polygon
                key={a}
                points="40,9 43,22 37,22"
                fill="#E9B44C"
                opacity="0.75"
                transform={`rotate(${a} 40 40)`}
              />
            ))}
            {/* Broad wrestler shoulders + cape */}
            <path d="M12 64 Q18 50 40 50 Q62 50 68 64 Q40 74 12 64 Z" fill="#1E3A8A" stroke={ink} strokeWidth="2.6" />
            <path d="M18 58 L30 52 L28 65 M62 58 L50 52 L52 65" fill="none" stroke="#FACC15" strokeWidth="2.4" />
            {/* Head/Mask main shape */}
            <path d="M21 38 C21 15, 59 15, 59 38 L55 56 Q40 65 25 56 Z" fill="#1D4ED8" stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />
            {/* Half-tone shadow on right side of mask */}
            <path d="M40 18 C52 19, 57 27, 57 38 L54 54 Q47 59 40 60 Z" fill="#1E3A8A" opacity="0.55" />
            {/* Ornate gold Lucha crown & wings */}
            <path d="M40 15 L31 28 L40 25 L49 28 Z" fill="#FACC15" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M24 27 Q31 21 35 28 L25 32 Z" fill="#FACC15" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M56 27 Q49 21 45 28 L55 32 Z" fill="#FACC15" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
            {/* Center lace seam */}
            <line x1="40" y1="26" x2="40" y2="41" stroke="#FACC15" strokeWidth="2" />
            {/* Dramatic eye patches */}
            <path d="M23 36 Q30 29 38 35 Q33 43 24 41 Z" fill="#F5CBA7" stroke="#FACC15" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M57 36 Q50 29 42 35 Q47 43 56 41 Z" fill="#F5CBA7" stroke="#FACC15" strokeWidth="2.4" strokeLinejoin="round" />
            {/* Determined eyes */}
            <ellipse cx="31" cy="36.5" rx="2.6" ry="2.2" fill={ink} />
            <ellipse cx="49" cy="36.5" rx="2.6" ry="2.2" fill={ink} />
            <circle cx="30.3" cy="35.8" r="0.8" fill={cream} />
            <circle cx="48.3" cy="35.8" r="0.8" fill={cream} />
            {/* Mouth cutout with grin */}
            <path d="M30 46 Q40 43 50 46 Q48 56 40 56 Q32 56 30 46 Z" fill="#F5CBA7" stroke="#FACC15" strokeWidth="2.2" />
            <path d="M34 50 Q40 53 46 50" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            {/* Mask chin emblem */}
            <polygon points="40,56 36,61 44,61" fill="#C84B31" stroke={ink} strokeWidth="1.6" />
          </g>
        );

      case 'calavera':
        return (
          <g>
            {medallion('#2D1B4E', '#E9B44C')}
            {/* Cempasúchil wreath petals behind */}
            {[-45, 0, 45].map((a) => (
              <g key={a} transform={`rotate(${a} 40 40)`}>
                <circle cx="40" cy="12" r="5" fill="#E9B44C" stroke={ink} strokeWidth="1.8" />
                <circle cx="40" cy="12" r="2" fill="#C84B31" />
              </g>
            ))}
            {/* Ornate Catrina skull silhouette */}
            <path d="M19 36 C19 14, 61 14, 61 36 C61 46, 54 51, 52 56 L51 64 Q40 69 29 64 L28 56 C26 51, 19 46, 19 36 Z" fill={cream} stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />
            {/* Subtle bone shading */}
            <path d="M51 22 C58 26, 60 36, 55 47 L51 54 L51 62" fill="none" stroke="#DDD6FE" strokeWidth="4" strokeLinecap="round" />
            {/* Forehead marigold cross/flower */}
            <circle cx="40" cy="24" r="4.5" fill="#C84B31" stroke={ink} strokeWidth="1.6" />
            <circle cx="40" cy="24" r="1.8" fill="#E9B44C" />
            <path d="M29 25 Q33 21 35 25 M51 25 Q47 21 45 25" fill="none" stroke="#2A9D8F" strokeWidth="2.2" strokeLinecap="round" />
            {/* Scalloped floral eye sockets */}
            <circle cx="30" cy="37" r="7.5" fill="#6D28D9" stroke={ink} strokeWidth="2.2" />
            <circle cx="50" cy="37" r="7.5" fill="#6D28D9" stroke={ink} strokeWidth="2.2" />
            <circle cx="30" cy="37" r="4" fill="#E63980" stroke={ink} strokeWidth="1.4" />
            <circle cx="50" cy="37" r="4" fill="#E63980" stroke={ink} strokeWidth="1.4" />
            <circle cx="30" cy="37" r="1.8" fill="#E9B44C" />
            <circle cx="50" cy="37" r="1.8" fill="#E9B44C" />
            {/* Cheek swirls */}
            <circle cx="24" cy="48" r="2.2" fill="#2A9D8F" stroke={ink} strokeWidth="1.2" />
            <circle cx="56" cy="48" r="2.2" fill="#2A9D8F" stroke={ink} strokeWidth="1.2" />
            {/* Inverted heart nose */}
            <path d="M40 42 L36 49 Q40 51 44 49 Z" fill={ink} />
            {/* Painted teeth grin */}
            <path d="M29 56 Q40 60 51 56" fill="none" stroke={ink} strokeWidth="2.2" />
            <line x1="33" y1="54" x2="33" y2="63" stroke={ink} strokeWidth="2" />
            <line x1="40" y1="55" x2="40" y2="64.5" stroke={ink} strokeWidth="2" />
            <line x1="47" y1="54" x2="47" y2="63" stroke={ink} strokeWidth="2" />
          </g>
        );

      case 'xolo':
        return (
          <g>
            {medallion('#E9B44C', '#C84B31')}
            {/* Aztec step-fret background stripe */}
            <path d="M10 46 H70 V52 H10 Z" fill="#C84B31" opacity="0.28" />
            {/* Iconic tall bat-like Xolo ears */}
            <polygon points="22,38 14,11 33,27" fill="#7D3C27" stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="22,33 18,18 29,28" fill="#D98B66" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="58,38 66,11 47,27" fill="#7D3C27" stroke={ink} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="58,33 62,18 51,28" fill="#D98B66" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
            {/* Turquoise collar with gold pendant */}
            <path d="M24 54 Q40 62 56 54 L59 64 Q40 73 21 64 Z" fill="#2A9D8F" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="40" cy="61" r="4.5" fill="#E9B44C" stroke={ink} strokeWidth="1.8" />
            {/* Sculpted terracotta head */}
            <path d="M22 36 C22 24, 58 24, 58 36 L52 55 Q40 63 28 55 Z" fill="#B85D3B" stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />
            {/* Cheek shading */}
            <path d="M40 27 C52 27, 56 33, 55 40 L51 54 Q45 58 40 59 Z" fill="#8C4227" opacity="0.38" />
            {/* Proud cream mohawk tuft */}
            <path d="M33 26 L36 15 L40 21 L44 14 L47 26 Z" fill={cream} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            {/* Forehead wrinkle lines (classic Xolo trait!) */}
            <path d="M34 31 Q40 28 46 31 M35 34 Q40 32 45 34" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
            {/* Noble amber eyes */}
            <ellipse cx="32" cy="39" rx="3.4" ry="3.8" fill="#E9B44C" stroke={ink} strokeWidth="1.8" />
            <circle cx="32" cy="39" r="1.9" fill={ink} />
            <ellipse cx="48" cy="39" rx="3.4" ry="3.8" fill="#E9B44C" stroke={ink} strokeWidth="1.8" />
            <circle cx="48" cy="39" r="1.9" fill={ink} />
            {/* Snout & nose */}
            <ellipse cx="40" cy="49" rx="9.5" ry="6.5" fill="#D98B66" stroke={ink} strokeWidth="2.2" />
            <path d="M35 46 Q40 44 45 46 L40 51 Z" fill={ink} />
            <path d="M40 51 L40 53.5 M36 52.5 Q40 55 44 52.5" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );

      case 'nopal':
        return (
          <g>
            {medallion('#F3CA52', '#2D6A4F')}
            {/* Desert hills & clay pot base */}
            <path d="M12 58 Q40 50 68 58 L64 66 Q40 73 16 66 Z" fill="#C84B31" stroke={ink} strokeWidth="2.2" />
            <path d="M22 61 L58 61" stroke="#E9B44C" strokeWidth="2.2" strokeDasharray="5 3" />
            {/* Left & right nopal pads */}
            <ellipse cx="19" cy="42" rx="8" ry="12" transform="rotate(-26 19 42)" fill="#2D6A4F" stroke={ink} strokeWidth="2.6" />
            <ellipse cx="61" cy="42" rx="8" ry="12" transform="rotate(26 61 42)" fill="#2D6A4F" stroke={ink} strokeWidth="2.6" />
            {/* Small secondary ear pad */}
            <ellipse cx="59" cy="28" rx="5.2" ry="7" transform="rotate(14 59 28)" fill="#40916C" stroke={ink} strokeWidth="2.2" />
            {/* Main cactus pad */}
            <path d="M25 58 C23 32, 27 20, 40 20 C53 20, 57 32, 55 58 Z" fill="#2D6A4F" stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />
            {/* Flat lit highlight on left */}
            <path d="M29 52 C28 36, 31 26, 38 24" fill="none" stroke="#52B788" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
            {/* Vibrant crimson tuna flower crown */}
            <path d="M31 21 Q32 10 40 12 Q48 10 49 21 Z" fill="#C84B31" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="40" cy="14" r="2.6" fill="#E9B44C" stroke={ink} strokeWidth="1.2" />
            {/* Areole spines */}
            <g stroke={ink} strokeWidth="1.6" strokeLinecap="round">
              <path d="M29 31 L25 28 M51 31 L55 28 M17 37 L12 34 M64 38 L69 36" />
              <path d="M30 48 L26 49 M50 48 L54 49" />
            </g>
            {/* Friendly lotería face */}
            <circle cx="34" cy="39" r="3.4" fill={cream} stroke={ink} strokeWidth="1.8" />
            <circle cx="34.5" cy="39" r="1.7" fill={ink} />
            <circle cx="46" cy="39" r="3.4" fill={cream} stroke={ink} strokeWidth="1.8" />
            <circle cx="45.5" cy="39" r="1.7" fill={ink} />
            {/* Mustache / smile */}
            <path d="M32 48 Q36 45 40 48 Q44 45 48 48" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );

      case 'gallo':
        return (
          <g>
            {medallion('#F4A261', '#C84B31')}
            {/* Sunburst halo */}
            {[0, 30, 60, 90, 120, 150, 180].map((a) => (
              <line
                key={a}
                x1="40"
                y1="40"
                x2="40"
                y2="11"
                stroke="#E9B44C"
                strokeWidth="3"
                opacity="0.7"
                transform={`rotate(${a - 90} 40 40)`}
              />
            ))}
            {/* Lush emerald tail plumage behind */}
            <path d="M13 46 Q9 28 24 26 Q18 39 24 52 Z" fill="#2D6A4F" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
            {/* Flared proud red crest (comb) */}
            <path d="M27 25 C22 14, 31 9, 35 17 C37 8, 46 8, 46 18 C52 13, 56 19, 49 26 Z" fill="#C84B31" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
            {/* Chest feathers with flat color bands */}
            <path d="M21 63 C22 44, 58 44, 59 63 Q40 73 21 63 Z" fill="#2A9D8F" stroke={ink} strokeWidth="2.6" />
            <path d="M26 55 Q33 61 40 55 Q47 61 54 55" fill="none" stroke="#E9B44C" strokeWidth="2.6" strokeLinecap="round" />
            {/* Head */}
            <circle cx="40" cy="37" r="15.5" fill={cream} stroke={ink} strokeWidth="2.6" />
            {/* Crimson wattle */}
            <path d="M43 49 C40 58, 52 59, 50 48 Z" fill="#C84B31" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
            {/* Strong golden beak */}
            <polygon points="51,33 68,37.5 51,43" fill="#E9B44C" stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
            <line x1="51" y1="38" x2="65" y2="37.8" stroke={ink} strokeWidth="1.5" />
            {/* Cheek patch */}
            <circle cx="34" cy="41" r="4" fill="#E76F51" opacity="0.55" />
            {/* Bold eyebrow & fierce eye */}
            <circle cx="44" cy="34" r="3" fill={ink} />
            <circle cx="44.8" cy="33.2" r="1" fill={cream} />
            <path d="M38 29 L50 32" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          </g>
        );

      case 'jaguar':
      default:
        return (
          <g>
            {medallion('#2D6A4F', '#E9B44C')}
            {/* Jungle leaves framing behind */}
            <path d="M12 24 Q20 18 24 30 Q14 32 12 24 Z" fill="#52B788" stroke={ink} strokeWidth="2" />
            <path d="M68 24 Q60 18 56 30 Q66 32 68 24 Z" fill="#52B788" stroke={ink} strokeWidth="2" />
            {/* Neck & collar */}
            <path d="M22 62 Q26 50 40 50 Q54 50 58 62 Q40 72 22 62 Z" fill="#D49A2A" stroke={ink} strokeWidth="2.4" />
            {/* Mayan jade collar */}
            <path d="M25 56 Q40 62 55 56" fill="none" stroke="#2A9D8F" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M25 56 Q40 62 55 56" fill="none" stroke={ink} strokeWidth="1.6" strokeDasharray="4 4" />
            {/* Round ears */}
            <circle cx="23" cy="24" r="7.5" fill="#E9B44C" stroke={ink} strokeWidth="2.6" />
            <circle cx="23" cy="24" r="3.5" fill="#3B2F1D" />
            <circle cx="57" cy="24" r="7.5" fill="#E9B44C" stroke={ink} strokeWidth="2.6" />
            <circle cx="57" cy="24" r="3.5" fill="#3B2F1D" />
            {/* Head */}
            <path d="M19 40 C19 20, 61 20, 61 40 C61 54, 52 60, 40 60 C28 60, 19 54, 19 40 Z" fill="#E9B44C" stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />
            {/* Rosette spots (classic Jaguar markings) */}
            <g fill="#3B2F1D">
              <circle cx="40" cy="26" r="2.2" />
              <circle cx="30" cy="28" r="2.6" />
              <circle cx="50" cy="28" r="2.6" />
              <circle cx="24" cy="40" r="2.1" />
              <circle cx="56" cy="40" r="2.1" />
              <circle cx="26" cy="48" r="1.9" />
              <circle cx="54" cy="48" r="1.9" />
            </g>
            {/* Fierce jade-green eyes */}
            <path d="M26 37 Q32 32 37 37 Q32 42 26 37 Z" fill="#2A9D8F" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            <ellipse cx="32" cy="37" rx="1.7" ry="2.8" fill={ink} />
            <path d="M54 37 Q48 32 43 37 Q48 42 54 37 Z" fill="#2A9D8F" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            <ellipse cx="48" cy="37" rx="1.7" ry="2.8" fill={ink} />
            {/* Cream muzzle & whiskers */}
            <ellipse cx="40" cy="48.5" rx="11.5" ry="7.8" fill={cream} stroke={ink} strokeWidth="2.2" />
            <path d="M35 44.5 Q40 42 45 44.5 L40 49.5 Z" fill="#C84B31" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M40 49.5 L40 52 M35 51 Q40 55 45 51" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" />
            {/* Whiskers */}
            <path d="M28 48 L21 47 M28 51 L22 52 M52 48 L59 47 M52 51 L58 52" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 80 80"
      width={size}
      height={size}
      className={className}
      aria-label={characterId}
    >
      {renderArtwork()}
    </svg>
  );
}
