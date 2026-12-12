import type { WorldProp } from '../types';

export const WORLD_RADIUS = 1550;
export const SAFE_ZONE_RADIUS = 220;
export const MERCHANT_POS = { x: -75, y: -65 };
export const BOSS_KILL_THRESHOLD = 15;

export interface ZoneInfo {
  id: 0 | 1 | 2 | 3;
  name: string;
  color: string;
  recommendedLevel: string;
}

export function getZoneInfo(x: number, y: number): ZoneInfo {
  const dist = Math.hypot(x, y);
  if (dist <= SAFE_ZONE_RADIUS) {
    return {
      id: 0,
      name: 'Làng An Toàn (Hồi HP/MP)',
      color: '#4ade80',
      recommendedLevel: 'An toàn',
    };
  }
  if (dist <= 680) {
    return {
      id: 1,
      name: 'Đồng Cỏ Slime',
      color: '#86efac',
      recommendedLevel: 'Lv.1 - 3',
    };
  }
  if (dist <= 1080) {
    return {
      id: 2,
      name: 'Rừng Goblin & Sói',
      color: '#fbbf24',
      recommendedLevel: 'Lv.3 - 6',
    };
  }
  return {
    id: 3,
    name: 'Vùng Đất Quỷ',
    color: '#f87171',
    recommendedLevel: 'Lv.6+',
  };
}

export function generateWorldProps(): WorldProp[] {
  const props: WorldProp[] = [];

  // Deterministic pseudo-random so the map feels consistent
  let seed = 42073;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Village lamps around safe zone border
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.3;
    props.push({
      x: Math.cos(angle) * (SAFE_ZONE_RADIUS - 26),
      y: Math.sin(angle) * (SAFE_ZONE_RADIUS - 26),
      radius: 10,
      kind: 'lamp',
    });
  }

  // Scattered trees, rocks, dark pillars outside safe zone
  for (let i = 0; i < 105; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = SAFE_ZONE_RADIUS + 70 + rand() * (WORLD_RADIUS - SAFE_ZONE_RADIUS - 140);
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;

    // Avoid overlap with existing props
    if (props.some((p) => Math.hypot(p.x - x, p.y - y) < 88)) continue;

    let kind: WorldProp['kind'] = 'tree';
    let radius = 22 + rand() * 8;
    if (dist > 1080) {
      kind = rand() < 0.6 ? 'pillar' : 'rock';
      radius = 18 + rand() * 10;
    } else if (rand() < 0.32) {
      kind = 'rock';
      radius = 16 + rand() * 10;
    }

    props.push({ x, y, radius, kind });
  }

  return props;
}
