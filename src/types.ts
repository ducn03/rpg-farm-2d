export type EquipmentSlot = 'sword' | 'robe' | 'relic';
export type ItemCategory = EquipmentSlot | 'consumable';
export type StatKey = 'hp' | 'mp' | 'atk' | 'def' | 'crit';
export type SkillSlotIndex = 1 | 2 | 3 | 4 | 5;
export type MapId = 'qingyun' | 'youming' | 'tianjie';

export interface RealmDefinition {
  index: number;
  name: string;
  shortName: string;
  tuViRequired: number; // Cultivation XP required to attempt breakthrough
  color: string;
  auraColor: string;
  bonusHp: number;
  bonusMp: number;
  bonusAtk: number;
  bonusDef: number;
  orbitSwords: number; // Cosmetic + passive spirit swords hovering behind hero
}

export interface ItemBonus {
  atk?: number;
  def?: number;
  maxHp?: number;
  maxMp?: number;
  critChance?: number;
  moveSpeed?: number;
  attackSpeed?: number;
  lifeSteal?: number;
}

export interface ItemVisual {
  swordBlade?: string;
  swordGlow?: string;
  robePrimary?: string;
  robeTrim?: string;
  relicColor?: string;
  relicShape?: 'orb' | 'gourd' | 'bagua' | 'lotus';
}

export interface ShopItem {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  price: number;
  icon: string;
  description: string;
  minRealm?: number;
  bonus?: ItemBonus;
  visual?: ItemVisual;
  consumableEffect?: {
    type: 'elixir';
    amount: number;
  };
}

export interface SkillDefinition {
  slot: SkillSlotIndex;
  altKey: string;
  id: string;
  name: string;
  icon: string;
  description: string;
  mpCost: number;
  cooldown: number;
  unlockRealm: number;
  color: string;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay?: boolean;
  style?: 'grass' | 'stone' | 'jade' | 'cloud';
}

export interface Portal {
  x: number;
  y: number;
  targetMap: MapId;
  targetX: number;
  targetY: number;
  label: string;
  minRealm?: number;
}

export interface MapNpc {
  id: 'elder';
  name: string;
  title: string;
  x: number;
  y: number;
}

export interface MapDefinition {
  id: MapId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  groundY: number;
  safeZoneMaxX?: number; // Left side safe village sanctuary
  bgImage: string;
  skyTop: string;
  skyBottom: string;
  ambientColor: string;
  platforms: Platform[];
  portals: Portal[];
  npc?: MapNpc;
  enemyPool: string[];
  bossId: string;
  recommendedRealm: string;
}

export type EnemyVisualKind =
  | 'fox'
  | 'bandit'
  | 'wolf'
  | 'bat'
  | 'skeleton'
  | 'dragon_guard'
  | 'demon_general'
  | 'boss_fox'
  | 'boss_dragon';

export interface EnemyTemplate {
  id: string;
  name: string;
  visual: EnemyVisualKind;
  isBoss?: boolean;
  flying?: boolean;
  width: number;
  height: number;
  color: string;
  accentColor: string;
  hp: number;
  atk: number;
  def: number;
  speed: number;
  tuVi: number; // Cultivation power gained on kill
  tiemNang: number; // Potential points gained on kill
  spiritStonesMin: number;
  spiritStonesMax: number;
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
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  flying: boolean;
  meditating: boolean;
  autoFarm: boolean;
  mapId: MapId;

  realmIndex: number;
  tuVi: number;
  tiemNang: number; // Spendable potential points (NRO style!)
  spiritStones: number; // Linh Thạch (currency)
  hp: number;
  mp: number;
  elixirs: number; // Linh Đan (NRO Đậu Thần!)

  allocated: Record<StatKey, number>;
  equipment: Record<EquipmentSlot, string | null>;
  ownedItems: string[];

  kills: number;
  bossKills: number;
  killsSinceBoss: number;

  // Combat & Animation timers
  targetEnemyUid: number | null;
  comboStep: 0 | 1 | 2;
  comboResetTimer: number;
  attackTimer: number;
  attackAnimTimer: number;
  invulnTimer: number;
  ascendTimer: number; // Skill 5: Kiếm Ý Hóa Thần buff duration
  ascendTick: number;
  tribulationTimer: number; // Visual lightning effect on breakthrough
  walkCycle: number;
  skillCooldowns: Record<SkillSlotIndex, number>;
}

export interface EnemyEntity {
  uid: number;
  templateId: string;
  name: string;
  visual: EnemyVisualKind;
  isBoss: boolean;
  flying: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  width: number;
  height: number;
  color: string;
  accentColor: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  tuVi: number;
  tiemNang: number;
  spiritStones: number;
  ranged: boolean;
  attackRange: number;
  attackCooldown: number;
  attackTimer: number;
  hitFlash: number;
  knockVx: number;
  patrolDir: 1 | -1;
  patrolTimer: number;
  animTime: number;
}

export interface Projectile {
  uid: number;
  fromPlayer: boolean;
  kind: 'sword_qi' | 'flying_sword' | 'enemy_orb' | 'boss_flame';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  damage: number;
  color: string;
  life: number;
  maxLife: number;
  pierce?: number;
  hitUids?: Set<number>;
  isCrit?: boolean;
}

export interface SkyStrike {
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  isLightning?: boolean;
}

export interface LootDrop {
  uid: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'stone' | 'elixir' | 'qi_orb';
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
  gravity?: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  radius: number;
  color: string;
  style: 'slash' | 'thrust' | 'spin';
  life: number;
  maxLife: number;
}

export interface SaveData {
  version: number;
  mapId: MapId;
  realmIndex: number;
  tuVi: number;
  tiemNang: number;
  spiritStones: number;
  elixirs: number;
  allocated: Record<StatKey, number>;
  equipment: Record<EquipmentSlot, string | null>;
  ownedItems: string[];
  kills: number;
  bossKills: number;
  killsSinceBoss: number;
}
