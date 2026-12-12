import { ITEM_MAP } from '../data/items';
import { getRealm } from '../data/realms';
import type { EnemyEntity, MapNpc, PlayerState } from '../types';

export function drawCultivatorHero(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  time: number,
  groundY: number
): void {
  const swdItem = p.equipment.sword ? ITEM_MAP.get(p.equipment.sword) : null;
  const robItem = p.equipment.robe ? ITEM_MAP.get(p.equipment.robe) : null;
  const relItem = p.equipment.relic ? ITEM_MAP.get(p.equipment.relic) : null;
  const realm = getRealm(p.realmIndex);

  const swordBlade = swdItem?.visual?.swordBlade ?? '#e2e8f0';
  const swordGlow = swdItem?.visual?.swordGlow ?? '#38bdf8';
  const robePrimary = robItem?.visual?.robePrimary ?? '#e2e8f0';
  const robeTrim = robItem?.visual?.robeTrim ?? '#0ea5e9';
  const ascended = p.ascendTimer > 0;

  // Dynamic ground shadow
  const heightAboveGround = Math.max(0, groundY - p.y);
  const shadowScale = Math.max(0.25, 1 - heightAboveGround / 420);
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(p.x, groundY + 2, 22 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  const hoverOffset = p.flying || p.meditating ? Math.sin(time * 5) * 4 : 0;
  ctx.translate(p.x, p.y + hoverOffset);

  // 1. Meditation Bagua Spirit Array under feet
  if (p.meditating) {
    ctx.save();
    ctx.translate(0, -8);
    ctx.scale(1, 0.36);
    ctx.rotate(time * 2.2);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#4ade80';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
      ctx.lineTo(Math.cos(a) * 48, Math.sin(a) * 48);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Ascension / Breakthrough Golden Flame Aura (NRO Super Aura!)
  if (ascended || p.tribulationTimer > 0) {
    const auraColor = ascended ? '#facc15' : '#38bdf8';
    ctx.save();
    for (let i = 0; i < 2; i++) {
      const pulse = 1 + Math.sin(time * 16 + i * 2) * 0.1;
      const grad = ctx.createRadialGradient(0, -34, 8, 0, -34, 56 * pulse);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
      grad.addColorStop(0.55, 'rgba(250, 204, 21, 0.22)');
      grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, -34, 46 * pulse, 58 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Flame spikes
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = time * 5 + (i / 6) * Math.PI * 2;
      const rx = Math.cos(a) * 30;
      const ry = -34 + Math.sin(a) * 36;
      ctx.beginPath();
      ctx.moveTo(rx, ry + 8);
      ctx.lineTo(rx + Math.cos(a) * 10, ry - 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Orbiting Spirit Swords behind hero (Realm + Ascension)
  const totalOrbit = realm.orbitSwords + (ascended ? 3 : 0);
  if (totalOrbit > 0) {
    for (let i = 0; i < totalOrbit; i++) {
      const a = time * (ascended ? 5.5 : 2.3) + (i / totalOrbit) * Math.PI * 2;
      const ox = Math.cos(a) * 38;
      const oy = -36 + Math.sin(a) * 16;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(a + Math.PI / 2);
      ctx.shadowColor = ascended ? '#fde047' : swordGlow;
      ctx.shadowBlur = 10;
      ctx.fillStyle = ascended ? '#fef08a' : swordBlade;
      ctx.beginPath();
      ctx.moveTo(0, -15);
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
    const rx = -p.facing * 26;
    const ry = -46 + Math.sin(time * 4.5) * 5;
    drawRelic(ctx, rx, ry, relItem.visual.relicColor ?? '#4ade80', relItem.visual.relicShape ?? 'orb', time);
  }

  // Flip horizontally by facing
  ctx.scale(p.facing, 1);

  // 5. Flying Sword under feet when Ngự Kiếm Phi Hành
  if (p.flying) {
    ctx.save();
    ctx.translate(0, 2);
    ctx.shadowColor = swordGlow;
    ctx.shadowBlur = 16;
    ctx.fillStyle = swordBlade;
    ctx.beginPath();
    ctx.moveTo(36, 0);
    ctx.lineTo(18, -5);
    ctx.lineTo(-26, -4);
    ctx.lineTo(-32, 0);
    ctx.lineTo(-26, 4);
    ctx.lineTo(18, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-20, -8, 4, 16);
    ctx.restore();
  }

  // Blink when recently hit
  const blink = p.invulnTimer > 0 && Math.floor(time * 24) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.6;

  // 6. Flowing Rear Cape / Ribbon
  const wave = Math.sin(time * 10 + p.walkCycle) * 5;
  ctx.fillStyle = robeTrim;
  ctx.beginPath();
  ctx.moveTo(-6, -40);
  ctx.quadraticCurveTo(-22 - Math.abs(p.vx) * 0.03, -24 + wave, -26 - Math.abs(p.vx) * 0.04, -8 + wave);
  ctx.lineTo(-14, -10 + wave * 0.5);
  ctx.quadraticCurveTo(-12, -24, -2, -36);
  ctx.closePath();
  ctx.fill();

  // 7. Legs / Boots (or lotus pose when meditating)
  if (p.meditating) {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(0, -10, 17, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const stride = p.onGround && Math.abs(p.vx) > 20 ? Math.sin(p.walkCycle) * 7 : 0;
    ctx.fillStyle = '#1e293b';
    // Back leg
    ctx.fillRect(-7 - stride * 0.6, -16, 6, 15);
    // Front leg
    ctx.fillRect(1 + stride * 0.6, -16, 6, 15);
  }

  // 8. Layered Daoist Robe Torso
  ctx.fillStyle = robePrimary;
  ctx.beginPath();
  ctx.moveTo(-10, -40);
  ctx.lineTo(10, -40);
  ctx.lineTo(14, -12);
  ctx.lineTo(-14, -12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = robeTrim;
  ctx.lineWidth = 2;
  ctx.stroke();

  // V-collar & Waist Sash
  ctx.strokeStyle = robeTrim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-6, -40);
  ctx.lineTo(1, -28);
  ctx.lineTo(7, -40);
  ctx.stroke();

  ctx.fillStyle = ascended ? '#facc15' : robeTrim;
  ctx.fillRect(-12, -25, 24, 5);
  // Jade waist pendant
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(4, -20, 3, 0, Math.PI * 2);
  ctx.fill();

  // 9. Anime Head & Dynamic Spiky Hair
  ctx.save();
  ctx.translate(0, -49);

  // Back flowing ponytail
  ctx.fillStyle = ascended ? '#fef08a' : '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.quadraticCurveTo(-22, -2 + wave * 0.6, -24, 12 + wave * 0.8);
  ctx.lineTo(-15, 10 + wave * 0.4);
  ctx.quadraticCurveTo(-14, 0, -6, 0);
  ctx.closePath();
  ctx.fill();

  // Face
  ctx.fillStyle = '#fde6d2';
  ctx.beginPath();
  ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
  ctx.fill();

  // Anime Eye
  ctx.fillStyle = ascended ? '#facc15' : '#0284c7';
  ctx.fillRect(3.5, -2.5, 3.8, 4.2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(5.2, -2, 1.5, 1.5);

  // Spiky Xianxia Hair Crown
  ctx.fillStyle = ascended ? '#fde047' : '#111827';
  ctx.beginPath();
  ctx.arc(0, -3, 12.2, Math.PI * 0.9, Math.PI * 2.08);
  // Hair spikes
  ctx.lineTo(13, -8);
  ctx.lineTo(8, -14);
  ctx.lineTo(3, -18);
  ctx.lineTo(-2, -14);
  ctx.lineTo(-9, -17);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();

  // Hairpin / Crown ornament
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(-2, -13, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 10. Sword Arm & Spirit Sword (if not flying on it or always wielding combat blade)
  ctx.save();
  ctx.translate(6, -34);
  let armAngle = -0.35;
  if (p.meditating) {
    armAngle = 0.55;
  } else if (p.attackAnimTimer > 0) {
    const progress = 1 - p.attackAnimTimer / 0.19;
    armAngle = p.comboStep === 1 ? -1.4 + progress * 2.7 : 1.1 - progress * 2.4;
  }
  ctx.rotate(armAngle);

  // Sleeve
  ctx.fillStyle = robePrimary;
  ctx.fillRect(-3, -3, 14, 7);

  // Spirit Sword held in hand
  if (!p.meditating) {
    ctx.save();
    ctx.translate(10, 0);
    ctx.shadowColor = swordGlow;
    ctx.shadowBlur = ascended ? 16 : 8;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-2, -6, 3.5, 12);
    ctx.fillStyle = swordBlade;
    ctx.beginPath();
    ctx.moveTo(1.5, -3);
    ctx.lineTo(34, -1.5);
    ctx.lineTo(40, 0);
    ctx.lineTo(34, 1.5);
    ctx.lineTo(1.5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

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

export function drawElderNpc(
  ctx: CanvasRenderingContext2D,
  npc: MapNpc,
  time: number,
  nearPlayer: boolean
): void {
  const bob = Math.sin(time * 2.4) * 2;
  ctx.save();
  ctx.translate(npc.x, npc.y);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm sanctuary glow
  const grad = ctx.createRadialGradient(0, -34, 6, 0, -34, 52);
  grad.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
  grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -34, 52, 0, Math.PI * 2);
  ctx.fill();

  // Robe
  ctx.fillStyle = '#065f46';
  ctx.beginPath();
  ctx.moveTo(-12, -42 + bob);
  ctx.lineTo(12, -42 + bob);
  ctx.lineTo(17, 0);
  ctx.lineTo(-17, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Head & Silver Beard
  ctx.fillStyle = '#fde6d2';
  ctx.beginPath();
  ctx.arc(0, -52 + bob, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, -55 + bob, 11.5, Math.PI, 0);
  ctx.fill();
  // Long silver beard
  ctx.beginPath();
  ctx.moveTo(-6, -46 + bob);
  ctx.lineTo(6, -46 + bob);
  ctx.lineTo(0, -28 + bob);
  ctx.closePath();
  ctx.fill();

  // Floating golden gourd
  drawRelic(ctx, 22, -38 + Math.sin(time * 3.5) * 4, '#facc15', 'gourd', time);

  // Name & prompt
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeText(npc.name, 0, -76);
  ctx.fillStyle = '#fde047';
  ctx.fillText(npc.name, 0, -76);

  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = nearPlayer ? '#4ade80' : '#cbd5e1';
  ctx.fillText(nearPlayer ? 'Bấm [E] hoặc [B] mở Tiên Bảo Các' : npc.title, 0, -92);
  ctx.restore();
}

export function drawEnemyModel(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  time: number,
  groundY: number,
  isTarget: boolean
): void {
  const bob = e.flying ? Math.sin(time * 5 + e.uid) * 6 : Math.abs(Math.sin(e.animTime * 8)) * 3;
  const flash = e.hitFlash > 0;

  // Shadow
  const distG = Math.max(0, groundY - e.y);
  const shScale = Math.max(0.25, 1 - distG / 400);
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${0.4 * shScale})`;
  ctx.beginPath();
  ctx.ellipse(e.x, groundY + 2, e.width * 0.48 * shScale, 6 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(e.x, e.y - bob);

  // Target-lock reticle (NRO style!)
  if (isTarget) {
    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(0, -e.height * 0.45, e.width * 0.65, e.height * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Floating pointer arrow above target
    const arrowY = -e.height - 28 + Math.sin(time * 9) * 4;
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
    const grad = ctx.createRadialGradient(0, -e.height * 0.5, 10, 0, -e.height * 0.5, e.width * 0.95);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.35)');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -e.height * 0.5, e.width * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.scale(e.facing, 1);

  const mainCol = flash ? '#ffffff' : e.color;
  const accCol = flash ? '#ffffff' : e.accentColor;

  if (e.visual === 'fox' || e.visual === 'boss_fox') {
    const isBoss = e.visual === 'boss_fox';
    const scale = isBoss ? 1.85 : 1;
    ctx.scale(scale, scale);

    // Fluffy swaying tails (3 for normal, 7 fan tails for Nine-Tail Boss)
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

    // Body
    ctx.fillStyle = mainCol;
    ctx.beginPath();
    ctx.ellipse(0, -18, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head + Fox ears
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
    // Glowing eyes
    ctx.fillStyle = isBoss ? '#fde047' : '#dc2626';
    ctx.fillRect(7, -35, 4, 3);
  } else if (e.visual === 'bat') {
    const flap = Math.sin(time * 16 + e.uid) * 14;
    ctx.fillStyle = mainCol;
    // Wings
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(-22, -32 + flap, -30, -14 + flap);
    ctx.lineTo(-10, -10);
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(22, -32 + flap, 30, -14 + flap);
    ctx.lineTo(10, -10);
    ctx.fill();
    // Core
    ctx.beginPath();
    ctx.arc(0, -18, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(3, -21, 3.5, 3.5);
  } else if (e.visual === 'wolf') {
    ctx.fillStyle = mainCol;
    ctx.beginPath();
    ctx.ellipse(0, -18, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.fillRect(-14, -10, 5, 10);
    ctx.fillRect(10, -10, 5, 10);
    // Head & Mane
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
  } else if (e.visual === 'boss_dragon') {
    // Huge Winged Demon Dragon Sovereign
    const wingFlap = Math.sin(time * 7) * 16;
    ctx.fillStyle = '#450a0a';
    // Demon wings
    ctx.beginPath();
    ctx.moveTo(-6, -54);
    ctx.lineTo(-68, -90 + wingFlap);
    ctx.lineTo(-54, -34 + wingFlap * 0.5);
    ctx.lineTo(-10, -40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Armored Torso
    ctx.fillStyle = mainCol;
    ctx.beginPath();
    ctx.moveTo(-24, -66);
    ctx.lineTo(24, -66);
    ctx.lineTo(30, -8);
    ctx.lineTo(-30, -8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accCol;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Head & Blazing Dragon Horns
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(2, -78, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -90);
    ctx.quadraticCurveTo(-22, -112, -12, -118);
    ctx.moveTo(8, -90);
    ctx.quadraticCurveTo(22, -112, 16, -118);
    ctx.stroke();

    // Blazing eyes
    ctx.fillStyle = '#fde047';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 10;
    ctx.fillRect(6, -82, 7, 4.5);

    // Giant Demon Halberd
    ctx.fillStyle = '#f97316';
    ctx.fillRect(24, -95, 5, 86);
    ctx.beginPath();
    ctx.moveTo(29, -96);
    ctx.lineTo(48, -76);
    ctx.lineTo(29, -64);
    ctx.closePath();
    ctx.fill();
  } else {
    // Humanoid Enemies: Bandit / Skeleton / Dragon Guard / Demon General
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

    // Head
    ctx.fillStyle = e.visual === 'skeleton' ? '#f8fafc' : '#cbd5e1';
    ctx.beginPath();
    ctx.arc(0, -h + 10, 10, 0, Math.PI * 2);
    ctx.fill();

    // Helmet / Bandana / Horns
    ctx.fillStyle = accCol;
    ctx.fillRect(-10, -h + 3, 20, 5);
    if (e.visual === 'dragon_guard' || e.visual === 'demon_general') {
      ctx.beginPath();
      ctx.moveTo(-7, -h + 2);
      ctx.lineTo(-13, -h - 10);
      ctx.lineTo(-3, -h + 2);
      ctx.moveTo(7, -h + 2);
      ctx.lineTo(13, -h - 10);
      ctx.lineTo(3, -h + 2);
      ctx.fill();
    }

    // Glowing Eye
    ctx.fillStyle = e.visual === 'skeleton' ? '#a855f7' : '#ef4444';
    ctx.fillRect(3, -h + 9, 4, 3);

    // Weapon
    ctx.fillStyle = accCol;
    ctx.fillRect(12, -h + 22, 18, 4);
  }

  ctx.restore();

  // Enemy HP Bar & Name
  const barW = e.isBoss ? 86 : 46;
  const barH = e.isBoss ? 7 : 5;
  const bx = -barW / 2;
  const by = -e.height - 14;
  const ratio = Math.max(0, e.hp / e.maxHp);

  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
  ctx.fillStyle = e.isBoss ? '#f97316' : '#ef4444';
  ctx.fillRect(bx, by, barW * ratio, barH);

  ctx.font = e.isBoss ? '800 12px system-ui, sans-serif' : '600 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeText(e.name, 0, by - 5);
  ctx.fillStyle = e.isBoss ? '#fde047' : '#f1f5f9';
  ctx.fillText(e.name, 0, by - 5);

  ctx.restore();
}
