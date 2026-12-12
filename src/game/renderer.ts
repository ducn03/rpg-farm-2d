import { CULTIVATION_PATHS } from '../data/paths';
import { getRealm } from '../data/realms';
import type { EnemyEntity, MapDefinition, MapProp } from '../types';
import type { GameEngine } from './engine';
import {
  BOSS_SHEETS,
  CHAR_SRCS,
  drawNaActor,
  drawNaFxFrame,
  drawXianxiaFormation,
  FX_SHEETS,
  getImg,
  getItemIconSrc,
  MONSTER_SRCS,
  preloadNaAssets,
  PROJ_SHEETS,
  TILE_SRCS,
} from './naAssets';
import { drawPixelTitleBackdrop } from './pixelWorld';

interface FloorTileSpec {
  baseSx: number;
  baseSy: number;
  altSx: number;
  altSy: number;
  pathSx: number;
  pathSy: number;
  bgTint: string;
}

const BIOME_TILES: Record<MapDefinition['biome'], FloorTileSpec> = {
  bamboo: { baseSx: 208, baseSy: 176, altSx: 192, altSy: 176, pathSx: 192, pathSy: 128, bgTint: '#3e733b' },
  meadow: { baseSx: 48, baseSy: 176, altSx: 32, altSy: 176, pathSx: 16, pathSy: 128, bgTint: '#79a838' },
  swamp: { baseSx: 192, baseSy: 240, altSx: 208, altSy: 240, pathSx: 224, pathSy: 240, bgTint: '#695c50' },
  volcano: { baseSx: 192, baseSy: 368, altSx: 208, altSy: 368, pathSx: 16, pathSy: 16, bgTint: '#c96b2c' },
  snow: { baseSx: 16, baseSy: 240, altSx: 32, altSy: 240, pathSx: 16, pathSy: 368, bgTint: '#dfe8f0' },
};

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;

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
    const camX = Math.max(w / 2, Math.min(map.width - w / 2, engine.camera.x));
    const camY = Math.max(h / 2, Math.min(map.height - h / 2, engine.camera.y));

    const shakeX = engine.camera.shake > 0 ? Math.round((Math.random() - 0.5) * engine.camera.shake * 2) : 0;
    const shakeY = engine.camera.shake > 0 ? Math.round((Math.random() - 0.5) * engine.camera.shake * 2) : 0;

    ctx.fillStyle = BIOME_TILES[map.biome].bgTint;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(Math.round(w / 2 - camX + shakeX), Math.round(h / 2 - camY + shakeY));

    // 1. Hand-drawn CC0 Tileset Ground (TilesetFloor + TilesetFloorDetail)
    this.drawTiledGround(ctx, map, camX, camY, w, h);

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
      drawList.push({ y: prop.y, draw: () => this.drawProp(ctx, prop) });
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

    // 7. Ambient Weather Overlay (Snowflakes in Hàn Phách Quốc, Sakura Petals in Thanh Vân!)
    this.drawWeatherOverlay(ctx, map.biome, w, h, engine.time);
  }

  private drawTiledGround(
    ctx: CanvasRenderingContext2D,
    map: MapDefinition,
    camX: number,
    camY: number,
    w: number,
    h: number
  ): void {
    const floorImg = getImg(TILE_SRCS.floor);
    const detailImg = getImg(TILE_SRCS.detail);
    const spec = BIOME_TILES[map.biome];
    const tileSize = 48; // 16px * 3x crisp pixel scale

    const startCol = Math.max(0, Math.floor((camX - w / 2) / tileSize) - 1);
    const endCol = Math.min(Math.ceil(map.width / tileSize), Math.ceil((camX + w / 2) / tileSize) + 1);
    const startRow = Math.max(0, Math.floor((camY - h / 2) / tileSize) - 1);
    const endRow = Math.min(Math.ceil(map.height / tileSize), Math.ceil((camY + h / 2) / tileSize) + 1);

    ctx.imageSmoothingEnabled = false;
    for (let r = startRow; r < endRow; r++) {
      for (let c = startCol; c < endCol; c++) {
        const tx = c * tileSize;
        const ty = r * tileSize;
        const hash = Math.abs((c * 73856093) ^ (r * 19349663)) % 100;

        // Dirt road connecting left-right portals & village plaza
        const onRoad =
          Math.abs(ty - map.height / 2) < 58 ||
          (map.safeZone && Math.hypot(tx + 24 - map.safeZone.x, ty + 24 - map.safeZone.y) < 165);

        if (floorImg) {
          const sx = onRoad ? spec.pathSx : hash < 22 ? spec.altSx : spec.baseSx;
          const sy = onRoad ? spec.pathSy : hash < 22 ? spec.altSy : spec.baseSy;
          ctx.drawImage(floorImg, sx, sy, 16, 16, tx, ty, tileSize, tileSize);
        }

        // Subtle pixel grass/flower/snow detail sprites from TilesetFloorDetail
        if (detailImg && !onRoad && hash > 88) {
          const detCol = (hash % 3) * 16;
          const detRow = map.biome === 'snow' ? 48 : map.biome === 'volcano' ? 32 : 0;
          ctx.drawImage(detailImg, detCol, detRow, 16, 16, tx, ty, tileSize, tileSize);
        }
      }
    }

    // Crisp dark map boundary border
    ctx.strokeStyle = '#140d0a';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, map.width - 10, map.height - 10);
  }

  private drawGroundFormations(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const map = engine.getMap();
    const p = engine.player;
    const pathDef = CULTIVATION_PATHS[p.path];

    // Village Safe Sanctuary Grand Formation!
    if (map.safeZone) {
      drawXianxiaFormation(ctx, map.safeZone.x, map.safeZone.y, map.safeZone.r, '#56d6b0', engine.time * 0.4, 0.52);
    }

    // Hero Meditation Formation (huge glowing Bagua rune circle on ground!)
    if (p.meditating) {
      drawXianxiaFormation(ctx, p.x, p.y, 130, pathDef.skills[2].color, engine.time * 1.4, 0.85);
    }

    // Hero Ascension Formation
    if (p.ascendTimer > 0) {
      drawXianxiaFormation(ctx, p.x, p.y, 155, pathDef.accentColor, engine.time * 1.8, 0.78);
    }

    // Boss Demonic Formation underneath active Bosses (exact vibe of reference screenshot!)
    for (const e of engine.enemies) {
      if (e.isBoss) {
        drawXianxiaFormation(ctx, e.x, e.y, 150, e.color, -engine.time * 0.8, 0.68);
      }
    }

    // Skill-cast Grand Formations
    for (const fx of engine.vfx) {
      if (fx.kind === 'formation') {
        const fade = Math.min(1, (fx.life / fx.maxLife) * 2.2);
        drawXianxiaFormation(ctx, fx.x, fx.y, fx.radius, fx.color, engine.time * 1.6, 0.8 * fade);
      }
    }
  }

  private drawProp(ctx: CanvasRenderingContext2D, prop: MapProp): void {
    const img = getImg(prop.sheet === 'house' ? TILE_SRCS.house : TILE_SRCS.nature);
    if (!img) return;
    const dw = Math.round(prop.sw * prop.scale);
    const dh = Math.round(prop.sh * prop.scale);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Soft ground shadow under tree/building
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(prop.x, prop.y - 4, dw * 0.36, dh * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(img, prop.sx, prop.sy, prop.sw, prop.sh, Math.round(prop.x - dw / 2), Math.round(prop.y - dh), dw, dh);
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
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const row = Math.floor(time * 2) % 2;
    drawNaActor(ctx, CHAR_SRCS.elder, 0, row === 0 ? 0 : 2, x, y, 3.2);

    ctx.font = '700 12px "Cambria", serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#140d0a';
    ctx.lineWidth = 3.5;
    ctx.strokeText(name, x, y - 62);
    ctx.fillStyle = '#fde047';
    ctx.fillText(name, x, y - 62);

    if (near) {
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.strokeText('Bấm [E] hoặc [B] mở Hành Trang & Tiên Các', x, y - 78);
      ctx.fillStyle = '#86efac';
      ctx.fillText('Bấm [E] hoặc [B] mở Hành Trang & Tiên Các', x, y - 78);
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
    drawXianxiaFormation(ctx, x, y, 64, near ? '#fde047' : '#56d6b0', time * 1.6, 0.85);
    drawNaFxFrame(ctx, FX_SHEETS.circle_spark, (time * 1.2) % 1, x, y - 26, 1.3);

    ctx.font = '700 12px "Cambria", serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#140d0a';
    ctx.lineWidth = 3.5;
    ctx.strokeText(label, x, y - 62);
    ctx.fillStyle = near ? '#fde047' : '#e5c985';
    ctx.fillText(label, x, y - 62);
    if (near) {
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.strokeText('Bấm [E] để Truyền Tống', x, y - 78);
      ctx.fillStyle = '#86efac';
      ctx.fillText('Bấm [E] để Truyền Tống', x, y - 78);
    }
  }

  private drawHero(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const p = engine.player;
    const realm = getRealm(p.realmIndex);
    const pathDef = CULTIVATION_PATHS[p.path];
    const hoverY = p.flying ? 18 + Math.sin(engine.time * 6) * 4 : p.meditating ? 6 + Math.sin(engine.time * 4) * 2 : 0;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 2, p.flying ? 16 : 20, p.flying ? 6 : 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flying Spirit Sword horizontally beneath feet when flying!
    const wpnId = p.equipment.weapon ?? (p.path === 'ma' ? 'wpn_blood_blade' : p.path === 'yeu' ? 'wpn_quykhu' : 'wpn_qingfeng');
    const wpnImg = getImg(getItemIconSrc(wpnId));
    if (p.flying && wpnImg) {
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y - hoverY + 4));
      ctx.rotate(Math.PI / 2);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(wpnImg, -16, -24, 32, 48);
      ctx.restore();
    }

    // Aura FX behind hero during Ascension or Shield
    if (p.ascendTimer > 0) {
      drawNaFxFrame(ctx, FX_SHEETS.aura, (engine.time * 1.8) % 1, p.x, p.y - hoverY - 26, 1.4);
    }
    if (p.shieldTimer > 0) {
      drawNaFxFrame(ctx, FX_SHEETS.shield, (engine.time * 1.4) % 1, p.x, p.y - hoverY - 26, 1.3);
    }

    // Hero 4-Direction Real CC0 Pixel Sprite!
    const moving = Math.hypot(p.vx, p.vy) > 15;
    const row = p.attackAnimTimer > 0 ? 4 : moving ? Math.floor(p.walkCycle) % 4 : 0;
    ctx.save();
    if (p.invulnTimer > 0 && Math.floor(engine.time * 24) % 2 === 0) ctx.globalAlpha = 0.6;
    drawNaActor(ctx, CHAR_SRCS[p.path], p.dir, row, p.x, p.y - hoverY, 3.3);
    ctx.restore();

    // ICONIC VERTICAL FLOATING SPIRIT SWORD BESIDE HERO (exact touch from user's snow screenshot!)
    if (wpnImg && !p.flying) {
      const swBob = Math.sin(engine.time * 4.8) * 5;
      const sideX = p.x - p.facing * 32;
      const sideY = p.y - 36 + swBob;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(wpnImg, Math.round(sideX - 13), Math.round(sideY - 22), 26, 44);
      ctx.restore();
    }

    // Orbiting Spirit Swords for higher realms (scales across 16 realms!)
    const orbitCount = realm.orbitSwords + (p.ascendTimer > 0 ? 3 : 0);
    if (orbitCount > 0 && wpnImg) {
      for (let i = 0; i < orbitCount; i++) {
        const a = engine.time * (p.ascendTimer > 0 ? 4.4 : 2.1) + (i / orbitCount) * Math.PI * 2;
        const ox = p.x + Math.cos(a) * 44;
        const oy = p.y - 32 - hoverY + Math.sin(a) * 20;
        ctx.save();
        ctx.translate(Math.round(ox), Math.round(oy));
        ctx.rotate(a + Math.PI / 2);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(wpnImg, -9, -15, 18, 30);
        ctx.restore();
      }
    }

    // Nameplate + Realm
    ctx.font = '700 12px "Cambria", serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#140d0a';
    ctx.lineWidth = 3.5;
    ctx.strokeText(p.characterName, p.x, p.y - hoverY - 62);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(p.characterName, p.x, p.y - hoverY - 62);

    ctx.font = '700 10px system-ui, sans-serif';
    ctx.strokeText(`[${realm.shortName} · ${pathDef.name}]`, p.x, p.y - hoverY - 76);
    ctx.fillStyle = realm.color;
    ctx.fillText(`[${realm.shortName} · ${pathDef.name}]`, p.x, p.y - hoverY - 76);
  }

  private drawEnemy(
    ctx: CanvasRenderingContext2D,
    e: EnemyEntity,
    time: number,
    isTarget: boolean
  ): void {
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y - 2, e.isBoss ? 36 : 18, e.isBoss ? 12 : 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Target-lock green/gold ring on ground (exact touch from user's screenshot!)
    if (isTarget) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y - 2, e.isBoss ? 44 : 26, e.isBoss ? 18 : 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    if (e.hitFlash > 0) ctx.filter = 'brightness(3)';
    else if (e.freezeTimer > 0) ctx.filter = 'hue-rotate(170deg) saturate(1.8) brightness(1.25)';

    if (e.isBoss && BOSS_SHEETS[e.visual]) {
      const spec = BOSS_SHEETS[e.visual];
      drawNaFxFrame(ctx, spec, (time * 1.4) % 1, e.x, e.y - Math.round((spec.fh * spec.scale) / 2) + 8);
    } else {
      const row = Math.floor(e.animTime * 6) % 4;
      drawNaActor(ctx, MONSTER_SRCS[e.visual], e.dir, row, e.x, e.y, 3.1);
    }
    ctx.filter = 'none';
    ctx.restore();

    // Crisp HP bar & Name
    const barW = e.isBoss ? 92 : 46;
    const barH = e.isBoss ? 7 : 5;
    const topY = e.y - (e.isBoss ? 115 : 58);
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
        drawNaFxFrame(ctx, FX_SHEETS.slash, prog, fx.x, fx.y, 1.0, fx.angle ?? 0);
      } else if (fx.kind === 'circular_slash') {
        drawNaFxFrame(ctx, FX_SHEETS.circular_slash, prog, fx.x, fx.y, 1.25);
      } else if (fx.kind === 'claw') {
        drawNaFxFrame(ctx, FX_SHEETS.claw, prog, fx.x, fx.y, 1.3);
      } else if (fx.kind === 'lightning') {
        drawNaFxFrame(ctx, FX_SHEETS.thunder, prog, fx.x, fx.y - 45, 1.5);
      } else if (fx.kind === 'ice_nova') {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          drawNaFxFrame(ctx, FX_SHEETS.ice, prog, fx.x + Math.cos(a) * 85, fx.y + Math.sin(a) * 52, 1.0);
        }
      } else if (fx.kind === 'lava_spike') {
        drawNaFxFrame(ctx, FX_SHEETS.rock_spike, prog, fx.x, fx.y - 24, 1.0);
        drawNaFxFrame(ctx, FX_SHEETS.flam, prog, fx.x, fx.y - 34, 1.0);
      } else if (fx.kind === 'sword_rain') {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.3;
          const sx = fx.x + Math.cos(a) * 78;
          const sy = fx.y + Math.sin(a) * 48;
          drawNaFxFrame(ctx, FX_SHEETS.water_pillar, prog, sx, sy - 42, 0.9);
          drawNaFxFrame(ctx, FX_SHEETS.circle_spark, prog, sx, sy, 0.9);
        }
      } else if (fx.kind === 'tornado') {
        drawNaFxFrame(ctx, FX_SHEETS.boost, (engine.time * 2.2) % 1, fx.x, fx.y - 28, 1.5);
        drawNaFxFrame(ctx, FX_SHEETS.circle_orange, (engine.time * 2.6) % 1, fx.x, fx.y - 10, 1.5);
      } else if (fx.kind === 'explosion') {
        drawNaFxFrame(ctx, FX_SHEETS.explosion, prog, fx.x, fx.y, fx.radius > 80 ? 1.35 : 0.9);
      } else if (fx.kind === 'blink_afterimage') {
        drawNaFxFrame(ctx, FX_SHEETS.circle_spark, prog, fx.x, fx.y - 20, 1.2);
      }
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const proj of engine.projectiles) {
      const prog = (engine.time * 3) % 1;
      if (proj.kind === 'fire_orb' || proj.kind === 'boss_flame') {
        drawNaFxFrame(ctx, PROJ_SHEETS.fireball, prog, proj.x, proj.y, 1.1, proj.angle);
      } else if (proj.kind === 'flying_sword') {
        drawNaFxFrame(ctx, PROJ_SHEETS.ice, prog, proj.x, proj.y, 1.15, proj.angle);
      } else if (proj.kind === 'demon_claw') {
        drawNaFxFrame(ctx, PROJ_SHEETS.shuriken, prog, proj.x, proj.y, 1.2, engine.time * 14);
      } else {
        drawNaFxFrame(ctx, PROJ_SHEETS.energy, prog, proj.x, proj.y, 1.0, proj.angle);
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
      ctx.fillRect(dx - 6, dy - 6, 12, 12);
      ctx.fillStyle = drop.kind === 'stone' ? '#56d6b0' : '#c084fc';
      ctx.fillRect(dx - 4, dy - 4, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx - 2, dy - 4, 3, 3);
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

  private drawWeatherOverlay(
    ctx: CanvasRenderingContext2D,
    biome: MapDefinition['biome'],
    w: number,
    h: number,
    time: number
  ): void {
    if (biome === 'snow') {
      // Gently drifting pixel snowflakes across Hàn Phách Quốc (like user's snow screenshot!)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 197 + Math.sin(time + i) * 35 + time * 18) % w + w) % w;
        const sy = ((i * 131 + time * (38 + (i % 4) * 14)) % h + h) % h;
        const sz = i % 3 === 0 ? 4 : 3;
        ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
      }
    } else if (biome === 'bamboo') {
      // Drifting sakura petals
      ctx.fillStyle = 'rgba(255, 188, 206, 0.82)';
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 223 + time * 26) % w + w) % w;
        const sy = ((i * 157 + time * 24 + Math.sin(time * 2 + i) * 18) % h + h) % h;
        ctx.fillRect(Math.round(sx), Math.round(sy), 4, 3);
      }
    } else if (biome === 'volcano') {
      // Rising glowing embers
      ctx.fillStyle = 'rgba(253, 224, 71, 0.8)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 211 + Math.sin(time * 2 + i) * 28) % w + w) % w;
        const sy = h - (((i * 137 + time * 42) % h + h) % h);
        ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
      }
    }
  }
}
