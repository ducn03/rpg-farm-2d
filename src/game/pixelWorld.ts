import { drawXianxiaFormation, getImg, TILE_SRCS } from './naAssets';

export function drawPixelTitleBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number
): void {
  ctx.imageSmoothingEnabled = false;

  // Crisp stepped pixel sky bands
  const bands = ['#2a6f97', '#468faf', '#61a5c2', '#a9d6e5'];
  const bh = Math.ceil((h * 0.72) / bands.length);
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bh, w, bh + 2);
  });

  // Drifting pixel clouds
  ctx.fillStyle = '#f1faee';
  for (let i = 0; i < 6; i++) {
    const cx = Math.round((((i * 280 + time * (10 + (i % 3) * 4)) % (w + 260)) + w + 260) % (w + 260) - 130);
    const cy = Math.round(45 + (i % 3) * 48);
    ctx.fillRect(cx, cy, 92, 12);
    ctx.fillRect(cx + 16, cy - 10, 56, 10);
    ctx.fillRect(cx + 28, cy - 18, 28, 8);
  }

  // Distant jade mountain silhouettes
  const gy = Math.round(h * 0.72);
  ctx.fillStyle = '#2d5a5c';
  for (let x = -80; x < w + 160; x += 220) {
    for (let row = 0; row < 120; row += 8) {
      const hw = Math.round(((row + 14) / 120) * 140);
      ctx.fillRect(x + 90 - hw, gy - 120 + row, hw * 2, 9);
    }
  }

  // Real CC0 TilesetFloor lush grass foreground!
  const floorImg = getImg(TILE_SRCS.floor);
  const tile = 48;
  for (let y = gy; y < h + tile; y += tile) {
    for (let x = 0; x < w + tile; x += tile) {
      if (floorImg) {
        ctx.drawImage(floorImg, 208, 176, 16, 16, x, y, tile, tile);
      } else {
        ctx.fillStyle = '#438a3b';
        ctx.fillRect(x, y, tile, tile);
      }
    }
  }

  // Subtle rotating Xianxia formation on the grass
  drawXianxiaFormation(ctx, w / 2, gy + 95, 165, '#f3d478', time * 0.6, 0.45);

  // Real CC0 Cherry Blossom, Pine Trees & Red Oriental Shrine framing the Title Screen!
  const natureImg = getImg(TILE_SRCS.nature);
  const houseImg = getImg(TILE_SRCS.house);
  if (natureImg) {
    // Left cherry blossom & jade pine
    ctx.drawImage(natureImg, 0, 288, 48, 48, Math.round(w * 0.08), gy - 90, 120, 120);
    ctx.drawImage(natureImg, 0, 32, 64, 48, Math.round(w * 0.16), gy - 82, 154, 116);
    // Right snow pine & autumn tree
    ctx.drawImage(natureImg, 128, 80, 64, 48, Math.round(w * 0.72), gy - 86, 154, 116);
    ctx.drawImage(natureImg, 0, 288, 48, 48, Math.round(w * 0.84), gy - 90, 120, 120);
  }
  if (houseImg) {
    ctx.drawImage(houseImg, 192, 0, 64, 48, Math.round(w * 0.76), gy - 124, 180, 136);
    ctx.drawImage(houseImg, 0, 80, 32, 32, Math.round(w * 0.14), gy - 64, 96, 96);
  }
}
