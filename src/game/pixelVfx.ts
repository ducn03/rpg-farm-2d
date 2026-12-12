import type { PixelParticle, PixelVfxEvent, Projectile } from '../types';

const P = 4; // Crisp 4px voxel/pixel block size for VFX

function snap(v: number): number {
  return Math.round(v / P) * P;
}

export function drawPixelBaguaUnderFeet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  time: number
): void {
  const cx = snap(x);
  const cy = snap(y - 4);
  ctx.save();
  // Pixelated octagonal rune ring
  const r = 44;
  for (let i = 0; i < 16; i++) {
    const a = time * 2 + (i / 16) * Math.PI * 2;
    const rx = snap(cx + Math.cos(a) * r);
    const ry = snap(cy + Math.sin(a) * r * 0.34);
    ctx.fillStyle = i % 2 === 0 ? color : '#fef08a';
    ctx.fillRect(rx, ry, P, P);
  }
  // Rising pixel qi pillars
  for (let i = 0; i < 4; i++) {
    const ox = snap(cx - 28 + i * 18);
    const h = ((Math.floor(time * 24 + i * 7) % 14) + 3) * P;
    ctx.fillStyle = color;
    ctx.fillRect(ox, cy - h, P, P * 2);
  }
  ctx.restore();
}

export function drawPixelAscendAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  primary: string,
  accent: string,
  time: number,
  orbitSwords: number
): void {
  const cx = snap(x);
  const cy = snap(y - 42);

  // Rising pixel flames (no blur!)
  for (let i = 0; i < 10; i++) {
    const phase = (time * 5 + i * 0.37) % 1;
    const fx = snap(cx + Math.sin(i * 2.1 + time * 4) * 28);
    const fy = snap(y - phase * 82);
    ctx.fillStyle = phase < 0.45 ? accent : primary;
    const sz = phase < 0.5 ? P * 2 : P;
    ctx.fillRect(fx, fy, sz, sz);
  }

  // Orbiting pixel spirit swords
  for (let i = 0; i < orbitSwords; i++) {
    const a = time * 4.5 + (i / orbitSwords) * Math.PI * 2;
    const sx = snap(cx + Math.cos(a) * 44);
    const sy = snap(cy + Math.sin(a) * 20);
    ctx.fillStyle = '#140d0a';
    ctx.fillRect(sx - 2, sy - 14, 8, 24);
    ctx.fillStyle = accent;
    ctx.fillRect(sx, sy - 12, 4, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy - 12, 4, 6);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(sx - 2, sy + 4, 8, 3);
  }
}

export function drawPixelOrbitSwords(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  count: number,
  bladeColor: string,
  time: number
): void {
  if (count <= 0) return;
  const cx = snap(x);
  const cy = snap(y - 44);
  for (let i = 0; i < count; i++) {
    const a = time * 2.1 + (i / count) * Math.PI * 2;
    const sx = snap(cx + Math.cos(a) * 38);
    const sy = snap(cy + Math.sin(a) * 14);
    ctx.fillStyle = '#140d0a';
    ctx.fillRect(sx - 1, sy - 10, 6, 18);
    ctx.fillStyle = bladeColor;
    ctx.fillRect(sx, sy - 9, 4, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy - 9, 4, 4);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(sx - 2, sy + 4, 8, 2);
  }
}

export function drawPixelVfxList(ctx: CanvasRenderingContext2D, list: PixelVfxEvent[]): void {
  for (const fx of list) {
    const t = Math.max(0, fx.life / fx.maxLife);
    const prog = 1 - t;

    if (fx.kind === 'slash') {
      const dir = fx.facing ?? 1;
      const cx = snap(fx.x);
      const cy = snap(fx.y);
      const steps = 11;
      for (let i = 0; i < steps; i++) {
        const ang = -1.15 + (i / (steps - 1)) * 2.3;
        const r = fx.radius * (0.65 + prog * 0.3);
        const pxX = snap(cx + Math.cos(ang) * r * dir);
        const pxY = snap(cy + Math.sin(ang) * r * 0.75);
        ctx.fillStyle = fx.color;
        ctx.fillRect(pxX - P, pxY - P, P * 3, P * 2);
        if (i >= 2 && i <= steps - 3) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(pxX, pxY, P * 2, P);
        }
      }
    } else if (fx.kind === 'lightning') {
      const topY = snap(fx.y - 520);
      const botY = snap(fx.y);
      let curX = snap(fx.x);
      for (let y = topY; y < botY; y += P * 5) {
        const jitter = (Math.floor(Math.sin(y * 0.13 + fx.life * 40) * 3)) * P * 2;
        const nextX = snap(fx.x + jitter);
        ctx.fillStyle = fx.color;
        ctx.fillRect(curX - P * 2, y, P * 5, P * 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(curX - P, y, P * 3, P * 6);
        curX = nextX;
      }
      // Ground impact ring
      const rw = snap(fx.radius * (0.5 + prog * 0.6));
      ctx.fillStyle = fx.color;
      ctx.fillRect(snap(fx.x - rw), snap(fx.y - P), rw * 2, P * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(snap(fx.x - rw * 0.6), snap(fx.y - P), Math.round(rw * 1.2), P);
    } else if (fx.kind === 'sword_rain') {
      // 8 falling diagonal pixel swords inside impact zone
      for (let i = 0; i < 8; i++) {
        const offsetX = (i - 3.5) * 36;
        const fallY = snap(fx.y - (1 - prog) * 380 - (i % 3) * 70);
        const sx = snap(fx.x + offsetX + (1 - prog) * 40);
        if (fallY <= fx.y + 8) {
          ctx.fillStyle = '#140d0a';
          ctx.fillRect(sx - 2, fallY - 26, 8, 30);
          ctx.fillStyle = fx.color;
          ctx.fillRect(sx, fallY - 24, 4, 24);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx, fallY - 12, 4, 12);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(sx - 2, fallY - 22, 8, 3);
        }
      }
      // Ground pixel shockwave
      if (prog > 0.35) {
        const w = snap(fx.radius * 1.6);
        ctx.fillStyle = fx.color;
        ctx.fillRect(snap(fx.x - w / 2), snap(fx.y - P), w, P * 2);
      }
    } else if (fx.kind === 'ice_nova') {
      // Pixel ice spikes erupting outward around hero
      const count = 9;
      for (let i = 0; i < count; i++) {
        const ox = (i - 4) * 34;
        const distNorm = 1 - Math.abs(i - 4) / 5;
        const h = snap((24 + distNorm * 48) * Math.min(1, prog * 3));
        const sx = snap(fx.x + ox);
        ctx.fillStyle = '#140d0a';
        ctx.fillRect(sx - P * 2 - 2, snap(fx.y - h - 2), P * 4 + 4, h + 4);
        ctx.fillStyle = fx.color;
        ctx.fillRect(sx - P * 2, snap(fx.y - h), P * 4, h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - P, snap(fx.y - h), P * 2, Math.max(P, Math.round(h * 0.6)));
      }
    } else if (fx.kind === 'lava_spike') {
      // Erupting jagged pixel magma spire
      const h = snap(fx.radius * Math.sin(Math.min(1, prog * 1.4) * Math.PI));
      if (h > 4) {
        const sx = snap(fx.x);
        ctx.fillStyle = '#140d0a';
        ctx.fillRect(sx - P * 3 - 2, snap(fx.y - h - 2), P * 6 + 4, h + 4);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(sx - P * 3, snap(fx.y - h), P * 6, h);
        ctx.fillStyle = fx.color;
        ctx.fillRect(sx - P * 2, snap(fx.y - h + P), P * 4, Math.max(P, h - P));
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sx - P, snap(fx.y - h + P), P * 2, Math.max(P, Math.round(h * 0.5)));
      }
    } else if (fx.kind === 'tornado') {
      // Spinning layered pixel wind cyclone!
      const layers = 9;
      for (let i = 0; i < layers; i++) {
        const w = snap(20 + i * 11);
        const sway = Math.round(Math.sin(fx.life * 18 + i * 0.8) * 10);
        const ly = snap(fx.y - i * 14 - 8);
        ctx.fillStyle = i % 2 === 0 ? fx.color : '#fef08a';
        ctx.fillRect(snap(fx.x - w / 2 + sway), ly, w, P * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(snap(fx.x - w / 4 + sway), ly, Math.round(w / 2), P);
      }
    } else if (fx.kind === 'blink_afterimage') {
      ctx.save();
      ctx.globalAlpha = t * 0.7;
      ctx.fillStyle = fx.color;
      ctx.fillRect(snap(fx.x - 16), snap(fx.y - 72), 32, 72);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(snap(fx.x - 8), snap(fx.y - 60), 16, 48);
      ctx.restore();
    } else if (fx.kind === 'explosion') {
      const r = snap(fx.radius * (0.4 + prog * 0.8));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + prog * 2;
        const pxX = snap(fx.x + Math.cos(a) * r);
        const pxY = snap(fx.y + Math.sin(a) * r);
        ctx.fillStyle = i % 2 === 0 ? fx.color : '#fef08a';
        ctx.fillRect(pxX - P, pxY - P, P * 3, P * 3);
      }
    }
  }
}

export function drawPixelProjectiles(ctx: CanvasRenderingContext2D, list: Projectile[]): void {
  for (const proj of list) {
    const pxX = snap(proj.x);
    const pxY = snap(proj.y);

    ctx.save();
    ctx.translate(pxX, pxY);
    ctx.rotate(proj.angle);

    if (proj.kind === 'flying_sword') {
      ctx.fillStyle = '#140d0a';
      ctx.fillRect(-18, -5, 38, 10);
      ctx.fillStyle = proj.color;
      ctx.fillRect(-16, -3, 34, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4, -2, 20, 4);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-12, -6, 4, 12);
    } else if (proj.kind === 'sword_qi') {
      ctx.fillStyle = proj.color;
      ctx.fillRect(-4, -14, 8, 28);
      ctx.fillRect(2, -10, 6, 20);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, -8, 4, 16);
    } else if (proj.kind === 'demon_claw') {
      // Triple pixel claw slash projectile
      for (let i = -1; i <= 1; i++) {
        const oy = i * 9;
        ctx.fillStyle = '#140d0a';
        ctx.fillRect(-14, oy - 3, 28, 6);
        ctx.fillStyle = proj.color;
        ctx.fillRect(-12, oy - 2, 24, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, oy - 1, 12, 2);
      }
    } else if (proj.kind === 'fire_orb' || proj.kind === 'boss_flame') {
      ctx.fillStyle = '#140d0a';
      ctx.fillRect(-10, -10, 20, 20);
      ctx.fillStyle = proj.color;
      ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-4, -4, 8, 8);
    } else {
      ctx.fillStyle = '#140d0a';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = proj.color;
      ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -2, 4, 4);
    }

    ctx.restore();
  }
}

export function drawPixelParticles(ctx: CanvasRenderingContext2D, list: PixelParticle[]): void {
  for (const pt of list) {
    const s = Math.max(2, Math.round(pt.size * (pt.life / pt.maxLife)));
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), s, s);
  }
}
