import { CULTIVATION_PATHS } from '../data/paths';
import { getRealm } from '../data/realms';
import type { EnemyEntity, MapDefinition, MapProp } from '../types';
import type { GameEngine } from './engine';
import {
  BOSS_SHEETS,
  CHAR_SRCS,
  drawLpcActor,
  drawNaActor,
  drawNaFxFrame,
  drawXianxiaFormation,
  FX_SHEETS,
  getImg,
  getItemIconSrc,
  LPC_ENEMY_SRCS,
  MONSTER_SRCS,
  preloadNaAssets,
  PROJ_SHEETS,
  TILE_SRCS,
} from './naAssets';
import { drawPixelTitleBackdrop } from './pixelWorld';

interface BiomePalette {
  base: string;
  patchA: string;
  patchB: string;
  accentA: string;
  accentB: string;
  pathBase: string;
  pathEdge: string;
  pathStone: string;
  mistTop: string;
  mistBottom: string;
  propFilter: string;
}

/**
 * Soft, desaturated, eye-friendly Hi-Bit Xianxia palettes modeled after
 * Heaven's Relic (ink-wash jade, misty meadow, twilight swamp, basalt ash, soft snow).
 */
const BIOME_PALETTES: Record<MapDefinition['biome'], BiomePalette> = {
  bamboo: {
    base: '#6f8b74',
    patchA: '#65816b',
    patchB: '#7a957e',
    accentA: '#55705b',
    accentB: '#93a993',
    pathBase: '#979f96',
    pathEdge: '#7e8980',
    pathStone: '#aeb6ad',
    mistTop: 'rgba(182, 212, 202, 0.14)',
    mistBottom: 'rgba(26, 46, 40, 0.12)',
    propFilter: 'saturate(0.74) brightness(0.95)',
  },
  meadow: {
    base: '#7e9372',
    patchA: '#728867',
    patchB: '#899d7d',
    accentA: '#5f7455',
    accentB: '#d1c7a3',
    pathBase: '#a39986',
    pathEdge: '#8a806e',
    pathStone: '#b7ae9c',
    mistTop: 'rgba(218, 224, 198, 0.12)',
    mistBottom: 'rgba(34, 42, 30, 0.10)',
    propFilter: 'saturate(0.76) brightness(0.96)',
  },
  swamp: {
    base: '#4b5259',
    patchA: '#414950',
    patchB: '#565d65',
    accentA: '#36414a',
    accentB: '#6d677a',
    pathBase: '#636870',
    pathEdge: '#4f555d',
    pathStone: '#757a82',
    mistTop: 'rgba(128, 134, 162, 0.16)',
    mistBottom: 'rgba(18, 20, 28, 0.22)',
    propFilter: 'saturate(0.68) brightness(0.88)',
  },
  volcano: {
    base: '#4a3f40',
    patchA: '#3e3436',
    patchB: '#574a4b',
    accentA: '#964734',
    accentB: '#c26d43',
    pathBase: '#5d5152',
    pathEdge: '#463b3c',
    pathStone: '#706364',
    mistTop: 'rgba(186, 102, 68, 0.12)',
    mistBottom: 'rgba(26, 14, 14, 0.22)',
    propFilter: 'saturate(0.76) brightness(0.88)',
  },
  snow: {
    base: '#c7d2dc',
    patchA: '#bac7d3',
    patchB: '#d4dee7',
    accentA: '#7b9ab5',
    accentB: '#edf4f9',
    pathBase: '#aebbc8',
    pathEdge: '#95a5b5',
    pathStone: '#c3cfd9',
    mistTop: 'rgba(165, 195, 210, 0.22)',
    mistBottom: 'rgba(54, 72, 92, 0.10)',
    propFilter: 'saturate(0.72) brightness(0.97) contrast(0.96)',
  },
};

function createGroundPatternCanvas(biome: MapDefinition['biome']): HTMLCanvasElement {
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const g = off.getContext('2d')!;
  const pal = BIOME_PALETTES[biome];

  g.fillStyle = pal.base;
  g.fillRect(0, 0, size, size);

  let seed = biome.charCodeAt(0) * 4129 + biome.charCodeAt(1) * 971 + 13;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Soft low-contrast organic patches (fine 2px Hi-Bit stepping — zero harsh grid!)
  for (let i = 0; i < 65; i++) {
    const px = Math.floor(rand() * 128) * 2;
    const py = Math.floor(rand() * 128) * 2;
    const pw = (4 + Math.floor(rand() * 14)) * 2;
    const ph = (2 + Math.floor(rand() * 6)) * 2;
    g.fillStyle = i % 2 === 0 ? pal.patchA : pal.patchB;
    g.fillRect(px, py, pw, ph);
    if (px + pw > size) g.fillRect(px - size, py, pw, ph);
    if (py + ph > size) g.fillRect(px, py - size, pw, ph);
  }

  if (biome === 'snow') {
    // Delicate vertical ice-frost reed clusters inspired directly by Heaven's Relic!
    for (let i = 0; i < 42; i++) {
      const cx = Math.floor(rand() * 120) * 2 + 4;
      const cy = Math.floor(rand() * 120) * 2 + 8;
      const clusterCount = 2 + Math.floor(rand() * 3);
      for (let k = 0; k < clusterCount; k++) {
        const bx = cx + k * 4;
        const bh = 6 + Math.floor(rand() * 8) * 2;
        g.fillStyle = pal.accentA;
        g.fillRect(bx, cy - bh, 2, bh);
        g.fillStyle = pal.accentB;
        g.fillRect(bx, cy - bh, 2, Math.max(2, Math.floor(bh * 0.45)));
        g.fillStyle = '#5e7e99';
        g.fillRect(bx - 2, cy - 2, 6, 2);
      }
    }
  } else if (biome === 'volcano') {
    // Fine volcanic basalt grain & subtle glowing fissure streaks
    for (let i = 0; i < 22; i++) {
      const cx = Math.floor(rand() * 120) * 2;
      const cy = Math.floor(rand() * 120) * 2;
      const len = (4 + Math.floor(rand() * 8)) * 2;
      g.fillStyle = pal.accentA;
      g.fillRect(cx, cy, len, 2);
      if (i % 3 === 0) {
        g.fillStyle = pal.accentB;
        g.fillRect(cx + 2, cy, Math.max(4, Math.floor(len * 0.45)), 2);
      }
    }
  } else if (biome === 'swamp') {
    // Misty dark-jade puddles & pale reeds
    for (let i = 0; i < 24; i++) {
      const cx = Math.floor(rand() * 120) * 2;
      const cy = Math.floor(rand() * 120) * 2;
      g.fillStyle = pal.accentA;
      g.fillRect(cx, cy, 14, 4);
      g.fillRect(cx + 2, cy - 2, 10, 2);
      if (i % 2 === 0) {
        g.fillStyle = pal.accentB;
        g.fillRect(cx + 4, cy - 6, 2, 6);
      }
    }
  } else {
    // Fine 2px grass blades, moss dots & pale pebbles for bamboo / meadow
    for (let i = 0; i < 75; i++) {
      const cx = Math.floor(rand() * 124) * 2;
      const cy = Math.floor(rand() * 124) * 2;
      g.fillStyle = pal.accentA;
      g.fillRect(cx, cy, 2, 4);
      g.fillRect(cx + 4, cy + 2, 2, 4);
      if (i % 5 === 0) {
        g.fillStyle = pal.accentB;
        g.fillRect(cx + 2, cy - 2, 2, 2);
      }
    }
  }

  return off;
}

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;
  private groundPatterns = new Map<MapDefinition['biome'], HTMLCanvasElement>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    preloadNaAssets();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private getGroundTile(biome: MapDefinition['biome']): HTMLCanvasElement {
    let tile = this.groundPatterns.get(biome);
    if (!tile) {
      tile = createGroundPatternCanvas(biome);
      this.groundPatterns.set(biome, tile);
    }
    return tile;
  }

  public render(engine: GameEngine): void {
    const ctx = this.ctx;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.imageSmoothingEnabled = false;

    if (!engine.loggedIn) {
      drawPixelTitleBackdrop(ctx, w, h, engine.time);
      return;
    }

    const map = engine.getMap();
    const pal = BIOME_PALETTES[map.biome];
    const camX = Math.max(w / 2, Math.min(map.width - w / 2, engine.camera.x));
    const camY = Math.max(h / 2, Math.min(map.height - h / 2, engine.camera.y));

    const shakeX = engine.camera.shake > 0 ? Math.round((Math.random() - 0.5) * engine.camera.shake * 2) : 0;
    const shakeY = engine.camera.shake > 0 ? Math.round((Math.random() - 0.5) * engine.camera.shake * 2) : 0;

    ctx.fillStyle = pal.base;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(Math.round(w / 2 - camX + shakeX), Math.round(h / 2 - camY + shakeY));

    // 1. Soft, Eye-Friendly Heaven's Relic Hi-Bit Terrain & Temple Stone Paths
    this.drawSoftTerrain(ctx, map, camX, camY, w, h);

    // 2. Ground-level Grand Xianxia Formations (Safe Zone, Meditation, Active Skills, Boss Auras!)
    this.drawGroundFormations(ctx, engine);

    // 3. Portals
    for (const portal of map.portals) {
      const near = Math.hypot(engine.player.x - portal.x, engine.player.y - portal.y) < 95;
      this.drawPortal(ctx, portal.x, portal.y, portal.label, engine.time, near);
    }

    // 4. Loot Drops
    this.drawLoot(ctx, engine);

    // 5. Y-Sorted 2.5D World Objects (Props + Elder NPC + Monsters + Bosses + Hero!)
    const drawList: { y: number; draw: () => void }[] = [];

    for (const prop of map.props) {
      if (
        prop.x < camX - w / 2 - 220 ||
        prop.x > camX + w / 2 + 220 ||
        prop.y < camY - h / 2 - 220 ||
        prop.y > camY + h / 2 + 220
      ) {
        continue;
      }
      drawList.push({ y: prop.y, draw: () => this.drawProp(ctx, prop, pal.propFilter) });
    }

    if (map.npc) {
      const npc = map.npc;
      const near = Math.hypot(engine.player.x - npc.x, engine.player.y - npc.y) < 125;
      drawList.push({ y: npc.y, draw: () => this.drawElderNpc(ctx, npc.x, npc.y, npc.name, near, engine.time) });
    }

    const targetUid = engine.player.targetEnemyUid;
    for (const enemy of engine.enemies) {
      drawList.push({
        y: enemy.y,
        draw: () => this.drawEnemy(ctx, enemy, engine.time, enemy.uid === targetUid),
      });
    }

    drawList.push({
      y: engine.player.y,
      draw: () => this.drawHero(ctx, engine),
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // 6. Real Hand-Drawn CC0 Pixel VFX Sprite Sheets & Projectiles!
    this.drawVfxEffects(ctx, engine);
    this.drawProjectiles(ctx, engine);
    this.drawFloatingTexts(ctx, engine);

    ctx.restore();

    // 7. Gentle Atmospheric Mist & Weather Overlay (Snowflakes in Hàn Phách Quốc, Sakura in Thanh Vân!)
    this.drawAtmosphereAndWeather(ctx, map.biome, w, h, engine.time);
  }

  private drawSoftTerrain(
    ctx: CanvasRenderingContext2D,
    map: MapDefinition,
    camX: number,
    camY: number,
    w: number,
    h: number
  ): void {
    const pal = BIOME_PALETTES[map.biome];
    const patternCanvas = this.getGroundTile(map.biome);
    const tile = 256;

    const startX = Math.max(0, Math.floor((camX - w / 2) / tile) * tile);
    const endX = Math.min(map.width, Math.ceil((camX + w / 2) / tile) * tile);
    const startY = Math.max(0, Math.floor((camY - h / 2) / tile) * tile);
    const endY = Math.min(map.height, Math.ceil((camY + h / 2) / tile) * tile);

    ctx.imageSmoothingEnabled = false;
    for (let ty = startY; ty < endY; ty += tile) {
      for (let tx = startX; tx < endX; tx += tile) {
        ctx.drawImage(patternCanvas, tx, ty);
      }
    }

    // Soft stone road connecting left & right portals (smooth muted temple flagstones!)
    const roadY = Math.round(map.height / 2);
    const roadHalfH = 44;
    ctx.fillStyle = pal.pathEdge;
    ctx.fillRect(0, roadY - roadHalfH - 4, map.width, (roadHalfH + 4) * 2);
    ctx.fillStyle = pal.pathBase;
    ctx.fillRect(0, roadY - roadHalfH, map.width, roadHalfH * 2);

    // Subtle flagstone inlays along visible road segment
    const stoneStart = Math.max(24, Math.floor((camX - w / 2) / 48) * 48);
    const stoneEnd = Math.min(map.width - 24, Math.ceil((camX + w / 2) / 48) * 48);
    ctx.fillStyle = pal.pathStone;
    for (let sx = stoneStart; sx < stoneEnd; sx += 48) {
      const stagger = ((sx / 48) % 2) * 14;
      ctx.fillRect(sx + 4, roadY - 26 + stagger, 34, 16);
      ctx.fillRect(sx + 12, roadY + 6 + (stagger ? -8 : 6), 30, 14);
    }

    // Sanctuary circular temple stone plaza in Thanh Vân Tông
    if (map.safeZone) {
      const sz = map.safeZone;
      ctx.save();
      ctx.fillStyle = pal.pathEdge;
      ctx.beginPath();
      ctx.ellipse(sz.x, sz.y, sz.r + 14, (sz.r + 14) * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.pathBase;
      ctx.beginPath();
      ctx.ellipse(sz.x, sz.y, sz.r + 6, (sz.r + 6) * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = pal.pathStone;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sz.x, sz.y, sz.r - 12, (sz.r - 12) * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Crisp dark ink border around map edge (matches Heaven's Relic pixel cliff edge)
    ctx.strokeStyle = '#252b31';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, map.width - 10, map.height - 10);
  }

  private drawGroundFormations(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const map = engine.getMap();
    const p = engine.player;
    const pathDef = CULTIVATION_PATHS[p.path];

    // Village Safe Sanctuary Grand Formation!
    if (map.safeZone) {
      drawXianxiaFormation(ctx, map.safeZone.x, map.safeZone.y, map.safeZone.r, '#4db894', engine.time * 0.38, 0.56);
    }

    // Hero Meditation Formation (huge glowing Bagua rune circle on ground!)
    if (p.meditating) {
      drawXianxiaFormation(ctx, p.x, p.y, 130, pathDef.skills[2].color, engine.time * 1.4, 0.84);
    }

    // Hero Ascension Formation
    if (p.ascendTimer > 0) {
      drawXianxiaFormation(ctx, p.x, p.y, 155, pathDef.accentColor, engine.time * 1.8, 0.78);
    }

    // Boss Xianxia Formation underneath active Bosses (exact vibe of Heaven's Relic!)
    for (const e of engine.enemies) {
      if (e.isBoss) {
        drawXianxiaFormation(ctx, e.x, e.y, 155, e.color, -engine.time * 0.75, 0.72);
      }
    }

    // Skill-cast Grand Formations
    for (const fx of engine.vfx) {
      if (fx.kind === 'formation') {
        const fade = Math.min(1, (fx.life / fx.maxLife) * 2.2);
        drawXianxiaFormation(ctx, fx.x, fx.y, fx.radius, fx.color, engine.time * 1.5, 0.8 * fade);
      }
    }
  }

  private drawProp(ctx: CanvasRenderingContext2D, prop: MapProp, propFilter: string): void {
    const img = getImg(prop.sheet === 'house' ? TILE_SRCS.house : TILE_SRCS.nature);
    if (!img) return;
    // Slightly finer prop scale so Ninja Adventure trees/shrines harmonize with crisp 64x64 LPC actors!
    const tunedScale = prop.sheet === 'house' ? prop.scale * 0.88 : prop.scale * 0.8;
    const dw = Math.round(prop.sw * tunedScale);
    const dh = Math.round(prop.sh * tunedScale);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = 'rgba(18, 24, 30, 0.22)';
    ctx.beginPath();
    ctx.ellipse(prop.x, prop.y - 3, dw * 0.34, dh * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.filter = propFilter;
    ctx.drawImage(img, prop.sx, prop.sy, prop.sw, prop.sh, Math.round(prop.x - dw / 2), Math.round(prop.y - dh), dw, dh);
    ctx.filter = 'none';
    ctx.restore();
  }

  private drawElderNpc(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    name: string,
    near: boolean,
    time: number
  ): void {
    ctx.fillStyle = 'rgba(16, 20, 24, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 19, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle subtle breathing idle on 64x64 LPC Elder sprite
    const breathY = Math.sin(time * 2.4) * 0.8;
    drawLpcActor(ctx, CHAR_SRCS.elder, 0, 0, x, y + breathY, 1.48);

    ctx.font = '700 12.5px "Cambria", serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#140d0a';
    ctx.lineWidth = 3.5;
    ctx.strokeText(name, x, y - 82);
    ctx.fillStyle = '#fde047';
    ctx.fillText(name, x, y - 82);

    if (near) {
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.strokeText('Bấm [E] hoặc [B] mở Hành Trang & Tiên Các', x, y - 98);
      ctx.fillStyle = '#86efac';
      ctx.fillText('Bấm [E] hoặc [B] mở Hành Trang & Tiên Các', x, y - 98);
    }
  }

  private drawPortal(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    label: string,
    time: number,
    near: boolean
  ): void {
    drawXianxiaFormation(ctx, x, y, 64, near ? '#fde047' : '#4db894', time * 1.5, 0.85);
    drawNaFxFrame(ctx, FX_SHEETS.circle_spark, (time * 1.2) % 1, x, y - 28, 1.15);

    ctx.font = '700 12.5px "Cambria", serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#140d0a';
    ctx.lineWidth = 3.5;
    ctx.strokeText(label, x, y - 64);
    ctx.fillStyle = near ? '#fde047' : '#e5c985';
    ctx.fillText(label, x, y - 64);
    if (near) {
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.strokeText('Bấm [E] để Truyền Tống', x, y - 80);
      ctx.fillStyle = '#86efac';
      ctx.fillText('Bấm [E] để Truyền Tống', x, y - 80);
    }
  }

  private drawHero(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const p = engine.player;
    const realm = getRealm(p.realmIndex);
    const pathDef = CULTIVATION_PATHS[p.path];
    const hoverY = p.flying ? 20 + Math.sin(engine.time * 6) * 4 : p.meditating ? 7 + Math.sin(engine.time * 4) * 2 : 0;

    // Subtle forward lunge when attacking so 64x64 LPC strikes feel snappy!
    const lunge = p.attackAnimTimer > 0 ? Math.sin((p.attackAnimTimer / 0.24) * Math.PI) * 8 : 0;
    const lungeX = p.dir === 3 ? lunge : p.dir === 2 ? -lunge : 0;
    const lungeY = p.dir === 0 ? lunge : p.dir === 1 ? -lunge : 0;

    // Ground shadow
    ctx.fillStyle = 'rgba(14, 18, 22, 0.42)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 2, p.flying ? 17 : 21, p.flying ? 6 : 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flying Spirit Sword horizontally beneath feet when flying!
    const wpnId = p.equipment.weapon ?? (p.path === 'ma' ? 'wpn_blood_blade' : p.path === 'yeu' ? 'wpn_quykhu' : 'wpn_qingfeng');
    const wpnImg = getImg(getItemIconSrc(wpnId));
    if (p.flying && wpnImg) {
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y - hoverY + 4));
      ctx.rotate(Math.PI / 2);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(wpnImg, -15, -26, 30, 52);
      ctx.restore();
    }

    // Aura FX behind hero during Ascension or Shield
    if (p.ascendTimer > 0) {
      drawNaFxFrame(ctx, FX_SHEETS.aura, (engine.time * 1.8) % 1, p.x, p.y - hoverY - 36, 1.35);
    }
    if (p.shieldTimer > 0) {
      drawNaFxFrame(ctx, FX_SHEETS.shield, (engine.time * 1.4) % 1, p.x, p.y - hoverY - 36, 1.25);
    }

    // Tall Slender 64x64 LPC Xianxia Hero Sprite (9 smooth frames x 4 directions!)
    const moving = Math.hypot(p.vx, p.vy) > 15;
    const walkFrame = p.flying || p.meditating ? 0 : moving ? 1 + (Math.floor(p.walkCycle * 2.1) % 8) : 0;
    ctx.save();
    if (p.invulnTimer > 0 && Math.floor(engine.time * 24) % 2 === 0) ctx.globalAlpha = 0.6;
    drawLpcActor(ctx, CHAR_SRCS[p.path], p.dir, walkFrame, p.x + lungeX, p.y - hoverY + lungeY, 1.5);
    ctx.restore();

    // ICONIC VERTICAL FLOATING SPIRIT SWORD BESIDE HERO (exact touch from Heaven's Relic!)
    if (wpnImg && !p.flying) {
      const swBob = Math.sin(engine.time * 4.5) * 4;
      const sideX = p.x - p.facing * 29 + lungeX * 1.4;
      const sideY = p.y - 44 + swBob + lungeY;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(wpnImg, Math.round(sideX - 11), Math.round(sideY - 21), 22, 42);
      ctx.restore();
    }

    // Orbiting Spirit Swords for higher realms (scales across 16 realms!)
    const orbitCount = realm.orbitSwords + (p.ascendTimer > 0 ? 3 : 0);
    if (orbitCount > 0 && wpnImg) {
      for (let i = 0; i < orbitCount; i++) {
        const a = engine.time * (p.ascendTimer > 0 ? 4.4 : 2.1) + (i / orbitCount) * Math.PI * 2;
        const ox = p.x + Math.cos(a) * 48;
        const oy = p.y - 38 - hoverY + Math.sin(a) * 22;
        ctx.save();
        ctx.translate(Math.round(ox), Math.round(oy));
        ctx.rotate(a + Math.PI / 2);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(wpnImg, -8, -14, 16, 28);
        ctx.restore();
      }
    }

    // Nameplate + Realm positioned cleanly above the tall 64x64 silhouette
    ctx.font = '700 12.5px "Cambria", serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#140d0a';
    ctx.lineWidth = 3.5;
    ctx.strokeText(p.characterName, p.x, p.y - hoverY - 84);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(p.characterName, p.x, p.y - hoverY - 84);

    ctx.font = '700 10.5px system-ui, sans-serif';
    ctx.strokeText(`[${realm.shortName} · ${pathDef.name}]`, p.x, p.y - hoverY - 98);
    ctx.fillStyle = realm.color;
    ctx.fillText(`[${realm.shortName} · ${pathDef.name}]`, p.x, p.y - hoverY - 98);
  }

  private drawEnemy(
    ctx: CanvasRenderingContext2D,
    e: EnemyEntity,
    time: number,
    isTarget: boolean
  ): void {
    const lpcSrc = LPC_ENEMY_SRCS[e.visual];

    // Ground shadow
    ctx.fillStyle = 'rgba(14, 18, 22, 0.38)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y - 2, e.isBoss ? 30 : 18, e.isBoss ? 11 : 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Target-lock ring on ground (exact touch from Heaven's Relic!)
    if (isTarget) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y - 2, e.isBoss ? 40 : 25, e.isBoss ? 16 : 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    if (e.hitFlash > 0) ctx.filter = 'brightness(2.8)';
    else if (e.freezeTimer > 0) ctx.filter = 'hue-rotate(170deg) saturate(1.7) brightness(1.2)';

    let topOffset = 58;
    if (lpcSrc) {
      // Tall 64x64 LPC humanoid enemy or Nine-Tail Fox Spirit Boss!
      const isMoving = Math.hypot(e.vx, e.vy) > 10;
      const frame = isMoving ? 1 + (Math.floor(e.animTime * 8) % 8) : 0;
      const sc = e.isBoss ? 1.82 : 1.44;
      drawLpcActor(ctx, lpcSrc, e.dir, frame, e.x, e.y, sc);
      topOffset = e.isBoss ? 104 : 80;
    } else if (e.isBoss && BOSS_SHEETS[e.visual]) {
      const spec = BOSS_SHEETS[e.visual];
      if (!e.hitFlash && e.freezeTimer <= 0) ctx.filter = 'saturate(0.84)';
      drawNaFxFrame(ctx, spec, (time * 1.4) % 1, e.x, e.y - Math.round((spec.fh * spec.scale) / 2) + 8, 0.92);
      topOffset = 108;
    } else {
      const row = Math.floor(e.animTime * 6) % 4;
      if (!e.hitFlash && e.freezeTimer <= 0) ctx.filter = 'saturate(0.82)';
      drawNaActor(ctx, MONSTER_SRCS[e.visual], e.dir, row, e.x, e.y, 2.45);
      topOffset = 48;
    }
    ctx.filter = 'none';
    ctx.restore();

    // Crisp HP bar & Name
    const barW = e.isBoss ? 92 : 48;
    const barH = e.isBoss ? 7 : 5;
    const topY = e.y - topOffset;
    const bx = Math.round(e.x - barW / 2);

    ctx.fillStyle = '#140d0a';
    ctx.fillRect(bx - 1, topY - 1, barW + 2, barH + 2);
    ctx.fillStyle = e.isBoss ? '#f59e0b' : '#dc2626';
    ctx.fillRect(bx, topY, Math.round(barW * Math.max(0, e.hp / e.maxHp)), barH);

    ctx.font = e.isBoss ? '700 12.5px "Cambria", serif' : '700 10.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#140d0a';
    ctx.lineWidth = 3;
    ctx.strokeText(e.name, e.x, topY - 5);
    ctx.fillStyle = e.isBoss ? '#fde047' : '#ffffff';
    ctx.fillText(e.name, e.x, topY - 5);
  }

  private drawVfxEffects(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const fx of engine.vfx) {
      const prog = Math.max(0, Math.min(0.999, 1 - fx.life / fx.maxLife));
      if (fx.kind === 'slash') {
        drawNaFxFrame(ctx, FX_SHEETS.slash, prog, fx.x, fx.y - 12, 0.85, fx.angle ?? 0);
      } else if (fx.kind === 'circular_slash') {
        drawNaFxFrame(ctx, FX_SHEETS.circular_slash, prog, fx.x, fx.y - 12, 1.05);
      } else if (fx.kind === 'claw') {
        drawNaFxFrame(ctx, FX_SHEETS.claw, prog, fx.x, fx.y - 12, 1.1);
      } else if (fx.kind === 'lightning') {
        drawNaFxFrame(ctx, FX_SHEETS.thunder, prog, fx.x, fx.y - 45, 1.3);
      } else if (fx.kind === 'ice_nova') {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          drawNaFxFrame(ctx, FX_SHEETS.ice, prog, fx.x + Math.cos(a) * 85, fx.y + Math.sin(a) * 52, 0.9);
        }
      } else if (fx.kind === 'lava_spike') {
        drawNaFxFrame(ctx, FX_SHEETS.rock_spike, prog, fx.x, fx.y - 24, 0.9);
        drawNaFxFrame(ctx, FX_SHEETS.flam, prog, fx.x, fx.y - 34, 0.9);
      } else if (fx.kind === 'sword_rain') {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.3;
          const sx = fx.x + Math.cos(a) * 78;
          const sy = fx.y + Math.sin(a) * 48;
          drawNaFxFrame(ctx, FX_SHEETS.water_pillar, prog, sx, sy - 42, 0.8);
          drawNaFxFrame(ctx, FX_SHEETS.circle_spark, prog, sx, sy, 0.8);
        }
      } else if (fx.kind === 'tornado') {
        drawNaFxFrame(ctx, FX_SHEETS.boost, (engine.time * 2.2) % 1, fx.x, fx.y - 28, 1.3);
        drawNaFxFrame(ctx, FX_SHEETS.circle_orange, (engine.time * 2.6) % 1, fx.x, fx.y - 10, 1.3);
      } else if (fx.kind === 'explosion') {
        drawNaFxFrame(ctx, FX_SHEETS.explosion, prog, fx.x, fx.y, fx.radius > 80 ? 1.15 : 0.8);
      } else if (fx.kind === 'blink_afterimage') {
        drawNaFxFrame(ctx, FX_SHEETS.circle_spark, prog, fx.x, fx.y - 24, 1.05);
      }
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const proj of engine.projectiles) {
      const prog = (engine.time * 3) % 1;
      if (proj.kind === 'fire_orb' || proj.kind === 'boss_flame') {
        drawNaFxFrame(ctx, PROJ_SHEETS.fireball, prog, proj.x, proj.y, 0.95, proj.angle);
      } else if (proj.kind === 'flying_sword') {
        drawNaFxFrame(ctx, PROJ_SHEETS.ice, prog, proj.x, proj.y, 1.0, proj.angle);
      } else if (proj.kind === 'demon_claw') {
        drawNaFxFrame(ctx, PROJ_SHEETS.shuriken, prog, proj.x, proj.y, 1.05, engine.time * 14);
      } else {
        drawNaFxFrame(ctx, PROJ_SHEETS.energy, prog, proj.x, proj.y, 0.9, proj.angle);
      }
    }
  }

  private drawLoot(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const bob = Math.sin(engine.time * 5) * 3;
    for (const drop of engine.loot) {
      const dx = Math.round(drop.x);
      const dy = Math.round(drop.y + bob);
      if (drop.kind === 'elixir') {
        const elx = getImg('/na/items/elx_1.png');
        if (elx) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(elx, dx - 10, dy - 10, 20, 20);
          continue;
        }
      }
      ctx.fillStyle = '#140d0a';
      ctx.fillRect(dx - 5, dy - 5, 10, 10);
      ctx.fillStyle = drop.kind === 'stone' ? '#56d6b0' : '#c084fc';
      ctx.fillRect(dx - 3, dy - 3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx - 2, dy - 3, 2, 2);
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const t of engine.texts) {
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${t.size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#140d0a';
      ctx.lineWidth = 3.5;
      ctx.strokeText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.restore();
    }
  }

  private drawAtmosphereAndWeather(
    ctx: CanvasRenderingContext2D,
    biome: MapDefinition['biome'],
    w: number,
    h: number,
    time: number
  ): void {
    const pal = BIOME_PALETTES[biome];

    // Gentle Xianxia top/bottom mist gradient (soothes eye strain, adds atmospheric depth!)
    const mistGrad = ctx.createLinearGradient(0, 0, 0, h);
    mistGrad.addColorStop(0, pal.mistTop);
    mistGrad.addColorStop(0.26, 'rgba(0, 0, 0, 0)');
    mistGrad.addColorStop(0.76, 'rgba(0, 0, 0, 0)');
    mistGrad.addColorStop(1, pal.mistBottom);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 0, w, h);

    if (biome === 'snow') {
      // Gently drifting fine pixel snowflakes across Hàn Phách Quốc (like Heaven's Relic!)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      for (let i = 0; i < 48; i++) {
        const sx = ((i * 197 + Math.sin(time + i) * 32 + time * 16) % w + w) % w;
        const sy = ((i * 131 + time * (32 + (i % 4) * 12)) % h + h) % h;
        const sz = i % 3 === 0 ? 3 : 2;
        ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
      }
    } else if (biome === 'bamboo') {
      // Drifting sakura petals
      ctx.fillStyle = 'rgba(248, 198, 212, 0.78)';
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 223 + time * 22) % w + w) % w;
        const sy = ((i * 157 + time * 20 + Math.sin(time * 2 + i) * 16) % h + h) % h;
        ctx.fillRect(Math.round(sx), Math.round(sy), 3, 2);
      }
    } else if (biome === 'volcano') {
      // Rising soft embers
      ctx.fillStyle = 'rgba(244, 186, 98, 0.75)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 211 + Math.sin(time * 2 + i) * 24) % w + w) % w;
        const sy = h - (((i * 137 + time * 38) % h + h) % h);
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }
    }
  }
}
