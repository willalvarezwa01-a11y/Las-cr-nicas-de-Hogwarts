export type HouseId = 'gryffindor' | 'slytherin' | 'ravenclaw' | 'hufflepuff';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type MapId =
  | 'hogwarts_grounds'
  | 'great_hall'
  | 'gryffindor_common'
  | 'slytherin_common'
  | 'ravenclaw_common'
  | 'hufflepuff_common'
  | 'potions_dungeon'
  | 'forbidden_forest'
  | 'hogsmeade';

export type TileType =
  | 'grass'
  | 'tall_grass'
  | 'dark_grass'
  | 'path'
  | 'cobble'
  | 'stone_floor'
  | 'wood_floor'
  | 'castle_wall'
  | 'dark_wall'
  | 'house_wall'
  | 'roof_red'
  | 'roof_dark'
  | 'roof_blue'
  | 'roof_snow'
  | 'snow'
  | 'water'
  | 'bridge'
  | 'tree'
  | 'pine_tree'
  | 'snow_pine'
  | 'flower'
  | 'torch_wall'
  | 'table'
  | 'bookshelf'
  | 'cauldron'
  | 'door'
  | 'carpet_red'
  | 'carpet_green'
  | 'carpet_blue'
  | 'carpet_gold'
  | 'bed_heal'
  | 'banner_g'
  | 'banner_s'
  | 'banner_r'
  | 'banner_h'
  | 'fireplace'
  | 'chest'
  | 'herb_patch'
  | 'crystal'
  | 'fence'
  | 'lamppost'
  | 'sorting_pedestal';

export type SpellElement = 'force' | 'fire' | 'ice' | 'light' | 'shield' | 'patronus';

export interface Spell {
  id: string;
  name: string;
  incantation: string;
  element: SpellElement;
  power: number;
  mpCost: number;
  accuracy: number;
  effect: 'damage' | 'heal' | 'shield' | 'stun';
  description: string;
  color: string;
  unlockLevel?: number;
}

export interface Item {
  id: string;
  name: string;
  category: 'consumable' | 'material' | 'key';
  price: number;
  description: string;
  healHp?: number;
  healMp?: number;
  iconColor: string;
}

export interface EnemyTemplate {
  id: string;
  name: string;
  title: string;
  spriteId: string;
  baseLevel: number;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  xpReward: number;
  galleonReward: number;
  housePointsReward: number;
  weakness?: SpellElement;
  spells: { name: string; power: number; color: string; effect?: 'stun' | 'drain' }[];
  isBoss?: boolean;
  lore: string;
}

export interface ActiveEnemy extends EnemyTemplate {
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
}

export interface Portal {
  x: number;
  y: number;
  targetMap: MapId;
  targetX: number;
  targetY: number;
  targetDir?: Direction;
  label?: string;
  requiredHouse?: HouseId;
}

export interface WorldInteractable {
  id: string;
  x: number;
  y: number;
  type: 'chest' | 'herb' | 'heal_bed' | 'sign' | 'sorting_hat';
  title: string;
  message: string;
  itemReward?: { itemId: string; qty: number };
  galleonReward?: number;
  questFlag?: string;
}

export interface NPCData {
  id: string;
  name: string;
  title: string;
  mapId: MapId;
  x: number;
  y: number;
  dir: Direction;
  spriteId: string;
  house?: HouseId;
  dialogue: string[];
  questId?: string;
  healer?: boolean;
  shopItemIds?: string[];
  duelEnemyId?: string;
  duelLevel?: number;
  duelIntro?: string;
  duelVictory?: string;
}

export interface QuestObjective {
  id: string;
  description: string;
  type: 'talk' | 'collect' | 'defeat' | 'visit';
  targetId: string;
  requiredCount: number;
}

export interface QuestDefinition {
  id: string;
  title: string;
  chapter: string;
  giverNpcId: string;
  giverName: string;
  description: string;
  prerequisiteQuestId?: string;
  objectives: QuestObjective[];
  rewards: {
    xp: number;
    galleons: number;
    housePoints: number;
    spellId?: string;
    itemId?: string;
    itemQty?: number;
  };
  completionText: string;
}

export interface GameMap {
  id: MapId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  tiles: TileType[][];
  portals: Portal[];
  interactables: WorldInteractable[];
  encounterTable?: { enemyId: string; minLvl: number; maxLvl: number; weight: number }[];
  ambientEffect?: 'embers' | 'fireflies' | 'snow' | 'magic';
  bgColor: string;
  isInterior?: boolean;
}

export interface PlayerState {
  name: string;
  house: HouseId;
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  galleons: number;
  mapId: MapId;
  x: number;
  y: number;
  dir: Direction;
  spells: string[];
  inventory: Record<string, number>;
  activeQuests: string[];
  completedQuests: string[];
  questProgress: Record<string, Record<string, number>>;
  defeatedNpcs: string[];
  openedChests: string[];
  visitedMaps: MapId[];
  bestiary: string[];
  housePoints: Record<HouseId, number>;
}
