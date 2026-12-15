import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Gamepad2,
  Menu,
  ScrollText,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BattleModal } from './components/BattleModal';
import { ActiveDialogue, DialogueBox } from './components/DialogueBox';
import { GameCanvas, MoveVector } from './components/GameCanvas';
import { HouseCrest, SpellIcon } from './components/GameIcons';
import { MobileControls } from './components/MobileControls';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  FAST_TRAVEL_DESTS,
  MenuTab,
  QuestAndMenuModal,
} from './components/QuestAndMenuModal';
import { TitleAndSorting } from './components/TitleAndSorting';
import { ITEMS, QUESTS, SPELLS } from './game/data';
import {
  acceptQuest,
  addItemToInventory,
  applyQuestEvent,
  canAcceptQuest,
  clearSave,
  createNewPlayer,
  grantXpAndRewards,
  loadGame,
  saveGame,
  spawnEnemy,
} from './game/engine';
import { GAME_MAPS, HOUSE_COMMON_MAP } from './game/maps';
import { HOUSE_COLORS } from './game/pixelArt';
import { sfx } from './game/sound';
import {
  ActiveEnemy,
  Direction,
  HouseId,
  MapId,
  NPCData,
  PlayerState,
  Portal,
  WorldInteractable,
} from './game/types';

export default function App() {
  const [savedGame, setSavedGame] = useState<PlayerState | null>(() => loadGame());
  const [player, setPlayer] = useState<PlayerState | null>(null);
  const [equippedSpellId, setEquippedSpellId] = useState<string>('flipendo');
  const [dialogue, setDialogue] = useState<ActiveDialogue | null>(null);
  const [battle, setBattle] = useState<{
    enemy: ActiveEnemy;
    canFlee: boolean;
    npcId?: string;
    introText?: string;
    victoryText?: string;
  } | null>(null);
  const [menuTab, setMenuTab] = useState<MenuTab | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  });

  const moveVecRef = useRef<MoveVector>({ x: 0, y: 0 });
  const sprintRef = useRef<boolean>(false);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);
  const playerLatestRef = useRef<PlayerState | null>(player);
  playerLatestRef.current = player;

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  const updatePlayer = useCallback((updater: (prev: PlayerState) => PlayerState) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveGame(next);
      return next;
    });
  }, []);

  // Ensure equipped spell is always valid
  useEffect(() => {
    if (player && !player.spells.includes(equippedSpellId)) {
      setEquippedSpellId(player.spells[0] || 'flipendo');
    }
  }, [player, equippedSpellId]);

  // Passive MP regeneration while exploring so player can cast spells freely
  useEffect(() => {
    if (!player || dialogue || battle || menuTab) return;
    const id = window.setInterval(() => {
      setPlayer((prev) => {
        if (!prev || prev.mp >= prev.maxMp) return prev;
        return { ...prev, mp: Math.min(prev.maxMp, prev.mp + 2) };
      });
    }, 800);
    return () => window.clearInterval(id);
  }, [!!player, !!dialogue, !!battle, !!menuTab]);

  const handleStartNewGame = (name: string, house: HouseId) => {
    const fresh = createNewPlayer(name, house);
    saveGame(fresh);
    setSavedGame(fresh);
    setPlayer(fresh);
    setEquippedSpellId('flipendo');
    setDialogue({
      speaker: 'Sombrero Seleccionador',
      subtitle: 'El Gran Comedor',
      spriteId: 'dumbledore',
      house,
      lines: [
        `¡Bienvenido a ${HOUSE_COLORS[house].name}, ${fresh.name}!`,
        'Habla con el Director Dumbledore al norte del Gran Comedor. Además, ya puedes lanzar hechizos en cualquier lugar con clic, F o los números 1-9.',
      ],
    });
  };

  const handleContinue = () => {
    const loaded = loadGame();
    if (loaded) {
      setPlayer(loaded);
      notify(`Bienvenido de nuevo, ${loaded.name} (${GAME_MAPS[loaded.mapId].name})`);
    }
  };

  // Recompute smooth 8-way vector from pressed keys
  const recomputeKeyVector = useCallback(() => {
    const keys = pressedKeysRef.current;
    let x = 0;
    let y = 0;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    moveVecRef.current = { x, y };
  }, []);

  // PC Keyboard Listeners
  useEffect(() => {
    if (!player) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();

      if (e.key === 'Shift') {
        sprintRef.current = true;
      }

      if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright' || k === 'w' || k === 'a' || k === 's' || k === 'd') {
        if (!dialogue && !battle && !menuTab) {
          e.preventDefault();
          pressedKeysRef.current.add(k);
          recomputeKeyVector();
        }
        return;
      }

      if (dialogue || battle) return;

      if (k === 'm' || e.key === 'Escape') {
        e.preventDefault();
        sfx.playSelect();
        setMenuTab((prev) => (prev ? null : 'quests'));
        return;
      }

      if (menuTab) return;

      // Number hotkeys 1-9 to select & immediately cast spell!
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= 9 && player.spells[num - 1]) {
        e.preventDefault();
        const sId = player.spells[num - 1];
        setEquippedSpellId(sId);
        window.dispatchEvent(new CustomEvent('hogwarts-cast-spell', { detail: { spellId: sId } }));
        return;
      }

      if (k === 'f' || k === 'q') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('hogwarts-cast-spell', { detail: { spellId: equippedSpellId } }));
        return;
      }

      if (e.key === ' ' || e.key === 'Enter' || k === 'z' || k === 'e') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('hogwarts-interact'));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === 'Shift') {
        sprintRef.current = false;
      }
      if (pressedKeysRef.current.has(k)) {
        pressedKeysRef.current.delete(k);
        recomputeKeyVector();
      }
    };

    const onBlur = () => {
      pressedKeysRef.current.clear();
      moveVecRef.current = { x: 0, y: 0 };
      sprintRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [player, dialogue, battle, menuTab, equippedSpellId, recomputeKeyVector]);

  useEffect(() => {
    if (dialogue || battle || menuTab) {
      pressedKeysRef.current.clear();
      moveVecRef.current = { x: 0, y: 0 };
      sprintRef.current = false;
    }
  }, [dialogue, battle, menuTab]);

  const handleSyncPosition = useCallback((x: number, y: number, dir: Direction) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      if (prev.x === x && prev.y === y && prev.dir === dir) return prev;
      const next = { ...prev, x, y, dir };
      saveGame(next);
      return next;
    });
  }, []);

  const handlePortal = useCallback(
    (portal: Portal) => {
      moveVecRef.current = { x: 0, y: 0 };
      pressedKeysRef.current.clear();

      updatePlayer((prev) => {
        const visited = prev.visitedMaps.includes(portal.targetMap)
          ? prev.visitedMaps
          : [...prev.visitedMaps, portal.targetMap];

        let next: PlayerState = {
          ...prev,
          mapId: portal.targetMap,
          x: portal.targetX,
          y: portal.targetY,
          dir: portal.targetDir || prev.dir,
          visitedMaps: visited,
        };

        const qRes = applyQuestEvent(next, 'visit', portal.targetMap, 1);
        next = qRes.next;

        if (qRes.completedNow.length > 0) {
          sfx.playQuestComplete();
          const q = qRes.completedNow[0];
          notify(`¡Misión completada: ${q.title}!`);
        } else {
          notify(GAME_MAPS[portal.targetMap].name);
        }

        return next;
      });
    },
    [updatePlayer, notify]
  );

  const handleSpendMp = useCallback((amount: number): boolean => {
    if (amount <= 0) return true;
    const latest = playerLatestRef.current;
    if (!latest || latest.mp < amount) return false;
    playerLatestRef.current = { ...latest, mp: latest.mp - amount };
    setPlayer((prev) => {
      if (!prev || prev.mp < amount) return prev;
      return { ...prev, mp: prev.mp - amount };
    });
    return true;
  }, []);

  const handleOverworldHeal = useCallback((amount: number) => {
    updatePlayer((prev) => ({
      ...prev,
      hp: Math.min(prev.maxHp, prev.hp + amount),
    }));
  }, [updatePlayer]);

  const handleOverworldDamage = useCallback((amount: number) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const nextHp = prev.hp - amount;
      if (nextHp <= 0) {
        const homeMap = HOUSE_COMMON_MAP[prev.house];
        setDialogue({
          speaker: 'Madam Pomfrey',
          subtitle: 'Enfermería de Hogwarts',
          spriteId: 'mcgonagall',
          lines: [
            'Las criaturas mágicas te superaron, pero logré traerte a tu Sala Común a salvo.',
            'Ya estás curado. ¡Sigue practicando tus hechizos!',
          ],
        });
        const rescued: PlayerState = {
          ...prev,
          mapId: homeMap,
          x: 7,
          y: 8,
          dir: 'down',
          hp: prev.maxHp,
          mp: prev.maxMp,
        };
        saveGame(rescued);
        return rescued;
      }
      const hurt = { ...prev, hp: nextHp };
      saveGame(hurt);
      return hurt;
    });
  }, []);

  const handleOverworldDefeat = useCallback(
    (enemy: ActiveEnemy) => {
      updatePlayer((prev) => {
        const bestiary = prev.bestiary.includes(enemy.id)
          ? prev.bestiary
          : [...prev.bestiary, enemy.id];
        let next: PlayerState = { ...prev, bestiary };
        const rew = grantXpAndRewards(
          next,
          enemy.xpReward,
          enemy.galleonReward,
          enemy.housePointsReward
        );
        next = rew.next;

        const qRes = applyQuestEvent(next, 'defeat', enemy.id, 1);
        next = qRes.next;

        if (qRes.completedNow.length > 0) {
          sfx.playQuestComplete();
          const q = qRes.completedNow[0];
          notify(`★ ¡Misión completada: ${q.title}! (${q.completionText})`);
        } else if (rew.leveledUp) {
          notify(
            `¡Subiste a Nivel ${next.level}! ${
              rew.unlockedSpells.length > 0
                ? `Nuevo hechizo: ${rew.unlockedSpells.join(', ')}`
                : ''
            }`
          );
        } else {
          notify(`+${enemy.xpReward} XP · +${enemy.galleonReward} G`);
        }

        return next;
      });
    },
    [updatePlayer, notify]
  );

  const handleInteractNpc = useCallback(
    (npc: NPCData) => {
      if (!player) return;
      moveVecRef.current = { x: 0, y: 0 };
      let nextState = { ...player };
      const extraLines: string[] = [];

      const talkRes = applyQuestEvent(nextState, 'talk', npc.id, 1);
      nextState = talkRes.next;
      if (talkRes.completedNow.length > 0) {
        sfx.playQuestComplete();
        const doneQ = talkRes.completedNow[0];
        extraLines.push(`★ ¡Misión completada: ${doneQ.title}! ${doneQ.completionText}`);
        notify(`¡Misión completada: ${doneQ.title}!`);
      }

      if (npc.questId && canAcceptQuest(nextState, npc.questId)) {
        nextState = acceptQuest(nextState, npc.questId);
        const qDef = QUESTS.find((q) => q.id === npc.questId);
        if (qDef) {
          extraLines.push(`Nueva misión aceptada: ${qDef.title}. ${qDef.description}`);
          notify(`Nueva misión: ${qDef.title}`);
        }
      }

      saveGame(nextState);
      setPlayer(nextState);

      setDialogue({
        speaker: npc.name,
        subtitle: npc.title,
        spriteId: npc.spriteId,
        house: npc.house,
        lines: [...npc.dialogue, ...extraLines],
        npc,
        canDuel: !!npc.duelEnemyId,
        canHeal: !!npc.healer,
        shopItemIds: npc.shopItemIds,
      });
    },
    [player, notify]
  );

  const handleInteractObject = useCallback(
    (obj: WorldInteractable) => {
      if (!player) return;
      moveVecRef.current = { x: 0, y: 0 };

      if (obj.type === 'heal_bed') {
        sfx.playHeal();
        updatePlayer((prev) => ({
          ...prev,
          hp: prev.maxHp,
          mp: prev.maxMp,
        }));
        setDialogue({
          speaker: obj.title,
          lines: [obj.message],
        });
        return;
      }

      if (obj.type === 'sign') {
        setDialogue({
          speaker: obj.title,
          lines: [obj.message],
        });
        return;
      }

      if (obj.type === 'chest' || obj.type === 'herb') {
        if (player.openedChests.includes(obj.id)) {
          setDialogue({
            speaker: obj.title,
            lines: [
              obj.type === 'herb'
                ? 'Ya recolectaste las hojas de este brote mágico.'
                : 'Este cofre ya fue abierto.',
            ],
          });
          return;
        }

        sfx.playVictory();
        let completedMsg: string | null = null;
        updatePlayer((prev) => {
          let next: PlayerState = {
            ...prev,
            openedChests: [...prev.openedChests, obj.id],
            galleons: prev.galleons + (obj.galleonReward || 0),
          };
          if (obj.itemReward) {
            next.inventory = addItemToInventory(
              next.inventory,
              obj.itemReward.itemId,
              obj.itemReward.qty
            );
            const qRes = applyQuestEvent(
              next,
              'collect',
              obj.itemReward.itemId,
              obj.itemReward.qty
            );
            next = qRes.next;
            if (qRes.completedNow.length > 0) {
              sfx.playQuestComplete();
              completedMsg = `★ ¡Misión completada: ${qRes.completedNow[0].title}!`;
              notify(`¡Misión completada: ${qRes.completedNow[0].title}!`);
            }
          }
          return next;
        });

        setDialogue({
          speaker: obj.title,
          lines: completedMsg ? [obj.message, completedMsg] : [obj.message],
        });
      }
    },
    [player, updatePlayer, notify]
  );

  const handleStartNpcDuel = (npc: NPCData) => {
    if (!npc.duelEnemyId) return;
    setDialogue(null);
    const enemy = spawnEnemy(npc.duelEnemyId, npc.duelLevel);
    setBattle({
      enemy,
      canFlee: false,
      npcId: npc.id,
      introText: npc.duelIntro,
      victoryText: npc.duelVictory,
    });
  };

  const handleBattleFinish = (res: {
    outcome: 'win' | 'lose' | 'flee';
    hpLeft: number;
    mpLeft: number;
    usedItems: Record<string, number>;
    enemy: ActiveEnemy;
  }) => {
    const activeBattle = battle;
    setBattle(null);
    if (!player || !activeBattle) return;

    if (res.outcome === 'flee') {
      updatePlayer((prev) => ({
        ...prev,
        hp: Math.max(1, res.hpLeft),
        mp: res.mpLeft,
        inventory: res.usedItems,
      }));
      notify('Escapaste del combate.');
      return;
    }

    if (res.outcome === 'lose') {
      const homeMap = HOUSE_COMMON_MAP[player.house];
      updatePlayer((prev) => ({
        ...prev,
        mapId: homeMap,
        x: 7,
        y: 8,
        dir: 'down',
        hp: prev.maxHp,
        mp: prev.maxMp,
        inventory: res.usedItems,
      }));
      setDialogue({
        speaker: 'Madam Pomfrey',
        subtitle: 'Enfermería de Hogwarts',
        spriteId: 'mcgonagall',
        lines: [
          'Te encontramos exhausto tras el duelo y te trajimos a tu Sala Común.',
          'Ya estás recuperado. ¡Prepara pociones y vuelve más fuerte!',
        ],
      });
      return;
    }

    const summaryLines: string[] = [];
    if (activeBattle.victoryText) {
      summaryLines.push(activeBattle.victoryText);
    }

    updatePlayer((prev) => {
      const bestiary = prev.bestiary.includes(res.enemy.id)
        ? prev.bestiary
        : [...prev.bestiary, res.enemy.id];
      const defeatedNpcs =
        activeBattle.npcId && !prev.defeatedNpcs.includes(activeBattle.npcId)
          ? [...prev.defeatedNpcs, activeBattle.npcId]
          : prev.defeatedNpcs;

      let next: PlayerState = {
        ...prev,
        hp: Math.max(1, res.hpLeft),
        mp: res.mpLeft,
        inventory: res.usedItems,
        bestiary,
        defeatedNpcs,
      };

      const rew = grantXpAndRewards(
        next,
        res.enemy.xpReward,
        res.enemy.galleonReward,
        res.enemy.housePointsReward
      );
      next = rew.next;

      summaryLines.push(
        `Ganaste +${res.enemy.xpReward} XP, +${res.enemy.galleonReward} Galeones y +${res.enemy.housePointsReward} Puntos para ${HOUSE_COLORS[prev.house].name}.`
      );
      if (rew.leveledUp) {
        summaryLines.push(
          `¡Subiste al Nivel ${next.level}! Tu Salud y Magia máximas aumentaron.`
        );
      }
      if (rew.unlockedSpells.length > 0) {
        summaryLines.push(`¡Aprendiste: ${rew.unlockedSpells.join(', ')}!`);
      }

      const qRes = applyQuestEvent(next, 'defeat', res.enemy.id, 1);
      next = qRes.next;
      if (qRes.completedNow.length > 0) {
        sfx.playQuestComplete();
        qRes.completedNow.forEach((q) => {
          summaryLines.push(`★ ¡Misión completada: ${q.title}! ${q.completionText}`);
        });
      }

      return next;
    });

    setDialogue({
      speaker: 'Victoria en Duelo',
      lines: summaryLines,
    });
  };

  const handleHealNpc = () => {
    updatePlayer((prev) => ({
      ...prev,
      hp: prev.maxHp,
      mp: prev.maxMp,
    }));
    notify('¡Salud y Magia restauradas al 100%!');
  };

  const handleBuyItem = (itemId: string) => {
    const item = ITEMS[itemId];
    if (!item || !player) return;
    if (player.galleons < item.price) {
      sfx.playBump();
      return;
    }
    updatePlayer((prev) => {
      let next: PlayerState = {
        ...prev,
        galleons: prev.galleons - item.price,
        inventory: addItemToInventory(prev.inventory, itemId, 1),
      };
      const qRes = applyQuestEvent(next, 'collect', itemId, 1);
      next = qRes.next;
      if (qRes.completedNow.length > 0) {
        sfx.playQuestComplete();
        notify(`¡Misión completada: ${qRes.completedNow[0].title}!`);
      } else {
        notify(`Compraste 1x ${item.name}`);
      }
      return next;
    });
  };

  const handleUseItemInMenu = (itemId: string) => {
    const item = ITEMS[itemId];
    if (!item || !player || (player.inventory[itemId] || 0) <= 0) return;
    updatePlayer((prev) => {
      const inv = { ...prev.inventory, [itemId]: prev.inventory[itemId] - 1 };
      if (inv[itemId] <= 0) delete inv[itemId];
      return {
        ...prev,
        hp: item.healHp ? Math.min(prev.maxHp, prev.hp + item.healHp) : prev.hp,
        mp: item.healMp ? Math.min(prev.maxMp, prev.mp + item.healMp) : prev.mp,
        inventory: inv,
      };
    });
    notify(`Usaste ${item.name}`);
  };

  const handleFastTravel = (mapId: MapId) => {
    const dest = FAST_TRAVEL_DESTS.find((d) => d.mapId === mapId);
    if (!dest) return;
    setMenuTab(null);
    updatePlayer((prev) => ({
      ...prev,
      mapId: dest.mapId,
      x: dest.x,
      y: dest.y,
      dir: 'down',
    }));
    notify(`Viajaste con Polvo Flu a ${GAME_MAPS[mapId].name}`);
  };

  if (!player) {
    return (
      <TitleAndSorting
        existingSave={savedGame}
        onContinue={handleContinue}
        onStartNewGame={handleStartNewGame}
      />
    );
  }

  const currentMap = GAME_MAPS[player.mapId];
  const hpPct = Math.round((player.hp / player.maxHp) * 100);
  const mpPct = Math.round((player.mp / player.maxMp) * 100);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#0b0f19] select-none">
      {/* Compact Top HUD */}
      <header className="z-20 flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/95 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <HouseCrest house={player.house} className="w-9 h-9 shrink-0" />

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <span className="truncate max-w-[90px] sm:max-w-none">{player.name}</span>
              <span className="text-slate-400">·</span>
              <span className="font-pixel text-[10px] text-amber-300 shrink-0">
                Nv.{player.level}
              </span>
              <span className="hidden sm:inline text-slate-400">·</span>
              <span className="hidden sm:inline font-pixel text-[10px] text-amber-300 tabular-nums shrink-0">
                {player.galleons} G
              </span>
            </div>

            <div className="mt-1 flex items-center gap-2">
              <div className="flex items-center gap-1">
                <div className="h-1.5 w-14 sm:w-20 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
                <span className="hidden md:inline font-pixel text-[9px] text-slate-300 tabular-nums">
                  {player.hp}/{player.maxHp}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <div className="h-1.5 w-12 sm:w-16 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-sky-500 transition-all duration-150"
                    style={{ width: `${mpPct}%` }}
                  />
                </div>
                <span className="hidden md:inline font-pixel text-[9px] text-slate-300 tabular-nums">
                  {player.mp}/{player.maxMp}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden lg:flex flex-col items-center text-center">
          <span className="font-display text-sm font-bold text-amber-300">
            {currentMap.name}
          </span>
          <span className="text-[11px] text-slate-400">{currentMap.subtitle}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton compact />

          <button
            type="button"
            onClick={() => {
              sfx.playSelect();
              setMenuTab('quests');
            }}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
          >
            <ScrollText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Misiones</span>
            {player.activeQuests.length > 0 && (
              <span className="font-pixel text-[10px] text-amber-300">
                ({player.activeQuests.length})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.playSelect();
              setMenuTab('map');
            }}
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
            <span>Polvo Flu</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.playSelect();
              setShowTouchPad((v) => !v);
            }}
            title="Mostrar/Ocultar controles táctiles"
            className={`rounded-lg border p-1.5 transition-colors cursor-pointer ${
              showTouchPad
                ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMuted = !muted;
              sfx.muted = nextMuted;
              setMuted(nextMuted);
            }}
            title={muted ? 'Activar sonido' : 'Silenciar'}
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.playSelect();
              setMenuTab('quests');
            }}
            aria-label="Abrir Menú"
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Overworld Viewport */}
      <main className="relative flex-1 overflow-hidden">
        <GameCanvas
          player={player}
          equippedSpellId={equippedSpellId}
          moveVecRef={moveVecRef}
          sprintRef={sprintRef}
          paused={!!dialogue || !!battle || !!menuTab}
          onSyncPosition={handleSyncPosition}
          onPortal={handlePortal}
          onInteractNpc={handleInteractNpc}
          onInteractObject={handleInteractObject}
          onSpendMp={handleSpendMp}
          onOverworldHeal={handleOverworldHeal}
          onOverworldDamage={handleOverworldDamage}
          onOverworldDefeat={handleOverworldDefeat}
        />

        {/* Mobile Zone Indicator */}
        <div className="pointer-events-none absolute top-2.5 left-3 lg:hidden rounded-lg bg-slate-950/75 px-2.5 py-1 border border-slate-800/80">
          <p className="font-display text-xs font-bold text-amber-300">
            {currentMap.name}
          </p>
        </div>

        {/* Floating Toast Notification */}
        {toast && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-amber-400/50 bg-slate-950/95 px-4 py-2 text-center shadow-xl max-w-[90vw]">
            <p className="text-xs sm:text-sm font-semibold text-amber-200 truncate">
              {toast}
            </p>
          </div>
        )}

        {/* Quick-Spell Action Hotbar (GTA-style instant spell casting!) */}
        {!dialogue && !battle && !menuTab && (
          <div className="pointer-events-auto fixed bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 overflow-x-auto max-w-[96vw] rounded-xl border border-slate-700/80 bg-slate-950/90 px-2 py-1.5 shadow-2xl">
            {player.spells.map((sId, idx) => {
              const sp = SPELLS[sId];
              if (!sp) return null;
              const active = equippedSpellId === sId;
              const enoughMp = player.mp >= sp.mpCost;
              return (
                <button
                  key={sId}
                  type="button"
                  onClick={() => {
                    setEquippedSpellId(sId);
                    window.dispatchEvent(
                      new CustomEvent('hogwarts-cast-spell', { detail: { spellId: sId } })
                    );
                  }}
                  title={`${sp.name} (${sp.mpCost} PM) — Tecla ${idx + 1}`}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-transform active:scale-95 cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-slate-800 text-white'
                      : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:bg-slate-800'
                  } ${!enoughMp ? 'opacity-45' : ''}`}
                >
                  <span className="hidden sm:inline font-pixel text-[10px] text-slate-400">
                    {idx + 1}
                  </span>
                  <SpellIcon spellId={sId} className="w-4 h-4 shrink-0" />
                  <span>{sp.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Touch Analog + Action Controls (Android / Toggleable on PC) */}
        {showTouchPad && !dialogue && !battle && !menuTab && (
          <MobileControls
            moveVecRef={moveVecRef}
            equippedSpellId={equippedSpellId}
            onCastSpell={() =>
              window.dispatchEvent(
                new CustomEvent('hogwarts-cast-spell', {
                  detail: { spellId: equippedSpellId },
                })
              )
            }
            onInteract={() => window.dispatchEvent(new CustomEvent('hogwarts-interact'))}
            onOpenMenu={() => {
              sfx.playSelect();
              setMenuTab('quests');
            }}
          />
        )}
      </main>

      {/* Dialogue Overlay */}
      {dialogue && (
        <DialogueBox
          dialogue={dialogue}
          galleons={player.galleons}
          onClose={() => setDialogue(null)}
          onStartDuel={handleStartNpcDuel}
          onHeal={handleHealNpc}
          onBuyItem={handleBuyItem}
        />
      )}

      {/* Turn-Based Boss / Rival Duel */}
      {battle && (
        <BattleModal
          player={player}
          initialEnemy={battle.enemy}
          canFlee={battle.canFlee}
          introText={battle.introText}
          onFinish={handleBattleFinish}
        />
      )}

      {/* Grimorio Menu */}
      {menuTab && (
        <QuestAndMenuModal
          player={player}
          initialTab={menuTab}
          onClose={() => setMenuTab(null)}
          onUseItem={handleUseItemInMenu}
          onFastTravel={handleFastTravel}
          onManualSave={() => {
            saveGame(player);
            notify('Partida guardada en este dispositivo.');
          }}
          onResetGame={() => {
            clearSave();
            setSavedGame(null);
            setMenuTab(null);
            setPlayer(null);
          }}
        />
      )}
    </div>
  );
}
