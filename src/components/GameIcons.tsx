import React from 'react';
import { HouseId } from '../game/types';

export const HogwartsLogo: React.FC<{ className?: string }> = ({
  className = 'w-12 h-12',
}) => (
  <svg
    viewBox="0 0 32 32"
    shapeRendering="crispEdges"
    className={className}
    aria-label="Escudo de Hogwarts"
  >
    {/* Shield Outer Gold Rim */}
    <path
      d="M4 3h24v15l-4 7-8 4-8-4-4-7V3z"
      fill="#0f172a"
      stroke="#facc15"
      strokeWidth="2"
    />
    {/* 4 House Quadrants */}
    <rect x="6" y="5" width="9" height="9" fill="#991b1b" />
    <rect x="17" y="5" width="9" height="9" fill="#14532d" />
    <rect x="6" y="15" width="9" height="9" fill="#1e3a8a" />
    <rect x="17" y="15" width="9" height="9" fill="#ca8a04" />
    {/* Bottom Tip Fill */}
    <rect x="11" y="24" width="10" height="2" fill="#1e293b" />
    {/* Gold Cross Divider */}
    <rect x="15" y="4" width="2" height="22" fill="#facc15" />
    <rect x="5" y="14" width="22" height="2" fill="#facc15" />
    {/* Center Diamond Crest + H */}
    <rect x="11" y="10" width="10" height="10" fill="#0f172a" stroke="#facc15" strokeWidth="1" />
    <rect x="13" y="12" width="1.5" height="6" fill="#fef08a" />
    <rect x="17.5" y="12" width="1.5" height="6" fill="#fef08a" />
    <rect x="13" y="14.5" width="6" height="1.5" fill="#fef08a" />
  </svg>
);

export const HouseCrest: React.FC<{
  house: HouseId;
  className?: string;
}> = ({ house, className = 'w-9 h-9' }) => {
  if (house === 'gryffindor') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={className} aria-label="Escudo de Gryffindor">
        <path d="M3 2h18v11l-3 5-6 4-6-4-3-5V2z" fill="#7f1d1d" stroke="#facc15" strokeWidth="1.5" />
        {/* Pixel Lion Head */}
        <rect x="8" y="6" width="8" height="7" fill="#d97706" />
        <rect x="9" y="7" width="6" height="5" fill="#facc15" />
        <rect x="10" y="9" width="1" height="1" fill="#450a0a" />
        <rect x="13" y="9" width="1" height="1" fill="#450a0a" />
        <rect x="11" y="11" width="2" height="1" fill="#991b1b" />
        <rect x="9" y="14" width="6" height="3" fill="#facc15" />
      </svg>
    );
  }

  if (house === 'slytherin') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={className} aria-label="Escudo de Slytherin">
        <path d="M3 2h18v11l-3 5-6 4-6-4-3-5V2z" fill="#064e3b" stroke="#cbd5e1" strokeWidth="1.5" />
        {/* Pixel Serpent S-Coil */}
        <rect x="9" y="6" width="6" height="2" fill="#e2e8f0" />
        <rect x="8" y="8" width="2" height="3" fill="#cbd5e1" />
        <rect x="10" y="10" width="5" height="2" fill="#e2e8f0" />
        <rect x="14" y="12" width="2" height="3" fill="#cbd5e1" />
        <rect x="8" y="15" width="7" height="2" fill="#e2e8f0" />
        <rect x="15" y="6" width="1" height="1" fill="#ef4444" />
      </svg>
    );
  }

  if (house === 'ravenclaw') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={className} aria-label="Escudo de Ravenclaw">
        <path d="M3 2h18v11l-3 5-6 4-6-4-3-5V2z" fill="#1e3a8a" stroke="#d97706" strokeWidth="1.5" />
        {/* Pixel Eagle Wings */}
        <rect x="6" y="8" width="4" height="3" fill="#f59e0b" />
        <rect x="14" y="8" width="4" height="3" fill="#f59e0b" />
        <rect x="10" y="6" width="4" height="7" fill="#fbbf24" />
        <rect x="11" y="9" width="2" height="2" fill="#0f172a" />
        <rect x="9" y="13" width="6" height="4" fill="#d97706" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={className} aria-label="Escudo de Hufflepuff">
      <path d="M3 2h18v11l-3 5-6 4-6-4-3-5V2z" fill="#ca8a04" stroke="#1e293b" strokeWidth="1.5" />
      {/* Pixel Badger */}
      <rect x="7" y="7" width="10" height="8" fill="#1e293b" />
      <rect x="9" y="7" width="2" height="7" fill="#f8fafc" />
      <rect x="13" y="7" width="2" height="7" fill="#f8fafc" />
      <rect x="11" y="12" width="2" height="2" fill="#94a3b8" />
    </svg>
  );
};

export const SpellIcon: React.FC<{
  spellId: string;
  className?: string;
}> = ({ spellId, className = 'w-4 h-4' }) => {
  switch (spellId) {
    case 'flipendo':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="2" y="7" width="8" height="2" fill="#38bdf8" />
          <rect x="9" y="5" width="3" height="6" fill="#bae6fd" />
          <rect x="12" y="6" width="2" height="4" fill="#ffffff" />
        </svg>
      );
    case 'episkey':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="6" y="2" width="4" height="12" fill="#22c55e" />
          <rect x="2" y="6" width="12" height="4" fill="#22c55e" />
          <rect x="7" y="4" width="2" height="8" fill="#bbf7d0" />
          <rect x="4" y="7" width="8" height="2" fill="#bbf7d0" />
        </svg>
      );
    case 'protego':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <path d="M3 2h10v7l-5 5-5-5V2z" fill="#7c3aed" stroke="#ddd6fe" strokeWidth="1.5" />
          <rect x="6" y="5" width="4" height="4" fill="#c4b5fd" />
        </svg>
      );
    case 'lumos':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="7" y="1" width="2" height="14" fill="#fef08a" />
          <rect x="1" y="7" width="14" height="2" fill="#fef08a" />
          <rect x="5" y="5" width="6" height="6" fill="#facc15" />
          <rect x="6" y="6" width="4" height="4" fill="#ffffff" />
        </svg>
      );
    case 'expelliarmus':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="2" y="11" width="3" height="3" fill="#92400e" />
          <rect x="4" y="9" width="3" height="3" fill="#b45309" />
          <rect x="7" y="5" width="6" height="4" fill="#ef4444" />
          <rect x="10" y="3" width="4" height="4" fill="#fecaca" />
        </svg>
      );
    case 'incendio':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="5" y="3" width="6" height="10" fill="#ea580c" />
          <rect x="3" y="6" width="10" height="7" fill="#f97316" />
          <rect x="6" y="7" width="4" height="6" fill="#facc15" />
          <rect x="7" y="9" width="2" height="3" fill="#fef9c3" />
        </svg>
      );
    case 'glacius':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="7" y="1" width="2" height="14" fill="#06b6d4" />
          <rect x="1" y="7" width="14" height="2" fill="#06b6d4" />
          <rect x="4" y="4" width="8" height="8" fill="#67e8f9" />
          <rect x="6" y="6" width="4" height="4" fill="#ecfeff" />
        </svg>
      );
    case 'stupefy':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="6" y="1" width="5" height="5" fill="#f43f5e" />
          <rect x="4" y="5" width="7" height="4" fill="#fb7185" />
          <rect x="7" y="8" width="4" height="6" fill="#ffe4e6" />
        </svg>
      );
    case 'bombarda':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="3" y="3" width="10" height="10" fill="#dc2626" />
          <rect x="2" y="6" width="12" height="4" fill="#f97316" />
          <rect x="6" y="2" width="4" height="12" fill="#f97316" />
          <rect x="6" y="6" width="4" height="4" fill="#fef08a" />
        </svg>
      );
    default:
      // Patronus
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="3" y="3" width="10" height="10" fill="#38bdf8" />
          <rect x="5" y="5" width="6" height="6" fill="#e0f2fe" />
          <rect x="7" y="1" width="2" height="14" fill="#bae6fd" />
          <rect x="1" y="7" width="14" height="2" fill="#bae6fd" />
        </svg>
      );
  }
};

export const ItemIcon: React.FC<{
  itemId: string;
  className?: string;
}> = ({ itemId, className = 'w-6 h-6' }) => {
  if (itemId === 'item_dittany') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect x="7" y="6" width="2" height="8" fill="#16a34a" />
        <rect x="3" y="5" width="4" height="4" fill="#4ade80" />
        <rect x="9" y="4" width="4" height="4" fill="#22c55e" />
        <rect x="6" y="2" width="4" height="3" fill="#bbf7d0" />
      </svg>
    );
  }
  if (itemId === 'item_choco_frog') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect x="4" y="6" width="8" height="6" fill="#78350f" />
        <rect x="3" y="10" width="3" height="3" fill="#92400e" />
        <rect x="10" y="10" width="3" height="3" fill="#92400e" />
        <rect x="5" y="5" width="2" height="2" fill="#facc15" />
        <rect x="9" y="5" width="2" height="2" fill="#facc15" />
      </svg>
    );
  }
  if (itemId === 'item_butterbeer') {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect x="4" y="5" width="7" height="9" fill="#d97706" />
        <rect x="11" y="7" width="2" height="5" fill="#92400e" />
        <rect x="4" y="3" width="7" height="3" fill="#fef3c7" />
      </svg>
    );
  }
  const col =
    itemId === 'item_elixir'
      ? '#38bdf8'
      : itemId === 'item_supreme_potion'
      ? '#ec4899'
      : '#22c55e';
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <rect x="6" y="2" width="4" height="2" fill="#92400e" />
      <rect x="6" y="4" width="4" height="2" fill="#cbd5e1" />
      <rect x="4" y="6" width="8" height="8" fill={col} />
      <rect x="5" y="7" width="2" height="4" fill="#ffffff" opacity="0.5" />
    </svg>
  );
};
