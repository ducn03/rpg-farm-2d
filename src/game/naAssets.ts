import type { CultivationPath, EnemyEntity } from '../types';

export interface FxSheetSpec {
  src: string;
  fw: number;
  fh: number;
  frames: number;
  scale: number;
}

export const FX_SHEETS: Record<string, FxSheetSpec> = {
  slash: { src: '/na/fx/slash.png', fw: 32, fh: 32, frames: 4, scale: 3.0 },
  circular_slash: { src: '/na/fx/circular_slash.png', fw: 32, fh: 32, frames: 4, scale: 3.6 },
  claw: { src: '/na/fx/claw.png', fw: 32, fh: 32, frames: 4, scale: 3.2 },
  thunder: { src: '/na/fx/thunder.png', fw: 20, fh: 28, frames: 8, scale: 4.0 },
  ice: { src: '/na/fx/ice.png', fw: 32, fh: 32, frames: 10, scale: 3.4 },
  flam: { src: '/na/fx/flam.png', fw: 25, fh: 30, frames: 8, scale: 3.2 },
  explosion: { src: '/na/fx/explosion.png', fw: 40, fh: 40, frames: 9, scale: 3.2 },
  rock_spike: { src: '/na/fx/rock_spike.png', fw: 60, fh: 48, frames: 9, scale: 2.4 },
  water_pillar: { src: '/na/fx/water_pillar.png', fw: 30, fh: 41, frames: 9, scale: 3.2 },
  circle_spark: { src: '/na/fx/circle_spark.png', fw: 32, fh: 32, frames: 6, scale: 3.2 },
  circle_orange: { src: '/na/fx/circle_orange.png', fw: 32, fh: 32, frames: 4, scale: 3.2 },
  aura: { src: '/na/fx/aura.png', fw: 25, fh: 24, frames: 5, scale: 3.0 },
  boost: { src: '/na/fx/boost.png', fw: 53, fh: 35, frames: 8, scale: 2.4 },
  shield: { src: '/na/fx/shield.png', fw: 24, fh: 26, frames: 6, scale: 3.0 },
};

export const PROJ_SHEETS: Record<string, FxSheetSpec> = {
  fireball: { src: '/na/fx/proj_fireball.png', fw: 16, fh: 16, frames: 4, scale: 2.6 },
  ice: { src: '/na/fx/proj_ice.png', fw: 16, fh: 10, frames: 9, scale: 2.6 },
  energy: { src: '/na/fx/proj_energy.png', fw: 16, fh: 16, frames: 4, scale: 2.5 },
  shuriken: { src: '/na/fx/proj_shuriken.png', fw: 16, fh: 16, frames: 2, scale: 2.6 },
};

export const BOSS_SHEETS: Record<string, FxSheetSpec> = {
  boss_fox: { src: '/na/boss/boss_fox.png', fw: 60, fh: 60, frames: 6, scale: 2.0 },
  boss_volcano: { src: '/na/boss/boss_volcano.png', fw: 50, fh: 50, frames: 5, scale: 2.2 },
  boss_dragon: { src: '/na/boss/boss_ice.png', fw: 50, fh: 50, frames: 5, scale: 2.4 },
  boss_tengu: { src: '/na/boss/boss_tengu.png', fw: 82, fh: 82, frames: 6, scale: 1.8 },
};

export const MONSTER_SRCS: Record<EnemyEntity['visual'], string> = {
  fox: '/na/monsters/fox.png',
  bandit: '/na/monsters/bamboo.png',
  wolf: '/na/monsters/wolf.png',
  bat: '/na/monsters/bat.png',
  skeleton: '/na/monsters/skeleton.png',
  lava_golem: '/na/monsters/lava.png',
  fire_demon: '/na/monsters/flam.png',
  ice_wraith: '/na/monsters/ice_wraith.png',
  thunder_guard: '/na/monsters/dragon_guard.png',
  boss_fox: '/na/boss/boss_fox.png',
  boss_volcano: '/na/boss/boss_volcano.png',
  boss_dragon: '/na/boss/boss_ice.png',
};

export const CHAR_SRCS: Record<CultivationPath | 'elder', string> = {
  tien: '/lpc/tien.png',
  ma: '/lpc/ma.png',
  yeu: '/lpc/yeu.png',
  elder: '/lpc/elder.png',
};

export const LPC_ENEMY_SRCS: Partial<Record<EnemyEntity['visual'], string>> = {
  bandit: '/lpc/bandit.png',
  skeleton: '/lpc/skeleton.png',
  boss_fox: '/lpc/boss_fox.png',
};

export const TILE_SRCS = {
  nature: '/na/tiles/TilesetNature.png',
  floor: '/na/tiles/TilesetFloor.png',
  detail: '/na/tiles/TilesetFloorDetail.png',
  house: '/na/tiles/TilesetHouse.png',
};

const cache = new Map<string, HTMLImageElement>();

export function getImg(src: string): HTMLImageElement | null {
  let img = cache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    cache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function getItemIconSrc(itemId: string): string {
  return `/na/items/${itemId}.png`;
}

export function preloadNaAssets(): void {
  Object.values(TILE_SRCS).forEach(getImg);
  Object.values(CHAR_SRCS).forEach(getImg);
  Object.values(LPC_ENEMY_SRCS).forEach((s) => {
    if (s) getImg(s);
  });
  Object.values(MONSTER_SRCS).forEach(getImg);
  Object.values(FX_SHEETS).forEach((s) => getImg(s.src));
  Object.values(PROJ_SHEETS).forEach((s) => getImg(s.src));
  Object.values(BOSS_SHEETS).forEach((s) => getImg(s.src));
  getImg('/na/items/wpn_qingfeng.png');
  getImg('/na/items/wpn_blood_blade.png');
  getImg('/na/items/wpn_purple_thunder.png');
  getImg('/na/items/wpn_quykhu.png');
  getImg('/na/items/elx_1.png');
}

// LPC 64x64 walk sheets store directions in rows: 0=up, 1=left, 2=down, 3=right.
// Our FacingDir is: 0=down, 1=up, 2=left, 3=right.
const LPC_DIR_TO_ROW: Record<0 | 1 | 2 | 3, number> = {
  0: 2,
  1: 0,
  2: 1,
  3: 3,
};

/**
 * Draws a tall slender 64x64 LPC Hi-Bit pixel character frame (9 walk columns x 4 direction rows).
 * Anchor (x, y) is the character's ground foot contact point.
 */
export function drawLpcActor(
  ctx: CanvasRenderingContext2D,
  src: string,
  dir: 0 | 1 | 2 | 3,
  frame: number,
  x: number,
  y: number,
  scale = 1.48
): boolean {
  const img = getImg(src);
  if (!img) return false;
  const col = ((Math.floor(frame) % 9) + 9) % 9;
  const row = LPC_DIR_TO_ROW[dir];
  const dw = Math.round(64 * scale);
  const dh = Math.round(64 * scale);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    img,
    col * 64,
    row * 64,
    64,
    64,
    Math.round(x - dw / 2),
    Math.round(y - 60 * scale),
    dw,
    dh
  );
  ctx.restore();
  return true;
}

/**
 * Draws a 4-direction Ninja Adventure character/monster frame (16x16 grid: col 0=down, 1=up, 2=left, 3=right).
 */
export function drawNaActor(
  ctx: CanvasRenderingContext2D,
  src: string,
  dir: 0 | 1 | 2 | 3,
  row: number,
  x: number,
  y: number,
  scale = 3.2
): boolean {
  const img = getImg(src);
  if (!img) return false;
  const dw = Math.round(16 * scale);
  const dh = Math.round(16 * scale);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, dir * 16, row * 16, 16, 16, Math.round(x - dw / 2), Math.round(y - dh), dw, dh);
  ctx.restore();
  return true;
}

export function drawNaFxFrame(
  ctx: CanvasRenderingContext2D,
  spec: FxSheetSpec,
  progress: number, // 0..1
  x: number,
  y: number,
  scaleMult = 1,
  rotation = 0
): void {
  const img = getImg(spec.src);
  if (!img) return;
  const frame = Math.max(0, Math.min(spec.frames - 1, Math.floor(progress * spec.frames)));
  const dw = Math.round(spec.fw * spec.scale * scaleMult);
  const dh = Math.round(spec.fh * spec.scale * scaleMult);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  if (rotation !== 0) ctx.rotate(rotation);
  ctx.drawImage(img, frame * spec.fw, 0, spec.fw, spec.fh, -Math.round(dw / 2), -Math.round(dh / 2), dw, dh);
  ctx.restore();
}

const BAGUA_RUNES = ['乾', '坤', '震', '巽', '坎', '離', '艮', '兌'];

/**
 * Draws a grand oblique 2.5D Xianxia Formation Array on the ground
 * (concentric glowing rings, interlaced sacred geometry, rotating ancient runes!)
 * inspired directly by the user's reference Xianxia snow formation screenshot!
 */
export function drawXianxiaFormation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  time: number,
  alpha = 0.72
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(1, 0.58); // 2.5D ground perspective ellipse!
  ctx.globalAlpha = alpha;

  // Subtle translucent inner tint so only the crisp Bagua runes & lines shine
  ctx.save();
  ctx.globalAlpha = alpha * 0.14;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;

  // Outer double concentric rings
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
  ctx.stroke();

  // Inner circle
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating Bagua / Hexagram sacred lines
  ctx.save();
  ctx.rotate(time * 0.55);
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = (i / 4) * Math.PI * 2 + (pass * Math.PI) / 4;
      const px = Math.cos(a) * radius * 0.86;
      const py = Math.sin(a) * radius * 0.86;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Crossed ley lines
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 0.88, Math.sin(a) * radius * 0.88);
    ctx.lineTo(-Math.cos(a) * radius * 0.88, -Math.sin(a) * radius * 0.88);
    ctx.stroke();
  }

  // 8 Small Rune Medallions with ancient Han-Viet Xianxia Seal Characters!
  ctx.font = `700 ${Math.max(13, Math.round(radius * 0.14))}px "Cambria", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rx = Math.cos(a) * radius * 0.68;
    const ry = Math.sin(a) * radius * 0.68;
    ctx.beginPath();
    ctx.arc(rx, ry, radius * 0.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillText(BAGUA_RUNES[i], rx, ry);
  }
  ctx.restore();

  ctx.restore();
}
