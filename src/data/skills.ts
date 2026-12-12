import { CULTIVATION_PATHS } from './paths';
import type { CultivationPath, SkillDefinition, SkillSlotIndex } from '../types';

export const BASE_SKILLS: SkillDefinition[] = [
  {
    slot: 1,
    altKey: 'J',
    id: 'sword_combo',
    name: 'Kiếm Khí Trảm',
    icon: '⚔️',
    description: 'Liên hoàn 3 thức kiếm chém mục tiêu khóa + phóng kiếm khí. Không tốn Linh Lực.',
    mpCost: 0,
    cooldown: 0,
    unlockRealm: 0, // Thối Thể Cảnh
    color: '#38bdf8',
  },
  {
    slot: 2,
    altKey: 'K',
    id: 'ten_thousand_swords',
    name: 'Vạn Kiếm Quy Tông',
    icon: '🗡️',
    description: 'Phóng loạt 5 đạo kiếm quang xuyên thấu tới mục tiêu khóa & quái trên đường.',
    mpCost: 18,
    cooldown: 3.0,
    unlockRealm: 0, // Thối Thể Cảnh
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
    unlockRealm: 0, // Thối Thể Cảnh
    color: '#4ade80',
  },
  {
    slot: 4,
    altKey: 'U',
    id: 'taiji_sword_array',
    name: 'Thái Cực Kiếm Trận',
    icon: '🌩️',
    description: 'Giáng kiếm trận thiên lôi xuống mục tiêu khóa, gây 265% sát thương AOE diện rộng.',
    mpCost: 34,
    cooldown: 6.0,
    unlockRealm: 1, // Luyện Khí Cảnh
    color: '#c084fc',
  },
  {
    slot: 5,
    altKey: 'I',
    id: 'sword_god_ascension',
    name: 'Kiếm Ý Hóa Thần',
    icon: '🔥',
    description: 'Bộc phát chân thân 12s: +75% Công, +35% Tốc Đánh, +25% Hội Tâm & phi kiếm hộ thể!',
    mpCost: 48,
    cooldown: 17,
    unlockRealm: 2, // Trúc Cơ Cảnh
    color: '#facc15',
  },
];

export function getSkillsForPath(path: CultivationPath): SkillDefinition[] {
  const pathDef = CULTIVATION_PATHS[path];
  return BASE_SKILLS.map((base) => {
    const ov = pathDef.skillOverrides[base.slot];
    return {
      ...base,
      name: ov.name,
      icon: ov.icon,
      description: ov.description,
      color: ov.color,
    };
  });
}

export function getSkillForPath(path: CultivationPath, slot: SkillSlotIndex): SkillDefinition {
  return getSkillsForPath(path).find((s) => s.slot === slot)!;
}
