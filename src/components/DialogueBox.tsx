import React, { useEffect, useRef, useState } from 'react';
import { Coins, Heart, ShoppingBag, Swords } from 'lucide-react';
import { ITEMS } from '../game/data';
import { drawCharacterSprite, HOUSE_COLORS } from '../game/pixelArt';
import { sfx } from '../game/sound';
import { HouseId, NPCData } from '../game/types';
import { ItemIcon } from './GameIcons';

export interface ActiveDialogue {
  speaker: string;
  subtitle?: string;
  spriteId?: string;
  house?: HouseId;
  lines: string[];
  npc?: NPCData;
  canDuel?: boolean;
  canHeal?: boolean;
  shopItemIds?: string[];
}

interface DialogueBoxProps {
  dialogue: ActiveDialogue;
  galleons: number;
  onClose: () => void;
  onStartDuel: (npc: NPCData) => void;
  onHeal: () => void;
  onBuyItem: (itemId: string) => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  dialogue,
  galleons,
  onClose,
  onStartDuel,
  onHeal,
  onBuyItem,
}) => {
  const [lineIdx, setLineIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [showShop, setShowShop] = useState(false);
  const portraitRef = useRef<HTMLCanvasElement | null>(null);

  const currentLine = dialogue.lines[lineIdx] || '';
  const isFinishedTyping = charCount >= currentLine.length;
  const isLastLine = lineIdx >= dialogue.lines.length - 1;

  useEffect(() => {
    setLineIdx(0);
    setCharCount(0);
    setShowShop(false);
  }, [dialogue]);

  useEffect(() => {
    if (charCount >= currentLine.length) return;
    const t = window.setTimeout(() => {
      setCharCount((c) => c + 2);
      if (charCount % 6 === 0) sfx.playBlip();
    }, 18);
    return () => window.clearTimeout(t);
  }, [charCount, currentLine]);

  useEffect(() => {
    const canvas = portraitRef.current;
    if (!canvas || !dialogue.spriteId) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawCharacterSprite(ctx, dialogue.spriteId, 8, 12, 2.5, 'down', 0, dialogue.house);
  }, [dialogue]);

  const handleAdvance = () => {
    if (!isFinishedTyping) {
      setCharCount(currentLine.length);
      return;
    }
    if (!isLastLine) {
      sfx.playSelect();
      setLineIdx((i) => i + 1);
      setCharCount(0);
      return;
    }
    sfx.playSelect();
    onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showShop && e.key === 'Escape') {
        setShowShop(false);
        return;
      }
      if (!showShop && (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === 'Escape' || e.key.toLowerCase() === 'x') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const accentColor = dialogue.house
    ? HOUSE_COLORS[dialogue.house].light
    : '#facc15';

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center p-3 sm:p-5 pointer-events-auto">
      <div className="w-full max-w-3xl rounded-2xl border-2 border-amber-400/60 bg-slate-950/95 p-4 sm:p-5 shadow-2xl">
        {!showShop ? (
          <>
            <div className="flex items-start gap-3.5">
              {dialogue.spriteId && (
                <div className="hidden sm:flex shrink-0 flex-col items-center rounded-xl border border-slate-800 bg-slate-900 p-1.5">
                  <canvas
                    ref={portraitRef}
                    width={56}
                    height={64}
                    className="pixelated h-16 w-14"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="font-display text-sm sm:text-base font-bold"
                    style={{ color: accentColor }}
                  >
                    {dialogue.speaker}
                  </span>
                  {dialogue.subtitle && (
                    <span className="text-xs text-slate-400">
                      · {dialogue.subtitle}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 min-h-[3.25rem] text-sm sm:text-base leading-relaxed text-slate-100">
                  {currentLine.slice(0, charCount)}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                {dialogue.canHeal && (
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playHeal();
                      onHeal();
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-colors cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>Curar Salud y Magia</span>
                  </button>
                )}

                {dialogue.shopItemIds && dialogue.shopItemIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playSelect();
                      setShowShop(true);
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Abrir Tienda</span>
                  </button>
                )}

                {dialogue.canDuel && dialogue.npc && (
                  <button
                    type="button"
                    onClick={() => {
                      sfx.playEncounter();
                      onStartDuel(dialogue.npc!);
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500 transition-colors cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>Aceptar Duelo</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleAdvance}
                className="ml-auto rounded-lg border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25 transition-colors cursor-pointer"
              >
                {!isFinishedTyping
                  ? 'Completar'
                  : isLastLine
                  ? 'Cerrar (A)'
                  : 'Siguiente (A)'}
              </button>
            </div>
          </>
        ) : (
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div>
                <h3 className="font-display text-base font-bold text-amber-300">
                  Tienda de {dialogue.speaker}
                </h3>
                <p className="text-xs text-slate-400">
                  Equipamiento y pociones para tu aventura
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 font-pixel text-xs text-amber-300 tabular-nums">
                  <Coins className="w-3.5 h-3.5" />
                  {galleons} G
                </span>
                <button
                  type="button"
                  onClick={() => setShowShop(false)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Volver
                </button>
              </div>
            </div>

            <div className="mt-3 grid max-h-52 grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto rpg-scroll pr-1">
              {(dialogue.shopItemIds || []).map((id) => {
                const item = ITEMS[id];
                if (!item) return null;
                const affordable = galleons >= item.price;
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 p-2.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ItemIcon itemId={id} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-100 truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-400 line-clamp-1">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => {
                        sfx.playSelect();
                        onBuyItem(id);
                      }}
                      className={`shrink-0 rounded-lg px-2.5 py-1.5 font-pixel text-[11px] font-bold transition-colors ${
                        affordable
                          ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {item.price} G
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
