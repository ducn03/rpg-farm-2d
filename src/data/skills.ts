import type { SkillDefinition, SkillSlotIndex } from '../types';

export const SKILLS: SkillDefinition[] = [
  {
    slot: 1,
    altKey: 'J',
    id: 'sword_combo',
    name: 'Kiếm Khí Trảm',
    icon: '⚔️',
    description: 'Liên hoàn 3 thức kiếm chém mục tiêu khóa + phóng kiếm khí. Không tốn Linh Lực.',
    mpCost: 0,
    cooldown: 0,
    unlockRealm: 0,
    color: '#38bdf8',
  },
  {
    slot: 2,
    altKey: 'K',
    id: 'ten_thousand_swords',
    name: 'Vạn Kiếm Quy Tông',
    icon: '🗡️',
    description: 'Phóng loạt 5 thanh phi kiếm xuyên thấu thẳng tới mục tiêu khóa & quái trên đường.',
    mpCost: 18,
    cooldown: 3.2,
    unlockRealm: 0,
    color: '#22d3ee',
  },
  {
    slot: 3,
    altKey: 'L',
    id: 'meditate',
    name: 'Tụ Linh Tĩnh Tâm',
    icon: '☯️',
    description: 'Bật/Tắt vận công gồng Linh Khí (kiểu NRO): hồi nhanh Sinh Lực & Linh Lực.',
    mpCost: 0,
    cooldown: 0.5,
    unlockRealm: 0,
    color: '#4ade80',
  },
  {
    slot: 4,
    altKey: 'U',
    id: 'taiji_sword_array',
    name: 'Thái Cực Kiếm Trận',
    icon: '🌩️',
    description: 'Giáng kiếm trận thiên lôi xuống mục tiêu khóa, gây 260% sát thương AOE diện rộng.',
    mpCost: 34,
    cooldown: 6.5,
    unlockRealm: 1,
    color: '#c084fc',
  },
  {
    slot: 5,
    altKey: 'I',
    id: 'sword_god_ascension',
    name: 'Kiếm Ý Hóa Thần',
    icon: '🔥',
    description: 'Bùng phát hào quang Tiên Đế 12s: +75% Công, +35% Tốc Đánh, +25% Chí Mạng & kiếm hộ thể tự chém!',
    mpCost: 48,
    cooldown: 18,
    unlockRealm: 2,
    color: '#facc15',
  },
];

export const SKILL_MAP = new Map<SkillSlotIndex, SkillDefinition>(
  SKILLS.map((s) => [s.slot, s])
);
