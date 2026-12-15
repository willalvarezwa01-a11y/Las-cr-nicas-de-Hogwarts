import React, { useState } from 'react';
import {
  Backpack,
  BookOpen,
  Compass,
  Flame,
  RotateCcw,
  Save,
  ScrollText,
  Trophy,
  Wand2,
  X,
} from 'lucide-react';
import { ENEMIES, ITEMS, QUESTS, SPELLS } from '../game/data';
import { formatRewardSummary } from '../game/engine';
import { GAME_MAPS } from '../game/maps';
import { HOUSE_COLORS } from '../game/pixelArt';
import { sfx } from '../game/sound';
import { HouseId, MapId, PlayerState } from '../game/types';
import { HouseCrest, ItemIcon, SpellIcon } from './GameIcons';

export type MenuTab = 'quests' | 'spells' | 'bag' | 'map' | 'houses' | 'bestiary';

interface QuestAndMenuModalProps {
  player: PlayerState;
  initialTab: MenuTab;
  onClose: () => void;
  onUseItem: (itemId: string) => void;
  onFastTravel: (mapId: MapId) => void;
  onManualSave: () => void;
  onResetGame: () => void;
}

const FAST_TRAVEL_DESTS: { mapId: MapId; x: number; y: number }[] = [
  { mapId: 'great_hall', x: 9, y: 8 },
  { mapId: 'hogwarts_grounds', x: 16, y: 12 },
  { mapId: 'gryffindor_common', x: 7, y: 8 },
  { mapId: 'slytherin_common', x: 7, y: 8 },
  { mapId: 'ravenclaw_common', x: 7, y: 8 },
  { mapId: 'hufflepuff_common', x: 7, y: 8 },
  { mapId: 'potions_dungeon', x: 8, y: 10 },
  { mapId: 'hogsmeade', x: 13, y: 10 },
  { mapId: 'forbidden_forest', x: 3, y: 13 },
];

export { FAST_TRAVEL_DESTS };

export const QuestAndMenuModal: React.FC<QuestAndMenuModalProps> = ({
  player,
  initialTab,
  onClose,
  onUseItem,
  onFastTravel,
  onManualSave,
  onResetGame,
}) => {
  const [tab, setTab] = useState<MenuTab>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);

  const tabs: { id: MenuTab; label: string; icon: React.ReactNode }[] = [
    { id: 'quests', label: 'Misiones', icon: <ScrollText className="w-3.5 h-3.5" /> },
    { id: 'spells', label: 'Hechizos', icon: <Wand2 className="w-3.5 h-3.5" /> },
    { id: 'bag', label: 'Mochila', icon: <Backpack className="w-3.5 h-3.5" /> },
    { id: 'map', label: 'Polvo Flu', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'houses', label: 'Copa Casas', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'bestiary', label: 'Bestiario', icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  const sortedHouses = (Object.keys(player.housePoints) as HouseId[]).sort(
    (a, b) => player.housePoints[b] - player.housePoints[a]
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-400/40 bg-slate-950 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-display text-lg font-bold text-amber-300">
              Grimorio del Estudiante
            </h2>
            <p className="text-xs text-slate-400">
              {player.name} · {HOUSE_COLORS[player.house].name} · Nivel {player.level} ·{' '}
              {player.galleons} Galeones
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sfx.playHeal();
                onManualSave();
              }}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar menú"
              className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-800 bg-slate-900/70 px-3 py-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sfx.playSelect();
                setTab(t.id);
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 rpg-scroll space-y-4">
          {tab === 'quests' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-bold text-amber-300 mb-2">
                  Misiones Activas ({player.activeQuests.length})
                </h3>
                {player.activeQuests.length === 0 ? (
                  <p className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400">
                    No tienes misiones activas ahora mismo. Habla con profesores y amigos en el Gran Comedor, Terrenos o Salas Comunes.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {player.activeQuests.map((qId) => {
                      const q = QUESTS.find((item) => item.id === qId);
                      if (!q) return null;
                      const prog = player.questProgress[qId] || {};
                      return (
                        <div
                          key={qId}
                          className="rounded-xl border border-amber-500/30 bg-slate-900 p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-white">
                              {q.title}
                            </span>
                            <span className="text-[11px] text-amber-300">
                              {q.chapter} · {q.giverName}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                            {q.description}
                          </p>
                          <div className="mt-2.5 space-y-1">
                            {q.objectives.map((o) => {
                              const cur = prog[o.id] || 0;
                              const done = cur >= o.requiredCount;
                              return (
                                <div
                                  key={o.id}
                                  className="flex items-center justify-between text-xs"
                                >
                                  <span
                                    className={
                                      done ? 'text-emerald-400 line-through' : 'text-slate-200'
                                    }
                                  >
                                    {done ? '✓' : '○'} {o.description}
                                  </span>
                                  <span className="font-pixel text-[11px] text-slate-400 tabular-nums">
                                    {cur}/{o.requiredCount}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                          <p className="mt-2 border-t border-slate-800 pt-2 text-[11px] text-amber-200/80">
                            Recompensa: {formatRewardSummary(q)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {player.completedQuests.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-emerald-400 mb-2">
                    Misiones Completadas ({player.completedQuests.length}/{QUESTS.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {player.completedQuests.map((qId) => {
                      const q = QUESTS.find((item) => item.id === qId);
                      if (!q) return null;
                      return (
                        <div
                          key={qId}
                          className="rounded-xl border border-slate-800 bg-slate-900/50 p-3"
                        >
                          <p className="text-xs font-bold text-emerald-300">
                            ✓ {q.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {q.giverName}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'spells' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {player.spells.map((id) => {
                const sp = SPELLS[id];
                if (!sp) return null;
                return (
                  <div
                    key={id}
                    className="rounded-xl border border-slate-800 bg-slate-900 p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <SpellIcon spellId={id} className="w-5 h-5 shrink-0" />
                        <span
                          className="font-display text-sm font-bold"
                          style={{ color: sp.color }}
                        >
                          {sp.name}
                        </span>
                      </div>
                      <span className="font-pixel text-[11px] text-sky-400">
                        {sp.mpCost} PM
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                      {sp.description}
                    </p>
                    <p className="mt-2 text-[11px] text-slate-400">
                      Precisión: {sp.accuracy}% ·{' '}
                      {sp.effect === 'heal'
                        ? `Curación base ${sp.power}`
                        : sp.effect === 'shield'
                        ? 'Bloquea 55% de daño'
                        : `Daño base ${sp.power}`}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'bag' && (
            <div className="space-y-3">
              {Object.keys(player.inventory).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Tu mochila está vacía.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Object.entries(player.inventory).map(([id, qty]) => {
                    const item = ITEMS[id];
                    if (!item || qty <= 0) return null;
                    const usable = item.category === 'consumable';
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ItemIcon itemId={id} className="w-7 h-7 shrink-0" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white truncate">
                                {item.name}
                              </span>
                              <span className="font-pixel text-[11px] text-amber-300">
                                x{qty}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {item.description}
                            </p>
                          </div>
                        </div>
                        {usable && (
                          <button
                            type="button"
                            onClick={() => {
                              sfx.playHeal();
                              onUseItem(id);
                            }}
                            className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                          >
                            Usar
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'map' && (
            <div>
              <p className="mb-3 text-xs text-slate-300">
                Red de Polvo Flu: viaja al instante a cualquier zona que ya hayas explorado en el mundo abierto.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {FAST_TRAVEL_DESTS.map((dest) => {
                  const map = GAME_MAPS[dest.mapId];
                  const visited = player.visitedMaps.includes(dest.mapId);
                  const current = player.mapId === dest.mapId;
                  return (
                    <button
                      key={dest.mapId}
                      type="button"
                      disabled={!visited || current}
                      onClick={() => {
                        sfx.playPortal();
                        onFastTravel(dest.mapId);
                      }}
                      className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                        current
                          ? 'border-amber-400 bg-amber-500/15'
                          : visited
                          ? 'border-slate-700 bg-slate-900 hover:border-emerald-400/60 hover:bg-slate-800 cursor-pointer'
                          : 'border-slate-800/70 bg-slate-950 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs font-bold text-white truncate">
                          {map.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {visited ? map.subtitle : 'Aún no descubierto'}
                        </p>
                      </div>
                      <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 shrink-0">
                        <Flame className="w-3.5 h-3.5" />
                        {current ? 'Aquí' : visited ? 'Viajar' : 'Cerrado'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'houses' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                {sortedHouses.map((hId, idx) => {
                  const info = HOUSE_COLORS[hId];
                  const pts = player.housePoints[hId] || 0;
                  const maxPts = Math.max(150, ...Object.values(player.housePoints));
                  const isMine = player.house === hId;
                  return (
                    <div
                      key={hId}
                      className={`rounded-xl border p-3.5 ${
                        isMine
                          ? 'border-amber-400/60 bg-slate-900'
                          : 'border-slate-800 bg-slate-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-pixel text-xs text-slate-400">
                            #{idx + 1}
                          </span>
                          <HouseCrest house={hId} className="w-6 h-6 shrink-0" />
                          <span
                            className="font-display text-sm font-bold"
                            style={{ color: info.light }}
                          >
                            {info.name}
                          </span>
                          {isMine && (
                            <span className="text-[11px] text-amber-300">
                              · Tu Casa
                            </span>
                          )}
                        </div>
                        <span className="font-pixel text-xs text-white tabular-nums">
                          {pts} pts
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${Math.round((pts / maxPts) * 100)}%`,
                            backgroundColor: info.light,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-slate-800 pt-4 flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  ¿Deseas reiniciar tu aventura desde el Sombrero Seleccionador?
                </p>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reiniciar Partida</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-300 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={onResetGame}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                    >
                      Confirmar Borrado
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'bestiary' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Object.values(ENEMIES).map((en) => {
                const seen = player.bestiary.includes(en.id);
                return (
                  <div
                    key={en.id}
                    className="rounded-xl border border-slate-800 bg-slate-900 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-white">
                        {seen ? en.name : '??? (Sin registrar)'}
                      </p>
                      <span className="font-pixel text-[10px] text-amber-300">
                        Nv.{en.baseLevel}+
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                      {seen
                        ? en.lore
                        : 'Encuentra y combate a esta criatura o duelista para desbloquear sus datos.'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
