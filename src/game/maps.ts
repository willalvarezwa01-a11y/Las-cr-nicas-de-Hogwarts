import { GameMap, MapId, TileType } from './types';

function createGrid(w: number, h: number, fill: TileType): TileType[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

function fillRect(
  grid: TileType[][],
  x: number,
  y: number,
  w: number,
  h: number,
  tile: TileType
) {
  for (let row = y; row < y + h; row++) {
    if (row < 0 || row >= grid.length) continue;
    for (let col = x; col < x + w; col++) {
      if (col < 0 || col >= grid[0].length) continue;
      grid[row][col] = tile;
    }
  }
}

function borderRect(
  grid: TileType[][],
  x: number,
  y: number,
  w: number,
  h: number,
  tile: TileType
) {
  for (let col = x; col < x + w; col++) {
    if (grid[y]) grid[y][col] = tile;
    if (grid[y + h - 1]) grid[y + h - 1][col] = tile;
  }
  for (let row = y; row < y + h; row++) {
    if (grid[row]) {
      grid[row][x] = tile;
      grid[row][x + w - 1] = tile;
    }
  }
}

function buildGreatHall(): GameMap {
  const w = 19;
  const h = 15;
  const tiles = createGrid(w, h, 'stone_floor');
  borderRect(tiles, 0, 0, w, h, 'castle_wall');
  fillRect(tiles, 1, 1, w - 2, 1, 'castle_wall');

  // Banners & torches along top wall
  tiles[1][3] = 'banner_g';
  tiles[1][6] = 'banner_r';
  tiles[1][9] = 'torch_wall';
  tiles[1][12] = 'banner_h';
  tiles[1][15] = 'banner_s';
  tiles[0][5] = 'torch_wall';
  tiles[0][13] = 'torch_wall';

  // Center gold carpet aisle
  fillRect(tiles, 8, 2, 3, 12, 'carpet_gold');

  // Headmaster dais table
  fillRect(tiles, 6, 2, 7, 1, 'table');
  tiles[2][9] = 'carpet_gold'; // space for Dumbledore at 9,3

  // 4 House Dining Tables (with walkable aisles!)
  fillRect(tiles, 3, 6, 2, 5, 'table');
  fillRect(tiles, 6, 6, 1, 5, 'table');
  fillRect(tiles, 12, 6, 1, 5, 'table');
  fillRect(tiles, 14, 6, 2, 5, 'table');

  // Doors
  tiles[14][8] = 'door';
  tiles[14][9] = 'door';
  tiles[14][10] = 'door';
  tiles[4][0] = 'door'; // Gryffindor
  tiles[10][0] = 'door'; // Hufflepuff
  tiles[4][18] = 'door'; // Ravenclaw
  tiles[10][18] = 'door'; // Slytherin
  tiles[1][16] = 'door'; // Potions Dungeon stairs

  return {
    id: 'great_hall',
    name: 'El Gran Comedor',
    subtitle: 'Corazón del Castillo de Hogwarts',
    width: w,
    height: h,
    tiles,
    bgColor: '#0b0f19',
    isInterior: true,
    ambientEffect: 'embers',
    portals: [
      { x: 8, y: 14, targetMap: 'hogwarts_grounds', targetX: 16, targetY: 10, targetDir: 'down', label: 'Terrenos de Hogwarts' },
      { x: 9, y: 14, targetMap: 'hogwarts_grounds', targetX: 16, targetY: 10, targetDir: 'down', label: 'Terrenos de Hogwarts' },
      { x: 10, y: 14, targetMap: 'hogwarts_grounds', targetX: 16, targetY: 10, targetDir: 'down', label: 'Terrenos de Hogwarts' },
      { x: 0, y: 4, targetMap: 'gryffindor_common', targetX: 13, targetY: 6, targetDir: 'left', label: 'Torre de Gryffindor' },
      { x: 0, y: 10, targetMap: 'hufflepuff_common', targetX: 13, targetY: 6, targetDir: 'left', label: 'Sala de Hufflepuff' },
      { x: 18, y: 4, targetMap: 'ravenclaw_common', targetX: 1, targetY: 6, targetDir: 'right', label: 'Torre de Ravenclaw' },
      { x: 18, y: 10, targetMap: 'slytherin_common', targetX: 1, targetY: 6, targetDir: 'right', label: 'Mazmorra de Slytherin' },
      { x: 16, y: 1, targetMap: 'potions_dungeon', targetX: 8, targetY: 12, targetDir: 'up', label: 'Aula de Pociones' },
    ],
    interactables: [
      {
        id: 'sign_great_hall',
        x: 7,
        y: 12,
        type: 'sign',
        title: 'Directorio del Castillo',
        message: 'Izquierda: Gryffindor y Hufflepuff · Derecha: Ravenclaw y Slytherin · Norte-Este: Mazmorras de Pociones · Sur: Terrenos de Hogwarts.',
      },
    ],
  };
}

function buildHouseRoom(
  id: MapId,
  name: string,
  subtitle: string,
  carpet: TileType,
  banner: TileType,
  exitSide: 'left' | 'right',
  exitReturn: { x: number; y: number; dir: 'left' | 'right' },
  chestId: string,
  chestItem: string
): GameMap {
  const w = 15;
  const h = 13;
  const tiles = createGrid(w, h, 'wood_floor');
  borderRect(tiles, 0, 0, w, h, 'castle_wall');
  fillRect(tiles, 1, 1, w - 2, 1, 'castle_wall');

  fillRect(tiles, 3, 3, 9, 7, carpet);
  tiles[1][7] = 'fireplace';
  tiles[1][4] = banner;
  tiles[1][10] = banner;
  tiles[1][2] = 'bookshelf';
  tiles[1][3] = 'bookshelf';
  tiles[1][11] = 'bookshelf';
  tiles[1][12] = 'bookshelf';
  tiles[1][5] = 'torch_wall';
  tiles[1][9] = 'torch_wall';

  // Healing bed (walkable / interactable)
  tiles[3][2] = 'bed_heal';
  tiles[3][12] = 'chest';
  tiles[9][3] = 'table';
  tiles[9][11] = 'table';

  const doorX = exitSide === 'right' ? 14 : 0;
  tiles[6][doorX] = 'door';

  return {
    id,
    name,
    subtitle,
    width: w,
    height: h,
    tiles,
    bgColor: '#0c101d',
    isInterior: true,
    ambientEffect: 'embers',
    portals: [
      {
        x: doorX,
        y: 6,
        targetMap: 'great_hall',
        targetX: exitReturn.x,
        targetY: exitReturn.y,
        targetDir: exitReturn.dir,
        label: 'Gran Comedor',
      },
    ],
    interactables: [
      {
        id: `${id}_bed`,
        x: 2,
        y: 3,
        type: 'heal_bed',
        title: 'Cama de Descanso',
        message: 'Descansas junto a la chimenea de tu Casa. ¡Tu Salud y Magia se restauran por completo!',
      },
      {
        id: chestId,
        x: 12,
        y: 3,
        type: 'chest',
        title: 'Cofre de Bienvenida',
        message: '¡Encontraste provisiones mágicas escondidas en la Sala Común!',
        itemReward: { itemId: chestItem, qty: 2 },
        galleonReward: 35,
      },
    ],
  };
}

function buildPotionsDungeon(): GameMap {
  const w = 17;
  const h = 14;
  const tiles = createGrid(w, h, 'stone_floor');
  borderRect(tiles, 0, 0, w, h, 'dark_wall');
  fillRect(tiles, 1, 1, w - 2, 1, 'dark_wall');

  tiles[1][4] = 'torch_wall';
  tiles[1][8] = 'banner_s';
  tiles[1][12] = 'torch_wall';
  tiles[1][2] = 'bookshelf';
  tiles[1][3] = 'bookshelf';
  tiles[1][13] = 'bookshelf';
  tiles[1][14] = 'bookshelf';

  // Bubbling cauldrons
  tiles[5][4] = 'cauldron';
  tiles[5][12] = 'cauldron';
  tiles[8][4] = 'cauldron';
  tiles[8][12] = 'cauldron';

  tiles[3][14] = 'chest';
  tiles[13][8] = 'door';

  return {
    id: 'potions_dungeon',
    name: 'Mazmorra de Pociones',
    subtitle: 'Aula del Profesor Snape',
    width: w,
    height: h,
    tiles,
    bgColor: '#070a12',
    isInterior: true,
    ambientEffect: 'magic',
    portals: [
      { x: 8, y: 13, targetMap: 'great_hall', targetX: 16, targetY: 2, targetDir: 'down', label: 'Gran Comedor' },
    ],
    interactables: [
      {
        id: 'chest_potions_1',
        x: 14,
        y: 3,
        type: 'chest',
        title: 'Armario de Ingredientes',
        message: '¡Obtuviste Elixires Mágicos y Galeones del laboratorio!',
        itemReward: { itemId: 'item_elixir', qty: 2 },
        galleonReward: 30,
      },
    ],
  };
}

function buildHogwartsGrounds(): GameMap {
  const w = 36;
  const h = 32;
  const tiles = createGrid(w, h, 'grass');

  // Outer treeline border
  borderRect(tiles, 0, 0, w, h, 'pine_tree');

  // North Hogwarts Castle Facade (x=9..23, y=1..9)
  fillRect(tiles, 9, 1, 15, 3, 'roof_dark');
  fillRect(tiles, 10, 4, 13, 5, 'castle_wall');
  fillRect(tiles, 14, 1, 5, 2, 'roof_blue');
  tiles[6][12] = 'banner_g';
  tiles[6][14] = 'banner_r';
  tiles[6][18] = 'banner_h';
  tiles[6][20] = 'banner_s';
  tiles[7][11] = 'torch_wall';
  tiles[7][21] = 'torch_wall';
  tiles[8][15] = 'door';
  tiles[8][16] = 'door';
  tiles[8][17] = 'door';

  // Courtyard cobblestone plaza
  fillRect(tiles, 9, 9, 15, 7, 'cobble');
  tiles[10][9] = 'lamppost';
  tiles[10][23] = 'lamppost';
  tiles[15][9] = 'lamppost';
  tiles[15][23] = 'lamppost';

  // Main paths
  fillRect(tiles, 15, 16, 3, 12, 'path'); // South path to Draco plaza
  fillRect(tiles, 1, 6, 9, 2, 'path'); // West road to Hogsmeade
  fillRect(tiles, 9, 7, 2, 3, 'path');
  fillRect(tiles, 18, 14, 17, 2, 'path'); // East road to Forbidden Forest

  // Open West exit to Hogsmeade
  tiles[6][0] = 'path';
  tiles[7][0] = 'path';

  // Open East exit to Forbidden Forest
  tiles[14][35] = 'path';
  tiles[15][35] = 'path';

  // Black Lake (southwest)
  fillRect(tiles, 2, 18, 10, 11, 'water');
  fillRect(tiles, 1, 20, 2, 8, 'water');
  // Wooden pier / bridge on lake
  fillRect(tiles, 6, 17, 2, 4, 'bridge');
  fillRect(tiles, 12, 23, 3, 2, 'path');

  // Tall grass encounter patches (South, West & East)
  fillRect(tiles, 3, 11, 5, 5, 'tall_grass');
  fillRect(tiles, 13, 25, 6, 4, 'tall_grass');
  fillRect(tiles, 24, 9, 7, 4, 'tall_grass');
  fillRect(tiles, 21, 17, 6, 3, 'tall_grass');

  // Flower gardens & Herbs (for Snape's quest!)
  fillRect(tiles, 4, 3, 4, 2, 'flower');
  tiles[4][5] = 'herb_patch';
  tiles[19][22] = 'herb_patch';
  tiles[28][10] = 'herb_patch';

  // Hagrid's Hut (southeast x=26..31, y=20..23)
  fillRect(tiles, 27, 19, 5, 2, 'roof_red');
  fillRect(tiles, 27, 21, 5, 2, 'house_wall');
  tiles[22][29] = 'door';
  fillRect(tiles, 25, 23, 8, 2, 'path');
  // Pumpkin/Herb patch next to Hagrid
  fillRect(tiles, 32, 21, 2, 3, 'fence');
  tiles[24][32] = 'herb_patch';

  // Draco's dueling plaza
  fillRect(tiles, 14, 20, 5, 4, 'cobble');
  tiles[21][13] = 'lamppost';
  tiles[21][19] = 'lamppost';

  // Secret chest behind castle west
  tiles[3][3] = 'chest';
  tiles[28][30] = 'chest';

  return {
    id: 'hogwarts_grounds',
    name: 'Terrenos de Hogwarts',
    subtitle: 'Castillo, Lago Negro y Cabaña de Hagrid',
    width: w,
    height: h,
    tiles,
    bgColor: '#132a17',
    ambientEffect: 'fireflies',
    encounterTable: [
      { enemyId: 'pixie', minLvl: 1, maxLvl: 3, weight: 45 },
      { enemyId: 'boggart', minLvl: 2, maxLvl: 4, weight: 35 },
      { enemyId: 'hippogriff', minLvl: 3, maxLvl: 4, weight: 20 },
    ],
    portals: [
      { x: 15, y: 8, targetMap: 'great_hall', targetX: 9, targetY: 13, targetDir: 'up', label: 'Gran Comedor' },
      { x: 16, y: 8, targetMap: 'great_hall', targetX: 9, targetY: 13, targetDir: 'up', label: 'Gran Comedor' },
      { x: 17, y: 8, targetMap: 'great_hall', targetX: 9, targetY: 13, targetDir: 'up', label: 'Gran Comedor' },
      { x: 0, y: 6, targetMap: 'hogsmeade', targetX: 25, targetY: 10, targetDir: 'left', label: 'Aldea de Hogsmeade' },
      { x: 0, y: 7, targetMap: 'hogsmeade', targetX: 25, targetY: 11, targetDir: 'left', label: 'Aldea de Hogsmeade' },
      { x: 35, y: 14, targetMap: 'forbidden_forest', targetX: 1, targetY: 13, targetDir: 'right', label: 'Bosque Prohibido' },
      { x: 35, y: 15, targetMap: 'forbidden_forest', targetX: 1, targetY: 14, targetDir: 'right', label: 'Bosque Prohibido' },
    ],
    interactables: [
      {
        id: 'herb_grounds_1',
        x: 5,
        y: 4,
        type: 'herb',
        title: 'Brote de Díctamo',
        message: 'Recolectaste Díctamo Silvestre fresco.',
        itemReward: { itemId: 'item_dittany', qty: 1 },
      },
      {
        id: 'herb_grounds_2',
        x: 22,
        y: 19,
        type: 'herb',
        title: 'Brote de Díctamo',
        message: 'Recolectaste Díctamo Silvestre aromático.',
        itemReward: { itemId: 'item_dittany', qty: 1 },
      },
      {
        id: 'herb_grounds_3',
        x: 32,
        y: 24,
        type: 'herb',
        title: 'Jardín de Hagrid',
        message: 'Recolectaste Díctamo Silvestre del huerto de Hagrid.',
        itemReward: { itemId: 'item_dittany', qty: 1 },
      },
      {
        id: 'chest_grounds_nw',
        x: 3,
        y: 3,
        type: 'chest',
        title: 'Cofre Oculto del Jardín',
        message: '¡Encontraste Pociones Wiggenweld y 40 Galeones!',
        itemReward: { itemId: 'item_wiggenweld', qty: 2 },
        galleonReward: 40,
      },
      {
        id: 'chest_grounds_se',
        x: 30,
        y: 28,
        type: 'chest',
        title: 'Alijo del Guardabosques',
        message: '¡Encontraste una Poción Herbovital Suprema y 50 Galeones!',
        itemReward: { itemId: 'item_supreme_potion', qty: 1 },
        galleonReward: 50,
      },
      {
        id: 'sign_grounds_center',
        x: 14,
        y: 15,
        type: 'sign',
        title: 'Señal del Patio',
        message: 'Norte: Castillo de Hogwarts · Oeste: Hogsmeade · Este: Bosque Prohibido · Sur: Lago Negro y Cabaña de Hagrid.',
      },
      {
        id: 'hagrid_hut_door',
        x: 29,
        y: 22,
        type: 'sign',
        title: 'Cabaña de Hagrid',
        message: 'Huele a té caliente y pasteles de roca. Hagrid está vigilando afuera.',
      },
    ],
  };
}

function buildHogsmeade(): GameMap {
  const w = 27;
  const h = 20;
  const tiles = createGrid(w, h, 'snow');
  borderRect(tiles, 0, 0, w, h, 'snow_pine');

  // Cobblestone village main street
  fillRect(tiles, 4, 9, 22, 3, 'cobble');
  fillRect(tiles, 12, 8, 3, 8, 'cobble');
  tiles[10][26] = 'cobble';
  tiles[11][26] = 'cobble';

  // Ollivanders Branch (top left)
  fillRect(tiles, 5, 3, 7, 2, 'roof_snow');
  fillRect(tiles, 5, 5, 7, 2, 'house_wall');
  tiles[6][8] = 'door';

  // Three Broomsticks Inn (top right)
  fillRect(tiles, 16, 3, 7, 2, 'roof_red');
  fillRect(tiles, 16, 5, 7, 2, 'house_wall');
  tiles[6][19] = 'door';

  // Weasleys' Wizard Wheezes stall (bottom center)
  fillRect(tiles, 10, 15, 7, 2, 'roof_blue');
  fillRect(tiles, 10, 17, 7, 2, 'house_wall');

  // Warm lampposts
  tiles[8][6] = 'lamppost';
  tiles[8][14] = 'lamppost';
  tiles[8][22] = 'lamppost';
  tiles[12][6] = 'lamppost';
  tiles[12][20] = 'lamppost';

  // Chest
  tiles[16][3] = 'chest';

  return {
    id: 'hogsmeade',
    name: 'Aldea de Hogsmeade',
    subtitle: 'El único pueblo enteramente mágico de Gran Bretaña',
    width: w,
    height: h,
    tiles,
    bgColor: '#1e293b',
    ambientEffect: 'snow',
    portals: [
      { x: 26, y: 10, targetMap: 'hogwarts_grounds', targetX: 1, targetY: 6, targetDir: 'right', label: 'Terrenos de Hogwarts' },
      { x: 26, y: 11, targetMap: 'hogwarts_grounds', targetX: 1, targetY: 7, targetDir: 'right', label: 'Terrenos de Hogwarts' },
    ],
    interactables: [
      {
        id: 'chest_hogsmeade',
        x: 3,
        y: 16,
        type: 'chest',
        title: 'Regalo de Honeydukes',
        message: '¡Encontraste Ranas de Chocolate y 60 Galeones bajo la nieve!',
        itemReward: { itemId: 'item_choco_frog', qty: 2 },
        galleonReward: 60,
      },
      {
        id: 'sign_hogsmeade',
        x: 24,
        y: 9,
        type: 'sign',
        title: 'Bienvenidos a Hogsmeade',
        message: 'Oeste: Varitas de Ollivander · Este: Posada Las Tres Escobas (Tienda y Descanso) · Sur: Puesto Weasley.',
      },
    ],
  };
}

function buildForbiddenForest(): GameMap {
  const w = 32;
  const h = 28;
  const tiles = createGrid(w, h, 'dark_grass');
  borderRect(tiles, 0, 0, w, h, 'pine_tree');

  // Dense interior forest walls/trees creating natural clearings
  fillRect(tiles, 4, 3, 5, 4, 'pine_tree');
  fillRect(tiles, 13, 2, 4, 6, 'pine_tree');
  fillRect(tiles, 5, 18, 6, 5, 'pine_tree');
  fillRect(tiles, 15, 13, 4, 5, 'pine_tree');

  // Winding dirt trails
  fillRect(tiles, 1, 13, 12, 2, 'path');
  fillRect(tiles, 11, 7, 2, 16, 'path');
  fillRect(tiles, 13, 8, 12, 2, 'path'); // path to Acromantula clearing
  fillRect(tiles, 13, 21, 13, 2, 'path'); // path to Dark Ruins

  // Acromantula Clearing (NE)
  fillRect(tiles, 21, 5, 7, 7, 'dark_grass');
  tiles[6][22] = 'crystal';
  tiles[6][26] = 'crystal';

  // Dark Ruins Clearing (SE)
  fillRect(tiles, 22, 19, 7, 7, 'stone_floor');
  tiles[19][22] = 'torch_wall';
  tiles[19][28] = 'torch_wall';
  tiles[25][22] = 'crystal';
  tiles[25][28] = 'crystal';

  // Forest pond
  fillRect(tiles, 4, 9, 4, 3, 'water');

  // Exit back to grounds
  tiles[13][0] = 'path';
  tiles[14][0] = 'path';

  // Treasure chests & herbs
  tiles[3][28] = 'chest';
  tiles[24][3] = 'chest';
  tiles[18][9] = 'herb_patch';

  return {
    id: 'forbidden_forest',
    name: 'El Bosque Prohibido',
    subtitle: 'Hogar de criaturas ancestrales y secretos oscuros',
    width: w,
    height: h,
    tiles,
    bgColor: '#06110e',
    ambientEffect: 'magic',
    encounterTable: [
      { enemyId: 'pixie', minLvl: 4, maxLvl: 5, weight: 25 },
      { enemyId: 'boggart', minLvl: 4, maxLvl: 6, weight: 25 },
      { enemyId: 'hippogriff', minLvl: 5, maxLvl: 6, weight: 15 },
      { enemyId: 'troll', minLvl: 5, maxLvl: 7, weight: 15 },
      { enemyId: 'dementor', minLvl: 6, maxLvl: 8, weight: 20 },
    ],
    portals: [
      { x: 0, y: 13, targetMap: 'hogwarts_grounds', targetX: 34, targetY: 14, targetDir: 'left', label: 'Terrenos de Hogwarts' },
      { x: 0, y: 14, targetMap: 'hogwarts_grounds', targetX: 34, targetY: 15, targetDir: 'left', label: 'Terrenos de Hogwarts' },
    ],
    interactables: [
      {
        id: 'chest_forest_ne',
        x: 28,
        y: 3,
        type: 'chest',
        title: 'Reliquia del Bosque',
        message: '¡Encontraste Poción Herbovital Suprema y 80 Galeones!',
        itemReward: { itemId: 'item_supreme_potion', qty: 2 },
        galleonReward: 80,
      },
      {
        id: 'chest_forest_sw',
        x: 3,
        y: 24,
        type: 'chest',
        title: 'Botín de Centauros',
        message: '¡Encontraste 2 Elixires Mágicos y 50 Galeones!',
        itemReward: { itemId: 'item_elixir', qty: 2 },
        galleonReward: 50,
      },
      {
        id: 'herb_forest_1',
        x: 9,
        y: 18,
        type: 'herb',
        title: 'Díctamo Silvestre',
        message: 'Recolectaste Díctamo Silvestre brillante.',
        itemReward: { itemId: 'item_dittany', qty: 1 },
      },
    ],
  };
}

export const GAME_MAPS: Record<MapId, GameMap> = {
  great_hall: buildGreatHall(),
  gryffindor_common: buildHouseRoom(
    'gryffindor_common',
    'Sala Común de Gryffindor',
    'Torre del León Valiente',
    'carpet_red',
    'banner_g',
    'right',
    { x: 1, y: 4, dir: 'right' },
    'chest_gryffindor',
    'item_wiggenweld'
  ),
  slytherin_common: buildHouseRoom(
    'slytherin_common',
    'Sala Común de Slytherin',
    'Mazmorras bajo el Lago Negro',
    'carpet_green',
    'banner_s',
    'left',
    { x: 17, y: 10, dir: 'left' },
    'chest_slytherin',
    'item_elixir'
  ),
  ravenclaw_common: buildHouseRoom(
    'ravenclaw_common',
    'Torre de Ravenclaw',
    'Santuario de la Sabiduría',
    'carpet_blue',
    'banner_r',
    'left',
    { x: 17, y: 4, dir: 'left' },
    'chest_ravenclaw',
    'item_elixir'
  ),
  hufflepuff_common: buildHouseRoom(
    'hufflepuff_common',
    'Sala Común de Hufflepuff',
    'Refugio Cálido junto a las Cocinas',
    'carpet_gold',
    'banner_h',
    'right',
    { x: 1, y: 10, dir: 'right' },
    'chest_hufflepuff',
    'item_wiggenweld'
  ),
  potions_dungeon: buildPotionsDungeon(),
  hogwarts_grounds: buildHogwartsGrounds(),
  hogsmeade: buildHogsmeade(),
  forbidden_forest: buildForbiddenForest(),
};

export const HOUSE_COMMON_MAP: Record<string, MapId> = {
  gryffindor: 'gryffindor_common',
  slytherin: 'slytherin_common',
  ravenclaw: 'ravenclaw_common',
  hufflepuff: 'hufflepuff_common',
};
