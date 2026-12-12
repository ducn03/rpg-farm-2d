import type { CultivationPath, PathDefinition } from '../types';

export const CULTIVATION_PATHS: Record<CultivationPath, PathDefinition> = {
  tien: {
    id: 'tien',
    name: 'Tiên Đạo',
    title: 'Thanh Vân Kiếm Tiên',
    tagline: 'Ngự Kiếm Thanh Phong · Chính Đạo Trường Sinh',
    description:
      'Tu luyện linh khí trời đất, xuất kiếm nhanh như chớp, hồi phục Linh Lực vượt trội và ngự kiếm bay lượn tự do.',
    primaryColor: '#38bdf8',
    accentColor: '#fde047',
    auraColor: '#22d3ee',
    perks: ['+15% Tốc Xuất Kiếm', '+12% Tốc Ngự Kiếm', '+25% Tốc Hồi Linh Lực (KI)'],
    bonuses: {
      hpMult: 1.0,
      mpMult: 1.18,
      atkMult: 1.04,
      defMult: 1.05,
      critBonus: 0.04,
      attackSpeedBonus: 0.15,
      moveSpeedBonus: 26,
      lifeStealBonus: 0,
      mpRegenMult: 1.25,
    },
    skillOverrides: {
      1: {
        name: 'Thanh Vân Trảm',
        icon: '⚔️',
        description: 'Liên hoàn 3 thức kiếm thanh phong + phóng kiếm khí xanh ngọc.',
        color: '#38bdf8',
      },
      2: {
        name: 'Vạn Kiếm Quy Tông',
        icon: '🗡️',
        description: 'Phóng 5 thanh phi kiếm linh quang xuyên thấu kẻ địch.',
        color: '#22d3ee',
      },
      3: {
        name: 'Tụ Linh Tĩnh Tâm',
        icon: '☯️',
        description: 'Bật trận Bát Quái tụ linh khí, hồi nhanh HP & KI.',
        color: '#4ade80',
      },
      4: {
        name: 'Thái Cực Kiếm Trận',
        icon: '🌩️',
        description: 'Giáng thiên lôi kiếm trận AOE hủy diệt mục tiêu khóa.',
        color: '#60a5fa',
      },
      5: {
        name: 'Tiên Kiếm Hóa Thần',
        icon: '✨',
        description: 'Hào quang Kim Tiên 12s: +75% Công, +35% Tốc Đánh & phi kiếm hộ thể!',
        color: '#fde047',
      },
    },
  },

  ma: {
    id: 'ma',
    name: 'Ma Đạo',
    title: 'Huyết Sát Ma Tôn',
    tagline: 'Sát Phạt Quyết Đoán · Hấp Huyết Thành Ma',
    description:
      'Lấy sát chứng đạo, công kích bạo liệt, tỷ lệ Hội Tâm (Chí Mạng) cực cao kèm khả năng hút sinh lực bẩm sinh.',
    primaryColor: '#f43f5e',
    accentColor: '#c084fc',
    auraColor: '#e11d48',
    perks: ['+18% Kiếm Công (ATK)', '+10% Hội Tâm (CRIT)', '+8% Hút Sinh Lực Bẩm Sinh'],
    bonuses: {
      hpMult: 0.96,
      mpMult: 1.02,
      atkMult: 1.18,
      defMult: 0.95,
      critBonus: 0.1,
      attackSpeedBonus: 0.08,
      moveSpeedBonus: 18,
      lifeStealBonus: 0.08,
      mpRegenMult: 1.0,
    },
    skillOverrides: {
      1: {
        name: 'Huyết Ma Trảm',
        icon: '🩸',
        description: 'Liên hoàn 3 thức huyết đao cuồng sát + phóng ma khí đỏ tía.',
        color: '#f43f5e',
      },
      2: {
        name: 'Vạn Quỷ Phệ Hồn',
        icon: '🦇',
        description: 'Phóng 5 luồng huyết nhận ma khí xuyên phá hồn phách yêu thú.',
        color: '#e879f9',
      },
      3: {
        name: 'Hấp Tinh Ma Công',
        icon: '🌑',
        description: 'Vận chuyển Ma Trận hấp thu thiên địa linh khí hồi HP & KI.',
        color: '#c084fc',
      },
      4: {
        name: 'Huyết Sát Ma Trận',
        icon: '☄️',
        description: 'Giáng Huyết Ma Lôi Trụ nổ lan AOE xuống mục tiêu khóa.',
        color: '#f43f5e',
      },
      5: {
        name: 'Ma Tôn Giáng Thế',
        icon: '😈',
        description: 'Bộc phát Ma Tôn Pháp Tướng 12s: +75% Công, hút máu cuồng bạo!',
        color: '#fb7185',
      },
    },
  },

  yeu: {
    id: 'yeu',
    name: 'Yêu Đạo',
    title: 'Hoang Cổ Yêu Hoàng',
    tagline: 'Nhục Thân Bất Hoại · Yêu Hỏa Phần Thiên',
    description:
      'Kế thừa huyết mạch Hoang Cổ Yêu Thú, Sinh Lực và Hộ Thể vượt trội, trụ vững giữa bầy Đại Yêu và càn quét diện rộng.',
    primaryColor: '#f97316',
    accentColor: '#facc15',
    auraColor: '#ea580c',
    perks: ['+28% Sinh Lực Tối Đa', '+22% Hộ Thể (DEF)', '+8% Công & Kháng Đòn Mạnh'],
    bonuses: {
      hpMult: 1.28,
      mpMult: 1.0,
      atkMult: 1.08,
      defMult: 1.22,
      critBonus: 0.05,
      attackSpeedBonus: 0.04,
      moveSpeedBonus: 12,
      lifeStealBonus: 0.04,
      mpRegenMult: 1.05,
    },
    skillOverrides: {
      1: {
        name: 'Yêu Hoàng Trảm',
        icon: '🔥',
        description: 'Liên hoàn 3 thức đại kiếm hoang cổ + sóng yêu hỏa thiêu đốt.',
        color: '#f97316',
      },
      2: {
        name: 'Yêu Hỏa Liên Châu',
        icon: '☄️',
        description: 'Phóng 5 đạo yêu hỏa thương xuyên thủng hàng loạt mục tiêu.',
        color: '#fb923c',
      },
      3: {
        name: 'Yêu Đan Tụ Khí',
        icon: '🟠',
        description: 'Vận chuyển Yêu Đan nội tức, phục hồi mạnh Sinh Lực & Yêu Khí.',
        color: '#facc15',
      },
      4: {
        name: 'Hoang Cổ Yêu Trận',
        icon: '🌋',
        description: 'Triệu hồi Thiên Hỏa Yêu Lôi giáng xuống mục tiêu gây sát thương AOE.',
        color: '#fb923c',
      },
      5: {
        name: 'Yêu Hoàng Chân Thân',
        icon: '👑',
        description: 'Bộc phát Yêu Hoàng Chân Thân 12s: hào quang lửa vàng bất khả xâm phạm!',
        color: '#facc15',
      },
    },
  },
};

export const PATH_LIST: PathDefinition[] = [
  CULTIVATION_PATHS.tien,
  CULTIVATION_PATHS.ma,
  CULTIVATION_PATHS.yeu,
];
