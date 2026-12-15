import React, { useRef, useState } from 'react';
import { SPELLS } from '../game/data';
import { MoveVector } from './GameCanvas';
import { SpellIcon } from './GameIcons';

interface MobileControlsProps {
  moveVecRef: React.MutableRefObject<MoveVector>;
  equippedSpellId: string;
  onCastSpell: () => void;
  onInteract: () => void;
  onOpenMenu: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  moveVecRef,
  equippedSpellId,
  onCastSpell,
  onInteract,
  onOpenMenu,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;

    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist < 6) {
      moveVecRef.current = { x: 0, y: 0 };
      setKnob({ x: 0, y: 0 });
      return;
    }

    const clamped = Math.min(dist, maxR);
    const nx = dx / dist;
    const ny = dy / dist;
    moveVecRef.current = { x: nx, y: ny };
    setKnob({ x: nx * clamped, y: ny * clamped });
  };

  const resetStick = () => {
    activePointerRef.current = null;
    moveVecRef.current = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
  };

  const sp = SPELLS[equippedSpellId];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-16 sm:bottom-5 z-20 flex items-end justify-between px-4 sm:px-8">
      {/* Smooth 360-degree Virtual Analog Stick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          activePointerRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerRef.current !== e.pointerId) return;
          e.preventDefault();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerRef.current !== e.pointerId) return;
          e.preventDefault();
          resetStick();
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative flex h-32 w-32 items-center justify-center rounded-full border-2 border-slate-500/50 bg-slate-950/60 backdrop-blur-xs touch-none select-none shadow-xl"
      >
        <div className="pointer-events-none absolute inset-3 rounded-full border border-slate-700/50" />
        <div
          className="pointer-events-none h-12 w-12 rounded-full border-2 border-amber-300/80 bg-slate-800/95 shadow-lg"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right Action Cluster: B (Menu), A (Interact), Wand (Cast Spell) */}
      <div className="pointer-events-auto flex items-end gap-2.5 pb-1">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onOpenMenu();
          }}
          className="flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-slate-500/80 bg-slate-900/85 text-slate-100 active:scale-95 shadow-lg touch-none select-none cursor-pointer"
        >
          <span className="font-pixel text-xs font-bold">B</span>
          <span className="text-[8px] text-slate-400">Menú</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onInteract();
          }}
          className="mb-3 flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/90 text-slate-950 active:scale-95 shadow-xl touch-none select-none cursor-pointer"
        >
          <span className="font-pixel text-sm font-bold">A</span>
          <span className="text-[8px] font-bold">Acción</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onCastSpell();
          }}
          style={{
            borderColor: sp?.color || '#38bdf8',
          }}
          className="mb-6 flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 bg-slate-900/90 text-white active:scale-95 shadow-xl touch-none select-none cursor-pointer"
        >
          <SpellIcon spellId={equippedSpellId} className="w-6 h-6" />
          <span className="mt-0.5 text-[9px] font-bold truncate max-w-[54px]">
            {sp?.name.split(' ')[0] || 'Hechizo'}
          </span>
        </button>
      </div>
    </div>
  );
};
