import { ITEM_MAP } from '../data/items';
import { CULTIVATION_PATHS } from '../data/paths';
import { getRealm } from '../data/realms';
import type { EnemyEntity, MapNpc, PlayerState } from '../types';
import {
  drawCharacterSprite,
  getLoadedImage,
  SHOP_SPRITE,
  type AnimState,
} from './spriteLoader';

export function drawCultivatorHero(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  time: number,
  groundY: number
): void {
  const swdItem = p.equipment.sword ? ITEM_MAP.get(p.equipment.sword) : null;
  const relItem = p.equipment.relic ? ITEM_MAP.get(p.equipment.relic) : null;
  const realm = getRealm(p.realmIndex);
  const pathDef = CULTIVATION_PATHS[p.path];

  const swordBlade = swdItem?.visual?.swordBlade ?? '#f8fafc';
  const swordGlow = swdItem?.visual?.swordGlow ?? pathDef.primaryColor;
  const ascended = p.ascendTimer > 0;

  // Dynamic ground shadow
  const heightAboveGround = Math.max(0, groundY - p.y);
  const shadowScale = Math.max(0.25, 1 - heightAboveGround / 420);
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${0.46 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(p.x, groundY + 3, 28 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  const hoverOffset = p.flying || p.meditating ? Math.sin(time * 5) * 4.5 : 0;
  ctx.translate(p.x, p.y + hoverOffset);

  // 1. Meditation Spirit Array (Tụ Linh / Hấp Tinh / Yêu Đan)
  if (p.meditating) {
    const col = pathDef.skillOverrides[3].color;
    ctx.save();
    ctx.translate(0, -6);
    ctx.scale(1, 0.35);
    ctx.rotate(time * 2.2);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.shadowColor = col;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 38, Math.sin(a) * 38);
      ctx.lineTo(Math.cos(a) * 56, Math.sin(a) * 56);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Ascension / Breakthrough Aura
  if (ascended || p.tribulationTimer > 0) {
    const auraColor = ascended ? pathDef.accentColor : realm.color;
    ctx.save();
    for (let i = 0; i < 2; i++) {
      const pulse = 1 + Math.sin(time * 16 + i * 2) * 0.1;
      const grad = ctx.createRadialGradient(0, -44, 10, 0, -44, 68 * pulse);
      grad.addColorStop(0, `${auraColor}88`);
      grad.addColorStop(0.55, `${pathDef.auraColor}38`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, -44, 54 * pulse, 68 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = time * 5.2 + (i / 6) * Math.PI * 2;
      const rx = Math.cos(a) * 36;
      const ry = -44 + Math.sin(a) * 42;
      ctx.beginPath();
      ctx.moveTo(rx, ry + 8);
      ctx.lineTo(rx + Math.cos(a) * 12, ry - 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Orbiting Spirit Swords behind hero (scales across 16 realms + Ascension!)
  const totalOrbit = realm.orbitSwords + (ascended ? 3 : 0);
  if (totalOrbit > 0) {
    for (let i = 0; i < totalOrbit; i++) {
      const a = time * (ascended ? 5.6 : 2.3) + (i / totalOrbit) * Math.PI * 2;
      const ox = Math.cos(a) * 46;
      const oy = -46 + Math.sin(a) * 18;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(a + Math.PI / 2);
      ctx.shadowColor = ascended ? pathDef.accentColor : swordGlow;
      ctx.shadowBlur = 10;
      ctx.fillStyle = ascended ? '#fef08a' : swordBlade;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(3.5, 8);
      ctx.lineTo(-3.5, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-5, 6, 10, 2.5);
      ctx.restore();
    }
  }

  // 4. Floating Relic (Pháp Bảo) behind shoulder
  if (relItem?.visual) {
    const rx = -p.facing * 32;
    const ry = -58 + Math.sin(time * 4.5) * 5;
    drawRelic(ctx, rx, ry, relItem.visual.relicColor ?? pathDef.primaryColor, relItem.visual.relicShape ?? 'orb', time);
  }

  // 5. Flying Spirit Sword under feet when Ngự Kiếm Phi Hành
  if (p.flying) {
    ctx.save();
    ctx.scale(p.facing, 1);
    ctx.translate(0, 3);
    ctx.shadowColor = swordGlow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = swordBlade;
    ctx.beginPath();
    ctx.moveTo(44, 0);
    ctx.lineTo(22, -5.5);
    ctx.lineTo(-30, -4.5);
    ctx.lineTo(-38, 0);
    ctx.lineTo(-30, 4.5);
    ctx.lineTo(22, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-24, -8, 4.5, 16);
    ctx.restore();
  }

  // 6. Pick animation state & render hand-drawn CC0 pixel-art sprite!
  let anim: AnimState = 'idle';
  let frameOverride: number | undefined;
  if (p.attackAnimTimer > 0) {
    anim = p.comboStep === 1 ? 'attack2' : 'attack1';
    const progress = Math.max(0, Math.min(0.99, 1 - p.attackAnimTimer / 0.28));
    const maxFrames = p.path === 'tien' ? 6 : 4;
    frameOverride = Math.floor(progress * maxFrames);
  } else if (p.hurtAnimTimer > 0) {
    anim = 'takeHit';
  } else if (!p.onGround && !p.flying) {
    anim = p.vy < 0 ? 'jump' : 'fall';
  } else if (p.flying) {
    anim = Math.abs(p.vx) > 20 ? 'jump' : 'idle';
  } else if (Math.abs(p.vx) > 20) {
    anim = 'run';
  }

  const blink = p.invulnTimer > 0 && Math.floor(time * 24) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.6;

  // Subtle rim glow matching path / ascension
  if (ascended) {
    ctx.shadowColor = pathDef.accentColor;
    ctx.shadowBlur = 14;
  }

  drawCharacterSprite(ctx, p.path, anim, time, p.facing, 1, frameOverride);
  ctx.shadowBlur = 0;

  // Name & Realm floating above hero (clean NRO style!)
  ctx.globalAlpha = 1;
  ctx.font = '700 11.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.9)';
  ctx.lineWidth = 3;
  const label = `${p.characterName}`;
  ctx.strokeText(label, 0, -96);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 0, -96);

  ctx.font = '700 10px system-ui, sans-serif';
  ctx.strokeText(`[${realm.shortName}]`, 0, -110);
  ctx.fillStyle = realm.color;
  ctx.fillText(`[${realm.shortName}]`, 0, -110);

  ctx.restore();
}

export function drawShopPavilion(
  ctx: CanvasRenderingContext2D,
  npc: MapNpc,
  time: number,
  nearPlayer: boolean
): void {
  ctx.save();
  ctx.translate(npc.x, npc.y);

  // Render hand-drawn animated Oriental Shop Pavilion (world/shop.png, 6 frames)
  const img = getLoadedImage(SHOP_SPRITE.src);
  if (img) {
    const frame = Math.floor(time * SHOP_SPRITE.fps) % SHOP_SPRITE.frames;
    const scale = 1.95;
    const dw = SHOP_SPRITE.frameWidth * scale;
    const dh = SHOP_SPRITE.frameHeight * scale;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      img,
      frame * SHOP_SPRITE.frameWidth,
      0,
      SHOP_SPRITE.frameWidth,
      SHOP_SPRITE.frameHeight,
      -dw / 2,
      -dh + 4,
      dw,
      dh
    );
    ctx.restore();
  }

  // Pavilion title & prompt
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.9)';
  ctx.lineWidth = 3.5;
  ctx.strokeText('🏯 TIÊN BẢO CÁC', 0, -242);
  ctx.fillStyle = '#fde047';
  ctx.fillText('🏯 TIÊN BẢO CÁC', 0, -242);

  ctx.font = '700 11px system-ui, sans-serif';
  const prompt = nearPlayer ? 'Bấm [E] hoặc [B] mua Thần Binh & Đan Dược' : npc.title;
  ctx.strokeText(prompt, 0, -225);
  ctx.fillStyle = nearPlayer ? '#4ade80' : '#e2e8f0';
  ctx.fillText(prompt, 0, -225);

  ctx.restore();
}

function drawRelic(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  shape: 'orb' | 'gourd' | 'bagua' | 'lotus',
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;

  if (shape === 'gourd') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 4, 7, 0, Math.PI * 2);
    ctx.arc(0, -5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-4, -2, 8, 2.5);
  } else if (shape === 'bagua') {
    ctx.rotate(time * 2.4);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 4, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'lotus') {
    ctx.fillStyle = color;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.35);
      ctx.beginPath();
      ctx.ellipse(0, -4, 3.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 4.5, time * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEnemyModel(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  time: number,
  groundY: number,
  isTarget: boolean
): void {
  const bob = e.flying ? Math.sin(time * 5 + e.uid) * 6 : 0;
  const flash = e.hitFlash > 0;

  // Shadow
  const distG = Math.max(0, groundY - e.y);
  const shScale = Math.max(0.25, 1 - distG / 400);
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${0.42 * shScale})`;
  ctx.beginPath();
  ctx.ellipse(e.x, groundY + 3, e.width * 0.5 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(e.x, e.y - bob);

  // Target-lock reticle
  if (isTarget) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(0, -e.height * 0.55, e.width * 0.72, e.height * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    const arrowY = -e.height - 34 + Math.sin(time * 9) * 4;
    ctx.setLineDash([]);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, arrowY + 10);
    ctx.lineTo(-7, arrowY);
    ctx.lineTo(7, arrowY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Boss demonic aura
  if (e.isBoss) {
    ctx.save();
    const grad = ctx.createRadialGradient(0, -e.height * 0.55, 12, 0, -e.height * 0.55, e.width * 1.1);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.42)');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -e.height * 0.55, e.width * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Use hand-drawn CC0 pixel-art sprites for humanoid enemies & bosses for cohesive art quality!
  const spriteEnemyMap: Partial<Record<EnemyEntity['visual'], { pack: 'tien' | 'ma' | 'yeu'; scale: number; tint: string }>> = {
    bandit: { pack: 'ma', scale: 0.9, tint: 'hue-rotate(15deg) saturate(1.2)' },
    dragon_guard: { pack: 'yeu', scale: 1.08, tint: 'hue-rotate(190deg) saturate(1.3)' },
    demon_general: { pack: 'ma', scale: 1.15, tint: 'hue-rotate(-30deg) brightness(0.95) saturate(1.6)' },
    boss_dragon: { pack: 'ma', scale: 1.75, tint: 'hue-rotate(-35deg) saturate(2.1) contrast(1.15)' },
  };

  const spriteCfg = spriteEnemyMap[e.visual];
  if (spriteCfg) {
    ctx.save();
    if (flash) {
      ctx.filter = 'brightness(3.5)';
    } else {
      ctx.filter = spriteCfg.tint;
    }
    const anim: AnimState =
      e.attackTimer > e.attackCooldown - 0.25
        ? 'attack1'
        : Math.abs(e.vx) > 15
          ? 'run'
          : 'idle';
    drawCharacterSprite(ctx, spriteCfg.pack, anim, time + e.uid, e.facing, spriteCfg.scale);
    ctx.filter = 'none';
    ctx.restore();
  } else {
    // Beast / Spirit enemies (Fox, Nine-Tail Boss, Bat, Wolf, Skeleton)
    ctx.save();
    ctx.scale(e.facing, 1);
    const mainCol = flash ? '#ffffff' : e.color;
    const accCol = flash ? '#ffffff' : e.accentColor;

    if (e.visual === 'fox' || e.visual === 'boss_fox') {
      const isBoss = e.visual === 'boss_fox';
      const scale = isBoss ? 1.9 : 1.05;
      ctx.scale(scale, scale);
      const tails = isBoss ? 7 : 3;
      for (let i = 0; i < tails; i++) {
        const ang = -0.7 + (i / (tails - 1)) * 1.15 + Math.sin(time * 5 + i) * 0.12;
        ctx.save();
        ctx.translate(-10, -16);
        ctx.rotate(ang);
        ctx.fillStyle = mainCol;
        ctx.beginPath();
        ctx.ellipse(-12, 0, 14, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accCol;
        ctx.beginPath();
        ctx.arc(-22, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.ellipse(0, -18, 13, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(4, -33, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-2, -40);
      ctx.lineTo(-6, -52);
      ctx.lineTo(3, -42);
      ctx.moveTo(5, -41);
      ctx.lineTo(11, -52);
      ctx.lineTo(12, -39);
      ctx.fill();
      ctx.fillStyle = isBoss ? '#fde047' : '#dc2626';
      ctx.fillRect(7, -35, 4, 3);
    } else if (e.visual === 'bat') {
      const flap = Math.sin(time * 16 + e.uid) * 14;
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(-24, -34 + flap, -32, -14 + flap);
      ctx.lineTo(-10, -10);
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(24, -34 + flap, 32, -14 + flap);
      ctx.lineTo(10, -10);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -18, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(3, -21, 3.5, 3.5);
    } else if (e.visual === 'wolf') {
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.ellipse(0, -18, 23, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-14, -10, 5, 10);
      ctx.fillRect(10, -10, 5, 10);
      ctx.fillStyle = accCol;
      ctx.beginPath();
      ctx.moveTo(4, -30);
      ctx.lineTo(-8, -36);
      ctx.lineTo(0, -24);
      ctx.fill();
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.arc(16, -26, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(19, -29, 4, 3);
    } else {
      // Skeleton Archer
      const h = e.height;
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.moveTo(-12, -h + 18);
      ctx.lineTo(12, -h + 18);
      ctx.lineTo(15, 0);
      ctx.lineTo(-15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accCol;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, -h + 10, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(3, -h + 9, 4, 3);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(14, -h + 26, 14, -1.1, 1.1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Enemy HP Bar & Name
  const barW = e.isBoss ? 94 : 50;
  const barH = e.isBoss ? 7 : 5;
  const bx = -barW / 2;
  const by = -e.height - (spriteCfg ? 32 : 16);
  const ratio = Math.max(0, e.hp / e.maxHp);

  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
  ctx.fillStyle = e.isBoss ? '#f97316' : '#ef4444';
  ctx.fillRect(bx, by, barW * ratio, barH);

  ctx.font = e.isBoss ? '800 12.5px system-ui, sans-serif' : '600 10.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.88)';
  ctx.lineWidth = 3;
  ctx.strokeText(e.name, 0, by - 5);
  ctx.fillStyle = e.isBoss ? '#fde047' : '#f1f5f9';
  ctx.fillText(e.name, 0, by - 5);

  ctx.restore();
}
