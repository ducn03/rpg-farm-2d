import { ITEM_MAP } from '../data/items';
import { CULTIVATION_PATHS } from '../data/paths';
import { getRealm } from '../data/realms';
import type { GameEngine } from './engine';
import { drawPixelChibiHero, drawPixelMonster } from './pixelArt';
import {
  drawPixelAscendAura,
  drawPixelBaguaUnderFeet,
  drawPixelOrbitSwords,
  drawPixelParticles,
  drawPixelProjectiles,
  drawPixelVfxList,
} from './pixelVfx';
import {
  drawPixelGroundAndPlatforms,
  drawPixelParallaxWorld,
  drawPixelPavilion,
  drawPixelPortal,
  drawPixelTitleBackdrop,
} from './pixelWorld';
import { preloadAllSprites } from './spriteLoader';

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    preloadAllSprites();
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

    // On Title Screen (logged out), draw crisp Pixel-Art Meadow Title Backdrop (Image 3 style!)
    if (!engine.loggedIn) {
      drawPixelTitleBackdrop(ctx, w, h, engine.time);
      return;
    }

    const map = engine.getMap();
    const camX = Math.max(w / 2, Math.min(map.width - w / 2, engine.camera.x));
    const camY = Math.min(map.groundY + 115 - h / 2, Math.max(h / 2 - 40, engine.camera.y));

    const shakeX = engine.camera.shake > 0 ? Math.round((Math.random() - 0.5) * engine.camera.shake * 2) : 0;
    const shakeY = engine.camera.shake > 0 ? Math.round((Math.random() - 0.5) * engine.camera.shake * 2) : 0;

    // 1. 100% Pure Pixel-Art Parallax Sky, Clouds, Mountains, Bamboo/Pines
    drawPixelParallaxWorld(ctx, map, camX, w, h, engine.time);

    // 2. World Space
    ctx.save();
    ctx.translate(Math.round(w / 2 - camX + shakeX), Math.round(h / 2 - camY + shakeY));

    drawPixelGroundAndPlatforms(ctx, map);

    // Safe Zone Stone Boundary Lantern
    if (map.safeZoneMaxX) {
      const bx = map.safeZoneMaxX;
      ctx.fillStyle = '#140d0a';
      ctx.fillRect(bx - 4, map.groundY - 76, 8, 76);
      ctx.fillStyle = '#c8a15a';
      ctx.fillRect(bx - 2, map.groundY - 72, 4, 72);
      ctx.fillStyle = '#56d6b0';
      ctx.fillRect(bx - 8, map.groundY - 84, 16, 12);
    }

    // Portals
    for (const portal of map.portals) {
      const near = Math.hypot(engine.player.x - portal.x, engine.player.y - portal.y) < 100;
      drawPixelPortal(ctx, portal.x, portal.y, portal.label, engine.time, near);
    }

    // Tiên Bảo Các Pavilion
    if (map.npc) {
      const near = Math.hypot(engine.player.x - map.npc.x, engine.player.y - map.npc.y) < 140;
      drawPixelPavilion(ctx, map.npc.x, map.npc.y, engine.time, near);
    }

    // Loot Drops (pixel crystals & elixirs)
    this.drawLoot(ctx, engine);

    // Enemies
    const targetUid = engine.player.targetEnemyUid;
    for (const enemy of engine.enemies) {
      drawPixelMonster(ctx, enemy, engine.time, map.groundY, enemy.uid === targetUid);
    }

    // Hero + Pixel Auras
    this.drawHero(ctx, engine);

    // 100% Crisp Pixel VFX
    drawPixelVfxList(ctx, engine.vfx);
    drawPixelProjectiles(ctx, engine.projectiles);
    drawPixelParticles(ctx, engine.particles);
    this.drawFloatingTexts(ctx, engine);

    ctx.restore();
  }

  private drawHero(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const p = engine.player;
    const map = engine.getMap();
    const realm = getRealm(p.realmIndex);
    const pathDef = CULTIVATION_PATHS[p.path];
    const wpn = p.equipment.weapon ? ITEM_MAP.get(p.equipment.weapon) : null;
    const bladeCol = wpn?.visual.primary ?? pathDef.primaryColor;

    // Ground pixel shadow
    const distG = Math.max(0, map.groundY - p.y);
    const shW = Math.max(14, Math.round(36 * Math.max(0.3, 1 - distG / 420)));
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(Math.round(p.x - shW / 2), Math.round(map.groundY - 2), shW, 6);

    if (p.meditating) {
      drawPixelBaguaUnderFeet(ctx, p.x, p.y, pathDef.skills[2].color, engine.time);
    }

    if (p.ascendTimer > 0) {
      drawPixelAscendAura(ctx, p.x, p.y, pathDef.primaryColor, pathDef.accentColor, engine.time, realm.orbitSwords + 3);
    } else if (realm.orbitSwords > 0) {
      drawPixelOrbitSwords(ctx, p.x, p.y, realm.orbitSwords, bladeCol, engine.time);
    }

    // Shield pixel outline when Yêu Đạo shield is active
    if (p.shieldTimer > 0) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(p.x - 28), Math.round(p.y - 88), 56, 88);
    }

    const pose =
      p.attackAnimTimer > 0
        ? 'attack'
        : p.meditating
          ? 'meditate'
          : p.flying
            ? 'fly'
            : !p.onGround
              ? 'jump'
              : Math.abs(p.vx) > 20
                ? 'walk'
                : 'idle';

    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    if (p.invulnTimer > 0 && Math.floor(engine.time * 22) % 2 === 0) {
      ctx.globalAlpha = 0.6;
    }

    drawPixelChibiHero(ctx, {
      path: p.path,
      equipment: p.equipment,
      pose,
      time: engine.time,
      facing: p.facing,
      ascended: p.ascendTimer > 0,
      scale: 3,
    });

    // Clean nameplate above hero
    ctx.globalAlpha = 1;
    ctx.font = '700 11.5px "Georgia", serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#140d0a';
    ctx.lineWidth = 3.5;
    ctx.strokeText(p.characterName, 0, -92);
    ctx.fillStyle = '#f8f0dc';
    ctx.fillText(p.characterName, 0, -92);

    ctx.font = '700 10px system-ui, sans-serif';
    ctx.strokeText(`[${realm.shortName}]`, 0, -106);
    ctx.fillStyle = realm.color;
    ctx.fillText(`[${realm.shortName}]`, 0, -106);

    ctx.restore();
  }

  private drawLoot(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const bob = Math.round(Math.sin(engine.time * 6) * 2);
    for (const drop of engine.loot) {
      const dx = Math.round(drop.x);
      const dy = Math.round(drop.y + bob);
      ctx.fillStyle = '#140d0a';
      ctx.fillRect(dx - 6, dy - 6, 12, 12);
      if (drop.kind === 'stone') {
        ctx.fillStyle = '#56d6b0';
        ctx.fillRect(dx - 4, dy - 4, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(dx - 2, dy - 4, 3, 3);
      } else if (drop.kind === 'elixir') {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(dx - 4, dy - 4, 8, 8);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(dx - 2, dy - 6, 4, 3);
      } else {
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(dx - 4, dy - 4, 8, 8);
      }
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const t of engine.texts) {
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${t.size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#140d0a';
      ctx.lineWidth = 3;
      ctx.strokeText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.restore();
    }
  }
}
