export type CultivationPath = 'tien' | 'ma' | 'yeu';
export type EquipmentSlot = 'weapon' | 'armor' | 'pendant' | 'relic' | 'mount' | 'boots';
export type ItemCategory = EquipmentSlot | 'consumable';
export type StatKey = 'hp' | 'mp' | 'atk' | 'def' | 'crit';
export type SkillSlotIndex = 1 | 2 | 3 | 4 | 5 | 6;
export type MapId = 'thanhvan' | 'lacnguyen' | 'utrach' | 'xichmach' | 'hanphach';

export type SkillBehavior =
  | 'combo'
  | 'fan_swords'
  | 'demon_claw'
  | 'fire_barrage'
  | 'meditate'
  | 'sword_rain'
  | 'blood_thunder'
  | 'lava_spikes'
  | 'ice_nova'
  | 'shadow_blink'
  | 'fox_tornado'
  | 'ascend';

export interface PathSkillSpec {
  slot: SkillSlotIndex;
  altKey: string;
  id: string;
  behavior: SkillBehavior;
  name: string;
  description: string;
  mpCost: number;
  cooldown: number;
  unlockRealm: number;
  color: string;
  pixelIcon: string;
}

export interface PathDefinition {
  id: CultivationPath;
  name: string;
  title: string;
  tagline: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  hairColor: string;
  hairHighlight: string;
  eyeColor: string;
  robeBase: string;
  robeTrim: string;
  perks: string[];
  bonuses: {
    hpMult: number;
    mpMult: number;
    atkMult: number;
    defMult: number;
    critBonus: number;
    attackSpeedBonus: number;
    moveSpeedBonus: number;
    lifeStealBonus: number;
    mpRegenMult: number;
  };
  skills: PathSkillSpec[];
}

export interface RealmDefinition {
  index: number;
  name: string;
  shortName: string;
  tuViRequired: number;
  color: string;
  auraColor: string;
  bonusHp: number;
  bonusMp: number;
  bonusAtk: number;
  bonusDef: number;
  orbitSwords: number;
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
  primary: string;
  secondary: string;
  glow?: string;
  shape?: 'sword' | 'blade' | 'robe' | 'pendant' | 'gourd' | 'bagua' | 'lotus' | 'orb' | 'mount_sword' | 'mount_cloud' | 'mount_lotus' | 'boots' | 'elixir';
}

export interface ShopItem {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  price: number;
  description: string;
  minRealm?: number;
  bonus?: ItemBonus;
  visual: ItemVisual;
  consumableEffect?: {
    type: 'elixir';
    amount: number;
  };
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'grass' | 'stone' | 'jade' | 'lava' | 'ice';
}

export interface Portal {
  x: number;
  y: number;
  targetMap: MapId;
  targetX: number;
  targetY: number;
  label: string;
}

export interface MapNpc {
  id: 'elder';
  name: string;
  title: string;
  x: number;
  y: number;
}

export type FacingDir = 0 | 1 | 2 | 3; // 0=down, 1=up, 2=left, 3=right

export interface MapProp {
  x: number;
  y: number;
  sheet: 'nature' | 'house';
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  scale: number;
  solidRadius?: number;
}

export interface MapDefinition {
  id: MapId;
  name: string;
  regionTitle: string;
  subtitle: string;
  width: number;
  height: number;
  groundY: number;
  safeZone?: { x: number; y: number; r: number };
  biome: 'bamboo' | 'meadow' | 'swamp' | 'volcano' | 'snow';
  recommendedRealmIndex: number;
  recommendedText: string;
  worldMapPos: { x: number; y: number };
  connections: MapId[];
  props: MapProp[];
  portals: Portal[];
  npc?: MapNpc;
  enemyPool: string[];
  bossId: string;
}

export type EnemyVisualKind =
  | 'fox'
  | 'bandit'
  | 'wolf'
  | 'bat'
  | 'skeleton'
  | 'lava_golem'
  | 'fire_demon'
  | 'ice_wraith'
  | 'thunder_guard'
  | 'boss_fox'
  | 'boss_volcano'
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
  tuVi: number;
  tiemNang: number;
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
  mpRegenMult: number;
}

export interface PlayerState {
  accountId: string;
  characterName: string;
  path: CultivationPath;

  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  dir: FacingDir;
  onGround: boolean;
  flying: boolean;
  meditating: boolean;
  autoFarm: boolean;
  mapId: MapId;

  realmIndex: number;
  tuVi: number;
  tiemNang: number;
  spiritStones: number;
  hp: number;
  mp: number;
  elixirs: number;

  allocated: Record<StatKey, number>;
  equipment: Record<EquipmentSlot, string | null>;
  ownedItems: string[];

  kills: number;
  bossKills: number;
  killsSinceBoss: number;

  targetEnemyUid: number | null;
  comboStep: 0 | 1 | 2;
  comboResetTimer: number;
  attackTimer: number;
  attackAnimTimer: number;
  hurtAnimTimer: number;
  invulnTimer: number;
  shieldTimer: number; // Yêu Đạo shield buff
  ascendTimer: number;
  ascendTick: number;
  tribulationTimer: number;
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
  dir: FacingDir;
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
  freezeTimer: number; // Slow/freeze from Ice Nova
  knockVx: number;
  patrolDir: 1 | -1;
  patrolTimer: number;
  animTime: number;
}

export interface Projectile {
  uid: number;
  fromPlayer: boolean;
  kind: 'sword_qi' | 'flying_sword' | 'demon_claw' | 'fire_orb' | 'enemy_orb' | 'boss_flame';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  damage: number;
  color: string;
  secondaryColor?: string;
  life: number;
  maxLife: number;
  pierce?: number;
  aoeRadius?: number;
  pullStrength?: number;
  hitUids?: Set<number>;
  isCrit?: boolean;
}

export interface PixelVfxEvent {
  kind:
    | 'slash'
    | 'circular_slash'
    | 'claw'
    | 'lightning'
    | 'sword_rain'
    | 'ice_nova'
    | 'lava_spike'
    | 'tornado'
    | 'formation'
    | 'blink_afterimage'
    | 'explosion';
  x: number;
  y: number;
  angle?: number;
  facing?: 1 | -1;
  radius: number;
  color: string;
  secondaryColor?: string;
  life: number;
  maxLife: number;
  tickTimer?: number;
  damagePerTick?: number;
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

export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface AccountSaveFile {
  version: 4;
  accountId: string;
  username: string;
  passwordHash: string;
  characterName: string;
  path: CultivationPath;
  updatedAt: number;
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
