import React, { useEffect, useRef } from 'react';
import { NPCS, SPELLS } from '../game/data';
import { getNpcMarker, spawnEnemy } from '../game/engine';
import { GAME_MAPS } from '../game/maps';
import {
  drawCharacterSprite,
  drawOverworldCreature,
  drawTile,
  getStaticMapLayer,
  isAnimatedTile,
  SOLID_TILES,
  TILE_PX,
} from '../game/pixelArt';
import { sfx } from '../game/sound';
import {
  ActiveEnemy,
  Direction,
  NPCData,
  PlayerState,
  Portal,
  WorldInteractable,
} from '../game/types';

export interface MoveVector {
  x: number;
  y: number;
}

interface GameCanvasProps {
  player: PlayerState;
  equippedSpellId: string;
  moveVecRef: React.MutableRefObject<MoveVector>;
  sprintRef: React.MutableRefObject<boolean>;
  paused: boolean;
  onSyncPosition: (x: number, y: number, dir: Direction) => void;
  onPortal: (portal: Portal) => void;
  onInteractNpc: (npc: NPCData) => void;
  onInteractObject: (obj: WorldInteractable) => void;
  onSpendMp: (amount: number) => boolean;
  onOverworldHeal: (amount: number) => void;
  onOverworldDamage: (amount: number) => void;
  onOverworldDefeat: (enemy: ActiveEnemy) => void;
}

interface SpellProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spellId: string;
  color: string;
  power: number;
  element: string;
  effect: string;
  life: number;
  radius: number;
}

interface Shockwave {
  x: number;
  y: number;
  maxRadius: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface RoamingCreature {
  uid: number;
  template: ActiveEnemy;
  x: number;
  y: number;
  vx: number;
  vy: number;
  aiTimer: number;
  hitFlash: number;
  stunTimer: number;
  hurtCooldown: number;
}

interface AmbientParticle {
  x: number;
  y: number;
  phase: number;
  size: number;
  alpha: number;
}

let creatureUidSeq = 1;

export const GameCanvas: React.FC<GameCanvasProps> = ({
  player,
  equippedSpellId,
  moveVecRef,
  sprintRef,
  paused,
  onSyncPosition,
  onPortal,
  onInteractNpc,
  onInteractObject,
  onSpendMp,
  onOverworldHeal,
  onOverworldDamage,
  onOverworldDefeat,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerRef = useRef(player);
  const equippedSpellRef = useRef(equippedSpellId);
  const pausedRef = useRef(paused);

  // Latest callbacks in refs so main RAF loop never restarts
  const cbRef = useRef({
    onSyncPosition,
    onPortal,
    onInteractNpc,
    onInteractObject,
    onSpendMp,
    onOverworldHeal,
    onOverworldDamage,
    onOverworldDefeat,
  });
  cbRef.current = {
    onSyncPosition,
    onPortal,
    onInteractNpc,
    onInteractObject,
    onSpendMp,
    onOverworldHeal,
    onOverworldDamage,
    onOverworldDefeat,
  };

  // Continuous sub-pixel position & facing
  const posRef = useRef({
    x: player.x,
    y: player.y,
    dir: player.dir,
    walkCycle: 0,
    moving: false,
    portalCooldown: 0.4,
    lastSyncX: player.x,
    lastSyncY: player.y,
    syncTimer: 0,
  });

  // Real-time action state
  const projectilesRef = useRef<SpellProjectile[]>([]);
  const wavesRef = useRef<Shockwave[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const popupsRef = useRef<FloatingPopup[]>([]);
  const creaturesRef = useRef<RoamingCreature[]>([]);
  const ambientRef = useRef<AmbientParticle[]>([]);
  const buffRef = useRef({
    lumosTimer: 0,
    protegoTimer: 0,
    castCooldown: 0,
    shakeTimer: 0,
    playerInvuln: 0,
    respawnTimer: 2,
  });

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    equippedSpellRef.current = equippedSpellId;
  }, [equippedSpellId]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const spawnCreatureInMap = (mapId: PlayerState['mapId']) => {
    const map = GAME_MAPS[mapId];
    if (!map?.encounterTable || map.encounterTable.length === 0) return null;

    const totalWeight = map.encounterTable.reduce((acc, e) => acc + e.weight, 0);
    let roll = Math.random() * totalWeight;
    let picked = map.encounterTable[0];
    for (const entry of map.encounterTable) {
      roll -= entry.weight;
      if (roll <= 0) {
        picked = entry;
        break;
      }
    }

    for (let attempt = 0; attempt < 25; attempt++) {
      const tx = 2 + Math.floor(Math.random() * (map.width - 4));
      const ty = 2 + Math.floor(Math.random() * (map.height - 4));
      const tile = map.tiles[ty]?.[tx];
      if (
        !tile ||
        SOLID_TILES.has(tile) ||
        tile === 'cobble' ||
        map.portals.some((p) => Math.abs(p.x - tx) + Math.abs(p.y - ty) <= 2)
      ) {
        continue;
      }
      const distPlayer = Math.hypot(tx - posRef.current.x, ty - posRef.current.y);
      if (distPlayer < 5) continue;

      const lvl =
        picked.minLvl +
        Math.floor(Math.random() * (picked.maxLvl - picked.minLvl + 1));
      return {
        uid: creatureUidSeq++,
        template: spawnEnemy(picked.enemyId, lvl),
        x: tx,
        y: ty,
        vx: 0,
        vy: 0,
        aiTimer: 0.5 + Math.random() * 1.5,
        hitFlash: 0,
        stunTimer: 0,
        hurtCooldown: 0,
      } as RoamingCreature;
    }
    return null;
  };

  // Reset position, creatures & ambient particles when switching map (or fast-traveling)
  useEffect(() => {
    posRef.current = {
      x: player.x,
      y: player.y,
      dir: player.dir,
      walkCycle: 0,
      moving: false,
      portalCooldown: 0.45,
      lastSyncX: player.x,
      lastSyncY: player.y,
      syncTimer: 0,
    };
    projectilesRef.current = [];
    wavesRef.current = [];
    sparksRef.current = [];
    popupsRef.current = [];

    const spawned: RoamingCreature[] = [];
    const targetCount = player.mapId === 'forbidden_forest' ? 8 : player.mapId === 'hogwarts_grounds' ? 6 : 0;
    for (let i = 0; i < targetCount; i++) {
      const c = spawnCreatureInMap(player.mapId);
      if (c) spawned.push(c);
    }
    creaturesRef.current = spawned;

    const pts: AmbientParticle[] = [];
    for (let i = 0; i < 28; i++) {
      pts.push({
        x: Math.random() * 1400,
        y: Math.random() * 900,
        phase: Math.random() * Math.PI * 2,
        size: Math.random() > 0.5 ? 3 : 2,
        alpha: 0.35 + Math.random() * 0.45,
      });
    }
    ambientRef.current = pts;
  }, [player.mapId]);

  // Also sync if external fast travel moved player within same map or reset
  useEffect(() => {
    const dist = Math.hypot(player.x - posRef.current.x, player.y - posRef.current.y);
    if (dist > 3.2) {
      posRef.current.x = player.x;
      posRef.current.y = player.y;
      posRef.current.dir = player.dir;
    }
  }, [player.x, player.y, player.dir]);

  const spawnBurstSparks = (wx: number, wy: number, color: string, count = 10) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 2.5 + Math.random() * 4.5;
      sparksRef.current.push({
        x: wx,
        y: wy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        life: 0.35 + Math.random() * 0.2,
        size: Math.random() > 0.5 ? 4 : 3,
      });
    }
  };

  const damageCreature = (
    cr: RoamingCreature,
    power: number,
    element: string,
    effect: string,
    knockX: number,
    knockY: number
  ) => {
    const cur = playerRef.current;
    const weakMult = cr.template.weakness === element ? 1.55 : 1.0;
    const raw = Math.max(
      6,
      Math.round((power + cur.level * 3 - cr.template.def * 0.45) * weakMult * (0.92 + Math.random() * 0.16))
    );
    cr.template.hp = Math.max(0, cr.template.hp - raw);
    cr.hitFlash = 0.18;
    cr.vx = knockX * 4.5;
    cr.vy = knockY * 4.5;
    if (effect === 'stun') {
      cr.stunTimer = 1.6;
    }

    popupsRef.current.push({
      x: cr.x + 0.5,
      y: cr.y - 0.1,
      text: weakMult > 1 ? `-${raw}!` : `-${raw}`,
      color: weakMult > 1 ? '#facc15' : '#ffffff',
      life: 0.75,
    });

    if (cr.template.hp <= 0) {
      sfx.playVictory();
      spawnBurstSparks(cr.x + 0.5, cr.y + 0.5, '#facc15', 16);
      popupsRef.current.push({
        x: cr.x + 0.5,
        y: cr.y - 0.45,
        text: `+${cr.template.xpReward} XP`,
        color: '#4ade80',
        life: 1.1,
      });
      creaturesRef.current = creaturesRef.current.filter((item) => item.uid !== cr.uid);
      cbRef.current.onOverworldDefeat(cr.template);
    } else {
      sfx.playHit();
    }
  };

  const castSpellInWorld = (spellIdInput?: string, targetWorld?: { x: number; y: number }) => {
    if (pausedRef.current || buffRef.current.castCooldown > 0) return;
    const cur = playerRef.current;
    const sId = spellIdInput || equippedSpellRef.current || 'flipendo';
    const sp = SPELLS[sId];
    if (!sp || !cur.spells.includes(sp.id)) return;

    if (!cbRef.current.onSpendMp(sp.mpCost)) {
      sfx.playBump();
      popupsRef.current.push({
        x: posRef.current.x + 0.5,
        y: posRef.current.y - 0.2,
        text: 'Sin PM',
        color: '#38bdf8',
        life: 0.7,
      });
      return;
    }

    buffRef.current.castCooldown = 0.22;
    sfx.playSpell(sp.element);

    const px = posRef.current.x + 0.5;
    const py = posRef.current.y + 0.5;

    let dx = 0;
    let dy = 0;
    if (targetWorld) {
      const vx = targetWorld.x - px;
      const vy = targetWorld.y - py;
      const len = Math.hypot(vx, vy) || 1;
      dx = vx / len;
      dy = vy / len;
      if (Math.abs(dx) > Math.abs(dy)) {
        posRef.current.dir = dx > 0 ? 'right' : 'left';
      } else {
        posRef.current.dir = dy > 0 ? 'down' : 'up';
      }
    } else {
      const dMap: Record<Direction, [number, number]> = {
        down: [0, 1],
        up: [0, -1],
        left: [-1, 0],
        right: [1, 0],
      };
      [dx, dy] = dMap[posRef.current.dir];
    }

    if (sp.effect === 'heal') {
      const healAmt = sp.power + cur.level * 3;
      cbRef.current.onOverworldHeal(healAmt);
      sfx.playHeal();
      spawnBurstSparks(px, py, '#4ade80', 12);
      popupsRef.current.push({
        x: px,
        y: py - 0.5,
        text: `+${healAmt} PS`,
        color: '#4ade80',
        life: 0.9,
      });
      return;
    }

    if (sp.effect === 'shield') {
      buffRef.current.protegoTimer = 6.0;
      wavesRef.current.push({
        x: px,
        y: py,
        radius: 0.3,
        maxRadius: 1.5,
        color: '#a78bfa',
        life: 0.3,
        maxLife: 0.3,
      });
      popupsRef.current.push({
        x: px,
        y: py - 0.5,
        text: '¡Protego!',
        color: '#c4b5fd',
        life: 0.8,
      });
      return;
    }

    if (sp.id === 'lumos') {
      buffRef.current.lumosTimer = 9.0;
      wavesRef.current.push({
        x: px,
        y: py,
        radius: 0.4,
        maxRadius: 3.4,
        color: '#fef08a',
        life: 0.4,
        maxLife: 0.4,
      });
      creaturesRef.current.forEach((cr) => {
        const d = Math.hypot(cr.x + 0.5 - px, cr.y + 0.5 - py);
        if (d <= 3.6) {
          damageCreature(cr, sp.power, sp.element, 'stun', (cr.x + 0.5 - px) / (d || 1), (cr.y + 0.5 - py) / (d || 1));
        }
      });
      return;
    }

    if (sp.id === 'patronus') {
      buffRef.current.shakeTimer = 0.24;
      wavesRef.current.push({
        x: px,
        y: py,
        radius: 0.5,
        maxRadius: 5.5,
        color: '#e0f2fe',
        life: 0.5,
        maxLife: 0.5,
      });
      spawnBurstSparks(px, py, '#bae6fd', 20);
      popupsRef.current.push({
        x: px,
        y: py - 0.6,
        text: '¡Expecto Patronum!',
        color: '#e0f2fe',
        life: 0.95,
      });
      creaturesRef.current.forEach((cr) => {
        const d = Math.hypot(cr.x + 0.5 - px, cr.y + 0.5 - py);
        if (d <= 5.6) {
          damageCreature(cr, sp.power, sp.element, 'stun', (cr.x + 0.5 - px) / (d || 1), (cr.y + 0.5 - py) / (d || 1));
        }
      });
      return;
    }

    // Projectile spell!
    const speed = sp.id === 'expelliarmus' ? 16 : sp.id === 'bombarda' ? 11 : 13.5;
    projectilesRef.current.push({
      x: px + dx * 0.45,
      y: py + dy * 0.45,
      vx: dx * speed,
      vy: dy * speed,
      spellId: sp.id,
      color: sp.color,
      power: sp.power,
      element: sp.element,
      effect: sp.effect,
      life: 0.85,
      radius: sp.id === 'bombarda' ? 0.38 : 0.25,
    });
  };

  const findNearestInteractable = (): { npc?: NPCData; obj?: WorldInteractable } => {
    const cur = playerRef.current;
    const map = GAME_MAPS[cur.mapId];
    if (!map) return {};
    const px = posRef.current.x + 0.5;
    const py = posRef.current.y + 0.5;

    const offsets: Record<Direction, [number, number]> = {
      down: [0, 0.9],
      up: [0, -0.9],
      left: [-0.9, 0],
      right: [0.9, 0],
    };
    const [ox, oy] = offsets[posRef.current.dir];
    const lookX = px + ox;
    const lookY = py + oy;

    let bestNpc: NPCData | undefined;
    let bestNpcDist = 1.45;
    for (const n of NPCS) {
      if (n.mapId !== cur.mapId) continue;
      const d = Math.hypot(n.x + 0.5 - lookX, n.y + 0.5 - lookY);
      const dPlayer = Math.hypot(n.x + 0.5 - px, n.y + 0.5 - py);
      if (d < bestNpcDist || dPlayer < 1.35) {
        bestNpcDist = d;
        bestNpc = n;
      }
    }
    if (bestNpc) return { npc: bestNpc };

    let bestObj: WorldInteractable | undefined;
    let bestObjDist = 1.4;
    for (const o of map.interactables) {
      const d = Math.hypot(o.x + 0.5 - lookX, o.y + 0.5 - lookY);
      const dPlayer = Math.hypot(o.x + 0.5 - px, o.y + 0.5 - py);
      if (d < bestObjDist || dPlayer < 1.2) {
        bestObjDist = d;
        bestObj = o;
      }
    }
    if (bestObj) return { obj: bestObj };

    return {};
  };

  // Expose interact & spell cast window events
  useEffect(() => {
    const onInteractEvent = () => {
      if (pausedRef.current) return;
      const { npc, obj } = findNearestInteractable();
      if (npc) {
        sfx.playSelect();
        cbRef.current.onInteractNpc(npc);
      } else if (obj) {
        sfx.playSelect();
        cbRef.current.onInteractObject(obj);
      } else {
        // GTA-style: if nothing to talk to, Action button fires equipped spell!
        castSpellInWorld();
      }
    };

    const onCastEvent = (e: Event) => {
      const ce = e as CustomEvent<{ spellId?: string }>;
      castSpellInWorld(ce.detail?.spellId);
    };

    window.addEventListener('hogwarts-interact', onInteractEvent);
    window.addEventListener('hogwarts-cast-spell', onCastEvent);
    return () => {
      window.removeEventListener('hogwarts-interact', onInteractEvent);
      window.removeEventListener('hogwarts-cast-spell', onCastEvent);
    };
  });

  // Main 60FPS Game Loop (runs once, never restarts on state updates!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    let lastTs = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const canOccupy = (cx: number, cy: number, mapId: PlayerState['mapId']) => {
      const map = GAME_MAPS[mapId];
      if (!map) return false;
      const half = 0.27;
      const corners = [
        [cx + 0.5 - half, cy + 0.5 - half],
        [cx + 0.5 + half, cy + 0.5 - half],
        [cx + 0.5 - half, cy + 0.5 + half],
        [cx + 0.5 + half, cy + 0.5 + half],
      ];

      for (const [px, py] of corners) {
        const tx = Math.floor(px);
        const ty = Math.floor(py);
        if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
        const tile = map.tiles[ty][tx];
        const isPortal = map.portals.some((p) => p.x === tx && p.y === ty);
        if (!isPortal && SOLID_TILES.has(tile)) return false;
      }

      // Check NPC collision (soft box)
      for (const n of NPCS) {
        if (n.mapId !== mapId) continue;
        if (Math.abs(cx - n.x) < 0.65 && Math.abs(cy - n.y) < 0.65) {
          return false;
        }
      }
      return true;
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const cur = playerRef.current;
      const map = GAME_MAPS[cur.mapId];
      const pos = posRef.current;
      const buffs = buffRef.current;

      if (!pausedRef.current && map) {
        // Cooldowns & timers
        if (pos.portalCooldown > 0) pos.portalCooldown = Math.max(0, pos.portalCooldown - dt);
        if (buffs.castCooldown > 0) buffs.castCooldown = Math.max(0, buffs.castCooldown - dt);
        if (buffs.lumosTimer > 0) buffs.lumosTimer = Math.max(0, buffs.lumosTimer - dt);
        if (buffs.protegoTimer > 0) buffs.protegoTimer = Math.max(0, buffs.protegoTimer - dt);
        if (buffs.shakeTimer > 0) buffs.shakeTimer = Math.max(0, buffs.shakeTimer - dt);
        if (buffs.playerInvuln > 0) buffs.playerInvuln = Math.max(0, buffs.playerInvuln - dt);

        // Smooth continuous movement with axis-separated corner sliding
        const mv = moveVecRef.current;
        const mag = Math.hypot(mv.x, mv.y);
        if (mag > 0.05) {
          const speed = sprintRef.current ? 7.4 : 5.4;
          const vx = (mv.x / mag) * speed * dt;
          const vy = (mv.y / mag) * speed * dt;

          if (Math.abs(mv.x) >= Math.abs(mv.y)) {
            pos.dir = mv.x > 0 ? 'right' : 'left';
          } else {
            pos.dir = mv.y > 0 ? 'down' : 'up';
          }

          let moved = false;
          if (vx !== 0 && canOccupy(pos.x + vx, pos.y, cur.mapId)) {
            pos.x += vx;
            moved = true;
          }
          if (vy !== 0 && canOccupy(pos.x, pos.y + vy, cur.mapId)) {
            pos.y += vy;
            moved = true;
          }
          pos.moving = moved;
          if (moved) {
            pos.walkCycle += dt * (sprintRef.current ? 14 : 10);
          }

          // Check portal under player's feet
          if (pos.portalCooldown <= 0) {
            const tileX = Math.floor(pos.x + 0.5);
            const tileY = Math.floor(pos.y + 0.5);
            const portal = map.portals.find((p) => p.x === tileX && p.y === tileY);
            if (portal) {
              pos.portalCooldown = 0.6;
              sfx.playPortal();
              cbRef.current.onPortal(portal);
            }
          }
        } else {
          pos.moving = false;
          pos.walkCycle = 0;
        }

        // Sync rounded tile position only occasionally when stopped (avoids React stutter!)
        pos.syncTimer += dt;
        const rx = Math.round(pos.x);
        const ry = Math.round(pos.y);
        if (
          pos.syncTimer > 0.8 &&
          !pos.moving &&
          (rx !== pos.lastSyncX || ry !== pos.lastSyncY)
        ) {
          pos.syncTimer = 0;
          pos.lastSyncX = rx;
          pos.lastSyncY = ry;
          cbRef.current.onSyncPosition(rx, ry, pos.dir);
        }

        // Update roaming creatures
        const maxCreatures = cur.mapId === 'forbidden_forest' ? 8 : cur.mapId === 'hogwarts_grounds' ? 6 : 0;
        if (maxCreatures > 0 && creaturesRef.current.length < maxCreatures) {
          buffs.respawnTimer -= dt;
          if (buffs.respawnTimer <= 0) {
            buffs.respawnTimer = 3.2;
            const nc = spawnCreatureInMap(cur.mapId);
            if (nc) creaturesRef.current.push(nc);
          }
        }

        for (const cr of creaturesRef.current) {
          if (cr.hitFlash > 0) cr.hitFlash -= dt;
          if (cr.hurtCooldown > 0) cr.hurtCooldown -= dt;
          if (cr.stunTimer > 0) {
            cr.stunTimer -= dt;
            cr.vx *= 0.85;
            cr.vy *= 0.85;
          } else {
            cr.aiTimer -= dt;
            const dToPlayer = Math.hypot(pos.x - cr.x, pos.y - cr.y);
            if (cr.aiTimer <= 0) {
              cr.aiTimer = 0.9 + Math.random() * 1.4;
              if (dToPlayer < 4.5) {
                // Chase player slightly if close
                const ang = Math.atan2(pos.y - cr.y, pos.x - cr.x);
                cr.vx = Math.cos(ang) * 1.7;
                cr.vy = Math.sin(ang) * 1.7;
              } else {
                const ang = Math.random() * Math.PI * 2;
                cr.vx = Math.cos(ang) * 1.05;
                cr.vy = Math.sin(ang) * 1.05;
              }
            }
          }

          const nx = cr.x + cr.vx * dt;
          const ny = cr.y + cr.vy * dt;
          const tx = Math.floor(nx + 0.5);
          const ty = Math.floor(ny + 0.5);
          const t = map.tiles[ty]?.[tx];
          if (t && !SOLID_TILES.has(t) && t !== 'cobble') {
            cr.x = nx;
            cr.y = ny;
          } else {
            cr.vx = -cr.vx * 0.5;
            cr.vy = -cr.vy * 0.5;
          }

          // Contact check with player
          const touchDist = Math.hypot(pos.x - cr.x, pos.y - cr.y);
          if (touchDist < 0.65 && cr.stunTimer <= 0 && cr.hurtCooldown <= 0) {
            cr.hurtCooldown = 1.2;
            if (buffs.protegoTimer > 0) {
              sfx.playSpell('shield');
              spawnBurstSparks(pos.x + 0.5, pos.y + 0.5, '#a78bfa', 10);
              const kAng = Math.atan2(cr.y - pos.y, cr.x - pos.x);
              cr.vx = Math.cos(kAng) * 6;
              cr.vy = Math.sin(kAng) * 6;
              popupsRef.current.push({
                x: pos.x + 0.5,
                y: pos.y - 0.3,
                text: '¡Bloqueado!',
                color: '#c4b5fd',
                life: 0.65,
              });
            } else if (buffs.playerInvuln <= 0) {
              buffs.playerInvuln = 1.0;
              buffs.shakeTimer = 0.14;
              const dmg = Math.max(4, Math.round(cr.template.atk * 0.5));
              sfx.playHit();
              cbRef.current.onOverworldDamage(dmg);
              popupsRef.current.push({
                x: pos.x + 0.5,
                y: pos.y - 0.3,
                text: `-${dmg} PS`,
                color: '#f43f5e',
                life: 0.75,
              });
            }
          }
        }

        // Update spell projectiles
        const nextProjectiles: SpellProjectile[] = [];
        for (const pr of projectilesRef.current) {
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
          pr.life -= dt;

          // Trail sparks
          if (Math.random() < 0.65) {
            sparksRef.current.push({
              x: pr.x,
              y: pr.y,
              vx: (Math.random() - 0.5) * 1.4,
              vy: (Math.random() - 0.5) * 1.4,
              color: pr.color,
              life: 0.22,
              size: 3,
            });
          }

          let exploded = false;

          // Check creature collision
          for (const cr of creaturesRef.current) {
            if (Math.hypot(cr.x + 0.5 - pr.x, cr.y + 0.5 - pr.y) < 0.75) {
              exploded = true;
              const len = Math.hypot(pr.vx, pr.vy) || 1;
              if (pr.spellId === 'bombarda') {
                buffs.shakeTimer = 0.22;
                wavesRef.current.push({
                  x: pr.x,
                  y: pr.y,
                  radius: 0.3,
                  maxRadius: 2.3,
                  color: '#fb923c',
                  life: 0.32,
                  maxLife: 0.32,
                });
                creaturesRef.current.forEach((other) => {
                  if (Math.hypot(other.x + 0.5 - pr.x, other.y + 0.5 - pr.y) <= 2.3) {
                    damageCreature(other, pr.power, pr.element, pr.effect, pr.vx / len, pr.vy / len);
                  }
                });
              } else {
                damageCreature(cr, pr.power, pr.element, pr.effect, pr.vx / len, pr.vy / len);
              }
              spawnBurstSparks(pr.x, pr.y, pr.color, 12);
              break;
            }
          }

          // Check solid wall collision
          if (!exploded) {
            const tx = Math.floor(pr.x);
            const ty = Math.floor(pr.y);
            const tile = map.tiles[ty]?.[tx];
            if (!tile || SOLID_TILES.has(tile)) {
              exploded = true;
              spawnBurstSparks(pr.x, pr.y, pr.color, 8);
              if (pr.spellId === 'bombarda') {
                buffs.shakeTimer = 0.16;
                wavesRef.current.push({
                  x: pr.x,
                  y: pr.y,
                  radius: 0.3,
                  maxRadius: 2.1,
                  color: '#fb923c',
                  life: 0.28,
                  maxLife: 0.28,
                });
                creaturesRef.current.forEach((other) => {
                  if (Math.hypot(other.x + 0.5 - pr.x, other.y + 0.5 - pr.y) <= 2.1) {
                    damageCreature(other, pr.power, pr.element, pr.effect, 0, 0);
                  }
                });
              }
            }
          }

          // Playful NPC dodge/reaction
          if (!exploded) {
            for (const n of NPCS) {
              if (n.mapId !== cur.mapId) continue;
              if (Math.hypot(n.x + 0.5 - pr.x, n.y + 0.5 - pr.y) < 0.6) {
                exploded = true;
                spawnBurstSparks(pr.x, pr.y, pr.color, 8);
                popupsRef.current.push({
                  x: n.x + 0.5,
                  y: n.y - 0.35,
                  text: '¡Cuidado con esa varita!',
                  color: '#fde047',
                  life: 0.9,
                });
                break;
              }
            }
          }

          if (!exploded && pr.life > 0) {
            nextProjectiles.push(pr);
          }
        }
        projectilesRef.current = nextProjectiles;

        // Update waves, sparks, popups
        wavesRef.current = wavesRef.current
          .map((w) => ({
            ...w,
            life: w.life - dt,
            radius: w.maxRadius * (1 - w.life / w.maxLife),
          }))
          .filter((w) => w.life > 0);

        sparksRef.current = sparksRef.current
          .map((s) => ({
            ...s,
            x: s.x + s.vx * dt,
            y: s.y + s.vy * dt,
            life: s.life - dt,
          }))
          .filter((s) => s.life > 0);

        popupsRef.current = popupsRef.current
          .map((p) => ({
            ...p,
            y: p.y - 0.95 * dt,
            life: p.life - dt,
          }))
          .filter((p) => p.life > 0);
      }

      // ===== RENDER FRAME =====
      const ctx = canvas.getContext('2d');
      if (ctx && map) {
        ctx.imageSmoothingEnabled = false;
        const scale = canvas.width < 640 ? 2.5 : 3;
        const tileSize = Math.round(TILE_PX * scale);
        const animFrame = Math.floor(now / 260);

        const worldPxW = map.width * tileSize;
        const worldPxH = map.height * tileSize;
        let camX = pos.x * tileSize + tileSize / 2 - canvas.width / 2;
        let camY = pos.y * tileSize + tileSize / 2 - canvas.height / 2;

        if (worldPxW <= canvas.width) camX = -(canvas.width - worldPxW) / 2;
        else camX = Math.max(0, Math.min(worldPxW - canvas.width, camX));

        if (worldPxH <= canvas.height) camY = -(canvas.height - worldPxH) / 2;
        else camY = Math.max(0, Math.min(worldPxH - canvas.height, camY));

        if (buffs.shakeTimer > 0) {
          camX += (Math.random() - 0.5) * 8;
          camY += (Math.random() - 0.5) * 8;
        }

        ctx.fillStyle = map.bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 1. Blit pre-rendered static map layer in ONE fast drawImage call!
        const staticLayer = getStaticMapLayer(
          map.id,
          map.width,
          map.height,
          map.tiles,
          scale
        );
        ctx.drawImage(staticLayer, Math.round(-camX), Math.round(-camY));

        // 2. Draw only visible animated tiles + portal indicators
        const startCol = Math.max(0, Math.floor(camX / tileSize));
        const endCol = Math.min(map.width - 1, Math.ceil((camX + canvas.width) / tileSize));
        const startRow = Math.max(0, Math.floor(camY / tileSize));
        const endRow = Math.min(map.height - 1, Math.ceil((camY + canvas.height) / tileSize));

        for (let r = startRow; r <= endRow; r++) {
          for (let c = startCol; c <= endCol; c++) {
            const tile = map.tiles[r][c];
            const sx = Math.round(c * tileSize - camX);
            const sy = Math.round(r * tileSize - camY);
            if (isAnimatedTile(tile)) {
              drawTile(ctx, tile, sx, sy, scale, animFrame, c, r);
            }
            if (
              (tile === 'path' || tile === 'cobble') &&
              map.portals.some((p) => p.x === c && p.y === r)
            ) {
              ctx.fillStyle =
                animFrame % 2 === 0
                  ? 'rgba(250, 204, 21, 0.25)'
                  : 'rgba(250, 204, 21, 0.1)';
              ctx.fillRect(sx + 4, sy + 4, tileSize - 8, tileSize - 8);
            }
          }
        }

        // 3. Chest / Herb sparkles
        for (const obj of map.interactables) {
          if (
            (obj.type === 'chest' || obj.type === 'herb') &&
            !cur.openedChests.includes(obj.id)
          ) {
            const ox = Math.round(obj.x * tileSize - camX + tileSize * 0.5);
            const oy = Math.round(
              obj.y * tileSize - camY - 4 + Math.sin(now / 250) * 3
            );
            ctx.fillStyle = obj.type === 'herb' ? '#4ade80' : '#facc15';
            ctx.fillRect(ox - 2, oy - 2, 5, 5);
          }
        }

        // 4. Y-sorted entities: Player, NPCs, Roaming Creatures
        const entities: Array<{ sortY: number; draw: () => void }> = [];
        const walkStep = pos.moving ? (Math.floor(pos.walkCycle) % 4) : 0;

        entities.push({
          sortY: pos.y,
          draw: () => {
            const sx = Math.round(pos.x * tileSize - camX);
            const sy = Math.round(pos.y * tileSize - camY);

            if (buffs.lumosTimer > 0) {
              const grad = ctx.createRadialGradient(
                sx + tileSize / 2,
                sy + tileSize / 2,
                tileSize * 0.3,
                sx + tileSize / 2,
                sy + tileSize / 2,
                tileSize * 3.4
              );
              grad.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
              grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
              ctx.fillStyle = grad;
              ctx.fillRect(
                sx - tileSize * 3,
                sy - tileSize * 3,
                tileSize * 7,
                tileSize * 7
              );
            }

            if (buffs.playerInvuln <= 0 || Math.floor(now / 90) % 2 === 0) {
              drawCharacterSprite(
                ctx,
                'player',
                sx,
                sy,
                scale,
                pos.dir,
                walkStep,
                cur.house
              );
            }

            if (buffs.protegoTimer > 0) {
              ctx.save();
              ctx.strokeStyle = 'rgba(167, 139, 250, 0.85)';
              ctx.fillStyle = 'rgba(167, 139, 250, 0.18)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(
                sx + tileSize / 2,
                sy + tileSize * 0.35,
                tileSize * 0.72,
                0,
                Math.PI * 2
              );
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          },
        });

        for (const npc of NPCS) {
          if (npc.mapId !== cur.mapId) continue;
          entities.push({
            sortY: npc.y,
            draw: () => {
              const nx = Math.round(npc.x * tileSize - camX);
              const ny = Math.round(npc.y * tileSize - camY);
              drawCharacterSprite(ctx, npc.spriteId, nx, ny, scale, npc.dir, 0);

              const marker = getNpcMarker(cur, npc.id);
              const isUndefeatedDuel =
                npc.duelEnemyId && !cur.defeatedNpcs.includes(npc.id);
              const badge = marker || (isUndefeatedDuel ? '⚔' : null);
              if (badge) {
                const bob = Math.sin(now / 220) * 3;
                const bx = nx + tileSize / 2;
                const by = ny - 14 * (scale / 3) + bob;
                ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
                ctx.fillRect(bx - 9, by - 12, 18, 16);
                ctx.strokeStyle =
                  badge === '!'
                    ? '#facc15'
                    : badge === '?'
                    ? '#38bdf8'
                    : '#f87171';
                ctx.lineWidth = 2;
                ctx.strokeRect(bx - 9, by - 12, 18, 16);
                ctx.fillStyle = ctx.strokeStyle;
                ctx.font = 'bold 12px Silkscreen, monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(badge, bx, by - 3);
              }
            },
          });
        }

        for (const cr of creaturesRef.current) {
          entities.push({
            sortY: cr.y,
            draw: () => {
              const cx = Math.round(cr.x * tileSize - camX);
              const cy = Math.round(cr.y * tileSize - camY);
              const bob = Math.sin(now / 200 + cr.uid) * 3;
              drawOverworldCreature(
                ctx,
                cr.template.spriteId,
                cx,
                cy,
                tileSize,
                bob,
                cr.hitFlash > 0
              );
              if (cr.template.hp < cr.template.maxHp) {
                const pct = Math.max(0, cr.template.hp / cr.template.maxHp);
                ctx.fillStyle = 'rgba(15,23,42,0.85)';
                ctx.fillRect(cx + 2, cy - 12, tileSize - 4, 5);
                ctx.fillStyle = pct > 0.4 ? '#22c55e' : '#ef4444';
                ctx.fillRect(cx + 3, cy - 11, (tileSize - 6) * pct, 3);
              }
              if (cr.stunTimer > 0) {
                ctx.fillStyle = '#facc15';
                ctx.font = 'bold 11px Silkscreen, monospace';
                ctx.textAlign = 'center';
                ctx.fillText('★', cx + tileSize / 2, cy - 16);
              }
            },
          });
        }

        entities.sort((a, b) => a.sortY - b.sortY);
        entities.forEach((e) => e.draw());

        // 5. Render Expanding Spell Shockwaves
        for (const w of wavesRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, w.life / w.maxLife);
          ctx.strokeStyle = w.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(
            w.x * tileSize - camX,
            w.y * tileSize - camY,
            w.radius * tileSize,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }

        // 6. Render Spell Projectiles
        for (const pr of projectilesRef.current) {
          const sx = pr.x * tileSize - camX;
          const sy = pr.y * tileSize - camY;
          const r = pr.radius * tileSize;
          ctx.save();
          ctx.fillStyle = pr.color;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx, sy, r * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 7. Render Sparks
        for (const sp of sparksRef.current) {
          ctx.fillStyle = sp.color;
          ctx.fillRect(
            Math.round(sp.x * tileSize - camX),
            Math.round(sp.y * tileSize - camY),
            sp.size,
            sp.size
          );
        }

        // 8. Floating Combat/XP Popups
        for (const pop of popupsRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, pop.life * 2);
          ctx.font = 'bold 13px Silkscreen, monospace';
          ctx.textAlign = 'center';
          const px = Math.round(pop.x * tileSize - camX);
          const py = Math.round(pop.y * tileSize - camY);
          ctx.fillStyle = '#000000';
          ctx.fillText(pop.text, px + 1, py + 1);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, px, py);
          ctx.restore();
        }

        // 9. Ambient Map Particles
        if (map.ambientEffect) {
          for (const pt of ambientRef.current) {
            let rx = pt.x;
            let ry = pt.y;
            if (map.ambientEffect === 'snow') {
              ry = (pt.y + now * 0.03) % canvas.height;
              rx = (pt.x + Math.sin(now / 600 + pt.phase) * 20 + canvas.width) % canvas.width;
              ctx.fillStyle = `rgba(241, 245, 249, ${pt.alpha})`;
            } else if (map.ambientEffect === 'fireflies') {
              rx = (pt.x + Math.cos(now / 900 + pt.phase) * 18 + canvas.width) % canvas.width;
              ry = (pt.y + Math.sin(now / 800 + pt.phase) * 18 + canvas.height) % canvas.height;
              const pulse = 0.35 + 0.45 * Math.sin(now / 350 + pt.phase);
              ctx.fillStyle = `rgba(250, 204, 21, ${Math.max(0.1, pulse)})`;
            } else if (map.ambientEffect === 'magic') {
              ry = (canvas.height - ((pt.y + now * 0.02) % canvas.height));
              rx = pt.x % canvas.width;
              ctx.fillStyle = `rgba(99, 102, 241, ${pt.alpha})`;
            } else {
              ry = (canvas.height - ((pt.y + now * 0.025) % canvas.height));
              rx = (pt.x + Math.sin(now / 500 + pt.phase) * 10 + canvas.width) % canvas.width;
              ctx.fillStyle = `rgba(251, 146, 60, ${pt.alpha * 0.7})`;
            }
            ctx.fillRect(Math.round(rx), Math.round(ry), pt.size, pt.size);
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Click / tap anywhere: interact with nearby NPC/chest OR fire spell directly at cursor!
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    const cur = playerRef.current;
    const map = GAME_MAPS[cur.mapId];
    if (!map) return;

    const scale = canvas.width < 640 ? 2.5 : 3;
    const tileSize = Math.round(TILE_PX * scale);
    const worldPxW = map.width * tileSize;
    const worldPxH = map.height * tileSize;

    let camX = posRef.current.x * tileSize + tileSize / 2 - canvas.width / 2;
    let camY = posRef.current.y * tileSize + tileSize / 2 - canvas.height / 2;
    camX =
      worldPxW <= canvas.width
        ? -(canvas.width - worldPxW) / 2
        : Math.max(0, Math.min(worldPxW - canvas.width, camX));
    camY =
      worldPxH <= canvas.height
        ? -(canvas.height - worldPxH) / 2
        : Math.max(0, Math.min(worldPxH - canvas.height, camY));

    const worldX = (cx + camX) / tileSize;
    const worldY = (cy + camY) / tileSize;

    // If user clicked directly on an adjacent NPC or chest/herb/bed, interact!
    for (const npc of NPCS) {
      if (npc.mapId !== cur.mapId) continue;
      if (
        Math.hypot(npc.x + 0.5 - worldX, npc.y + 0.5 - worldY) < 0.8 &&
        Math.hypot(npc.x - posRef.current.x, npc.y - posRef.current.y) < 1.8
      ) {
        sfx.playSelect();
        cbRef.current.onInteractNpc(npc);
        return;
      }
    }

    for (const obj of map.interactables) {
      if (
        Math.hypot(obj.x + 0.5 - worldX, obj.y + 0.5 - worldY) < 0.8 &&
        Math.hypot(obj.x - posRef.current.x, obj.y - posRef.current.y) < 1.8
      ) {
        sfx.playSelect();
        cbRef.current.onInteractObject(obj);
        return;
      }
    }

    // Otherwise GTA-style: aim & blast your equipped spell directly at where you clicked/tapped!
    castSpellInWorld(undefined, { x: worldX, y: worldY });
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handleCanvasPointerDown}
      className="block h-full w-full pixelated cursor-crosshair touch-none"
    />
  );
};
