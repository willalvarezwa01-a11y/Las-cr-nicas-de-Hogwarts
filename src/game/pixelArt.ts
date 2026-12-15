import { Direction, HouseId, TileType } from './types';

export const TILE_PX = 16;

export const HOUSE_COLORS: Record<
  HouseId,
  { primary: string; secondary: string; light: string; dark: string; name: string; motto: string }
> = {
  gryffindor: {
    name: 'Gryffindor',
    primary: '#991b1b',
    secondary: '#facc15',
    light: '#ef4444',
    dark: '#450a0a',
    motto: 'Valor, osadía y nobleza',
  },
  slytherin: {
    name: 'Slytherin',
    primary: '#14532d',
    secondary: '#cbd5e1',
    light: '#22c55e',
    dark: '#052e16',
    motto: 'Ambición, astucia y determinación',
  },
  ravenclaw: {
    name: 'Ravenclaw',
    primary: '#1e3a8a',
    secondary: '#d97706',
    light: '#3b82f6',
    dark: '#0f172a',
    motto: 'Ingenio, sabiduría y erudición',
  },
  hufflepuff: {
    name: 'Hufflepuff',
    primary: '#ca8a04',
    secondary: '#1e293b',
    light: '#facc15',
    dark: '#422006',
    motto: 'Lealtad, justicia y trabajo duro',
  },
};

export const SOLID_TILES = new Set<TileType>([
  'castle_wall',
  'dark_wall',
  'house_wall',
  'roof_red',
  'roof_dark',
  'roof_blue',
  'roof_snow',
  'water',
  'tree',
  'pine_tree',
  'snow_pine',
  'torch_wall',
  'table',
  'bookshelf',
  'cauldron',
  'banner_g',
  'banner_s',
  'banner_r',
  'banner_h',
  'fireplace',
  'chest',
  'crystal',
  'fence',
  'lamppost',
  'sorting_pedestal',
]);

// Cache rendered 16x16 offscreen canvases per tile+animFrame
const tileCache = new Map<string, HTMLCanvasElement>();

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function drawTile(
  targetCtx: CanvasRenderingContext2D,
  tile: TileType,
  dx: number,
  dy: number,
  scale: number,
  animFrame: number,
  gx: number,
  gy: number
) {
  const animated =
    tile === 'water' ||
    tile === 'tall_grass' ||
    tile === 'dark_grass' ||
    tile === 'torch_wall' ||
    tile === 'fireplace' ||
    tile === 'cauldron' ||
    tile === 'crystal' ||
    tile === 'lamppost';

  const variant = (gx * 7 + gy * 13) & 3;
  const frame = animated ? animFrame % 4 : 0;
  const key = `${tile}_${frame}_${variant}`;

  let off = tileCache.get(key);
  if (!off) {
    off = document.createElement('canvas');
    off.width = TILE_PX;
    off.height = TILE_PX;
    const c = off.getContext('2d')!;
    renderTilePixels(c, tile, frame, variant);
    tileCache.set(key, off);
  }

  targetCtx.drawImage(off, dx, dy, TILE_PX * scale, TILE_PX * scale);
}

function renderTilePixels(
  c: CanvasRenderingContext2D,
  tile: TileType,
  frame: number,
  variant: number
) {
  switch (tile) {
    case 'grass': {
      px(c, 0, 0, 16, 16, '#3b7d3b');
      px(c, 0, 0, 16, 16, variant % 2 === 0 ? '#3f843f' : '#397939');
      // Subtle pixel grass tufts
      const ox = (variant * 3) % 10;
      const oy = (variant * 5) % 10;
      px(c, ox + 2, oy + 2, 1, 2, '#4ea34e');
      px(c, ox + 3, oy + 1, 1, 3, '#5bb55b');
      px(c, (ox + 9) % 14, (oy + 7) % 14, 1, 2, '#2d632d');
      px(c, (ox + 10) % 14, (oy + 8) % 14, 1, 1, '#4ea34e');
      break;
    }
    case 'tall_grass': {
      px(c, 0, 0, 16, 16, '#2d632d');
      const sway = frame === 1 ? 1 : frame === 3 ? -1 : 0;
      for (let i = 0; i < 4; i++) {
        const bx = i * 4 + 1;
        px(c, bx, 11, 2, 5, '#1e4620');
        px(c, bx + sway, 5, 2, 6, '#3fa34d');
        px(c, bx + sway, 3, 1, 3, '#70c96f');
        px(c, bx + 2, 8, 1, 6, '#2b7a38');
      }
      break;
    }
    case 'dark_grass': {
      px(c, 0, 0, 16, 16, '#152a24');
      const sway = frame === 1 ? 1 : frame === 3 ? -1 : 0;
      for (let i = 0; i < 4; i++) {
        const bx = i * 4 + 1;
        px(c, bx, 10, 2, 6, '#0d1d19');
        px(c, bx + sway, 4, 2, 7, '#1f493d');
        px(c, bx + sway, 2, 1, 3, '#347a66');
      }
      if (variant === 0) px(c, 7, 11, 2, 2, '#6366f1');
      break;
    }
    case 'flower': {
      renderTilePixels(c, 'grass', 0, variant);
      const colors = ['#facc15', '#f43f5e', '#a855f7', '#38bdf8'];
      const col = colors[variant];
      px(c, 4, 5, 1, 3, '#166534');
      px(c, 3, 3, 3, 3, col);
      px(c, 4, 4, 1, 1, '#fef9c3');
      px(c, 11, 11, 1, 3, '#166534');
      px(c, 10, 9, 3, 3, colors[(variant + 1) % 4]);
      px(c, 11, 10, 1, 1, '#fef9c3');
      break;
    }
    case 'herb_patch': {
      renderTilePixels(c, 'grass', 0, variant);
      px(c, 3, 10, 10, 4, '#5c3a21');
      px(c, 4, 11, 8, 2, '#422815');
      // Glowing Dittany / Moondew sprouts
      px(c, 5, 6, 2, 4, '#22c55e');
      px(c, 4, 5, 4, 2, '#4ade80');
      px(c, 10, 6, 2, 4, '#10b981');
      px(c, 9, 4, 4, 2, '#a7f3d0');
      px(c, 6, 4, 1, 1, '#fef08a');
      break;
    }
    case 'path': {
      px(c, 0, 0, 16, 16, '#b89768');
      px(c, 1, 2, 4, 3, '#a68454');
      px(c, 9, 1, 5, 3, '#c8a777');
      px(c, 4, 9, 6, 4, '#a68454');
      px(c, 12, 11, 3, 3, '#967446');
      px(c, 2, 13, 2, 2, '#c8a777');
      break;
    }
    case 'cobble': {
      px(c, 0, 0, 16, 16, '#64748b');
      px(c, 1, 1, 6, 6, '#7c8ba1');
      px(c, 8, 1, 7, 6, '#718096');
      px(c, 1, 8, 7, 7, '#718096');
      px(c, 9, 8, 6, 7, '#8494aa');
      px(c, 0, 7, 16, 1, '#475569');
      px(c, 7, 0, 1, 16, '#475569');
      break;
    }
    case 'stone_floor': {
      px(c, 0, 0, 16, 16, '#4b5563');
      px(c, 0, 0, 16, 1, '#374151');
      px(c, 0, 8, 16, 1, '#374151');
      px(c, 0, 0, 1, 8, '#374151');
      px(c, 8, 8, 1, 8, '#374151');
      px(c, 2, 2, 12, 5, variant % 2 === 0 ? '#556070' : '#4f5a69');
      px(c, 2, 10, 5, 4, '#556070');
      px(c, 10, 10, 4, 4, '#5a6677');
      break;
    }
    case 'wood_floor': {
      px(c, 0, 0, 16, 16, '#7c4a26');
      px(c, 0, 3, 16, 1, '#583217');
      px(c, 0, 7, 16, 1, '#583217');
      px(c, 0, 11, 16, 1, '#583217');
      px(c, 0, 15, 16, 1, '#583217');
      px(c, 5, 0, 1, 4, '#583217');
      px(c, 12, 4, 1, 4, '#583217');
      px(c, 3, 8, 1, 4, '#583217');
      px(c, 10, 12, 1, 4, '#583217');
      px(c, 1, 1, 3, 1, '#945b31');
      px(c, 7, 9, 4, 1, '#945b31');
      break;
    }
    case 'carpet_red':
    case 'carpet_green':
    case 'carpet_blue':
    case 'carpet_gold': {
      const cols = {
        carpet_red: ['#7f1d1d', '#991b1b', '#facc15'],
        carpet_green: ['#14532d', '#166534', '#cbd5e1'],
        carpet_blue: ['#1e3a8a', '#1d4ed8', '#f59e0b'],
        carpet_gold: ['#854d0e', '#a16207', '#fef08a'],
      }[tile];
      px(c, 0, 0, 16, 16, cols[0]);
      px(c, 2, 2, 12, 12, cols[1]);
      px(c, 1, 1, 14, 1, cols[2]);
      px(c, 1, 14, 14, 1, cols[2]);
      break;
    }
    case 'castle_wall': {
      px(c, 0, 0, 16, 16, '#334155');
      px(c, 0, 0, 16, 2, '#1e293b');
      px(c, 1, 3, 6, 4, '#475569');
      px(c, 8, 3, 7, 4, '#3f4d61');
      px(c, 0, 8, 16, 1, '#1e293b');
      px(c, 1, 9, 3, 5, '#3f4d61');
      px(c, 5, 9, 6, 5, '#475569');
      px(c, 12, 9, 4, 5, '#3f4d61');
      px(c, 0, 15, 16, 1, '#0f172a');
      break;
    }
    case 'dark_wall': {
      px(c, 0, 0, 16, 16, '#1e293b');
      px(c, 1, 2, 6, 5, '#273549');
      px(c, 8, 2, 7, 5, '#222f42');
      px(c, 2, 9, 7, 5, '#273549');
      px(c, 10, 9, 5, 5, '#222f42');
      px(c, 0, 15, 16, 1, '#090d16');
      break;
    }
    case 'house_wall': {
      px(c, 0, 0, 16, 16, '#cbd5e1');
      px(c, 0, 0, 16, 2, '#475569');
      px(c, 0, 14, 16, 2, '#475569');
      px(c, 0, 0, 2, 16, '#5c3a21');
      px(c, 14, 0, 2, 16, '#5c3a21');
      px(c, 4, 4, 8, 6, '#38bdf8');
      px(c, 7, 4, 2, 6, '#5c3a21');
      px(c, 4, 6, 8, 2, '#5c3a21');
      break;
    }
    case 'roof_red':
    case 'roof_dark':
    case 'roof_blue':
    case 'roof_snow': {
      const rCols = {
        roof_red: ['#7f1d1d', '#991b1b', '#b91c1c'],
        roof_dark: ['#1e293b', '#334155', '#475569'],
        roof_blue: ['#1e3a8a', '#1d4ed8', '#3b82f6'],
        roof_snow: ['#475569', '#cbd5e1', '#f8fafc'],
      }[tile];
      px(c, 0, 0, 16, 16, rCols[0]);
      for (let y = 1; y < 15; y += 4) {
        px(c, 0, y, 16, 3, y % 8 === 1 ? rCols[1] : rCols[2]);
        px(c, 0, y + 3, 16, 1, rCols[0]);
      }
      break;
    }
    case 'torch_wall': {
      renderTilePixels(c, 'castle_wall', 0, variant);
      // Bracket
      px(c, 7, 8, 2, 6, '#451a03');
      px(c, 6, 7, 4, 2, '#78350f');
      // Animated flame
      const f = frame % 4;
      px(c, 6, 3, 4, 4, '#ea580c');
      px(c, 7 + (f % 2), 2, 2, 4, '#facc15');
      px(c, 7, 4, 2, 2, '#fef08a');
      break;
    }
    case 'water': {
      px(c, 0, 0, 16, 16, '#1d4ed8');
      px(c, 0, 0, 16, 16, '#1e40af');
      const shift = frame * 4;
      px(c, (2 + shift) % 14, 3, 5, 1, '#60a5fa');
      px(c, (8 + shift) % 14, 8, 4, 1, '#93c5fd');
      px(c, (4 + shift) % 14, 13, 5, 1, '#3b82f6');
      break;
    }
    case 'bridge': {
      px(c, 0, 0, 16, 16, '#1e40af');
      px(c, 0, 1, 16, 14, '#92400e');
      px(c, 0, 1, 16, 2, '#b45309');
      px(c, 0, 13, 16, 2, '#78350f');
      for (let x = 2; x < 16; x += 4) {
        px(c, x, 2, 1, 12, '#451a03');
      }
      break;
    }
    case 'tree': {
      renderTilePixels(c, 'grass', 0, variant);
      px(c, 6, 10, 4, 6, '#5c3a21');
      px(c, 7, 11, 2, 5, '#784c2a');
      px(c, 2, 3, 12, 9, '#14532d');
      px(c, 3, 1, 10, 9, '#166534');
      px(c, 4, 2, 7, 5, '#22c55e');
      px(c, 5, 3, 3, 2, '#4ade80');
      break;
    }
    case 'pine_tree': {
      renderTilePixels(c, 'grass', 0, variant);
      px(c, 6, 12, 4, 4, '#451a03');
      px(c, 1, 9, 14, 4, '#064e3b');
      px(c, 3, 6, 10, 4, '#065f46');
      px(c, 5, 3, 6, 4, '#047857');
      px(c, 7, 1, 2, 3, '#10b981');
      break;
    }
    case 'snow': {
      px(c, 0, 0, 16, 16, '#e2e8f0');
      px(c, 2, 3, 3, 2, '#cbd5e1');
      px(c, 10, 11, 4, 2, '#f8fafc');
      px(c, 6, 7, 2, 1, '#cbd5e1');
      break;
    }
    case 'snow_pine': {
      renderTilePixels(c, 'snow', 0, variant);
      px(c, 6, 12, 4, 4, '#451a03');
      px(c, 1, 9, 14, 4, '#0f3f38');
      px(c, 3, 6, 10, 4, '#115e59');
      px(c, 5, 2, 6, 5, '#f8fafc');
      px(c, 2, 9, 4, 1, '#f8fafc');
      px(c, 10, 9, 4, 1, '#f8fafc');
      break;
    }
    case 'door': {
      px(c, 0, 0, 16, 16, '#1e293b');
      px(c, 2, 1, 12, 15, '#78350f');
      px(c, 3, 2, 10, 14, '#92400e');
      px(c, 7, 2, 2, 14, '#451a03');
      px(c, 10, 8, 2, 2, '#facc15');
      px(c, 4, 14, 8, 2, '#f59e0b');
      break;
    }
    case 'table': {
      renderTilePixels(c, 'stone_floor', 0, variant);
      px(c, 1, 3, 14, 9, '#78350f');
      px(c, 2, 4, 12, 6, '#92400e');
      px(c, 3, 5, 3, 2, '#facc15'); // goblet
      px(c, 9, 5, 4, 3, '#f8fafc'); // parchment
      px(c, 2, 12, 2, 3, '#451a03');
      px(c, 12, 12, 2, 3, '#451a03');
      break;
    }
    case 'bookshelf': {
      px(c, 0, 0, 16, 16, '#451a03');
      px(c, 1, 1, 14, 6, '#291509');
      px(c, 1, 9, 14, 6, '#291509');
      const bCols = ['#dc2626', '#2563eb', '#16a34a', '#d97706', '#7c3aed'];
      for (let i = 0; i < 6; i++) {
        px(c, 2 + i * 2, 2, 2, 5, bCols[(i + variant) % 5]);
        px(c, 2 + i * 2, 10, 2, 5, bCols[(i + 2 + variant) % 5]);
      }
      break;
    }
    case 'cauldron': {
      renderTilePixels(c, 'stone_floor', 0, variant);
      px(c, 3, 6, 10, 8, '#1e293b');
      px(c, 4, 5, 8, 2, '#334155');
      px(c, 5, 6, 6, 2, frame % 2 === 0 ? '#22c55e' : '#4ade80');
      px(c, 6 + (frame % 2) * 2, 3, 2, 2, '#86efac');
      px(c, 4, 14, 2, 2, '#0f172a');
      px(c, 10, 14, 2, 2, '#0f172a');
      break;
    }
    case 'banner_g':
    case 'banner_s':
    case 'banner_r':
    case 'banner_h': {
      renderTilePixels(c, 'castle_wall', 0, variant);
      const bMap = {
        banner_g: ['#991b1b', '#facc15'],
        banner_s: ['#14532d', '#cbd5e1'],
        banner_r: ['#1e3a8a', '#f59e0b'],
        banner_h: ['#ca8a04', '#0f172a'],
      }[tile];
      px(c, 4, 1, 8, 12, bMap[0]);
      px(c, 5, 13, 6, 2, bMap[0]);
      px(c, 6, 4, 4, 5, bMap[1]);
      px(c, 3, 1, 10, 1, '#facc15');
      break;
    }
    case 'fireplace': {
      renderTilePixels(c, 'castle_wall', 0, variant);
      px(c, 2, 2, 12, 14, '#475569');
      px(c, 4, 6, 8, 10, '#0f172a');
      px(c, 5, 10, 6, 5, '#ea580c');
      px(c, 6 + (frame % 2), 8, 3, 5, '#facc15');
      px(c, 7, 11, 2, 3, '#fef08a');
      break;
    }
    case 'bed_heal': {
      renderTilePixels(c, 'wood_floor', 0, variant);
      px(c, 2, 1, 12, 14, '#451a03');
      px(c, 3, 2, 10, 4, '#f8fafc'); // pillow
      px(c, 3, 6, 10, 8, '#dc2626'); // blanket
      px(c, 7, 8, 2, 4, '#fef08a'); // healing cross
      px(c, 6, 9, 4, 2, '#fef08a');
      break;
    }
    case 'chest': {
      renderTilePixels(c, 'stone_floor', 0, variant);
      px(c, 2, 4, 12, 10, '#78350f');
      px(c, 3, 5, 10, 8, '#b45309');
      px(c, 2, 8, 12, 2, '#451a03');
      px(c, 7, 7, 2, 3, '#facc15');
      break;
    }
    case 'crystal': {
      renderTilePixels(c, 'dark_grass', 0, variant);
      const glow = frame % 2 === 0 ? '#38bdf8' : '#818cf8';
      px(c, 6, 3, 4, 11, '#0284c7');
      px(c, 7, 2, 2, 10, glow);
      px(c, 3, 8, 3, 6, '#0369a1');
      px(c, 10, 7, 3, 7, glow);
      break;
    }
    case 'fence': {
      renderTilePixels(c, 'grass', 0, variant);
      px(c, 2, 4, 3, 10, '#78350f');
      px(c, 11, 4, 3, 10, '#78350f');
      px(c, 0, 6, 16, 2, '#92400e');
      px(c, 0, 10, 16, 2, '#92400e');
      break;
    }
    case 'lamppost': {
      renderTilePixels(c, 'cobble', 0, variant);
      px(c, 7, 5, 2, 10, '#1e293b');
      px(c, 5, 13, 6, 2, '#0f172a');
      px(c, 5, 1, 6, 5, '#334155');
      px(c, 6, 2, 4, 3, frame % 2 === 0 ? '#fef08a' : '#fde047');
      break;
    }
    case 'sorting_pedestal': {
      renderTilePixels(c, 'carpet_gold', 0, variant);
      px(c, 4, 8, 8, 7, '#475569');
      px(c, 3, 13, 10, 2, '#334155');
      // Sorting Hat pixel silhouette
      px(c, 4, 5, 8, 3, '#5c3a21');
      px(c, 5, 3, 6, 3, '#784c2a');
      px(c, 6, 1, 3, 3, '#5c3a21');
      px(c, 7, 4, 2, 1, '#facc15');
      break;
    }
  }
}

export interface SpriteStyle {
  skin: string;
  hair: string;
  robe: string;
  trim: string;
  hat?: 'wizard' | 'witch' | 'none';
  glasses?: boolean;
  beard?: string;
  big?: boolean;
  ghost?: boolean;
}

export function getSpriteStyle(spriteId: string, playerHouse?: HouseId): SpriteStyle {
  const housePal = playerHouse ? HOUSE_COLORS[playerHouse] : HOUSE_COLORS.gryffindor;
  switch (spriteId) {
    case 'player':
      return {
        skin: '#f5cba7',
        hair: '#2c1e16',
        robe: '#1e293b',
        trim: housePal.primary,
        hat: 'none',
        glasses: false,
      };
    case 'dumbledore':
      return {
        skin: '#f5cba7',
        hair: '#e2e8f0',
        robe: '#4c1d95',
        trim: '#facc15',
        hat: 'wizard',
        beard: '#f1f5f9',
        glasses: true,
      };
    case 'mcgonagall':
      return {
        skin: '#f5cba7',
        hair: '#475569',
        robe: '#065f46',
        trim: '#d4af37',
        hat: 'witch',
        glasses: true,
      };
    case 'snape':
      return {
        skin: '#ede0d4',
        hair: '#0f172a',
        robe: '#0f172a',
        trim: '#334155',
      };
    case 'hagrid':
      return {
        skin: '#e0ac82',
        hair: '#451a03',
        robe: '#5c3a21',
        trim: '#78350f',
        beard: '#451a03',
        big: true,
      };
    case 'harry':
      return {
        skin: '#f5cba7',
        hair: '#171717',
        robe: '#1e293b',
        trim: '#991b1b',
        glasses: true,
      };
    case 'hermione':
      return {
        skin: '#f5cba7',
        hair: '#6b3e26',
        robe: '#1e293b',
        trim: '#991b1b',
      };
    case 'ron':
      return {
        skin: '#f5cba7',
        hair: '#ea580c',
        robe: '#1e293b',
        trim: '#991b1b',
      };
    case 'draco':
      return {
        skin: '#fdebd0',
        hair: '#fef08a',
        robe: '#1e293b',
        trim: '#14532d',
      };
    case 'luna':
      return {
        skin: '#fdebd0',
        hair: '#fde047',
        robe: '#1e293b',
        trim: '#1e3a8a',
        glasses: true,
      };
    case 'cedric':
      return {
        skin: '#f5cba7',
        hair: '#5c3a21',
        robe: '#1e293b',
        trim: '#ca8a04',
      };
    case 'ghost':
      return {
        skin: '#bae6fd',
        hair: '#e0f2fe',
        robe: '#7dd3fc',
        trim: '#e0f2fe',
        ghost: true,
      };
    case 'ollivander':
      return {
        skin: '#f5cba7',
        hair: '#cbd5e1',
        robe: '#3f2e21',
        trim: '#b45309',
      };
    default:
      return {
        skin: '#f5cba7',
        hair: '#78350f',
        robe: '#334155',
        trim: '#64748b',
      };
  }
}

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  spriteId: string,
  dx: number,
  dy: number,
  scale: number,
  dir: Direction,
  walkStep: number,
  playerHouse?: HouseId
) {
  const st = getSpriteStyle(spriteId, playerHouse);
  const wScale = st.big ? scale * 1.15 : scale;
  const xOff = st.big ? -scale * 1.2 : 0;

  ctx.save();
  if (st.ghost) {
    ctx.globalAlpha = 0.72;
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(dx + 8 * scale, dy + 14.5 * scale, 5.5 * wScale, 2.2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = walkStep % 2 === 1 ? -1 : 0;
  const baseY = dy - 5 * scale + bob * scale;
  const bx = dx + xOff;

  const p = (rx: number, ry: number, rw: number, rh: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(
      Math.round(bx + rx * wScale),
      Math.round(baseY + ry * scale),
      Math.ceil(rw * wScale),
      Math.ceil(rh * scale)
    );
  };

  // Boots / walk legs
  const legL = walkStep === 1 ? -1 : 0;
  const legR = walkStep === 3 ? -1 : 0;
  p(5, 17 + legL, 2, 3, '#0f172a');
  p(9, 17 + legR, 2, 3, '#0f172a');

  // Robe / Body
  p(4, 9, 8, 9, st.robe);
  // Scarf / House trim
  p(4, 9, 8, 2, st.trim);
  if (dir === 'down') {
    p(9, 11, 2, 3, st.trim);
  }

  // Arms
  const armSwing = walkStep === 1 ? 1 : walkStep === 3 ? -1 : 0;
  p(2, 10 + armSwing, 2, 5, st.robe);
  p(12, 10 - armSwing, 2, 5, st.robe);
  p(2, 14 + armSwing, 2, 1.5, st.skin);
  p(12, 14 - armSwing, 2, 1.5, st.skin);

  // Head
  p(4, 2, 8, 7, st.skin);

  // Hair & Face by direction
  if (dir === 'up') {
    p(4, 1, 8, 7, st.hair);
  } else if (dir === 'left') {
    p(4, 1, 8, 3, st.hair);
    p(7, 3, 5, 5, st.hair);
    p(5, 5, 1.5, 1.5, '#0f172a');
    if (st.glasses) p(4.5, 4.5, 2.5, 2, '#facc15');
  } else if (dir === 'right') {
    p(4, 1, 8, 3, st.hair);
    p(4, 3, 5, 5, st.hair);
    p(9.5, 5, 1.5, 1.5, '#0f172a');
    if (st.glasses) p(9, 4.5, 2.5, 2, '#facc15');
  } else {
    // down
    p(4, 1, 8, 3, st.hair);
    p(3.5, 2, 1.5, 4, st.hair);
    p(11, 2, 1.5, 4, st.hair);
    // Eyes
    p(5.5, 5, 1.3, 1.6, '#0f172a');
    p(9.2, 5, 1.3, 1.6, '#0f172a');
    if (st.glasses) {
      p(5, 4.5, 2.5, 2, 'rgba(250,204,21,0.55)');
      p(8.5, 4.5, 2.5, 2, 'rgba(250,204,21,0.55)');
    }
    if (st.beard) {
      p(4.5, 7, 7, 5, st.beard);
      p(5.5, 12, 5, 2, st.beard);
    }
  }

  // Hat
  if (st.hat === 'wizard' || st.hat === 'witch') {
    const hatCol = st.hat === 'wizard' ? '#4c1d95' : '#0f172a';
    p(2, 1, 12, 1.5, hatCol);
    p(4, -2, 8, 3, hatCol);
    p(6, -5, 4, 3, hatCol);
    p(4, 0, 8, 1, '#facc15');
  }

  ctx.restore();
}

export function drawBattlePixelArt(
  canvas: HTMLCanvasElement,
  spriteId: string,
  playerHouse?: HouseId
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw on a 32x32 virtual grid scaled to canvas size
  const s = canvas.width / 32;
  const p = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.floor(x * s), Math.floor(y * s), Math.ceil(w * s), Math.ceil(h * s));
  };

  if (spriteId === 'player_back') {
    const pal = playerHouse ? HOUSE_COLORS[playerHouse] : HOUSE_COLORS.gryffindor;
    // Back view of student casting spells
    p(9, 14, 14, 15, '#1e293b');
    p(10, 14, 12, 3, pal.primary);
    p(14, 17, 4, 6, pal.secondary);
    p(10, 6, 12, 9, '#2c1e16'); // hair back
    p(11, 13, 10, 2, '#f5cba7');
    // Extended arm + wand
    p(22, 13, 4, 4, '#1e293b');
    p(25, 10, 2, 4, '#f5cba7');
    p(26, 4, 2, 7, '#92400e');
    p(26, 2, 3, 3, '#fef08a');
    return;
  }

  switch (spriteId) {
    case 'pixie': {
      // Wings
      p(4, 7, 7, 8, '#bae6fd');
      p(21, 7, 7, 8, '#bae6fd');
      p(6, 9, 4, 4, '#e0f2fe');
      p(22, 9, 4, 4, '#e0f2fe');
      // Body & mischievous head
      p(12, 13, 8, 10, '#2563eb');
      p(11, 6, 10, 7, '#3b82f6');
      p(9, 4, 3, 3, '#3b82f6'); // pointed ears
      p(20, 4, 3, 3, '#3b82f6');
      p(13, 8, 2, 2, '#fef08a');
      p(17, 8, 2, 2, '#fef08a');
      p(14, 11, 4, 1, '#0f172a');
      p(12, 23, 2, 4, '#1d4ed8');
      p(18, 23, 2, 4, '#1d4ed8');
      break;
    }
    case 'boggart': {
      // Swirling shadow wisp
      p(8, 10, 16, 16, '#1e1b4b');
      p(10, 6, 12, 20, '#312e81');
      p(6, 14, 20, 8, '#0f172a');
      p(12, 12, 3, 3, '#f59e0b');
      p(17, 12, 3, 3, '#f59e0b');
      p(13, 13, 1, 1, '#fef08a');
      p(18, 13, 1, 1, '#fef08a');
      p(11, 18, 10, 3, '#4c1d95');
      break;
    }
    case 'acromantula': {
      // Giant spider legs
      for (let i = 0; i < 4; i++) {
        p(3 + i, 12 + i * 3, 6, 2, '#291509');
        p(23 - i, 12 + i * 3, 6, 2, '#291509');
        p(2, 14 + i * 3, 2, 4, '#451a03');
        p(28, 14 + i * 3, 2, 4, '#451a03');
      }
      // Abdomen & Cephalothorax
      p(10, 7, 12, 10, '#451a03');
      p(11, 16, 10, 8, '#5c3a21');
      // 4 glowing red eyes + fangs
      p(12, 18, 2, 2, '#ef4444');
      p(18, 18, 2, 2, '#ef4444');
      p(14, 16, 1, 1, '#ef4444');
      p(17, 16, 1, 1, '#ef4444');
      p(13, 23, 2, 4, '#e2e8f0');
      p(17, 23, 2, 4, '#e2e8f0');
      break;
    }
    case 'dementor': {
      // Tattered floating black cloak
      p(11, 4, 10, 8, '#0f172a');
      p(9, 10, 14, 16, '#020617');
      p(12, 6, 8, 6, '#1e293b'); // hood hollow
      p(14, 8, 4, 3, '#000000');
      // Skeletal hands
      p(6, 14, 4, 3, '#94a3b8');
      p(22, 14, 4, 3, '#94a3b8');
      // Tattered bottom + frost aura
      p(10, 26, 3, 4, '#1e293b');
      p(15, 25, 3, 5, '#0f172a');
      p(19, 26, 3, 4, '#1e293b');
      p(5, 8, 2, 2, '#bae6fd');
      p(25, 20, 2, 2, '#bae6fd');
      break;
    }
    case 'hippogriff': {
      // Majestic feathered wings
      p(3, 6, 9, 11, '#94a3b8');
      p(20, 6, 9, 11, '#94a3b8');
      p(5, 8, 6, 7, '#cbd5e1');
      p(21, 8, 6, 7, '#cbd5e1');
      // Body & eagle head
      p(11, 14, 10, 10, '#64748b');
      p(12, 7, 8, 8, '#e2e8f0');
      p(14, 10, 4, 3, '#f59e0b'); // beak
      p(13, 8, 2, 2, '#f97316');
      p(17, 8, 2, 2, '#f97316');
      p(12, 24, 2, 5, '#475569');
      p(18, 24, 2, 5, '#475569');
      break;
    }
    case 'troll': {
      p(7, 9, 18, 16, '#64748b');
      p(11, 4, 10, 6, '#94a3b8');
      p(13, 6, 2, 2, '#0f172a');
      p(17, 6, 2, 2, '#0f172a');
      p(8, 21, 16, 5, '#78350f'); // loincloth
      p(9, 26, 4, 4, '#64748b');
      p(19, 26, 4, 4, '#64748b');
      // Giant wooden club
      p(24, 7, 4, 14, '#78350f');
      p(23, 5, 6, 4, '#92400e');
      break;
    }
    case 'dark_wizard': {
      p(10, 4, 12, 9, '#0f172a');
      p(12, 7, 8, 5, '#cbd5e1'); // silver mask
      p(13, 8, 2, 2, '#dc2626');
      p(17, 8, 2, 2, '#dc2626');
      p(8, 13, 16, 15, '#1e1b4b');
      p(11, 14, 10, 12, '#0f172a');
      p(4, 12, 4, 2, '#dc2626'); // red wand spark
      break;
    }
    default: {
      // Rival duelist (e.g., Draco / Student)
      const isDraco = spriteId === 'draco';
      p(10, 13, 12, 15, '#1e293b');
      p(11, 13, 10, 3, isDraco ? '#14532d' : '#7c3aed');
      p(11, 5, 10, 8, '#f5cba7');
      p(11, 4, 10, 3, isDraco ? '#fef08a' : '#78350f');
      p(13, 8, 2, 2, '#0f172a');
      p(17, 8, 2, 2, '#0f172a');
      p(6, 12, 3, 6, '#92400e');
      p(5, 10, 3, 3, isDraco ? '#4ade80' : '#facc15');
      break;
    }
  }
}

export function isAnimatedTile(tile: TileType): boolean {
  return (
    tile === 'water' ||
    tile === 'tall_grass' ||
    tile === 'dark_grass' ||
    tile === 'torch_wall' ||
    tile === 'fireplace' ||
    tile === 'cauldron' ||
    tile === 'crystal' ||
    tile === 'lamppost'
  );
}

const staticMapLayerCache = new Map<string, HTMLCanvasElement>();

export function getStaticMapLayer(
  mapId: string,
  width: number,
  height: number,
  tiles: TileType[][],
  scale: number
): HTMLCanvasElement {
  const key = `${mapId}_${scale}`;
  const existing = staticMapLayerCache.get(key);
  if (existing) return existing;

  const tileSize = Math.round(TILE_PX * scale);
  const off = document.createElement('canvas');
  off.width = width * tileSize;
  off.height = height * tileSize;
  const ctx = off.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const tile = tiles[r][c];
      if (!isAnimatedTile(tile)) {
        drawTile(ctx, tile, c * tileSize, r * tileSize, scale, 0, c, r);
      }
    }
  }

  staticMapLayerCache.set(key, off);
  return off;
}

const battleSpriteCache = new Map<string, HTMLCanvasElement>();

export function drawOverworldCreature(
  ctx: CanvasRenderingContext2D,
  spriteId: string,
  dx: number,
  dy: number,
  tileSize: number,
  bobOffset: number,
  hitFlash: boolean
) {
  let off = battleSpriteCache.get(spriteId);
  if (!off) {
    off = document.createElement('canvas');
    off.width = 32;
    off.height = 32;
    drawBattlePixelArt(off, spriteId);
    battleSpriteCache.set(spriteId, off);
  }

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(
    dx + tileSize / 2,
    dy + tileSize * 0.88,
    tileSize * 0.34,
    tileSize * 0.14,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  if (hitFlash) {
    ctx.filter = 'brightness(2.2) contrast(1.4)';
  }
  ctx.drawImage(
    off,
    Math.round(dx - tileSize * 0.1),
    Math.round(dy - tileSize * 0.22 + bobOffset),
    Math.round(tileSize * 1.2),
    Math.round(tileSize * 1.2)
  );
  ctx.restore();
}

