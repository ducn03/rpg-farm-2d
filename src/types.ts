export type EquipmentSlot = 'weapon' | 'armor' | 'accessory';
export type ItemCategory = EquipmentSlot | 'consumable';
export type StatKey = 'str' | 'vit' | 'agi' | 'int';
export type SkillKey = 'Q' | 'SHIFT' | 'E' | 'R';

export interface Vec2 {
  x: number;
  y: number;
}

export interface ItemBonus {
  atk?: number;
  def?: number;
  maxHp?: number;
  maxMp?: number;
  critChance?: number; // 0..1
  moveSpeed?: number;
  attackSpeed?: number; // multiplier bonus, e.g. 0.15 = +15%
  lifeSteal?: number; // 0..1
}

export interface ShopItem {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  price: number;
  icon: string;
  description: string;
  minLevel?: number;
  bonus?: ItemBonus;
  consumableEffect?: {
    type: 'hp_potion' | 'mp_potion';
    amount: number;
  };
}

export interface SkillDefinition {
  key: SkillKey;
  id: string;
  name: string;
  icon: string;
  description: string;
  mpCost: number;
  cooldown: number; // seconds
  unlockLevel: number;
  color: string;
}

export interface EnemyTemplate {
  id: string;
  name: string;
  zone: 1 | 2 | 3;
  isBoss?: boolean;
  minDist: number;
  maxDist: number;
  radius: number;
  color: string;
  accentColor: string;
  hp: number;
  atk: number;
  def: number;
  speed: number;
  exp: number;
  goldMin: number;
  goldMax: number;
  ranged?: boolean;
  attackRange: number;
  attackCooldown: number;
}

export interface PlayerStats {
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
  critChance: number;
  critMult: number;
  moveSpeed: number;
  attackSpeed: number;
  lifeSteal: number;
  magicPower: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  facingAngle: number;
  level: number;
  exp: number;
  expToNext: number;
  gold: number;
  hp: number;
  mp: number;
  statPoints: number;
  allocated: Record<StatKey, number>;
  equipment: Record<EquipmentSlot, string | null>;
  ownedItems: string[];
  hpPotions: number;
  mpPotions: number;
  kills: number;
  bossKills: number;
  killsSinceBoss: number;
  // Runtime timers
  attackTimer: number;
  attackSwingTimer: number;
  attackSwingAngle: number;
  invulnTimer: number;
  dashTimer: number;
  dashVx: number;
  dashVy: number;
  bladeStormTimer: number;
  bladeStormTick: number;
  skillCooldowns: Record<SkillKey, number>;
}

export interface EnemyEntity {
  uid: number;
  templateId: string;
  name: string;
  isBoss: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  accentColor: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  exp: number;
  gold: number;
  ranged: boolean;
  attackRange: number;
  attackCooldown: number;
  attackTimer: number;
  hitFlash: number;
  knockVx: number;
  knockVy: number;
  wanderAngle: number;
  wanderTimer: number;
}

export interface Projectile {
  uid: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  life: number;
  maxLife: number;
  aoeRadius?: number;
  isCrit?: boolean;
}

export interface LootDrop {
  uid: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'gold' | 'hp_orb' | 'mp_orb';
  value: number;
  life: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  angle: number;
  arc: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface WorldProp {
  x: number;
  y: number;
  radius: number;
  kind: 'tree' | 'rock' | 'pillar' | 'lamp';
}

export interface SaveData {
  version: number;
  level: number;
  exp: number;
  gold: number;
  statPoints: number;
  allocated: Record<StatKey, number>;
  equipment: Record<EquipmentSlot, string | null>;
  ownedItems: string[];
  hpPotions: number;
  mpPotions: number;
  kills: number;
  bossKills: number;
  killsSinceBoss: number;
}
