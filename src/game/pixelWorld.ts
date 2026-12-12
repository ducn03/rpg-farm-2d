import type { MapDefinition, MapId } from '../types';
import { getLoadedImage, SHOP_SPRITE } from './spriteLoader';

interface BiomePalette {
  skyBands: string[];
  mountainFar: string;
  mountainNear: string;
  treeTrunk: string;
  treeLeaf1: string;
  treeLeaf2: string;
  grassTop: string;
  grassMid: string;
  dirt1: string;
  dirt2: string;
  cloud: string;
}

const BIOMES: Record<MapDefinition['biome'], BiomePalette> = {
  bamboo: {
    skyBands: ['#3c99b8', '#5eb6c9', '#88d0d6', '#b8e4df'],
    mountainFar: '#3d7c80',
    mountainNear: '#2b5e58',
    treeTrunk: '#3f7d45',
    treeLeaf1: '#2d6a3e',
    treeLeaf2: '#55a659',
    grassTop: '#6ec454',
    grassMid: '#438a3b',
    dirt1: '#5c402c',
    dirt2: '#3a261a',
    cloud: '#eef9f8',
  },
  meadow: {
    skyBands: ['#2e7db3', '#4da3cf', '#7bc4df', '#b7e2ec'],
    mountainFar: '#4c7b8a',
    mountainNear: '#3b645c',
    treeTrunk: '#5e3d28',
    treeLeaf1: '#2f6e3c',
    treeLeaf2: '#5ab052',
    grassTop: '#76c94f',
    grassMid: '#4a9139',
    dirt1: '#6e4a31',
    dirt2: '#422b1c',
    cloud: '#f4fbff',
  },
  swamp: {
    skyBands: ['#201930', '#312345', '#473059', '#614166'],
    mountainFar: '#2c223b',
    mountainNear: '#1e192b',
    treeTrunk: '#33262e',
    treeLeaf1: '#324a45',
    treeLeaf2: '#4e7569',
    grassTop: '#5b8a72',
    grassMid: '#37594c',
    dirt1: '#322938',
    dirt2: '#1d1724',
    cloud: '#7a5d82',
  },
  volcano: {
    skyBands: ['#2b1019', '#4f181f', '#7d2822', '#b54626'],
    mountainFar: '#40181d',
    mountainNear: '#2b1215',
    treeTrunk: '#3d221f',
    treeLeaf1: '#7c2d12',
    treeLeaf2: '#ea580c',
    grassTop: '#f97316',
    grassMid: '#9a3412',
    dirt1: '#3b1d17',
    dirt2: '#1f0e0c',
    cloud: '#9e3c28',
  },
  snow: {
    skyBands: ['#1c3252', '#2c4f78', '#4876a1', '#8ab4d6'],
    mountainFar: '#4a6b8c',
    mountainNear: '#324b69',
    treeTrunk: '#4d3a2f',
    treeLeaf1: '#29575c',
    treeLeaf2: '#d8f0ff',
    grassTop: '#e6f6ff',
    grassMid: '#9ac8e6',
    dirt1: '#435870',
    dirt2: '#243242',
    cloud: '#edf7ff',
  },
};

export function drawPixelParallaxWorld(
  ctx: CanvasRenderingContext2D,
  map: MapDefinition,
  camX: number,
  w: number,
  h: number,
  time: number
): void {
  const pal = BIOMES[map.biome];
  const P = 4;

  // 1. Stepped pixel sky bands (classic 16-bit look!)
  const bandH = Math.ceil(h / pal.skyBands.length);
  pal.skyBands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bandH, w, bandH + 2);
  });

  // 2. Pixel sun / moon disc
  const sunX = Math.round(w * 0.78);
  const sunY = Math.round(h * 0.16);
  ctx.fillStyle = map.biome === 'swamp' ? '#e9d5ff' : map.biome === 'volcano' ? '#fde047' : '#fff8d6';
  ctx.fillRect(sunX - 24, sunY - 24, 48, 48);
  ctx.fillRect(sunX - 28, sunY - 16, 56, 32);
  ctx.fillRect(sunX - 16, sunY - 28, 32, 56);

  // 3. Drifting pixel clouds (matches Image 3!)
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 6; i++) {
    const cx = Math.round((((i * 290 + time * (8 + (i % 3) * 4) - camX * 0.12) % (w + 260)) + w + 260) % (w + 260) - 130);
    const cy = Math.round(46 + (i % 3) * 52);
    ctx.fillRect(cx, cy, 88, 12);
    ctx.fillRect(cx + 16, cy - 10, 52, 10);
    ctx.fillRect(cx + 28, cy - 18, 28, 8);
  }

  // 4. Far pixel mountains (0.2x parallax)
  drawPixelMountainLayer(ctx, w, h, camX * 0.2, pal.mountainFar, 260, 175, 190, P);

  // 5. Near pixel mountains + distant pagoda silhouettes (0.4x parallax)
  drawPixelMountainLayer(ctx, w, h, camX * 0.4, pal.mountainNear, 190, 120, 130, P);

  // 6. Mid-ground pixel bamboo / pine trees (0.65x parallax)
  const treeSpacing = 175;
  const scroll = camX * 0.65;
  const firstIdx = Math.floor(scroll / treeSpacing) - 1;
  const lastIdx = Math.ceil((scroll + w) / treeSpacing) + 1;
  const horizonY = Math.round(h * 0.74);

  for (let i = firstIdx; i <= lastIdx; i++) {
    const tx = Math.round(i * treeSpacing - scroll);
    const seed = Math.abs((i * 73856093) ^ 19349663) % 100;
    if (seed < 24) continue;
    const th = 72 + (seed % 48);

    if (map.biome === 'bamboo') {
      // Crisp pixel bamboo stalks
      ctx.fillStyle = pal.treeTrunk;
      ctx.fillRect(tx, horizonY - th, 8, th + 60);
      ctx.fillStyle = pal.treeLeaf2;
      for (let seg = 16; seg < th; seg += 20) {
        ctx.fillRect(tx - 2, horizonY - seg, 12, 3);
      }
      ctx.fillStyle = pal.treeLeaf1;
      ctx.fillRect(tx - 16, horizonY - th + 6, 40, 10);
      ctx.fillRect(tx - 12, horizonY - th - 6, 32, 10);
    } else {
      // Classic pixel pine trees (matches Image 3!)
      ctx.fillStyle = pal.treeTrunk;
      ctx.fillRect(tx - 6, horizonY - 24, 12, 84);
      ctx.fillStyle = pal.treeLeaf1;
      ctx.fillRect(tx - 32, horizonY - 38, 64, 18);
      ctx.fillRect(tx - 24, horizonY - 56, 48, 18);
      ctx.fillRect(tx - 14, horizonY - 72, 28, 16);
      ctx.fillStyle = pal.treeLeaf2;
      ctx.fillRect(tx - 24, horizonY - 38, 48, 6);
      ctx.fillRect(tx - 16, horizonY - 56, 32, 6);
      ctx.fillRect(tx - 8, horizonY - 72, 16, 6);
    }
  }
}

function drawPixelMountainLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  offsetX: number,
  color: string,
  span: number,
  peakH: number,
  baseFromBottom: number,
  step: number
): void {
  ctx.fillStyle = color;
  const baseY = h - baseFromBottom;
  const start = Math.floor(offsetX / span) - 1;
  const end = Math.ceil((offsetX + w) / span) + 1;

  for (let i = start; i <= end; i++) {
    const pxCenter = Math.round(i * span - offsetX + span / 2);
    const localPeak = peakH + ((Math.abs(i * 37) % 5) - 2) * 20;
    for (let y = 0; y < localPeak; y += step * 2) {
      const halfW = Math.round(((y + 12) / localPeak) * (span * 0.65));
      ctx.fillRect(pxCenter - halfW, baseY - localPeak + y, halfW * 2, step * 2 + 1);
    }
  }
  ctx.fillRect(0, baseY, w, baseFromBottom + 10);
}

export function drawPixelGroundAndPlatforms(
  ctx: CanvasRenderingContext2D,
  map: MapDefinition
): void {
  const pal = BIOMES[map.biome];
  const gy = map.groundY;

  // Dirt body with checkered pixel rock texture (matches Image 3!)
  ctx.fillStyle = pal.dirt2;
  ctx.fillRect(0, gy, map.width, 320);

  ctx.fillStyle = pal.dirt1;
  for (let x = 0; x < map.width; x += 24) {
    ctx.fillRect(x, gy + 16, 18, 14);
    ctx.fillRect(x + 12, gy + 34, 16, 14);
    ctx.fillRect(x + 4, gy + 54, 20, 12);
  }

  // Pixel grass/snow/lava overhang crust
  ctx.fillStyle = '#140d0a';
  ctx.fillRect(0, gy - 2, map.width, 18);
  ctx.fillStyle = pal.grassMid;
  ctx.fillRect(0, gy + 4, map.width, 10);
  ctx.fillStyle = pal.grassTop;
  ctx.fillRect(0, gy, map.width, 6);
  for (let x = 0; x < map.width; x += 16) {
    ctx.fillRect(x, gy + 6, 8, 4);
  }

  // Floating pixel platforms
  for (const plat of map.platforms) {
    const top =
      plat.style === 'jade'
        ? '#56d6b0'
        : plat.style === 'lava'
          ? '#f97316'
          : plat.style === 'ice'
            ? '#bae6fd'
            : plat.style === 'stone'
              ? '#94a3b8'
              : pal.grassTop;
    const body =
      plat.style === 'lava' ? '#451a12' : plat.style === 'ice' ? '#334e68' : '#3a271c';

    ctx.fillStyle = '#140d0a';
    ctx.fillRect(plat.x - 2, plat.y - 2, plat.w + 4, plat.h + 4);
    ctx.fillStyle = body;
    ctx.fillRect(plat.x, plat.y + 4, plat.w, plat.h - 4);
    ctx.fillStyle = top;
    ctx.fillRect(plat.x, plat.y, plat.w, 6);
    for (let x = plat.x + 6; x < plat.x + plat.w - 8; x += 20) {
      ctx.fillStyle = '#140d0a';
      ctx.fillRect(x, plat.y + 10, 8, 4);
    }
  }
}

export function drawPixelPavilion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  nearPlayer: boolean
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  const img = getLoadedImage(SHOP_SPRITE.src);
  if (img) {
    const frame = Math.floor(time * SHOP_SPRITE.fps) % SHOP_SPRITE.frames;
    const scale = 1.85;
    const dw = Math.round(SHOP_SPRITE.frameWidth * scale);
    const dh = Math.round(SHOP_SPRITE.frameHeight * scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      img,
      frame * SHOP_SPRITE.frameWidth,
      0,
      SHOP_SPRITE.frameWidth,
      SHOP_SPRITE.frameHeight,
      -Math.round(dw / 2),
      -dh + 4,
      dw,
      dh
    );
  }

  ctx.font = '700 13px "Georgia", serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#140d0a';
  ctx.lineWidth = 4;
  ctx.strokeText('TIÊN BẢO CÁC', 0, -234);
  ctx.fillStyle = '#f3d478';
  ctx.fillText('TIÊN BẢO CÁC', 0, -234);

  ctx.font = '700 11px system-ui, sans-serif';
  const prompt = nearPlayer ? 'Bấm [E] hoặc [B] mở Hành Trang & Cửa Hàng' : 'Mặc Lão · Tiên Bảo Các';
  ctx.strokeText(prompt, 0, -217);
  ctx.fillStyle = nearPlayer ? '#86efac' : '#f5ebd6';
  ctx.fillText(prompt, 0, -217);
  ctx.restore();
}

export function drawPixelPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  time: number,
  nearPlayer: boolean
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const P = 4;

  // Stone archway pillars
  ctx.fillStyle = '#140d0a';
  ctx.fillRect(-34, -92, 68, 92);
  ctx.fillStyle = '#4a3728';
  ctx.fillRect(-30, -88, 10, 88);
  ctx.fillRect(20, -88, 10, 88);
  ctx.fillRect(-34, -92, 68, 12);
  ctx.fillStyle = '#c8a15a';
  ctx.fillRect(-28, -88, 56, 4);

  // Swirling pixel energy core
  for (let row = 0; row < 18; row++) {
    const shift = Math.round(Math.sin(time * 6 + row * 0.5) * 4);
    ctx.fillStyle = row % 2 === 0 ? '#56d6b0' : '#2dd4bf';
    ctx.fillRect(-16 + shift, -76 + row * P, 32 - Math.abs(shift), P);
  }

  ctx.font = '700 12px "Georgia", serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#140d0a';
  ctx.lineWidth = 3.5;
  ctx.strokeText(label, 0, -104);
  ctx.fillStyle = nearPlayer ? '#fde047' : '#e5c985';
  ctx.fillText(label, 0, -104);

  if (nearPlayer) {
    ctx.fillStyle = '#86efac';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.strokeText('Bấm [E] để Truyền Tống', 0, -120);
    ctx.fillText('Bấm [E] để Truyền Tống', 0, -120);
  }
  ctx.restore();
}

export function drawPixelTitleBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number
): void {
  // Exact pixel-art wood-menu meadow backdrop matching Reference Image 3!
  const mockMap: MapDefinition = {
    id: 'lacnguyen' as MapId,
    name: '',
    regionTitle: '',
    subtitle: '',
    width: w + 400,
    height: h,
    groundY: Math.round(h * 0.8),
    biome: 'meadow',
    recommendedRealmIndex: 0,
    recommendedText: '',
    worldMapPos: { x: 0, y: 0 },
    connections: [],
    platforms: [],
    portals: [],
    enemyPool: [],
    bossId: '',
  };

  drawPixelParallaxWorld(ctx, mockMap, time * 26, w, h, time);
  drawPixelGroundAndPlatforms(ctx, mockMap);

  // Cute pixel wooden signpost on right (exact touch from Image 3!)
  const sx = Math.round(w * 0.84);
  const sy = mockMap.groundY;
  ctx.fillStyle = '#140d0a';
  ctx.fillRect(sx - 5, sy - 42, 10, 42);
  ctx.fillRect(sx - 24, sy - 54, 48, 22);
  ctx.fillStyle = '#a4754a';
  ctx.fillRect(sx - 3, sy - 40, 6, 40);
  ctx.fillRect(sx - 22, sy - 52, 44, 18);
  ctx.fillStyle = '#c99b6d';
  ctx.fillRect(sx - 22, sy - 52, 44, 4);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(sx - 12, sy - 44, 18, 4);
  ctx.fillRect(sx + 4, sy - 48, 4, 12);
  ctx.fillRect(sx + 8, sy - 46, 4, 8);
}
