import React, { useEffect, useRef, useState } from 'react';
import { Backpack, Footprints, Shield, Wand2 } from 'lucide-react';
import { ITEMS, SPELLS } from '../game/data';
import { drawBattlePixelArt, HOUSE_COLORS } from '../game/pixelArt';
import { sfx } from '../game/sound';
import { ActiveEnemy, PlayerState } from '../game/types';
import { ItemIcon, SpellIcon } from './GameIcons';

interface BattleModalProps {
  player: PlayerState;
  initialEnemy: ActiveEnemy;
  canFlee: boolean;
  introText?: string;
  onFinish: (result: {
    outcome: 'win' | 'lose' | 'flee';
    hpLeft: number;
    mpLeft: number;
    usedItems: Record<string, number>;
    enemy: ActiveEnemy;
  }) => void;
}

const ELEMENT_LABEL: Record<string, string> = {
  force: 'Fuerza',
  fire: 'Fuego',
  ice: 'Hielo',
  light: 'Luz',
  shield: 'Escudo',
  patronus: 'Patronus',
};

export const BattleModal: React.FC<BattleModalProps> = ({
  player,
  initialEnemy,
  canFlee,
  introText,
  onFinish,
}) => {
  const [enemy, setEnemy] = useState<ActiveEnemy>(initialEnemy);
  const [hp, setHp] = useState(player.hp);
  const [mp, setMp] = useState(player.mp);
  const [inv, setInv] = useState<Record<string, number>>({ ...player.inventory });
  const [shieldActive, setShieldActive] = useState(false);
  const [enemyStunned, setEnemyStunned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [subMenu, setSubMenu] = useState<'main' | 'spells' | 'bag'>('main');
  const [log, setLog] = useState(
    introText || `¡Un ${initialEnemy.name} salvaje apareció!`
  );
  const [fxBurst, setFxBurst] = useState<{ target: 'enemy' | 'player'; color: string } | null>(
    null
  );

  const enemyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (enemyCanvasRef.current) {
      drawBattlePixelArt(enemyCanvasRef.current, enemy.spriteId);
    }
    if (playerCanvasRef.current) {
      drawBattlePixelArt(playerCanvasRef.current, 'player_back', player.house);
    }
  }, [enemy.spriteId, player.house]);

  const triggerFx = (target: 'enemy' | 'player', color: string) => {
    setFxBurst({ target, color });
    window.setTimeout(() => setFxBurst(null), 320);
  };

  const runEnemyTurn = (
    currentHp: number,
    currentMp: number,
    currentEnemy: ActiveEnemy,
    hasShield: boolean,
    isStunned: boolean,
    currentInv: Record<string, number>
  ) => {
    if (currentEnemy.hp <= 0) {
      sfx.playVictory();
      setLog(`¡Has derrotado a ${currentEnemy.name}!`);
      window.setTimeout(() => {
        onFinish({
          outcome: 'win',
          hpLeft: currentHp,
          mpLeft: currentMp,
          usedItems: currentInv,
          enemy: currentEnemy,
        });
      }, 950);
      return;
    }

    window.setTimeout(() => {
      if (isStunned) {
        setEnemyStunned(false);
        setLog(`${currentEnemy.name} está aturdido y pierde su turno.`);
        setBusy(false);
        return;
      }

      const move =
        currentEnemy.spells[
          Math.floor(Math.random() * currentEnemy.spells.length)
        ];
      const variance = 0.88 + Math.random() * 0.24;
      const rawDmg = Math.max(
        3,
        Math.round((move.power + currentEnemy.atk * 0.55 - player.level * 1.4) * variance)
      );
      const finalDmg = hasShield ? Math.max(2, Math.round(rawDmg * 0.45)) : rawDmg;
      const nextHp = Math.max(0, currentHp - finalDmg);

      sfx.playHit();
      triggerFx('player', move.color);
      setShieldActive(false);
      setHp(nextHp);
      setLog(
        `${currentEnemy.name} usó ${move.name} e infligió ${finalDmg} de daño${
          hasShield ? ' (reducido por Protego)' : ''
        }.`
      );

      if (nextHp <= 0) {
        window.setTimeout(() => {
          onFinish({
            outcome: 'lose',
            hpLeft: 0,
            mpLeft: currentMp,
            usedItems: currentInv,
            enemy: currentEnemy,
          });
        }, 950);
      } else {
        window.setTimeout(() => {
          setBusy(false);
        }, 420);
      }
    }, 650);
  };

  const handleCastSpell = (spellId: string) => {
    if (busy) return;
    const sp = SPELLS[spellId];
    if (!sp) return;
    if (mp < sp.mpCost) {
      sfx.playBump();
      setLog('No tienes suficiente Magia (PM) para lanzar este hechizo.');
      return;
    }

    setBusy(true);
    setSubMenu('main');
    const nextMp = mp - sp.mpCost;
    setMp(nextMp);
    sfx.playSpell(sp.element);

    if (sp.effect === 'heal') {
      const healAmt = sp.power + player.level * 3;
      const nextHp = Math.min(player.maxHp, hp + healAmt);
      setHp(nextHp);
      sfx.playHeal();
      triggerFx('player', sp.color);
      setLog(`Lanzas ${sp.incantation} y recuperas ${nextHp - hp} PS.`);
      runEnemyTurn(nextHp, nextMp, enemy, shieldActive, enemyStunned, inv);
      return;
    }

    if (sp.effect === 'shield') {
      setShieldActive(true);
      triggerFx('player', sp.color);
      setLog('¡Protego! Un escudo mágico te protege para el próximo impacto.');
      runEnemyTurn(hp, nextMp, enemy, true, enemyStunned, inv);
      return;
    }

    // Offensive spell
    const hitRoll = Math.random() * 100;
    if (hitRoll > sp.accuracy) {
      setLog(`Lanzas ${sp.incantation}... ¡pero ${enemy.name} esquivó el rayo!`);
      runEnemyTurn(hp, nextMp, enemy, shieldActive, enemyStunned, inv);
      return;
    }

    const weakMult = enemy.weakness === sp.element ? 1.55 : 1.0;
    const variance = 0.9 + Math.random() * 0.2;
    const dmg = Math.max(
      5,
      Math.round(
        (sp.power + player.level * 3.2 - enemy.def * 0.5) * weakMult * variance
      )
    );
    const nextEnemyHp = Math.max(0, enemy.hp - dmg);
    const updatedEnemy = { ...enemy, hp: nextEnemyHp };
    setEnemy(updatedEnemy);
    triggerFx('enemy', sp.color);

    let stunNow = enemyStunned;
    if (sp.effect === 'stun' && Math.random() < 0.45 && nextEnemyHp > 0) {
      stunNow = true;
      setEnemyStunned(true);
    }

    setLog(
      `${sp.incantation} causa ${dmg} de daño${
        weakMult > 1 ? ' (¡Es súper efectivo!)' : ''
      }${stunNow && !enemyStunned ? ' ¡Rival aturdido!' : ''}`
    );

    runEnemyTurn(hp, nextMp, updatedEnemy, shieldActive, stunNow, inv);
  };

  const handleUseItem = (itemId: string) => {
    if (busy) return;
    const item = ITEMS[itemId];
    if (!item || (inv[itemId] || 0) <= 0) return;

    setBusy(true);
    setSubMenu('main');
    const nextInv = { ...inv, [itemId]: inv[itemId] - 1 };
    if (nextInv[itemId] <= 0) delete nextInv[itemId];
    setInv(nextInv);

    const nextHp = item.healHp ? Math.min(player.maxHp, hp + item.healHp) : hp;
    const nextMp = item.healMp ? Math.min(player.maxMp, mp + item.healMp) : mp;
    setHp(nextHp);
    setMp(nextMp);
    sfx.playHeal();
    triggerFx('player', '#4ade80');
    setLog(`Usaste ${item.name}. ¡Tu vitalidad mágica aumenta!`);

    runEnemyTurn(nextHp, nextMp, enemy, shieldActive, enemyStunned, nextInv);
  };

  const handleDefend = () => {
    if (busy) return;
    setBusy(true);
    setSubMenu('main');
    const nextMp = Math.min(player.maxMp, mp + 6);
    setMp(nextMp);
    setShieldActive(true);
    sfx.playSpell('shield');
    triggerFx('player', '#a78bfa');
    setLog('Te pones en guardia: reduces daño y recuperas 6 PM.');
    runEnemyTurn(hp, nextMp, enemy, true, enemyStunned, inv);
  };

  const handleFlee = () => {
    if (busy) return;
    if (!canFlee) {
      sfx.playBump();
      setLog('¡No puedes huir de un duelo importante!');
      return;
    }
    sfx.playSelect();
    onFinish({
      outcome: 'flee',
      hpLeft: hp,
      mpLeft: mp,
      usedItems: inv,
      enemy,
    });
  };

  const enemyHpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  const playerHpPct = Math.max(0, Math.round((hp / player.maxHp) * 100));
  const playerMpPct = Math.max(0, Math.round((mp / player.maxMp) * 100));

  const consumables = Object.entries(inv).filter(
    ([id, qty]) => qty > 0 && ITEMS[id]?.category === 'consumable'
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-2 sm:p-4">
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-amber-400/50 bg-slate-950 shadow-2xl">
        {/* Top Arena Viewport */}
        <div className="relative h-60 sm:h-72 w-full overflow-hidden bg-gradient-to-b from-slate-900 via-[#151e35] to-[#1a2c26] p-4">
          {/* Enemy Status Card (Top Left) */}
          <div className="relative z-10 w-56 sm:w-64 rounded-xl border border-slate-700 bg-slate-950/90 p-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-white truncate">
                {enemy.name}
              </span>
              <span className="font-pixel text-[11px] text-amber-300 shrink-0">
                Nv.{enemy.level}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-300 ${
                  enemyHpPct > 50
                    ? 'bg-emerald-500'
                    : enemyHpPct > 22
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${enemyHpPct}%` }}
              />
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
              <span>
                PS: {enemy.hp}/{enemy.maxHp}
              </span>
              {enemy.weakness && (
                <span>Débil: {ELEMENT_LABEL[enemy.weakness]}</span>
              )}
            </div>
          </div>

          {/* Enemy Platform & Pixel Art (Top Right) */}
          <div className="absolute right-6 sm:right-12 top-8 flex flex-col items-center">
            <div className="relative">
              <canvas
                ref={enemyCanvasRef}
                width={128}
                height={128}
                className={`pixelated h-28 w-28 sm:h-32 sm:w-32 transition-transform duration-150 ${
                  fxBurst?.target === 'enemy' ? 'scale-110 brightness-150' : ''
                }`}
              />
              {fxBurst?.target === 'enemy' && (
                <div
                  className="absolute inset-0 rounded-full opacity-55 animate-ping"
                  style={{ backgroundColor: fxBurst.color }}
                />
              )}
            </div>
            <div className=" -mt-2 h-4 w-28 rounded-full bg-black/40" />
          </div>

          {/* Player Back Sprite (Bottom Left) */}
          <div className="absolute bottom-2 left-5 sm:left-10 flex flex-col items-center">
            <div className="relative">
              <canvas
                ref={playerCanvasRef}
                width={112}
                height={112}
                className={`pixelated h-24 w-24 sm:h-28 sm:w-28 transition-transform duration-150 ${
                  fxBurst?.target === 'player' ? 'scale-105 brightness-125' : ''
                }`}
              />
              {fxBurst?.target === 'player' && (
                <div
                  className="absolute inset-0 rounded-full opacity-45 animate-ping"
                  style={{ backgroundColor: fxBurst.color }}
                />
              )}
            </div>
          </div>

          {/* Player Status Card (Bottom Right) */}
          <div className="absolute bottom-3 right-3 sm:right-5 z-10 w-56 sm:w-64 rounded-xl border border-slate-700 bg-slate-950/90 p-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-white truncate">
                {player.name} · {HOUSE_COLORS[player.house].name}
              </span>
              <span className="font-pixel text-[11px] text-amber-300 shrink-0">
                Nv.{player.level}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="font-pixel text-[10px] text-emerald-400 w-6">PS</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${playerHpPct}%` }}
                />
              </div>
              <span className="text-[11px] text-slate-300 tabular-nums">
                {hp}/{player.maxHp}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-pixel text-[10px] text-sky-400 w-6">PM</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-sky-500 transition-all duration-300"
                  style={{ width: `${playerMpPct}%` }}
                />
              </div>
              <span className="text-[11px] text-slate-300 tabular-nums">
                {mp}/{player.maxMp}
              </span>
            </div>
            {shieldActive && (
              <p className="mt-1 text-[10px] font-semibold text-violet-300">
                Escudo Protego activo
              </p>
            )}
          </div>
        </div>

        {/* Narrative Log */}
        <div className="border-y border-slate-800 bg-slate-900 px-4 py-3">
          <p className="min-h-[2.25rem] text-sm font-medium text-amber-100">
            {log}
          </p>
        </div>

        {/* Action Deck */}
        <div className="bg-slate-950 p-3 sm:p-4">
          {subMenu === 'main' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  sfx.playSelect();
                  setSubMenu('spells');
                }}
                className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-3.5 text-sm font-bold text-white hover:bg-rose-500 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Wand2 className="w-4 h-4" />
                <span>Hechizos</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  sfx.playSelect();
                  setSubMenu('bag');
                }}
                className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-3.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Backpack className="w-4 h-4" />
                <span>Mochila ({consumables.length})</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDefend}
                className="flex items-center justify-center gap-2 rounded-xl border border-violet-500/40 bg-violet-950/60 py-3 text-sm font-bold text-violet-200 hover:bg-violet-900/70 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>Defender (+6 PM)</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleFlee}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 py-3 text-sm font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Footprints className="w-4 h-4" />
                <span>{canFlee ? 'Huir' : 'Duelo Fijo'}</span>
              </button>
            </div>
          )}

          {subMenu === 'spells' && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  Elige un encantamiento
                </span>
                <button
                  type="button"
                  onClick={() => setSubMenu('main')}
                  className="text-xs font-bold text-amber-300 hover:underline cursor-pointer"
                >
                  Volver
                </button>
              </div>
              <div className="grid max-h-44 grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto rpg-scroll pr-1">
                {player.spells.map((id) => {
                  const sp = SPELLS[id];
                  if (!sp) return null;
                  const enough = mp >= sp.mpCost;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={busy || !enough}
                      onClick={() => handleCastSpell(id)}
                      className={`flex items-center justify-between rounded-xl border p-2.5 text-left transition-colors ${
                        enough
                          ? 'border-slate-700 bg-slate-900 hover:border-amber-400/60 hover:bg-slate-800 cursor-pointer'
                          : 'border-slate-800 bg-slate-950 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <SpellIcon spellId={id} className="w-4 h-4 shrink-0" />
                          <span className="text-xs font-bold text-white truncate">
                            {sp.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                          {ELEMENT_LABEL[sp.element]} ·{' '}
                          {sp.effect === 'heal'
                            ? `Cura ${sp.power}+`
                            : sp.effect === 'shield'
                            ? 'Escudo'
                            : `Poder ${sp.power}`}
                        </p>
                      </div>
                      <span className="font-pixel text-[11px] text-sky-400 shrink-0">
                        {sp.mpCost} PM
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {subMenu === 'bag' && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400">
                  Pociones y dulces curativos
                </span>
                <button
                  type="button"
                  onClick={() => setSubMenu('main')}
                  className="text-xs font-bold text-amber-300 hover:underline cursor-pointer"
                >
                  Volver
                </button>
              </div>
              {consumables.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No te quedan pociones curativas. Visita Las Tres Escobas en Hogsmeade.
                </p>
              ) : (
                <div className="grid max-h-44 grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto rpg-scroll pr-1">
                  {consumables.map(([id, qty]) => {
                    const item = ITEMS[id];
                    if (!item) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={busy}
                        onClick={() => handleUseItem(id)}
                        className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-left hover:border-emerald-400/60 hover:bg-slate-800 cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <ItemIcon itemId={id} className="w-7 h-7 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {item.description}
                            </p>
                          </div>
                        </div>
                        <span className="font-pixel text-xs text-amber-300 shrink-0">
                          x{qty}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
