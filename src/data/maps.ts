import type { MapDefinition, MapId, MapProp } from '../types';

/**
 * Generates deterministic, lush 2.5D top-down pixel-art props cut accurately
 * from TilesetNature.png (384x336) and TilesetHouse.png (528x368).
 */
function buildBiomeProps(
  biome: MapDefinition['biome'],
  width: number,
  height: number,
  safe?: { x: number; y: number; r: number }
): MapProp[] {
  const props: MapProp[] = [];
  let seed = biome.charCodeAt(0) * 9973 + biome.charCodeAt(1) * 313;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Sanctuary Oriental Shrine + Pavilion + Torii Gate + Stone Statues in Thanh Vân Tông!
  if (biome === 'bamboo' && safe) {
    // Red-roof Oriental Shrine Hall (TilesetHouse: 192, 0, 64x48)
    props.push({
      x: safe.x - 10,
      y: safe.y - 110,
      sheet: 'house',
      sx: 192,
      sy: 0,
      sw: 64,
      sh: 48,
      scale: 3,
      solidRadius: 56,
    });
    // Green-roof Pavilion Shop (TilesetHouse: 256, 0, 48x48)
    props.push({
      x: safe.x - 165,
      y: safe.y - 25,
      sheet: 'house',
      sx: 256,
      sy: 0,
      sw: 48,
      sh: 48,
      scale: 2.8,
      solidRadius: 44,
    });
    // Red Torii Gate at entrance to combat forest (TilesetHouse: 0, 80, 32x32)
    props.push({
      x: safe.x + safe.r + 12,
      y: safe.y,
      sheet: 'house',
      sx: 0,
      sy: 80,
      sw: 32,
      sh: 32,
      scale: 3,
    });
    // Cherry blossom trees framing the sanctuary! (TilesetNature: 0, 288, 48x48)
    props.push(
      { x: safe.x - 200, y: safe.y - 150, sheet: 'nature', sx: 0, sy: 288, sw: 48, sh: 48, scale: 2.5, solidRadius: 24 },
      { x: safe.x + 170, y: safe.y - 155, sheet: 'nature', sx: 0, sy: 288, sw: 48, sh: 48, scale: 2.5, solidRadius: 24 },
      { x: safe.x - 160, y: safe.y + 150, sheet: 'nature', sx: 0, sy: 288, sw: 48, sh: 48, scale: 2.4, solidRadius: 22 }
    );
  }

  // Biome-specific real CC0 hand-drawn pixel trees, pines, snow pines, rocks & crystals!
  const treeCatalog: Record<MapDefinition['biome'], Omit<MapProp, 'x' | 'y'>[]> = {
    bamboo: [
      { sheet: 'nature', sx: 32, sy: 0, sw: 32, sh: 32, scale: 3, solidRadius: 22 }, // Jade Pine
      { sheet: 'nature', sx: 0, sy: 32, sw: 64, sh: 48, scale: 2.4, solidRadius: 34 }, // Pine Cluster
      { sheet: 'nature', sx: 0, sy: 288, sw: 48, sh: 48, scale: 2.4, solidRadius: 24 }, // Cherry Blossom
      { sheet: 'nature', sx: 176, sy: 128, sw: 16, sh: 48, scale: 2.6, solidRadius: 12 }, // Bamboo Stalk
      { sheet: 'nature', sx: 272, sy: 224, sw: 64, sh: 48, scale: 2.1, solidRadius: 30 }, // Mossy Rock
    ],
    meadow: [
      { sheet: 'nature', sx: 48, sy: 288, sw: 48, sh: 48, scale: 2.4, solidRadius: 24 }, // Lush Green Tree
      { sheet: 'nature', sx: 0, sy: 32, sw: 64, sh: 48, scale: 2.4, solidRadius: 34 }, // Pine Cluster
      { sheet: 'nature', sx: 144, sy: 288, sw: 48, sh: 48, scale: 2.4, solidRadius: 24 }, // Golden Autumn Tree
      { sheet: 'nature', sx: 272, sy: 160, sw: 64, sh: 48, scale: 2.0, solidRadius: 28 }, // Brown Boulder
    ],
    swamp: [
      { sheet: 'nature', sx: 64, sy: 0, sw: 32, sh: 32, scale: 3.1, solidRadius: 22 }, // Dead Gnarled Tree
      { sheet: 'nature', sx: 0, sy: 80, sw: 64, sh: 48, scale: 2.4, solidRadius: 32 }, // Dead Forest Cluster
      { sheet: 'nature', sx: 272, sy: 224, sw: 64, sh: 48, scale: 2.1, solidRadius: 30 }, // Dark Rock
      { sheet: 'nature', sx: 32, sy: 224, sw: 16, sh: 16, scale: 3.0 }, // Purple Spirit Crystal
    ],
    volcano: [
      { sheet: 'nature', sx: 64, sy: 0, sw: 32, sh: 32, scale: 3.0, solidRadius: 22 }, // Charred Tree
      { sheet: 'nature', sx: 272, sy: 160, sw: 64, sh: 48, scale: 2.2, solidRadius: 30 }, // Red-brown Volcano Boulder
      { sheet: 'nature', sx: 0, sy: 224, sw: 16, sh: 16, scale: 3.2 }, // Fire Crystal
      { sheet: 'nature', sx: 144, sy: 288, sw: 48, sh: 48, scale: 2.3, solidRadius: 24 }, // Flame-leaf Tree
    ],
    snow: [
      { sheet: 'nature', sx: 128, sy: 0, sw: 32, sh: 32, scale: 3.1, solidRadius: 22 }, // Snow-dusted Pine!
      { sheet: 'nature', sx: 160, sy: 0, sw: 32, sh: 32, scale: 3.1, solidRadius: 22 }, // Full Snow Pine!
      { sheet: 'nature', sx: 128, sy: 80, sw: 64, sh: 48, scale: 2.4, solidRadius: 34 }, // Snow Pine Trio!
      { sheet: 'nature', sx: 96, sy: 288, sw: 48, sh: 48, scale: 2.4, solidRadius: 24 }, // White Frost Tree
      { sheet: 'nature', sx: 16, sy: 224, sw: 16, sh: 16, scale: 3.2 }, // Ice Spirit Crystal!
      { sheet: 'nature', sx: 32, sy: 192, sw: 32, sh: 32, scale: 2.5, solidRadius: 22 }, // Snow Boulder
    ],
  };

  const pool = treeCatalog[biome];
  for (let i = 0; i < 68; i++) {
    const x = 90 + rand() * (width - 180);
    const y = 110 + rand() * (height - 200);

    // Keep clear of sanctuary center & portals
    if (safe && Math.hypot(x - safe.x, y - safe.y) < safe.r + 50) continue;
    if (x < 240 && Math.abs(y - height / 2) < 160) continue;
    if (x > width - 260 && Math.abs(y - height / 2) < 160) continue;
    if (props.some((p) => Math.hypot(p.x - x, p.y - y) < 105)) continue;

    const tpl = pool[Math.floor(rand() * pool.length)];
    props.push({ ...tpl, x: Math.round(x), y: Math.round(y) });
  }

  return props;
}

export const MAPS: Record<MapId, MapDefinition> = {
  thanhvan: {
    id: 'thanhvan',
    name: 'Thanh Vân Tông',
    regionTitle: 'Vòng 0 · Thối Thể - Luyện Khí',
    subtitle: 'Tông Môn An Toàn · Rừng Trúc & Hoa Anh Đào',
    width: 1900,
    height: 1200,
    groundY: 600,
    safeZone: { x: 360, y: 600, r: 235 },
    biome: 'bamboo',
    recommendedRealmIndex: 0,
    recommendedText: 'Thối Thể - Luyện Khí',
    worldMapPos: { x: 50, y: 24 },
    connections: ['lacnguyen'],
    npc: {
      id: 'elder',
      name: 'Mặc Lão · Tiên Bảo Các',
      title: 'Bấm [E] hoặc [B]',
      x: 345,
      y: 590,
    },
    props: buildBiomeProps('bamboo', 1900, 1200, { x: 360, y: 600, r: 235 }),
    portals: [
      {
        x: 1770,
        y: 600,
        targetMap: 'lacnguyen',
        targetX: 190,
        targetY: 600,
        label: 'Truyền Tống → Lạc Nguyên Quốc',
      },
    ],
    enemyPool: ['fox_spirit', 'bandit_swordsman'],
    bossId: 'boss_nine_tail',
  },

  lacnguyen: {
    id: 'lacnguyen',
    name: 'Lạc Nguyên Quốc',
    regionTitle: 'Vòng 1 · Luyện Khí - Trúc Cơ',
    subtitle: 'Trung Nguyên Thảo Nguyên & Rừng Lang Yêu',
    width: 1900,
    height: 1200,
    groundY: 600,
    biome: 'meadow',
    recommendedRealmIndex: 1,
    recommendedText: 'Luyện Khí - Trúc Cơ',
    worldMapPos: { x: 49, y: 49 },
    connections: ['thanhvan', 'utrach', 'xichmach', 'hanphach'],
    props: buildBiomeProps('meadow', 1900, 1200),
    portals: [
      {
        x: 120,
        y: 600,
        targetMap: 'thanhvan',
        targetX: 1650,
        targetY: 600,
        label: '← Về Thanh Vân Tông',
      },
      {
        x: 1770,
        y: 600,
        targetMap: 'utrach',
        targetX: 190,
        targetY: 600,
        label: 'Truyền Tống → U Trạch Quốc',
      },
    ],
    enemyPool: ['bandit_swordsman', 'shadow_wolf'],
    bossId: 'boss_nine_tail',
  },

  utrach: {
    id: 'utrach',
    name: 'U Trạch Quốc',
    regionTitle: 'Vòng 2 · Thần Hồn - Kim Đan',
    subtitle: 'Đầm Lầy U Minh & Cổ Mộ Thi Âm',
    width: 1900,
    height: 1200,
    groundY: 600,
    biome: 'swamp',
    recommendedRealmIndex: 3,
    recommendedText: 'Thần Hồn - Kim Đan',
    worldMapPos: { x: 77, y: 24 },
    connections: ['lacnguyen', 'xichmach'],
    props: buildBiomeProps('swamp', 1900, 1200),
    portals: [
      {
        x: 120,
        y: 600,
        targetMap: 'lacnguyen',
        targetX: 1650,
        targetY: 600,
        label: '← Về Lạc Nguyên Quốc',
      },
      {
        x: 1770,
        y: 600,
        targetMap: 'xichmach',
        targetX: 190,
        targetY: 600,
        label: 'Truyền Tống → Xích Mạch Quốc',
      },
    ],
    enemyPool: ['shadow_wolf', 'blood_bat', 'bone_archer'],
    bossId: 'boss_nine_tail',
  },

  xichmach: {
    id: 'xichmach',
    name: 'Xích Mạch Quốc',
    regionTitle: 'Vòng 3 · Nguyên Anh - Long Đạo',
    subtitle: 'Hỏa Diệm Sơn Mạch & Dung Nham Liệt Hỏa',
    width: 1900,
    height: 1200,
    groundY: 600,
    biome: 'volcano',
    recommendedRealmIndex: 6,
    recommendedText: 'Nguyên Anh - Long Đạo',
    worldMapPos: { x: 17, y: 45 },
    connections: ['lacnguyen', 'utrach', 'hanphach'],
    props: buildBiomeProps('volcano', 1900, 1200),
    portals: [
      {
        x: 120,
        y: 600,
        targetMap: 'utrach',
        targetX: 1650,
        targetY: 600,
        label: '← Về U Trạch Quốc',
      },
      {
        x: 1770,
        y: 600,
        targetMap: 'hanphach',
        targetX: 190,
        targetY: 600,
        label: 'Truyền Tống → Hàn Phách Quốc',
      },
    ],
    enemyPool: ['lava_golem', 'fire_demon'],
    bossId: 'boss_volcano',
  },

  hanphach: {
    id: 'hanphach',
    name: 'Hàn Phách Quốc',
    regionTitle: 'Vòng 4 · Hậu Thổ - Quy Khư Tiên Đế',
    subtitle: 'Cực Bắc Băng Nguyên · Tuyết Sơn & Ma Long',
    width: 1900,
    height: 1200,
    groundY: 600,
    biome: 'snow',
    recommendedRealmIndex: 9,
    recommendedText: 'Hậu Thổ - Quy Khư',
    worldMapPos: { x: 35, y: 80 },
    connections: ['lacnguyen', 'xichmach'],
    props: buildBiomeProps('snow', 1900, 1200),
    portals: [
      {
        x: 120,
        y: 600,
        targetMap: 'xichmach',
        targetX: 1650,
        targetY: 600,
        label: '← Về Xích Mạch Quốc',
      },
    ],
    enemyPool: ['ice_wraith', 'thunder_guard'],
    bossId: 'boss_dragon',
  },
};

export const MAP_LIST: MapDefinition[] = [
  MAPS.thanhvan,
  MAPS.lacnguyen,
  MAPS.utrach,
  MAPS.xichmach,
  MAPS.hanphach,
];
