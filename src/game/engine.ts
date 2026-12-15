import { ENEMIES, ITEMS, NPCS, QUESTS, SPELLS } from './data';
import { HOUSE_COMMON_MAP } from './maps';
import { ActiveEnemy, HouseId, MapId, PlayerState, QuestDefinition } from './types';

export const SAVE_KEY = 'hogwarts_pixel_rpg_save_v1';

export function createNewPlayer(name: string, house: HouseId): PlayerState {
  const houseBonus: Record<HouseId, number> = {
    gryffindor: 10,
    slytherin: 10,
    ravenclaw: 10,
    hufflepuff: 10,
  };

  return {
    name: name.trim() || 'Alex',
    house,
    level: 1,
    xp: 0,
    xpToNext: 60,
    hp: 65,
    maxHp: 65,
    mp: 35,
    maxMp: 35,
    galleons: 60,
    mapId: 'great_hall',
    x: 9,
    y: 8,
    dir: 'up',
    spells: ['flipendo', 'episkey', 'protego'],
    inventory: {
      item_wiggenweld: 3,
      item_choco_frog: 2,
      item_elixir: 1,
    },
    activeQuests: ['q_welcome'],
    completedQuests: [],
    questProgress: {
      q_welcome: { talk_dumbledore: 0, visit_common: 0 },
    },
    defeatedNpcs: [],
    openedChests: [],
    visitedMaps: ['great_hall'],
    bestiary: [],
    housePoints: {
      gryffindor: 100 + (house === 'gryffindor' ? houseBonus.gryffindor : 0),
      slytherin: 100 + (house === 'slytherin' ? houseBonus.slytherin : 0),
      ravenclaw: 100 + (house === 'ravenclaw' ? houseBonus.ravenclaw : 0),
      hufflepuff: 100 + (house === 'hufflepuff' ? houseBonus.hufflepuff : 0),
    },
  };
}

export function saveGame(player: PlayerState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(player));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGame(): PlayerState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerState;
    if (!parsed || !parsed.house || !parsed.mapId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function spawnEnemy(enemyId: string, levelOverride?: number): ActiveEnemy {
  const tpl = ENEMIES[enemyId] || ENEMIES.pixie;
  const lvl = levelOverride ?? tpl.baseLevel;
  const scale = 1 + (lvl - tpl.baseLevel) * 0.14;
  const maxHp = Math.round(tpl.baseHp * Math.max(0.85, scale));
  return {
    ...tpl,
    level: lvl,
    hp: maxHp,
    maxHp,
    atk: Math.round(tpl.baseAtk * Math.max(0.85, scale)),
    def: Math.round(tpl.baseDef * Math.max(0.85, scale)),
  };
}

export function grantXpAndRewards(
  player: PlayerState,
  xpGain: number,
  galleonsGain: number,
  housePointsGain: number
): { next: PlayerState; leveledUp: boolean; unlockedSpells: string[] } {
  let next = {
    ...player,
    xp: player.xp + xpGain,
    galleons: player.galleons + galleonsGain,
    housePoints: {
      ...player.housePoints,
      [player.house]: (player.housePoints[player.house] || 0) + housePointsGain,
    },
    spells: [...player.spells],
  };

  let leveledUp = false;
  const unlockedSpells: string[] = [];

  while (next.xp >= next.xpToNext) {
    next.xp -= next.xpToNext;
    next.level += 1;
    next.xpToNext = Math.round(next.xpToNext * 1.45);
    next.maxHp += 14;
    next.maxMp += 7;
    next.hp = next.maxHp;
    next.mp = next.maxMp;
    leveledUp = true;

    // Check level-unlocked spells
    Object.values(SPELLS).forEach((sp) => {
      if (sp.unlockLevel && next.level >= sp.unlockLevel && !next.spells.includes(sp.id)) {
        next.spells.push(sp.id);
        unlockedSpells.push(sp.name);
      }
    });
  }

  return { next, leveledUp, unlockedSpells };
}

export function addItemToInventory(
  inv: Record<string, number>,
  itemId: string,
  qty: number
): Record<string, number> {
  return {
    ...inv,
    [itemId]: (inv[itemId] || 0) + qty,
  };
}

export function applyQuestEvent(
  player: PlayerState,
  eventType: 'talk' | 'collect' | 'defeat' | 'visit',
  targetId: string,
  amount = 1
): {
  next: PlayerState;
  completedNow: QuestDefinition[];
  leveledUp: boolean;
  unlockedSpells: string[];
} {
  let next: PlayerState = {
    ...player,
    activeQuests: [...player.activeQuests],
    completedQuests: [...player.completedQuests],
    questProgress: { ...player.questProgress },
    inventory: { ...player.inventory },
    spells: [...player.spells],
  };

  const completedNow: QuestDefinition[] = [];
  let anyLeveledUp = false;
  const unlockedAll: string[] = [];

  // Normalize house common room visit
  const normalizedTarget =
    eventType === 'visit' && targetId === HOUSE_COMMON_MAP[next.house]
      ? 'house_common'
      : targetId;

  for (const qId of [...next.activeQuests]) {
    const def = QUESTS.find((q) => q.id === qId);
    if (!def) continue;

    const prog = { ...(next.questProgress[qId] || {}) };
    let changed = false;

    for (const obj of def.objectives) {
      if (
        obj.type === eventType &&
        (obj.targetId === targetId || obj.targetId === normalizedTarget)
      ) {
        const cur = prog[obj.id] || 0;
        if (cur < obj.requiredCount) {
          // For 'collect' we can also sync with inventory count if applicable
          if (eventType === 'collect') {
            const invCount = next.inventory[obj.targetId] || 0;
            prog[obj.id] = Math.min(obj.requiredCount, Math.max(cur + amount, invCount));
          } else {
            prog[obj.id] = Math.min(obj.requiredCount, cur + amount);
          }
          changed = true;
        }
      }
    }

    if (changed) {
      next.questProgress[qId] = prog;
    }

    // Check if all objectives done
    const allDone = def.objectives.every(
      (obj) => (prog[obj.id] || 0) >= obj.requiredCount
    );

    if (allDone) {
      next.activeQuests = next.activeQuests.filter((id) => id !== qId);
      if (!next.completedQuests.includes(qId)) {
        next.completedQuests.push(qId);
      }
      if (def.rewards.spellId && !next.spells.includes(def.rewards.spellId)) {
        next.spells.push(def.rewards.spellId);
        unlockedAll.push(SPELLS[def.rewards.spellId]?.name || def.rewards.spellId);
      }
      if (def.rewards.itemId && def.rewards.itemQty) {
        next.inventory = addItemToInventory(
          next.inventory,
          def.rewards.itemId,
          def.rewards.itemQty
        );
      }
      const rewardRes = grantXpAndRewards(
        next,
        def.rewards.xp,
        def.rewards.galleons,
        def.rewards.housePoints
      );
      next = rewardRes.next;
      if (rewardRes.leveledUp) anyLeveledUp = true;
      unlockedAll.push(...rewardRes.unlockedSpells);
      completedNow.push(def);
    }
  }

  return {
    next,
    completedNow,
    leveledUp: anyLeveledUp,
    unlockedSpells: unlockedAll,
  };
}

export function canAcceptQuest(player: PlayerState, questId: string): boolean {
  if (
    player.activeQuests.includes(questId) ||
    player.completedQuests.includes(questId)
  ) {
    return false;
  }
  const q = QUESTS.find((item) => item.id === questId);
  if (!q) return false;
  if (q.prerequisiteQuestId && !player.completedQuests.includes(q.prerequisiteQuestId)) {
    return false;
  }
  return true;
}

export function acceptQuest(player: PlayerState, questId: string): PlayerState {
  if (!canAcceptQuest(player, questId)) return player;
  const q = QUESTS.find((item) => item.id === questId);
  if (!q) return player;

  const initProg: Record<string, number> = {};
  q.objectives.forEach((o) => {
    if (o.type === 'collect') {
      initProg[o.id] = Math.min(o.requiredCount, player.inventory[o.targetId] || 0);
    } else if (o.type === 'visit') {
      const visited =
        o.targetId === 'house_common'
          ? player.visitedMaps.includes(HOUSE_COMMON_MAP[player.house])
          : player.visitedMaps.includes(o.targetId as MapId);
      initProg[o.id] = visited ? 1 : 0;
    } else {
      initProg[o.id] = 0;
    }
  });

  return {
    ...player,
    activeQuests: [...player.activeQuests, questId],
    questProgress: {
      ...player.questProgress,
      [questId]: initProg,
    },
  };
}

export function getNpcMarker(player: PlayerState, npcId: string): '!' | '?' | null {
  const npc = NPCS.find((n) => n.id === npcId);
  if (!npc) return null;

  if (npc.questId && canAcceptQuest(player, npc.questId)) {
    return '!';
  }

  for (const qId of player.activeQuests) {
    const def = QUESTS.find((q) => q.id === qId);
    if (!def) continue;
    const prog = player.questProgress[qId] || {};
    const needsTalk = def.objectives.some(
      (o) => o.type === 'talk' && o.targetId === npcId && (prog[o.id] || 0) < o.requiredCount
    );
    const needsDuel =
      npc.duelEnemyId &&
      def.objectives.some(
        (o) =>
          o.type === 'defeat' &&
          o.targetId === npc.duelEnemyId &&
          (prog[o.id] || 0) < o.requiredCount
      );
    if (needsTalk || needsDuel) return '?';
  }

  return null;
}

export function formatRewardSummary(def: QuestDefinition): string {
  const parts = [
    `+${def.rewards.xp} XP`,
    `+${def.rewards.galleons} Galeones`,
    `+${def.rewards.housePoints} Pts Casa`,
  ];
  if (def.rewards.spellId && SPELLS[def.rewards.spellId]) {
    parts.push(`Hechizo: ${SPELLS[def.rewards.spellId].name}`);
  }
  if (def.rewards.itemId && ITEMS[def.rewards.itemId]) {
    parts.push(`${def.rewards.itemQty || 1}x ${ITEMS[def.rewards.itemId].name}`);
  }
  return parts.join(' · ');
}
