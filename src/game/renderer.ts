import type { GameEngine } from './engine';
import { MERCHANT_POS, SAFE_ZONE_RADIUS, WORLD_RADIUS } from './world';

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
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

    ctx.fillStyle = '#0d151b';
    ctx.fillRect(0, 0, w, h);

    const shakeX = engine.camera.shake > 0 ? (Math.random() - 0.5) * engine.camera.shake * 2 : 0;
    const shakeY = engine.camera.shake > 0 ? (Math.random() - 0.5) * engine.camera.shake * 2 : 0;

    ctx.save();
    ctx.translate(w / 2 - engine.camera.x + shakeX, h / 2 - engine.camera.y + shakeY);

    this.drawGround(ctx, engine.camera.x, engine.camera.y, w, h);
    this.drawSafeZoneAndMerchant(ctx, engine);
    this.drawProps(ctx, engine);
    this.drawLoot(ctx, engine);
    this.drawSlashes(ctx, engine);
    this.drawEnemies(ctx, engine);
    this.drawPlayer(ctx, engine);
    this.drawProjectiles(ctx, engine);
    this.drawParticles(ctx, engine);
    this.drawFloatingTexts(ctx, engine);

    ctx.restore();

    this.drawMinimap(ctx, engine, w, h);
  }

  private drawGround(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    w: number,
    h: number
  ): void {
    // Zone rings
    const rings = [
      { r: WORLD_RADIUS, color: '#1b1420' }, // Zone 3: Demon Land
      { r: 1080, color: '#17231e' }, // Zone 2: Goblin Forest
      { r: 680, color: '#182b22' }, // Zone 1: Slime Meadow
      { r: SAFE_ZONE_RADIUS, color: '#21332b' }, // Village Safe Zone
    ];
    for (const ring of rings) {
      ctx.beginPath();
      ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
      ctx.fillStyle = ring.color;
      ctx.fill();
    }

    // Subtle tile grid in viewport only
    const tile = 64;
    const startX = Math.floor((camX - w / 2) / tile) * tile;
    const endX = camX + w / 2 + tile;
    const startY = Math.floor((camY - h / 2) / tile) * tile;
    const endY = camY + h / 2 + tile;

    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += tile) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += tile) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // Zone boundary dashed markers
    ctx.save();
    ctx.setLineDash([12, 12]);
    ctx.lineWidth = 2;

    ctx.strokeStyle = 'rgba(134, 239, 172, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 680, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 113, 113, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 1080, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, WORLD_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawSafeZoneAndMerchant(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    // Safe zone sanctuary circle
    const pulse = 0.55 + Math.sin(engine.time * 2.5) * 0.15;
    ctx.save();
    ctx.strokeStyle = `rgba(74, 222, 128, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, SAFE_ZONE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Center fountain / crystal
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LÀNG AN TOÀN', 0, -52);

    // Merchant NPC
    const mx = MERCHANT_POS.x;
    const my = MERCHANT_POS.y;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(mx, my + 16, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(mx, my, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Merchant hat
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(mx, my - 5, 11, Math.PI, 0);
    ctx.fill();

    // Label & prompt if close
    const distToPlayer = Math.hypot(engine.player.x - mx, engine.player.y - my);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('Thương Nhân [B]', mx, my - 24);
    if (distToPlayer < 110) {
      ctx.fillStyle = '#4ade80';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('Bấm F hoặc B để mở Shop', mx, my + 34);
    }
    ctx.restore();
  }

  private drawProps(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const prop of engine.props) {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(prop.x, prop.y + prop.radius * 0.7, prop.radius * 0.9, prop.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      if (prop.kind === 'tree') {
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(prop.x - 5, prop.y, 10, prop.radius * 0.7);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y - 4, prop.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(prop.x - 5, prop.y - 9, prop.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.kind === 'rock') {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y, prop.radius * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(prop.x - 4, prop.y - 4, prop.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.kind === 'pillar') {
        ctx.fillStyle = '#3b1d36';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y, prop.radius * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#be123c';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (prop.kind === 'lamp') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawLoot(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const bob = Math.sin(engine.time * 6) * 2.5;
    for (const drop of engine.loot) {
      ctx.save();
      if (drop.kind === 'gold') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(drop.x, drop.y + bob, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (drop.kind === 'hp_orb') {
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(drop.x, drop.y + bob, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(drop.x, drop.y + bob, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawSlashes(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const s of engine.slashes) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.arc >= Math.PI * 1.9 ? 10 : 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (s.arc >= Math.PI * 1.9) {
        ctx.arc(s.x, s.y, s.radius * (1.05 - alpha * 0.15), 0, Math.PI * 2);
      } else {
        ctx.arc(s.x, s.y, s.radius * 0.82, s.angle - s.arc / 2, s.angle + s.arc / 2);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const e of engine.enemies) {
      ctx.save();
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.radius * 0.82, e.radius * 0.9, e.radius * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      // Boss aura
      if (e.isBoss) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 8 + Math.sin(engine.time * 6) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Body
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = e.accentColor;
      ctx.lineWidth = e.isBoss ? 4 : 2.5;
      ctx.stroke();

      // Eyes facing player
      const ang = Math.atan2(engine.player.y - e.y, engine.player.x - e.x);
      const ex = e.x + Math.cos(ang) * (e.radius * 0.35);
      const ey = e.y + Math.sin(ang) * (e.radius * 0.35);
      const perpX = -Math.sin(ang) * (e.radius * 0.28);
      const perpY = Math.cos(ang) * (e.radius * 0.28);

      ctx.fillStyle = e.isBoss ? '#fef08a' : '#0f172a';
      ctx.beginPath();
      ctx.arc(ex + perpX, ey + perpY, e.isBoss ? 4.5 : 2.8, 0, Math.PI * 2);
      ctx.arc(ex - perpX, ey - perpY, e.isBoss ? 4.5 : 2.8, 0, Math.PI * 2);
      ctx.fill();

      // HP Bar above enemy
      const barW = e.isBoss ? 72 : 38;
      const barH = e.isBoss ? 7 : 5;
      const bx = e.x - barW / 2;
      const by = e.y - e.radius - 14;
      const ratio = Math.max(0, e.hp / e.maxHp);

      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle = e.isBoss ? '#ef4444' : '#f43f5e';
      ctx.fillRect(bx, by, barW * ratio, barH);

      if (e.isBoss) {
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(e.name, e.x, by - 6);
      }

      ctx.restore();
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const p = engine.player;
    ctx.save();

    // Active Ultimate: Blade Storm spinning blades
    if (p.bladeStormTimer > 0) {
      const bladeCount = 6;
      const stormRadius = 115;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, stormRadius, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < bladeCount; i++) {
        const a = engine.time * 8 + (i / bladeCount) * Math.PI * 2;
        const bx = p.x + Math.cos(a) * stormRadius;
        const by = p.y + Math.sin(a) * stormRadius;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(6, 10);
        ctx.lineTo(-6, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + p.radius * 0.85, p.radius * 0.95, p.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sword in hand
    const swingOffset =
      p.attackSwingTimer > 0 ? Math.sin((p.attackSwingTimer / 0.16) * Math.PI) * 1.3 - 0.65 : 0.35;
    const swordAngle = p.facingAngle + swingOffset;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(swordAngle);
    ctx.fillStyle = p.equipment.weapon ? '#38bdf8' : '#cbd5e1';
    ctx.fillRect(12, -3, 28, 6);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(10, -7, 4, 14);
    ctx.restore();

    // Hero Body
    const blink = p.invulnTimer > 0 && Math.floor(engine.time * 24) % 2 === 0;
    ctx.fillStyle = blink ? '#93c5fd' : '#3b82f6';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.equipment.armor ? '#facc15' : '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Visor / eyes toward facingAngle
    const ex = p.x + Math.cos(p.facingAngle) * 7;
    const ey = p.y + Math.sin(p.facingAngle) * 7;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const proj of engine.projectiles) {
      ctx.save();
      ctx.fillStyle = proj.color;
      ctx.shadowColor = proj.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
      ctx.fill();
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

  private drawMinimap(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    w: number,
    h: number
  ): void {
    const size = 126;
    const pad = 16;
    const cx = w - size / 2 - pad;
    const cy = h - size / 2 - pad;
    const scale = (size / 2 - 4) / WORLD_RADIUS;

    ctx.save();
    ctx.fillStyle = 'rgba(11, 18, 28, 0.82)';
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Safe zone circle
    ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, SAFE_ZONE_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();

    // Enemies
    for (const e of engine.enemies) {
      const ex = cx + e.x * scale;
      const ey = cy + e.y * scale;
      ctx.fillStyle = e.isBoss ? '#facc15' : '#f43f5e';
      ctx.beginPath();
      ctx.arc(ex, ey, e.isBoss ? 4.5 : 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player dot
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx + engine.player.x * scale, cy + engine.player.y * scale, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
