import React from 'react';

/**
 * Traditional Mexican printed board corner rosette (flat geometric SVG).
 */
export function Rosette({ size = 44, className = '' }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="#E9B44C" stroke="#1A1917" strokeWidth="2.8" />
      <g transform="translate(32 32)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
          <path
            key={angle}
            d="M0,-24 L6,-8 L0,-4 L-6,-8 Z"
            fill={i % 2 === 0 ? '#C84B31' : '#2A9D8F'}
            stroke="#1A1917"
            strokeWidth="1.6"
            transform={`rotate(${angle})`}
          />
        ))}
      </g>
      <circle cx="32" cy="32" r="9" fill="#FFFDF7" stroke="#1A1917" strokeWidth="2.2" />
      <circle cx="32" cy="32" r="4" fill="#2D6A4F" stroke="#1A1917" strokeWidth="1.5" />
    </svg>
  );
}
