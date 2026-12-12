import type { SkillDefinition, SkillKey } from '../types';

export const SKILLS: SkillDefinition[] = [
  {
    key: 'Q',
    id: 'whirlwind',
    name: 'Xoáy Kiếm',
    icon: '🌀',
    description: 'Chém xoay 360° gây 185% sát thương và đẩy lùi quái xung quanh.',
    mpCost: 14,
    cooldown: 3.5,
    unlockLevel: 1,
    color: '#38bdf8',
  },
  {
    key: 'SHIFT',
    id: 'shadow_dash',
    name: 'Lướt Bóng',
    icon: '💨',
    description: 'Lướt nhanh về hướng trỏ (Shift hoặc Chuột phải), bất tử 0.35s và chém xuyên quái.',
    mpCost: 12,
    cooldown: 4.5,
    unlockLevel: 1,
    color: '#a78bfa',
  },
  {
    key: 'E',
    id: 'fireball',
    name: 'Cầu Lửa',
    icon: '🔥',
    description: 'Bắn cầu lửa nổ lan AOE gây 220% sát thương phép quanh điểm nổ.',
    mpCost: 22,
    cooldown: 5.5,
    unlockLevel: 2,
    color: '#fb923c',
  },
  {
    key: 'R',
    id: 'blade_storm',
    name: 'Bão Kiếm',
    icon: '⚡',
    description: 'Triệu hồi vòng kiếm xoay quanh bản thân 4.5s, càn quét diện rộng + hút máu.',
    mpCost: 38,
    cooldown: 14,
    unlockLevel: 3,
    color: '#facc15',
  },
];

export const SKILL_MAP = new Map<SkillKey, SkillDefinition>(
  SKILLS.map((s) => [s.key, s])
);
