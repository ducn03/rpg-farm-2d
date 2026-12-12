import { ITEM_MAP } from '../data/items';
import { CULTIVATION_PATHS } from '../data/paths';
import type { CultivationPath, EnemyEntity, EquipmentSlot, ShopItem } from '../types';

const OUTLINE = '#160f0b';
const SKIN = '#f5cfa8';
const SKIN_SHADE = '#d9a477';
const BLUSH = '#e58b80';

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  s: number
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x * s), Math.round(y * s), Math.round(w * s), Math.round(h * s));
}

export interface ChibiDrawOpts {
  path: CultivationPath;
  equipment?: Partial<Record<EquipmentSlot, string | null>>;
  pose: 'idle' | 'walk' | 'jump' | 'fly' | 'attack' | 'meditate';
  time: number;
  facing?: 1 | -1;
  ascended?: boolean;
  scale?: number; // pixel size (3 = 48x84 in world, 5 = 80x140 in inventory)
}

/**
 * Renders a crisp Tu Tiên Ký style 16x28 pixel-art chibi cultivator.
 * Origin (0, 0) is bottom-center (feet).
 */
export function drawPixelChibiHero(ctx: CanvasRenderingContext2D, opts: ChibiDrawOpts): void {
  const s = opts.scale ?? 3;
  const pathDef = CULTIVATION_PATHS[opts.path];
  const eq = opts.equipment ?? {};
  const wpn = eq.weapon ? ITEM_MAP.get(eq.weapon) : null;
  const arm = eq.armor ? ITEM_MAP.get(eq.armor) : null;
  const rel = eq.relic ? ITEM_MAP.get(eq.relic) : null;
  const mnt = eq.mount ? ITEM_MAP.get(eq.mount) : null;
  const bot = eq.boots ? ITEM_MAP.get(eq.boots) : null;

  const robeMain = arm?.visual.primary ?? pathDef.robeBase;
  const robeTrim = arm?.visual.secondary ?? pathDef.robeTrim;
  const swordMain = wpn?.visual.primary ?? pathDef.primaryColor;
  const swordEdge = wpn?.visual.secondary ?? '#ffffff';
  const bootCol = bot?.visual.primary ?? '#2a1f1b';
  const hairCol = opts.ascended ? '#f59e0b' : pathDef.hairColor;
  const hairHi = opts.ascended ? '#fef08a' : pathDef.hairHighlight;
  const eyeCol = opts.ascended ? '#fde047' : pathDef.eyeColor;

  const bob =
    opts.pose === 'idle'
      ? Math.floor(Math.sin(opts.time * 4.5) * 0.5 + 0.5)
      : opts.pose === 'fly' || opts.pose === 'meditate'
        ? Math.round(Math.sin(opts.time * 5) * 1.2)
        : 0;
  const walkFrame = opts.pose === 'walk' ? Math.floor(opts.time * 10) % 4 : 0;
  const stepL = walkFrame === 1 ? -1 : walkFrame === 3 ? 1 : 0;
  const stepR = -stepL;

  ctx.save();
  ctx.scale(opts.facing ?? 1, 1);
  // Shift so pixel grid x in [-8..7], y in [-28..0]
  const oy = -28 + bob;

  // === 1. FLYING MOUNT UNDER FEET (when flying) ===
  if (opts.pose === 'fly') {
    const mCol = mnt?.visual.primary ?? swordMain;
    const mHi = mnt?.visual.secondary ?? '#ffffff';
    const shape = mnt?.visual.shape ?? 'mount_sword';
    if (shape === 'mount_cloud') {
      px(ctx, -11, -2, 22, 4, OUTLINE, s);
      px(ctx, -10, -1, 20, 2, mCol, s);
      px(ctx, -7, -3, 14, 2, mHi, s);
    } else if (shape === 'mount_lotus') {
      px(ctx, -10, -2, 20, 4, OUTLINE, s);
      px(ctx, -9, -1, 18, 2, mCol, s);
      px(ctx, -6, -3, 12, 2, mHi, s);
    } else {
      // Pixel Flying Spirit Sword
      px(ctx, -12, -2, 24, 3, OUTLINE, s);
      px(ctx, -11, -1, 21, 1, mCol, s);
      px(ctx, -6, -1, 16, 1, mHi, s);
      px(ctx, -9, -3, 2, 5, '#d97706', s);
    }
  }

  // === 2. YÊU ĐẠO SWAYING FOX TAIL ===
  if (opts.path === 'yeu') {
    const tailWag = Math.round(Math.sin(opts.time * 7));
    px(ctx, -11, oy + 19 + tailWag, 5, 4, OUTLINE, s);
    px(ctx, -10, oy + 20 + tailWag, 4, 2, '#f59e0b', s);
    px(ctx, -11, oy + 20 + tailWag, 2, 2, '#fef08a', s);
  }

  // === 3. LEGS / BOOTS (or lotus seat when meditating) ===
  if (opts.pose === 'meditate') {
    px(ctx, -6, oy + 24, 12, 4, OUTLINE, s);
    px(ctx, -5, oy + 25, 10, 2, robeMain, s);
    px(ctx, -4, oy + 26, 8, 1, bootCol, s);
  } else {
    // Left foot
    px(ctx, -5, oy + 24 + stepL, 4, 4, OUTLINE, s);
    px(ctx, -4, oy + 25 + stepL, 2, 2, bootCol, s);
    px(ctx, -4, oy + 27 + stepL, 3, 1, '#e5e7eb', s);
    // Right foot
    px(ctx, 1, oy + 24 + stepR, 4, 4, OUTLINE, s);
    px(ctx, 2, oy + 25 + stepR, 2, 2, bootCol, s);
    px(ctx, 1, oy + 27 + stepR, 3, 1, '#e5e7eb', s);
  }

  // === 4. LAYERED DAOIST ROBE (matches Tu Tiên Ký pixel chibi) ===
  px(ctx, -6, oy + 14, 12, 11, OUTLINE, s);
  px(ctx, -5, oy + 15, 10, 9, robeMain, s);
  // Inner robe highlight & collar V
  px(ctx, -2, oy + 15, 4, 3, '#f8fafc', s);
  px(ctx, -3, oy + 15, 1, 4, robeTrim, s);
  px(ctx, 2, oy + 15, 1, 4, robeTrim, s);
  // Waist sash & jade pendant
  px(ctx, -5, oy + 19, 10, 2, robeTrim, s);
  px(ctx, 1, oy + 20, 2, 2, '#56d6b0', s);
  // Bottom robe trim
  px(ctx, -5, oy + 23, 10, 1, robeTrim, s);
  // Side sleeves
  px(ctx, -7, oy + 15, 2, 6, OUTLINE, s);
  px(ctx, -6, oy + 16, 1, 4, robeMain, s);
  px(ctx, 5, oy + 15, 2, 6, OUTLINE, s);
  px(ctx, 5, oy + 16, 1, 4, robeMain, s);

  // === 5. CHIBI HEAD & EXPRESSIVE FACE ===
  // Head outline
  px(ctx, -6, oy + 4, 12, 11, OUTLINE, s);
  // Skin fill
  px(ctx, -5, oy + 6, 10, 8, SKIN, s);
  px(ctx, -5, oy + 13, 10, 1, SKIN_SHADE, s);
  // Rosy cheeks
  px(ctx, -4, oy + 11, 1, 1, BLUSH, s);
  px(ctx, 3, oy + 11, 1, 1, BLUSH, s);
  // Crisp anime pixel eyes
  px(ctx, -3, oy + 9, 2, 2, eyeCol, s);
  px(ctx, 2, oy + 9, 2, 2, eyeCol, s);
  px(ctx, -3, oy + 9, 1, 1, '#ffffff', s);
  px(ctx, 2, oy + 9, 1, 1, '#ffffff', s);

  // === 6. PATH-SPECIFIC PIXEL HAIRSTYLE & CROWN ===
  // Main hair cap & bangs
  px(ctx, -6, oy + 3, 12, 4, OUTLINE, s);
  px(ctx, -5, oy + 4, 10, 3, hairCol, s);
  px(ctx, -4, oy + 4, 8, 1, hairHi, s);
  // Side locks framing face
  px(ctx, -6, oy + 6, 2, 6, OUTLINE, s);
  px(ctx, -5, oy + 6, 1, 5, hairCol, s);
  px(ctx, 4, oy + 6, 2, 6, OUTLINE, s);
  px(ctx, 4, oy + 6, 1, 5, hairCol, s);
  // Bangs tufts
  px(ctx, -3, oy + 7, 2, 1, hairCol, s);
  px(ctx, 1, oy + 7, 2, 1, hairCol, s);

  if (opts.path === 'tien') {
    // Classic Tu Tiên Ký topknot bun + crimson/gold hairpin!
    px(ctx, -3, oy + 0, 6, 4, OUTLINE, s);
    px(ctx, -2, oy + 1, 4, 2, hairCol, s);
    px(ctx, -2, oy + 2, 4, 1, '#e84855', s); // red ribbon band
    px(ctx, -4, oy + 1, 1, 1, '#fde047', s); // gold hairpin tips
    px(ctx, 3, oy + 1, 1, 1, '#fde047', s);
  } else if (opts.path === 'ma') {
    // Twin crimson demon horns + silver crown
    px(ctx, -5, oy + 0, 2, 4, OUTLINE, s);
    px(ctx, -4, oy + 1, 1, 2, '#f43f5e', s);
    px(ctx, 3, oy + 0, 2, 4, OUTLINE, s);
    px(ctx, 3, oy + 1, 1, 2, '#f43f5e', s);
    px(ctx, -1, oy + 2, 2, 2, '#c084fc', s);
  } else {
    // Yêu Đạo pointed fox/beast ears
    px(ctx, -6, oy + 0, 3, 4, OUTLINE, s);
    px(ctx, -5, oy + 1, 2, 2, '#f59e0b', s);
    px(ctx, -5, oy + 2, 1, 1, '#fef08a', s);
    px(ctx, 3, oy + 0, 3, 4, OUTLINE, s);
    px(ctx, 3, oy + 1, 2, 2, '#f59e0b', s);
    px(ctx, 4, oy + 2, 1, 1, '#fef08a', s);
  }

  // === 7. HELD SPIRIT SWORD (changes with equipped weapon & attack pose!) ===
  if (opts.pose === 'attack') {
    // Extended forward pixel sword slash thrust
    px(ctx, 4, oy + 16, 13, 3, OUTLINE, s);
    px(ctx, 5, oy + 17, 11, 1, swordMain, s);
    px(ctx, 7, oy + 17, 8, 1, swordEdge, s);
    px(ctx, 4, oy + 15, 2, 5, '#d97706', s);
  } else if (opts.pose !== 'meditate') {
    // Classic diagonal sword held across torso (exact Tu Tiên Ký look!)
    for (let i = 0; i < 9; i++) {
      px(ctx, -4 + i, oy + 22 - i, 3, 2, OUTLINE, s);
    }
    for (let i = 0; i < 8; i++) {
      px(ctx, -3 + i, oy + 22 - i, 1, 1, i > 5 ? swordEdge : swordMain, s);
    }
    // Golden hilt
    px(ctx, 4, oy + 13, 3, 2, '#f59e0b', s);
  }

  // === 8. FLOATING RELIC (PHÁP BẢO) BESIDE SHOULDER ===
  if (rel) {
    const ry = oy + 8 + Math.round(Math.sin(opts.time * 5.5));
    const rx = -10;
    px(ctx, rx - 1, ry - 1, 5, 5, OUTLINE, s);
    px(ctx, rx, ry, 3, 3, rel.visual.primary, s);
    px(ctx, rx + 1, ry, 1, 1, rel.visual.secondary, s);
  }

  ctx.restore();
}

/**
 * Draws a crisp 16x16 pixel-art item icon on a canvas (NO emoji!).
 */
export function drawPixelItemIcon(canvas: HTMLCanvasElement, item: ShopItem): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const s = Math.floor(Math.min(canvas.width, canvas.height) / 16);
  const ox = Math.floor((canvas.width - 16 * s) / 2);
  const oy = Math.floor((canvas.height - 16 * s) / 2);
  ctx.save();
  ctx.translate(ox, oy);

  const p = item.visual.primary;
  const sec = item.visual.secondary;
  const shape = item.visual.shape ?? 'sword';

  if (shape === 'sword' || shape === 'blade' || shape === 'mount_sword') {
    for (let i = 0; i < 9; i++) {
      px(ctx, 3 + i, 11 - i, 3, 3, OUTLINE, s);
    }
    for (let i = 0; i < 8; i++) {
      px(ctx, 4 + i, 11 - i, 2, 1, p, s);
      px(ctx, 5 + i, 10 - i, 1, 1, sec, s);
    }
    // Guard & handle
    px(ctx, 2, 9, 5, 2, '#d97706', s);
    px(ctx, 2, 12, 3, 2, '#78350f', s);
  } else if (shape === 'robe') {
    px(ctx, 3, 2, 10, 12, OUTLINE, s);
    px(ctx, 1, 4, 3, 6, OUTLINE, s);
    px(ctx, 12, 4, 3, 6, OUTLINE, s);
    px(ctx, 4, 3, 8, 10, p, s);
    px(ctx, 2, 5, 2, 4, p, s);
    px(ctx, 12, 5, 2, 4, p, s);
    px(ctx, 6, 3, 4, 3, '#f8fafc', s);
    px(ctx, 4, 8, 8, 2, sec, s);
    px(ctx, 4, 12, 8, 1, sec, s);
  } else if (shape === 'pendant') {
    px(ctx, 7, 1, 2, 3, '#d97706', s);
    px(ctx, 4, 4, 8, 9, OUTLINE, s);
    px(ctx, 5, 5, 6, 7, p, s);
    px(ctx, 7, 7, 2, 3, sec, s);
    px(ctx, 6, 13, 4, 2, '#e11d48', s);
  } else if (shape === 'gourd') {
    px(ctx, 5, 2, 6, 5, OUTLINE, s);
    px(ctx, 4, 6, 8, 8, OUTLINE, s);
    px(ctx, 6, 3, 4, 3, p, s);
    px(ctx, 5, 7, 6, 6, p, s);
    px(ctx, 5, 6, 6, 1, sec, s);
    px(ctx, 6, 8, 2, 2, sec, s);
  } else if (shape === 'bagua' || shape === 'orb') {
    px(ctx, 3, 3, 10, 10, OUTLINE, s);
    px(ctx, 4, 4, 8, 8, p, s);
    px(ctx, 5, 5, 6, 3, sec, s);
    px(ctx, 6, 6, 1, 1, OUTLINE, s);
    px(ctx, 9, 9, 1, 1, sec, s);
  } else if (shape === 'lotus' || shape === 'mount_lotus') {
    px(ctx, 2, 7, 12, 6, OUTLINE, s);
    px(ctx, 5, 4, 6, 6, OUTLINE, s);
    px(ctx, 3, 8, 10, 4, p, s);
    px(ctx, 6, 5, 4, 5, sec, s);
    px(ctx, 7, 7, 2, 2, '#fde047', s);
  } else if (shape === 'mount_cloud') {
    px(ctx, 2, 7, 12, 6, OUTLINE, s);
    px(ctx, 5, 5, 7, 4, OUTLINE, s);
    px(ctx, 3, 8, 10, 4, p, s);
    px(ctx, 5, 6, 6, 3, sec, s);
  } else if (shape === 'boots') {
    px(ctx, 3, 3, 5, 10, OUTLINE, s);
    px(ctx, 3, 9, 10, 5, OUTLINE, s);
    px(ctx, 4, 4, 3, 8, p, s);
    px(ctx, 4, 10, 8, 3, p, s);
    px(ctx, 4, 4, 3, 2, sec, s);
    px(ctx, 4, 12, 8, 1, '#f8fafc', s);
  } else {
    // Elixir / Pill bottle
    px(ctx, 6, 2, 4, 3, '#d97706', s);
    px(ctx, 4, 5, 8, 9, OUTLINE, s);
    px(ctx, 5, 6, 6, 7, p, s);
    px(ctx, 6, 7, 2, 3, sec, s);
  }

  ctx.restore();
}

/**
 * Draws a crisp 16x16 pixel-art skill icon (NO emoji!).
 */
export function drawPixelSkillIcon(canvas: HTMLCanvasElement, iconId: string, color: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const s = Math.floor(Math.min(canvas.width, canvas.height) / 16);
  const ox = Math.floor((canvas.width - 16 * s) / 2);
  const oy = Math.floor((canvas.height - 16 * s) / 2);
  ctx.save();
  ctx.translate(ox, oy);

  if (iconId.includes('slash')) {
    // Crescent pixel slash
    px(ctx, 3, 3, 5, 2, '#ffffff', s);
    px(ctx, 7, 4, 4, 3, color, s);
    px(ctx, 9, 6, 4, 5, color, s);
    px(ctx, 7, 10, 4, 3, color, s);
    px(ctx, 4, 11, 4, 2, '#ffffff', s);
  } else if (iconId === 'fan_swords') {
    // 3 flying swords fan
    px(ctx, 2, 3, 10, 2, '#ffffff', s);
    px(ctx, 3, 7, 11, 2, color, s);
    px(ctx, 2, 11, 10, 2, '#ffffff', s);
    px(ctx, 11, 6, 3, 4, '#ffffff', s);
  } else if (iconId === 'bagua' || iconId === 'dark_meditate' || iconId === 'beast_core') {
    px(ctx, 3, 3, 10, 10, OUTLINE, s);
    px(ctx, 4, 4, 8, 8, color, s);
    px(ctx, 5, 5, 6, 6, '#140e0b', s);
    px(ctx, 6, 6, 4, 4, '#fef08a', s);
  } else if (iconId === 'sword_rain') {
    for (const [rx, ry] of [
      [3, 2],
      [7, 4],
      [11, 2],
      [5, 8],
      [10, 8],
    ]) {
      px(ctx, rx, ry, 2, 5, color, s);
      px(ctx, rx, ry + 3, 2, 2, '#ffffff', s);
    }
  } else if (iconId === 'ice_nova') {
    px(ctx, 7, 2, 2, 12, '#e0f2fe', s);
    px(ctx, 2, 7, 12, 2, color, s);
    px(ctx, 4, 4, 8, 8, color, s);
    px(ctx, 6, 6, 4, 4, '#ffffff', s);
  } else if (iconId === 'demon_claw') {
    for (let i = 0; i < 3; i++) {
      const y = 3 + i * 4;
      px(ctx, 2, y, 9, 2, color, s);
      px(ctx, 9, y + 1, 5, 2, '#ffffff', s);
    }
  } else if (iconId === 'blood_thunder') {
    px(ctx, 8, 1, 4, 4, '#ffffff', s);
    px(ctx, 5, 4, 6, 3, color, s);
    px(ctx, 7, 7, 5, 3, '#ffffff', s);
    px(ctx, 4, 10, 6, 5, color, s);
  } else if (iconId === 'shadow_blink') {
    px(ctx, 2, 5, 4, 7, '#6b21a8', s);
    px(ctx, 6, 4, 4, 8, color, s);
    px(ctx, 10, 3, 4, 10, '#ffffff', s);
  } else if (iconId === 'fire_orb') {
    px(ctx, 3, 3, 10, 10, '#dc2626', s);
    px(ctx, 4, 4, 8, 8, color, s);
    px(ctx, 6, 6, 4, 4, '#fef08a', s);
  } else if (iconId === 'lava_spikes') {
    px(ctx, 2, 9, 3, 5, color, s);
    px(ctx, 6, 4, 4, 10, '#f97316', s);
    px(ctx, 7, 2, 2, 4, '#fef08a', s);
    px(ctx, 11, 7, 3, 7, color, s);
  } else if (iconId === 'tornado') {
    px(ctx, 2, 3, 12, 2, '#fef08a', s);
    px(ctx, 3, 6, 10, 2, color, s);
    px(ctx, 5, 9, 6, 2, '#fef08a', s);
    px(ctx, 6, 12, 4, 2, color, s);
  } else {
    // Ascension aura crown
    px(ctx, 3, 4, 2, 9, color, s);
    px(ctx, 7, 2, 2, 11, '#fef08a', s);
    px(ctx, 11, 4, 2, 9, color, s);
    px(ctx, 4, 10, 8, 3, '#ffffff', s);
  }

  ctx.restore();
}

/**
 * Draws crisp pixel-art monsters & bosses matching the Tu Tiên Ký pixel chibi scale.
 */
export function drawPixelMonster(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  time: number,
  groundY: number,
  isTarget: boolean
): void {
  const s = e.isBoss ? 4 : 3;
  const bob = e.flying ? Math.round(Math.sin(time * 6 + e.uid) * 4) : Math.floor(Math.abs(Math.sin(e.animTime * 7)) * 2);
  const flash = e.hitFlash > 0;
  const frozen = e.freezeTimer > 0;

  // Pixel ground shadow
  const distG = Math.max(0, groundY - e.y);
  const shW = Math.max(12, Math.round(e.width * 0.65 * Math.max(0.3, 1 - distG / 420)));
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(Math.round(e.x - shW / 2), Math.round(groundY - 2), shW, 6);

  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y - bob));

  // Crisp pixel target-lock marker
  if (isTarget) {
    const arrowY = -e.height - 26 + Math.round(Math.sin(time * 9) * 3);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-7, arrowY, 14, 3);
    ctx.fillRect(-4, arrowY + 3, 8, 3);
    ctx.fillRect(-2, arrowY + 6, 4, 3);
  }

  ctx.save();
  ctx.scale(e.facing, 1);

  const main = flash ? '#ffffff' : frozen ? '#7dd3fc' : e.color;
  const acc = flash ? '#ffffff' : frozen ? '#e0f2fe' : e.accentColor;

  if (e.visual === 'fox' || e.visual === 'boss_fox') {
    const oy = -18;
    // Pixel tails
    const wag = Math.round(Math.sin(time * 7));
    px(ctx, -11, oy + 6 + wag, 6, 5, OUTLINE, s);
    px(ctx, -10, oy + 7 + wag, 4, 3, main, s);
    px(ctx, -11, oy + 7 + wag, 2, 2, acc, s);
    if (e.visual === 'boss_fox') {
      px(ctx, -13, oy + 1 - wag, 7, 5, OUTLINE, s);
      px(ctx, -12, oy + 2 - wag, 5, 3, '#fde047', s);
      px(ctx, -12, oy + 11 + wag, 6, 4, OUTLINE, s);
      px(ctx, -11, oy + 12 + wag, 4, 2, '#fb923c', s);
    }
    // Body & legs
    px(ctx, -5, oy + 9, 10, 7, OUTLINE, s);
    px(ctx, -4, oy + 10, 8, 5, main, s);
    px(ctx, -3, oy + 15, 2, 3, OUTLINE, s);
    px(ctx, 2, oy + 15, 2, 3, OUTLINE, s);
    // Head + pointed ears
    px(ctx, -4, oy + 2, 9, 8, OUTLINE, s);
    px(ctx, -3, oy + 3, 7, 6, main, s);
    px(ctx, -2, oy + 7, 5, 2, acc, s);
    px(ctx, -4, oy - 1, 3, 4, OUTLINE, s);
    px(ctx, -3, oy, 1, 2, acc, s);
    px(ctx, 2, oy - 1, 3, 4, OUTLINE, s);
    px(ctx, 3, oy, 1, 2, acc, s);
    // Eyes
    px(ctx, 2, oy + 5, 2, 2, e.isBoss ? '#fde047' : '#dc2626', s);
  } else if (e.visual === 'bat' || e.visual === 'fire_demon' || e.visual === 'ice_wraith') {
    const oy = -18;
    const flap = Math.round(Math.sin(time * 14 + e.uid) * 2);
    // Wings / floating aura
    px(ctx, -11, oy + 4 + flap, 7, 5, OUTLINE, s);
    px(ctx, -10, oy + 5 + flap, 5, 3, main, s);
    px(ctx, 4, oy + 4 + flap, 7, 5, OUTLINE, s);
    px(ctx, 5, oy + 5 + flap, 5, 3, main, s);
    // Core body
    px(ctx, -4, oy + 3, 8, 10, OUTLINE, s);
    px(ctx, -3, oy + 4, 6, 8, main, s);
    px(ctx, -2, oy + 6, 4, 3, acc, s);
    px(ctx, 1, oy + 6, 2, 2, '#fde047', s);
  } else if (e.visual === 'wolf') {
    const oy = -16;
    px(ctx, -8, oy + 6, 15, 7, OUTLINE, s);
    px(ctx, -7, oy + 7, 13, 5, main, s);
    px(ctx, -6, oy + 12, 3, 4, OUTLINE, s);
    px(ctx, 3, oy + 12, 3, 4, OUTLINE, s);
    // Wolf head & mane
    px(ctx, 2, oy + 2, 8, 7, OUTLINE, s);
    px(ctx, 3, oy + 3, 6, 5, main, s);
    px(ctx, 0, oy + 3, 4, 4, acc, s);
    px(ctx, 7, oy + 4, 2, 2, '#fde047', s);
  } else if (e.visual === 'lava_golem' || e.visual === 'boss_volcano') {
    const oy = -22;
    px(ctx, -8, oy + 3, 16, 15, OUTLINE, s);
    px(ctx, -7, oy + 4, 14, 13, '#3b1d14', s);
    // Glowing magma cracks
    px(ctx, -5, oy + 6, 10, 2, main, s);
    px(ctx, -2, oy + 8, 4, 7, acc, s);
    px(ctx, -6, oy + 17, 4, 5, OUTLINE, s);
    px(ctx, 2, oy + 17, 4, 5, OUTLINE, s);
    px(ctx, 2, oy + 6, 3, 2, '#fde047', s);
  } else if (e.visual === 'boss_dragon') {
    const oy = -24;
    const flap = Math.round(Math.sin(time * 7) * 3);
    // Pixel Demon Dragon Wings
    px(ctx, -16, oy + 2 + flap, 10, 10, OUTLINE, s);
    px(ctx, -15, oy + 3 + flap, 8, 7, '#4c1d95', s);
    px(ctx, -14, oy + 4 + flap, 6, 2, acc, s);
    // Armored body
    px(ctx, -6, oy + 4, 12, 16, OUTLINE, s);
    px(ctx, -5, oy + 5, 10, 14, main, s);
    px(ctx, -3, oy + 9, 6, 8, acc, s);
    // Horned crown
    px(ctx, -6, oy - 2, 3, 6, '#fde047', s);
    px(ctx, 3, oy - 2, 3, 6, '#fde047', s);
    px(ctx, 1, oy + 7, 3, 2, '#fde047', s);
  } else {
    // Humanoid pixel enemies (Bandit, Skeleton, Thunder Guard)
    const oy = -22;
    px(ctx, -5, oy + 11, 10, 9, OUTLINE, s);
    px(ctx, -4, oy + 12, 8, 7, main, s);
    px(ctx, -4, oy + 19, 3, 3, OUTLINE, s);
    px(ctx, 1, oy + 19, 3, 3, OUTLINE, s);
    px(ctx, -5, oy + 3, 10, 9, OUTLINE, s);
    px(ctx, -4, oy + 4, 8, 7, e.visual === 'skeleton' ? '#f8fafc' : '#d6b394', s);
    px(ctx, -5, oy + 2, 10, 3, acc, s);
    px(ctx, 1, oy + 7, 2, 2, '#ef4444', s);
    // Pixel weapon
    px(ctx, 5, oy + 13, 7, 2, acc, s);
  }

  ctx.restore();

  // Frozen ice crystal pixels overlay
  if (frozen) {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.fillRect(-e.width * 0.45, -e.height, e.width * 0.9, e.height);
  }

  // Pixel-bordered HP bar & Name
  const barW = e.isBoss ? 92 : 48;
  const barH = e.isBoss ? 7 : 5;
  const bx = Math.round(-barW / 2);
  const by = Math.round(-e.height - 14);
  const ratio = Math.max(0, e.hp / e.maxHp);

  ctx.fillStyle = '#140d0a';
  ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
  ctx.fillStyle = e.isBoss ? '#f59e0b' : '#dc2626';
  ctx.fillRect(bx, by, Math.round(barW * ratio), barH);

  ctx.font = e.isBoss ? '700 12px "Georgia", serif' : '700 10.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#140d0a';
  ctx.lineWidth = 3;
  ctx.strokeText(e.name, 0, by - 5);
  ctx.fillStyle = e.isBoss ? '#fde047' : '#f5ebd6';
  ctx.fillText(e.name, 0, by - 5);

  ctx.restore();
}
