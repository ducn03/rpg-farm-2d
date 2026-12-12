import type { CultivationPath } from '../types';

export type AnimState = 'idle' | 'run' | 'jump' | 'fall' | 'attack1' | 'attack2' | 'takeHit';

export interface SheetSpec {
  src: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  fps: number;
}

export interface CharacterSpritePack {
  defaultFacing: 1 | -1;
  centerX: number;
  feetY: number;
  scale: number;
  anims: Record<AnimState, SheetSpec>;
}

export const CHARACTER_PACKS: Record<CultivationPath, CharacterSpritePack> = {
  tien: {
    defaultFacing: 1,
    centerX: 96,
    feetY: 122,
    scale: 1.7,
    anims: {
      idle: { src: '/sprites/tien/Idle.png', frameWidth: 200, frameHeight: 200, frames: 8, fps: 9 },
      run: { src: '/sprites/tien/Run.png', frameWidth: 200, frameHeight: 200, frames: 8, fps: 13 },
      jump: { src: '/sprites/tien/Jump.png', frameWidth: 200, frameHeight: 200, frames: 2, fps: 8 },
      fall: { src: '/sprites/tien/Fall.png', frameWidth: 200, frameHeight: 200, frames: 2, fps: 8 },
      attack1: { src: '/sprites/tien/Attack1.png', frameWidth: 200, frameHeight: 200, frames: 6, fps: 20 },
      attack2: { src: '/sprites/tien/Attack2.png', frameWidth: 200, frameHeight: 200, frames: 6, fps: 20 },
      takeHit: { src: '/sprites/tien/TakeHit.png', frameWidth: 200, frameHeight: 200, frames: 4, fps: 14 },
    },
  },
  ma: {
    defaultFacing: -1,
    centerX: 102,
    feetY: 128,
    scale: 1.68,
    anims: {
      idle: { src: '/sprites/ma/Idle.png', frameWidth: 200, frameHeight: 200, frames: 4, fps: 8 },
      run: { src: '/sprites/ma/Run.png', frameWidth: 200, frameHeight: 200, frames: 8, fps: 13 },
      jump: { src: '/sprites/ma/Jump.png', frameWidth: 200, frameHeight: 200, frames: 2, fps: 8 },
      fall: { src: '/sprites/ma/Fall.png', frameWidth: 200, frameHeight: 200, frames: 2, fps: 8 },
      attack1: { src: '/sprites/ma/Attack1.png', frameWidth: 200, frameHeight: 200, frames: 4, fps: 18 },
      attack2: { src: '/sprites/ma/Attack2.png', frameWidth: 200, frameHeight: 200, frames: 4, fps: 18 },
      takeHit: { src: '/sprites/ma/Takehit.png', frameWidth: 200, frameHeight: 200, frames: 3, fps: 14 },
    },
  },
  yeu: {
    defaultFacing: 1,
    centerX: 79,
    feetY: 105,
    scale: 1.62,
    anims: {
      idle: { src: '/sprites/yeu/Idle.png', frameWidth: 160, frameHeight: 111, frames: 8, fps: 9 },
      run: { src: '/sprites/yeu/Run.png', frameWidth: 160, frameHeight: 111, frames: 8, fps: 13 },
      jump: { src: '/sprites/yeu/Jump.png', frameWidth: 160, frameHeight: 111, frames: 2, fps: 8 },
      fall: { src: '/sprites/yeu/Fall.png', frameWidth: 160, frameHeight: 111, frames: 2, fps: 8 },
      attack1: { src: '/sprites/yeu/Attack1.png', frameWidth: 160, frameHeight: 111, frames: 4, fps: 16 },
      attack2: { src: '/sprites/yeu/Attack2.png', frameWidth: 160, frameHeight: 111, frames: 4, fps: 16 },
      takeHit: { src: '/sprites/yeu/Idle.png', frameWidth: 160, frameHeight: 111, frames: 8, fps: 12 },
    },
  },
};

export const SHOP_SPRITE: SheetSpec = {
  src: '/sprites/world/shop.png',
  frameWidth: 118,
  frameHeight: 128,
  frames: 6,
  fps: 8,
};

const imageCache = new Map<string, HTMLImageElement>();

export function getLoadedImage(src: string): HTMLImageElement | null {
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imageCache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadAllSprites(): void {
  getLoadedImage(SHOP_SPRITE.src);
  (['tien', 'ma', 'yeu'] as CultivationPath[]).forEach((path) => {
    const pack = CHARACTER_PACKS[path];
    (Object.values(pack.anims) as SheetSpec[]).forEach((spec) => {
      getLoadedImage(spec.src);
    });
  });
}

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  path: CultivationPath,
  anim: AnimState,
  time: number,
  facing: 1 | -1,
  scaleMult = 1,
  frameOverride?: number
): boolean {
  const pack = CHARACTER_PACKS[path];
  const spec = pack.anims[anim];
  const img = getLoadedImage(spec.src);
  if (!img) return false;

  const frameIndex =
    frameOverride !== undefined
      ? Math.max(0, Math.min(spec.frames - 1, frameOverride))
      : Math.floor(time * spec.fps) % spec.frames;

  const sx = frameIndex * spec.frameWidth;
  const scale = pack.scale * scaleMult;
  const dw = spec.frameWidth * scale;
  const dh = spec.frameHeight * scale;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const flipX = facing * pack.defaultFacing;
  ctx.scale(flipX, 1);
  ctx.drawImage(
    img,
    sx,
    0,
    spec.frameWidth,
    spec.frameHeight,
    -pack.centerX * scale,
    -pack.feetY * scale,
    dw,
    dh
  );
  ctx.restore();
  return true;
}

export function drawPathPortrait(
  canvas: HTMLCanvasElement,
  path: CultivationPath,
  time: number,
  anim: AnimState = 'idle',
  scaleBoost = 1
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w / 2, h * 0.88);
  drawCharacterSprite(ctx, path, anim, time, 1, 0.72 * scaleBoost);
  ctx.restore();
}
