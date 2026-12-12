import { CHAR_SRCS, drawLpcActor, drawXianxiaFormation, getImg, getItemIconSrc, TILE_SRCS } from './naAssets';

export function drawPixelTitleBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number
): void {
  ctx.imageSmoothingEnabled = false;

  // Soft misty Xianxia ink-wash sky bands (soothing Heaven's Relic pastel tones)
  const bands = ['#4d748a', '#688ea3', '#8caeb9', '#b6cdd1'];
  const bh = Math.ceil((h * 0.72) / bands.length);
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bh, w, bh + 2);
  });

  // Drifting misty pixel clouds
  ctx.fillStyle = 'rgba(241, 248, 246, 0.86)';
  for (let i = 0; i < 6; i++) {
    const cx = Math.round((((i * 280 + time * (9 + (i % 3) * 3)) % (w + 260)) + w + 260) % (w + 260) - 130);
    const cy = Math.round(48 + (i % 3) * 46);
    ctx.fillRect(cx, cy, 92, 10);
    ctx.fillRect(cx + 16, cy - 8, 56, 8);
    ctx.fillRect(cx + 28, cy - 14, 28, 6);
  }

  // Distant ink-wash jade mountain silhouettes
  const gy = Math.round(h * 0.72);
  ctx.fillStyle = '#476b69';
  for (let x = -80; x < w + 160; x += 220) {
    for (let row = 0; row < 120; row += 6) {
      const hw = Math.round(((row + 14) / 120) * 145);
      ctx.fillRect(x + 90 - hw, gy - 120 + row, hw * 2, 7);
    }
  }

  // Soft misty meadow ground (no garish checkerboard!)
  ctx.fillStyle = '#6f8b74';
  ctx.fillRect(0, gy, w, h - gy);
  ctx.fillStyle = '#5c7862';
  ctx.fillRect(0, gy, w, 6);
  ctx.fillStyle = '#7a957e';
  for (let x = 0; x < w; x += 32) {
    ctx.fillRect(x + 4, gy + 18 + ((x / 32) % 3) * 24, 18, 4);
  }

  // Subtle rotating Xianxia Bagua Formation on the ground
  drawXianxiaFormation(ctx, w / 2, gy + 92, 165, '#f0d27a', time * 0.55, 0.5);

  // Harmonized muted Cherry Blossom, Snow Pine & Oriental Shrine framing the Title Screen!
  const natureImg = getImg(TILE_SRCS.nature);
  const houseImg = getImg(TILE_SRCS.house);
  ctx.save();
  ctx.filter = 'saturate(0.75) brightness(0.95)';
  if (natureImg) {
    ctx.drawImage(natureImg, 0, 288, 48, 48, Math.round(w * 0.06), gy - 82, 104, 104);
    ctx.drawImage(natureImg, 0, 32, 64, 48, Math.round(w * 0.14), gy - 76, 134, 100);
    ctx.drawImage(natureImg, 128, 80, 64, 48, Math.round(w * 0.72), gy - 78, 134, 100);
    ctx.drawImage(natureImg, 0, 288, 48, 48, Math.round(w * 0.85), gy - 82, 104, 104);
  }
  if (houseImg) {
    ctx.drawImage(houseImg, 192, 0, 64, 48, Math.round(w * 0.76), gy - 114, 162, 122);
    ctx.drawImage(houseImg, 0, 80, 32, 32, Math.round(w * 0.13), gy - 58, 84, 84);
  }
  ctx.filter = 'none';
  ctx.restore();

  // Tall slender 64x64 LPC Xianxia heroes standing heroically on either side of the Title Screen!
  const heroY = gy + 64;
  drawLpcActor(ctx, CHAR_SRCS.tien, 3, 0, Math.round(w * 0.27), heroY, 1.85);
  const wpnImg = getImg(getItemIconSrc('wpn_qingfeng'));
  if (wpnImg) {
    ctx.drawImage(
      wpnImg,
      Math.round(w * 0.27 - 48),
      Math.round(heroY - 76 + Math.sin(time * 4) * 4),
      24,
      46
    );
  }
  drawLpcActor(ctx, CHAR_SRCS.yeu, 2, 0, Math.round(w * 0.73), heroY, 1.85);
}
