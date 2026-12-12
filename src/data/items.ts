import type { ShopItem } from '../types';

export const SHOP_ITEMS: ShopItem[] = [
  // === PHI KIẾM / THẦN BINH ===
  {
    id: 'swd_qingfeng',
    name: 'Thanh Phong Linh Kiếm',
    category: 'sword',
    rarity: 'common',
    price: 75,
    icon: '🗡️',
    description: 'Phi kiếm nhập môn rèn từ tinh thiết, ánh kiếm sắc bén.',
    bonus: { atk: 16, critChance: 0.04 },
    visual: { swordBlade: '#67e8f9', swordGlow: '#22d3ee' },
  },
  {
    id: 'swd_blood_dragon',
    name: 'Huyết Long Chiến Đao',
    category: 'sword',
    rarity: 'rare',
    price: 260,
    icon: '⚔️',
    description: 'Thần binh rèn từ tinh huyết giao long, xuất chiêu nhanh và hút máu.',
    minRealm: 2, // Trúc Cơ
    bonus: { atk: 42, attackSpeed: 0.14, lifeSteal: 0.05 },
    visual: { swordBlade: '#fda4af', swordGlow: '#f43f5e' },
  },
  {
    id: 'swd_purple_thunder',
    name: 'Tử Lôi Tru Tiên Kiếm',
    category: 'sword',
    rarity: 'epic',
    price: 780,
    icon: '⚡',
    description: 'Ẩn chứa cửu tiêu thần lôi, chí mạng và kiếm khí hủy diệt.',
    minRealm: 5, // Kim Đan
    bonus: { atk: 115, critChance: 0.14, attackSpeed: 0.22, lifeSteal: 0.07 },
    visual: { swordBlade: '#e9d5ff', swordGlow: '#a855f7' },
  },
  {
    id: 'swd_immortal_emperor',
    name: 'Quy Khư Tiên Đế Kiếm',
    category: 'sword',
    rarity: 'legendary',
    price: 2400,
    icon: '✨',
    description: 'Chí tôn thần kiếm khai thiên tích địa, uy lực rung chuyển Cửu Trùng Thiên.',
    minRealm: 9, // Hậu Thổ
    bonus: { atk: 320, critChance: 0.24, attackSpeed: 0.32, lifeSteal: 0.12 },
    visual: { swordBlade: '#fef08a', swordGlow: '#f59e0b' },
  },

  // === ĐẠO BÀO / TIÊN GIÁP ===
  {
    id: 'rob_azure_lotus',
    name: 'Thanh Liên Đạo Bào',
    category: 'robe',
    rarity: 'common',
    price: 70,
    icon: '🥋',
    description: 'Đạo bào dệt từ tơ thanh liên, tăng máu và tốc độ ngự kiếm.',
    bonus: { def: 7, maxHp: 75, moveSpeed: 18 },
    visual: { robePrimary: '#0e7490', robeTrim: '#67e8f9' },
  },
  {
    id: 'rob_black_tortoise',
    name: 'Huyền Vũ Chiến Giáp',
    category: 'robe',
    rarity: 'rare',
    price: 290,
    icon: '🛡️',
    description: 'Tiên giáp Huyền Vũ kiên cố chống đỡ yêu khí U Minh Cốc.',
    minRealm: 3, // Thần Hồn
    bonus: { def: 24, maxHp: 240, maxMp: 60 },
    visual: { robePrimary: '#1e1b4b', robeTrim: '#818cf8' },
  },
  {
    id: 'rob_crimson_phoenix',
    name: 'Chu Tước Liệt Diễm Bào',
    category: 'robe',
    rarity: 'epic',
    price: 840,
    icon: '🔥',
    description: 'Khoác lửa Chu Tước tăng mạnh Sinh Lực, Linh Lực và tốc độ bay.',
    minRealm: 6, // Nguyên Anh
    bonus: { def: 52, maxHp: 620, maxMp: 170, moveSpeed: 36 },
    visual: { robePrimary: '#7f1d1d', robeTrim: '#fbbf24' },
  },
  {
    id: 'rob_nine_heavens',
    name: 'Thương Khung Tiên Đế Bào',
    category: 'robe',
    rarity: 'legendary',
    price: 2600,
    icon: '👑',
    description: 'Pháp y tối thượng của bậc Chân Tiên, bất hoại giữa Thiên Kiếp.',
    minRealm: 10, // Thương Hải
    bonus: { def: 130, maxHp: 1800, maxMp: 450, moveSpeed: 48 },
    visual: { robePrimary: '#f8fafc', robeTrim: '#f59e0b' },
  },

  // === PHÁP BẢO ===
  {
    id: 'rel_jade_gourd',
    name: 'Hồ Lô Tụ Linh',
    category: 'relic',
    rarity: 'common',
    price: 95,
    icon: '🍶',
    description: 'Pháp bảo xoay sau lưng, tăng Linh Lực và tốc xuất chiêu.',
    bonus: { maxMp: 65, attackSpeed: 0.1, moveSpeed: 16 },
    visual: { relicColor: '#4ade80', relicShape: 'gourd' },
  },
  {
    id: 'rel_bagua_mirror',
    name: 'Kính Bát Quái Thái Cực',
    category: 'relic',
    rarity: 'rare',
    price: 350,
    icon: '☯️',
    description: 'Trận đồ Bát Quái hộ thân tăng cả Công, Giáp và Hội Tâm.',
    minRealm: 3, // Thần Hồn
    bonus: { atk: 32, def: 18, critChance: 0.1, maxMp: 95 },
    visual: { relicColor: '#38bdf8', relicShape: 'bagua' },
  },
  {
    id: 'rel_blood_lotus',
    name: 'Huyết Liên Ma Đỉnh',
    category: 'relic',
    rarity: 'epic',
    price: 920,
    icon: '🪷',
    description: 'Đài sen ma hỏa xoay quanh đạo sĩ, hút sinh lực yêu thú cực mạnh.',
    minRealm: 7, // Hóa Thần
    bonus: { atk: 90, maxHp: 460, critChance: 0.14, lifeSteal: 0.09 },
    visual: { relicColor: '#f43f5e', relicShape: 'lotus' },
  },
  {
    id: 'rel_chaos_pearl',
    name: 'Luân Hồi Hỗn Độn Châu',
    category: 'relic',
    rarity: 'legendary',
    price: 2900,
    icon: '🔮',
    description: 'Chí bảo Luân Hồi, nâng toàn diện chiến lực lên đỉnh cao Tiên Đế.',
    minRealm: 11, // Luân Hồi
    bonus: {
      atk: 210,
      def: 85,
      maxHp: 1200,
      maxMp: 550,
      critChance: 0.2,
      moveSpeed: 36,
      lifeSteal: 0.1,
    },
    visual: { relicColor: '#facc15', relicShape: 'orb' },
  },

  // === ĐAN DƯỢC ===
  {
    id: 'elx_1',
    name: 'Hồi Nguyên Linh Đan (x1)',
    category: 'consumable',
    rarity: 'common',
    price: 25,
    icon: '💊',
    description: 'Phím Q uống ngay: hồi tức thì 60% Sinh Lực & 60% Linh Lực.',
    consumableEffect: { type: 'elixir', amount: 1 },
  },
  {
    id: 'elx_5',
    name: 'Bình 5 Viên Linh Đan',
    category: 'consumable',
    rarity: 'rare',
    price: 105,
    icon: '🧪',
    description: 'Mua gói 5 viên Linh Đan tiết kiệm cho chuyến cày Boss dài hơi.',
    consumableEffect: { type: 'elixir', amount: 5 },
  },
  {
    id: 'elx_15',
    name: 'Hộp 15 Viên Tiên Đan',
    category: 'consumable',
    rarity: 'epic',
    price: 275,
    icon: '🏺',
    description: 'Gói 15 viên Linh Đan đại hạ giá cho cao thủ treo Auto Tu Luyện.',
    consumableEffect: { type: 'elixir', amount: 15 },
  },
];

export const ITEM_MAP = new Map<string, ShopItem>(
  SHOP_ITEMS.map((item) => [item.id, item])
);
