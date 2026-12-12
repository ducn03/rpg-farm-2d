import { MAP_LIST } from '../data/maps';
import type { MapId } from '../types';
import type { GameEngine } from './engine';
import { drawCultivatorHero, drawElderNpc, drawEnemyModel } from './sprites';

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;
  private bgImages = new Map<MapId, HTMLImageElement>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;

    // Preload AI-generated Xianxia parallax backgrounds
    for (const map of MAP_LIST) {
      const img = new Image();
      img.src = map.bgImage;
      this.bgImages.set(map.id, img);
    }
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
    const map = engine.getMap();

    // Clamp camera so background never shows dead space
    const camX = Math.max(w / 2, Math.min(map.width - w / 2, engine.camera.x));
    const camY = Math.min(map.groundY + 115 - h / 2, Math.max(h / 2 - 40, engine.camera.y));

    const shakeX = engine.camera.shake > 0 ? (Math.random() - 0.5) * engine.camera.shake * 2 : 0;
    const shakeY = engine.camera.shake > 0 ? (Math.random() - 0.5) * engine.camera.shake * 2 : 0;

    // 1. Parallax AI Xianxia Backdrop
    this.drawParallaxBackdrop(ctx, map.id, map.skyTop, map.skyBottom, map.ambientColor, camX, map.width, w, h);

    // 2. World Space
    ctx.save();
    ctx.translate(w / 2 - camX + shakeX, h / 2 - camY + shakeY);

    this.drawSafeZoneBanner(ctx, engine);
    this.drawGroundAndPlatforms(ctx, engine);
    this.drawPortals(ctx, engine);

    if (map.npc) {
      const near = Math.hypot(engine.player.x - map.npc.x, engine.player.y - map.npc.y) < 120;
      drawElderNpc(ctx, map.npc, engine.time, near);
    }

    this.drawLoot(ctx, engine);
    this.drawSkyStrikes(ctx, engine);

    // Enemies
    const targetUid = engine.player.targetEnemyUid;
    for (const enemy of engine.enemies) {
      drawEnemyModel(ctx, enemy, engine.time, map.groundY, enemy.uid === targetUid);
    }

    // Hero
    drawCultivatorHero(ctx, engine.player, engine.time, map.groundY);

    this.drawSlashes(ctx, engine);
    this.drawProjectiles(ctx, engine);
    this.drawParticles(ctx, engine);
    this.drawFloatingTexts(ctx, engine);

    ctx.restore();

    // 3. Compact Side-Scrolling Map Progress Strip at bottom-right
    this.drawMapStrip(ctx, engine, w, h);
  }

  private drawParallaxBackdrop(
    ctx: CanvasRenderingContext2D,
    mapId: MapId,
    skyTop: string,
    skyBottom: string,
    ambientColor: string,
    camX: number,
    mapWidth: number,
    w: number,
    h: number
  ): void {
    const img = this.bgImages.get(mapId);
    if (img && img.complete && img.naturalWidth > 0) {
      // Scale image slightly wider than viewport for smooth parallax scroll
      const scale = Math.max((w * 1.28) / img.naturalWidth, h / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const progress = Math.max(0, Math.min(1, camX / Math.max(1, mapWidth)));
      const offsetX = -(drawW - w) * progress;
      const offsetY = (h - drawH) * 0.5;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      // Subtle atmospheric gradient so foreground characters pop cleanly
      const overlay = ctx.createLinearGradient(0, 0, 0, h);
      overlay.addColorStop(0, 'rgba(6, 12, 22, 0.25)');
      overlay.addColorStop(0.65, ambientColor);
      overlay.addColorStop(1, 'rgba(6, 12, 22, 0.55)');
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, w, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, skyTop);
      grad.addColorStop(1, skyBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawSafeZoneBanner(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const map = engine.getMap();
    if (!map.safeZoneMaxX) return;

    ctx.save();
    const grad = ctx.createLinearGradient(0, map.groundY - 220, 0, map.groundY);
    grad.addColorStop(0, 'rgba(74, 222, 128, 0)');
    grad.addColorStop(1, 'rgba(74, 222, 128, 0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, map.groundY - 220, map.safeZoneMaxX, 220);

    // Boundary energy pillar
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(map.safeZoneMaxX, map.groundY - 260);
    ctx.lineTo(map.safeZoneMaxX, map.groundY);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillStyle = '#86efac';
    ctx.textAlign = 'center';
    ctx.fillText('⛩️ KHU VỰC TÔNG MÔN AN TOÀN (Hồi HP/MP)', map.safeZoneMaxX / 2, map.groundY - 195);
    ctx.restore();
  }

  private drawGroundAndPlatforms(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const map = engine.getMap();

    // Main ground surface
    const gGrad = ctx.createLinearGradient(0, map.groundY, 0, map.groundY + 260);
    if (map.id === 'qingyun') {
      gGrad.addColorStop(0, '#14532d');
      gGrad.addColorStop(0.14, '#1e293b');
      gGrad.addColorStop(1, '#090f17');
    } else if (map.id === 'youming') {
      gGrad.addColorStop(0, '#4c1d95');
      gGrad.addColorStop(0.14, '#1e1b2e');
      gGrad.addColorStop(1, '#090710');
    } else {
      gGrad.addColorStop(0, '#b45309');
      gGrad.addColorStop(0.14, '#292524');
      gGrad.addColorStop(1, '#0c0a09');
    }

    ctx.fillStyle = gGrad;
    ctx.fillRect(0, map.groundY, map.width, 320);

    // Crisp glowing ground trim
    ctx.fillStyle =
      map.id === 'qingyun' ? '#4ade80' : map.id === 'youming' ? '#a855f7' : '#facc15';
    ctx.fillRect(0, map.groundY, map.width, 4);

    // Floating platforms
    for (const plat of map.platforms) {
      ctx.save();
      const topColor =
        plat.style === 'jade'
          ? '#22d3ee'
          : plat.style === 'cloud'
            ? '#fde68a'
            : plat.style === 'stone'
              ? '#c084fc'
              : '#4ade80';
      const bodyColor =
        plat.style === 'cloud' ? 'rgba(254, 243, 199, 0.28)' : 'rgba(15, 23, 42, 0.85)';

      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 8);
      ctx.fill();

      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.roundRect(plat.x, plat.y, plat.w, 5, [8, 8, 0, 0]);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(plat.x + 0.5, plat.y + 0.5, plat.w - 1, plat.h - 1);
      ctx.restore();
    }
  }

  private drawPortals(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const map = engine.getMap();
    for (const portal of map.portals) {
      const near = Math.hypot(engine.player.x - portal.x, engine.player.y - portal.y) < 100;
      ctx.save();
      ctx.translate(portal.x, portal.y - 48);

      // Swirling mystic portal ring
      const pulse = 1 + Math.sin(engine.time * 4) * 0.08;
      const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 44 * pulse);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
      grad.addColorStop(0.55, 'rgba(168, 85, 247, 0.45)');
      grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 32 * pulse, 48 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 42, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(portal.label, 0, -56);
      ctx.fillStyle = near ? '#fde047' : '#7dd3fc';
      ctx.fillText(portal.label, 0, -56);

      if (near) {
        ctx.fillStyle = '#4ade80';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.fillText('Bấm [E] để Truyền Tống', 0, -72);
      }
      ctx.restore();
    }
  }

  private drawLoot(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const bob = Math.sin(engine.time * 6) * 2.5;
    for (const drop of engine.loot) {
      ctx.save();
      ctx.translate(drop.x, drop.y + bob);
      if (drop.kind === 'stone') {
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(6, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(-6, 0);
        ctx.closePath();
        ctx.fill();
      } else if (drop.kind === 'elixir') {
        ctx.fillStyle = '#4ade80';
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#c084fc';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawSkyStrikes(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const s of engine.skyStrikes) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Giant vertical heavenly sword/lightning pillar
      const grad = ctx.createLinearGradient(s.x - 45, 0, s.x + 45, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, s.color);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(s.x - 50 * alpha, s.y - 680, 100 * alpha, 680);

      // Lightning zig-zag core
      if (s.isLightning) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - 640);
        for (let seg = 1; seg <= 8; seg++) {
          const ly = s.y - 640 + seg * 80;
          const lx = s.x + (seg === 8 ? 0 : (Math.random() - 0.5) * 44);
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }

      // Ground shockwave ring
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.radius * (1.15 - alpha * 0.35), 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawSlashes(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const s of engine.slashes) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.scale(s.facing, 1);
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 14;
      ctx.lineCap = 'round';

      if (s.style === 'spin') {
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.ellipse(0, 0, s.radius * 0.85, 38, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (s.style === 'thrust') {
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(s.radius * 0.9, 0);
        ctx.stroke();
      } else {
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(-10, 0, s.radius * 0.72, -1.1, 1.1);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const proj of engine.projectiles) {
      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.rotate(proj.angle);
      ctx.shadowColor = proj.color;
      ctx.shadowBlur = 14;

      if (proj.kind === 'flying_sword') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(6, -5);
        ctx.lineTo(-18, -3);
        ctx.lineTo(-22, 0);
        ctx.lineTo(-18, 3);
        ctx.lineTo(6, 5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = proj.color;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (proj.kind === 'sword_qi') {
        ctx.strokeStyle = proj.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(-6, 0, 18, -0.95, 0.95);
        ctx.stroke();
      } else {
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const pt of engine.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const t of engine.texts) {
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${t.size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  private drawMapStrip(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    w: number,
    h: number
  ): void {
    const map = engine.getMap();
    const stripW = 210;
    const stripH = 26;
    const x = w - stripW - 16;
    const y = h - stripH - 16;

    ctx.save();
    ctx.fillStyle = 'rgba(11, 18, 28, 0.82)';
    ctx.beginPath();
    ctx.roundRect(x, y, stripW, stripH, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Safe zone tint
    if (map.safeZoneMaxX) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
      ctx.fillRect(x + 2, y + 2, (map.safeZoneMaxX / map.width) * (stripW - 4), stripH - 4);
    }

    // Portals
    for (const portal of map.portals) {
      const px = x + (portal.x / map.width) * stripW;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px - 2, y + 4, 4, stripH - 8);
    }

    // Enemies
    for (const e of engine.enemies) {
      const ex = x + (e.x / map.width) * stripW;
      ctx.fillStyle = e.isBoss ? '#facc15' : '#f43f5e';
      ctx.beginPath();
      ctx.arc(ex, y + stripH / 2, e.isBoss ? 5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player
    const heroX = x + (engine.player.x / map.width) * stripW;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(heroX, y + stripH / 2, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
