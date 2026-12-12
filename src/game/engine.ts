import { ENEMY_TEMPLATES } from '../data/enemies';
import { ITEM_MAP } from '../data/items';
import { MAPS } from '../data/maps';
import { CULTIVATION_PATHS, getSkillForPath } from '../data/paths';
import { getRealm, REALMS } from '../data/realms';
import { sfx } from '../engine/audio';
import { saveAccountFromPlayer } from '../engine/storage';
import type {
  AccountSaveFile,
  EnemyEntity,
  EnemyTemplate,
  EquipmentSlot,
  FacingDir,
  FloatingText,
  LootDrop,
  MapDefinition,
  MapId,
  PixelParticle,
  PixelVfxEvent,
  PlayerState,
  PlayerStats,
  Projectile,
  SkillSlotIndex,
  StatKey,
} from '../types';
import { computePlayerStats, getStatUpgradeCost } from './stats';

const BOSS_KILL_THRESHOLD = 14;

export interface GameCallbacks {
  onToast: (message: string, tone?: 'info' | 'gold' | 'danger' | 'realm') => void;
  onUiDirty: () => void;
  onOpenInventory: (tab?: 'equip' | 'skills' | 'realm' | 'world' | 'settings') => void;
  onAccountLoaded: () => void;
  onLoggedOut: () => void;
}

function vectorToDir(dx: number, dy: number, fallback: FacingDir): FacingDir {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 2 : 3;
  return dy < 0 ? 1 : 0;
}

export class GameEngine {
  public player: PlayerState;
  public stats: PlayerStats;
  public enemies: EnemyEntity[] = [];
  public projectiles: Projectile[] = [];
  public vfx: PixelVfxEvent[] = [];
  public loot: LootDrop[] = [];
  public texts: FloatingText[] = [];
  public particles: PixelParticle[] = [];

  public camera = { x: 360, y: 600, shake: 0 };
  public paused = true;
  public loggedIn = false;
  public time = 0;

  private keys = new Set<string>();
  private nextUid = 1;
  private spawnTimer = 0;
  private saveTimer = 0;
  private callbacks: GameCallbacks;

  constructor(callbacks: GameCallbacks) {
    this.callbacks = callbacks;
    this.player = this.createPlaceholderPlayer();
    this.stats = computePlayerStats(this.player);
    this.player.hp = this.stats.maxHp;
    this.player.mp = this.stats.maxMp;
    this.loadMap('thanhvan', 380, 650);
  }

  public getMap(): MapDefinition {
    return MAPS[this.player.mapId];
  }

  private createPlaceholderPlayer(): PlayerState {
    return {
      accountId: '',
      characterName: 'Vô Danh',
      path: 'tien',
      x: 380,
      y: 650,
      vx: 0,
      vy: 0,
      facing: 1,
      dir: 0,
      onGround: true,
      flying: false,
      meditating: false,
      autoFarm: false,
      mapId: 'thanhvan',
      realmIndex: 0,
      tuVi: 0,
      tiemNang: 60,
      spiritStones: 80,
      hp: 140,
      mp: 90,
      elixirs: 4,
      allocated: { hp: 0, mp: 0, atk: 0, def: 0, crit: 0 },
      equipment: {
        weapon: null,
        armor: null,
        pendant: null,
        relic: null,
        mount: null,
        boots: null,
      },
      ownedItems: [],
      kills: 0,
      bossKills: 0,
      killsSinceBoss: 0,
      targetEnemyUid: null,
      comboStep: 0,
      comboResetTimer: 0,
      attackTimer: 0,
      attackAnimTimer: 0,
      hurtAnimTimer: 0,
      invulnTimer: 0,
      shieldTimer: 0,
      ascendTimer: 0,
      ascendTick: 0,
      tribulationTimer: 0,
      walkCycle: 0,
      skillCooldowns: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
    };
  }

  public loadAccount(acc: AccountSaveFile): void {
    const mapId: MapId = MAPS[acc.mapId] ? acc.mapId : 'thanhvan';
    this.player = {
      ...this.createPlaceholderPlayer(),
      accountId: acc.accountId,
      characterName: acc.characterName,
      path: acc.path,
      mapId,
      realmIndex: Math.max(0, Math.min(REALMS.length - 1, acc.realmIndex)),
      tuVi: acc.tuVi,
      tiemNang: acc.tiemNang,
      spiritStones: acc.spiritStones,
      elixirs: acc.elixirs,
      allocated: { ...acc.allocated },
      equipment: { ...this.createPlaceholderPlayer().equipment, ...acc.equipment },
      ownedItems: [...acc.ownedItems],
      kills: acc.kills,
      bossKills: acc.bossKills,
      killsSinceBoss: acc.killsSinceBoss,
    };

    this.recalcStats(true);
    const sx = mapId === 'thanhvan' ? 380 : 230;
    this.loadMap(mapId, sx, 620);
    this.loggedIn = true;
    this.paused = false;
    this.callbacks.onAccountLoaded();
    const pathName = CULTIVATION_PATHS[acc.path].name;
    this.callbacks.onToast(
      `Chào mừng ${acc.characterName} (${pathName} · ${getRealm(this.player.realmIndex).name})!`,
      'realm'
    );
  }

  public logout(): void {
    if (this.loggedIn) this.saveNow();
    this.loggedIn = false;
    this.paused = true;
    this.clearInputs();
    this.callbacks.onLoggedOut();
  }

  public saveNow(): void {
    if (!this.loggedIn) return;
    saveAccountFromPlayer(this.player);
  }

  public loadMap(mapId: MapId, spawnX: number, spawnY: number): void {
    this.player.mapId = mapId;
    this.player.x = spawnX;
    this.player.y = spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.meditating = false;
    this.player.targetEnemyUid = null;

    this.enemies = [];
    this.projectiles = [];
    this.vfx = [];
    this.loot = [];
    this.particles = [];

    const map = this.getMap();
    for (let i = 0; i < 12; i++) {
      this.spawnMapEnemy(map, true);
    }

    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this.callbacks.onUiDirty();
  }

  public recalcStats(refill = false): void {
    const prevMaxHp = this.stats?.maxHp || 140;
    const prevMaxMp = this.stats?.maxMp || 90;
    this.stats = computePlayerStats(this.player);
    if (refill) {
      this.player.hp = this.stats.maxHp;
      this.player.mp = this.stats.maxMp;
    } else {
      this.player.hp = Math.min(this.stats.maxHp, this.player.hp + Math.max(0, this.stats.maxHp - prevMaxHp));
      this.player.mp = Math.min(this.stats.maxMp, this.player.mp + Math.max(0, this.stats.maxMp - prevMaxMp));
    }
    this.callbacks.onUiDirty();
  }

  public handleKeyDown(code: string): void {
    if (!this.loggedIn) return;
    this.keys.add(code);

    if (code === 'KeyB') {
      this.callbacks.onOpenInventory('equip');
      return;
    }
    if (code === 'KeyC') {
      this.callbacks.onOpenInventory('realm');
      return;
    }
    if (code === 'KeyM') {
      this.callbacks.onOpenInventory('world');
      return;
    }
    if (this.paused) return;

    // Space toggles Ngự Kiếm Phi Hành (hovering flight speed boost over obstacles!)
    if (code === 'Space') {
      this.player.meditating = false;
      if (!this.player.flying && this.player.mp > 5) {
        this.player.flying = true;
        sfx.jump(true);
        this.addFloatingText(this.player.x, this.player.y - 54, 'NGỰ KIẾM PHI HÀNH', '#56d6b0', 11);
      } else {
        this.player.flying = false;
        sfx.jump(false);
      }
      return;
    }

    if (code === 'Tab') {
      this.cycleTarget();
      return;
    }
    if (code === 'KeyT') {
      this.toggleAutoFarm();
      return;
    }
    if (code === 'KeyQ') {
      this.useElixir();
      return;
    }
    if (code === 'KeyE' || code === 'KeyF') {
      this.interact();
      return;
    }

    if (code === 'Digit1' || code === 'KeyJ' || code === 'Enter') this.castSkill(1);
    else if (code === 'Digit2' || code === 'KeyK') this.castSkill(2);
    else if (code === 'Digit3' || code === 'KeyL') this.castSkill(3);
    else if (code === 'Digit4' || code === 'KeyU') this.castSkill(4);
    else if (code === 'Digit5' || code === 'KeyI') this.castSkill(5);
    else if (code === 'Digit6' || code === 'KeyO') this.castSkill(6);
  }

  public handleKeyUp(code: string): void {
    this.keys.delete(code);
  }

  public clearInputs(): void {
    this.keys.clear();
  }

  public toggleAutoFarm(): void {
    this.player.autoFarm = !this.player.autoFarm;
    this.callbacks.onToast(
      this.player.autoFarm ? 'Đã bật Tự Động Đánh (Auto-Farm)' : 'Đã tắt Tự Động Đánh',
      'info'
    );
    this.callbacks.onUiDirty();
  }

  public getTargetEnemy(): EnemyEntity | null {
    if (this.player.targetEnemyUid !== null) {
      const found = this.enemies.find((e) => e.uid === this.player.targetEnemyUid);
      if (found) return found;
    }
    return this.acquireNearestTarget();
  }

  private acquireNearestTarget(): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d < bestDist && d < 920) {
        bestDist = d;
        best = e;
      }
    }
    this.player.targetEnemyUid = best ? best.uid : null;
    return best;
  }

  public cycleTarget(): void {
    if (this.enemies.length === 0) {
      this.player.targetEnemyUid = null;
      return;
    }
    const sorted = [...this.enemies].sort(
      (a, b) =>
        Math.hypot(a.x - this.player.x, a.y - this.player.y) -
        Math.hypot(b.x - this.player.x, b.y - this.player.y)
    );
    const curIdx = sorted.findIndex((e) => e.uid === this.player.targetEnemyUid);
    const next = sorted[(curIdx + 1) % sorted.length];
    this.player.targetEnemyUid = next.uid;
    sfx.coin();
  }

  public interact(): void {
    const map = this.getMap();
    const p = this.player;

    if (map.npc && Math.hypot(p.x - map.npc.x, p.y - map.npc.y) < 120) {
      this.callbacks.onOpenInventory('equip');
      return;
    }

    for (const portal of map.portals) {
      if (Math.hypot(p.x - portal.x, p.y - portal.y) < 95) {
        sfx.portal();
        this.loadMap(portal.targetMap, portal.targetX, portal.targetY);
        this.callbacks.onToast(`Đã truyền tống đến ${MAPS[portal.targetMap].name}!`, 'info');
        this.saveNow();
        return;
      }
    }
  }

  public travelToMap(mapId: MapId): void {
    if (!this.loggedIn || this.player.mapId === mapId) return;
    sfx.portal();
    this.loadMap(mapId, mapId === 'thanhvan' ? 380 : 230, 620);
    this.callbacks.onToast(`Ngự kiếm truyền tống đến ${MAPS[mapId].name}!`, 'info');
    this.saveNow();
  }

  public canBreakthrough(): boolean {
    const p = this.player;
    if (p.realmIndex >= REALMS.length - 1) return false;
    return p.tuVi >= getRealm(p.realmIndex).tuViRequired;
  }

  public attemptBreakthrough(): void {
    const p = this.player;
    if (!this.canBreakthrough()) {
      const req = getRealm(p.realmIndex).tuViRequired;
      this.callbacks.onToast(`Cần đủ ${req.toLocaleString('vi-VN')} Tu Vi để Độ Kiếp Đột Phá!`, 'info');
      return;
    }

    const req = getRealm(p.realmIndex).tuViRequired;
    p.tuVi -= req;
    p.realmIndex += 1;
    p.tiemNang += 110 * p.realmIndex;
    p.tribulationTimer = 1.4;

    const newRealm = getRealm(p.realmIndex);
    this.recalcStats(true);
    sfx.breakthrough();
    this.camera.shake = 10;

    this.vfx.push(
      {
        kind: 'formation',
        x: p.x,
        y: p.y,
        radius: 175,
        color: newRealm.color,
        life: 2.2,
        maxLife: 2.2,
      },
      {
        kind: 'lightning',
        x: p.x,
        y: p.y - 20,
        radius: 130,
        color: newRealm.color,
        life: 0.7,
        maxLife: 0.7,
      }
    );
    this.addFloatingText(p.x, p.y - 72, `ĐỘT PHÁ ${newRealm.name.toUpperCase()}!`, '#fde047', 17);
    this.callbacks.onToast(`Độ Kiếp thành công! Tấn thăng ${newRealm.name}!`, 'realm');
    this.saveNow();
  }

  public upgradeStat(stat: StatKey): void {
    const p = this.player;
    const cost = getStatUpgradeCost(stat, p.allocated[stat]);
    if (p.tiemNang < cost) {
      this.callbacks.onToast(`Cần ${cost} Tiềm Năng để nâng chỉ số này!`, 'danger');
      return;
    }
    p.tiemNang -= cost;
    p.allocated[stat] += 1;
    this.recalcStats(false);
    sfx.coin();
    this.saveNow();
  }

  public buyOrEquipItem(itemId: string): void {
    const item = ITEM_MAP.get(itemId);
    if (!item) return;
    const p = this.player;

    if (item.category === 'consumable' && item.consumableEffect) {
      if (p.spiritStones < item.price) {
        this.callbacks.onToast('Chưa đủ Linh Thạch để mua đan dược!', 'danger');
        return;
      }
      p.spiritStones -= item.price;
      p.elixirs += item.consumableEffect.amount;
      sfx.buy();
      this.callbacks.onToast(`Đã mua ${item.name}!`, 'gold');
      this.callbacks.onUiDirty();
      this.saveNow();
      return;
    }

    const slot = item.category as EquipmentSlot;
    const owned = p.ownedItems.includes(item.id);
    if (owned) {
      p.equipment[slot] = p.equipment[slot] === item.id ? null : item.id;
      this.recalcStats(false);
      sfx.coin();
      this.callbacks.onToast(
        p.equipment[slot] ? `Đã trang bị ${item.name}!` : `Đã tháo ${item.name}.`,
        'info'
      );
      this.saveNow();
      return;
    }

    if (item.minRealm !== undefined && p.realmIndex < item.minRealm) {
      this.callbacks.onToast(`Cần đạt cảnh giới ${getRealm(item.minRealm).name}!`, 'danger');
      return;
    }
    if (p.spiritStones < item.price) {
      this.callbacks.onToast(`Thiếu ${item.price - p.spiritStones} Linh Thạch!`, 'danger');
      return;
    }

    p.spiritStones -= item.price;
    p.ownedItems.push(item.id);
    p.equipment[slot] = item.id;
    this.recalcStats(false);
    sfx.buy();
    this.callbacks.onToast(`Đã mua & trang bị ${item.name}!`, 'gold');
    this.saveNow();
  }

  public useElixir(): void {
    const p = this.player;
    if (p.elixirs <= 0) {
      this.callbacks.onToast('Hết Linh Đan! Mở Hành Trang (B) -> Đan Dược để mua thêm.', 'info');
      return;
    }
    if (p.hp >= this.stats.maxHp - 1 && p.mp >= this.stats.maxMp - 1) return;

    p.elixirs -= 1;
    const healHp = Math.round(this.stats.maxHp * 0.6);
    const healMp = Math.round(this.stats.maxMp * 0.6);
    p.hp = Math.min(this.stats.maxHp, p.hp + healHp);
    p.mp = Math.min(this.stats.maxMp, p.mp + healMp);
    sfx.elixir();
    this.addFloatingText(p.x, p.y - 54, `+${healHp} HP · +${healMp} MP`, '#4ade80', 12);
    this.callbacks.onUiDirty();
  }

  public castSkill(slot: SkillSlotIndex): void {
    const p = this.player;
    const def = getSkillForPath(p.path, slot);

    if (p.realmIndex < def.unlockRealm) {
      this.callbacks.onToast(
        `Cần Đột Phá lên ${getRealm(def.unlockRealm).name} để mở ${def.name}!`,
        'info'
      );
      return;
    }

    if (def.behavior === 'meditate') {
      if (p.skillCooldowns[slot] > 0) return;
      p.meditating = !p.meditating;
      p.skillCooldowns[slot] = def.cooldown;
      if (p.meditating) {
        p.vx = 0;
        p.vy = 0;
        sfx.meditate();
        if (p.path === 'yeu') p.shieldTimer = 6;
        this.addFloatingText(p.x, p.y - 58, def.name.toUpperCase(), def.color, 12);
      }
      return;
    }

    p.meditating = false;

    if (def.behavior === 'combo') {
      if (p.attackTimer <= 0) this.performBasicCombo();
      return;
    }

    if (p.skillCooldowns[slot] > 0) return;
    if (p.mp < def.mpCost) {
      this.addFloatingText(p.x, p.y - 54, 'Thiếu Linh Lực! (Bấm 3 gồng KI)', '#7dd3fc', 11);
      return;
    }

    p.mp -= def.mpCost;
    p.skillCooldowns[slot] = def.cooldown;

    const target = this.getTargetEnemy();
    let aimAngle = p.dir === 0 ? Math.PI / 2 : p.dir === 1 ? -Math.PI / 2 : p.dir === 2 ? Math.PI : 0;
    if (target) {
      aimAngle = Math.atan2(target.y - p.y, target.x - p.x);
      p.dir = vectorToDir(target.x - p.x, target.y - p.y, p.dir);
      p.facing = target.x >= p.x ? 1 : -1;
    }

    p.attackAnimTimer = 0.28;

    switch (def.behavior) {
      case 'fan_swords': {
        sfx.flyingSwords();
        for (let i = 0; i < 5; i++) {
          const ang = aimAngle + (i - 2) * 0.14;
          const spd = 610;
          const dmg = this.rollDamage(0.95);
          this.projectiles.push({
            uid: this.nextUid++,
            fromPlayer: true,
            kind: 'flying_sword',
            x: p.x + Math.cos(ang) * 20,
            y: p.y - 20 + Math.sin(ang) * 20,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            angle: ang,
            radius: 16,
            damage: dmg.amount,
            isCrit: dmg.isCrit,
            color: def.color,
            life: 0.85,
            maxLife: 0.85,
            pierce: 4,
            hitUids: new Set(),
          });
        }
        break;
      }

      case 'demon_claw': {
        sfx.flyingSwords();
        const cx = target ? target.x : p.x + Math.cos(aimAngle) * 100;
        const cy = target ? target.y : p.y + Math.sin(aimAngle) * 100;
        this.vfx.push({
          kind: 'claw',
          x: cx,
          y: cy - 20,
          radius: 95,
          color: def.color,
          life: 0.35,
          maxLife: 0.35,
        });
        for (let i = 0; i < 3; i++) {
          const ang = aimAngle + (i - 1) * 0.16;
          const spd = 560;
          const dmg = this.rollDamage(1.18);
          this.projectiles.push({
            uid: this.nextUid++,
            fromPlayer: true,
            kind: 'demon_claw',
            x: p.x + Math.cos(ang) * 18,
            y: p.y - 18 + Math.sin(ang) * 18,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            angle: ang,
            radius: 18,
            damage: dmg.amount,
            isCrit: dmg.isCrit,
            color: def.color,
            life: 0.65,
            maxLife: 0.65,
            pierce: 3,
            pullStrength: 180,
            hitUids: new Set(),
          });
        }
        break;
      }

      case 'fire_barrage': {
        sfx.thunder();
        for (let i = 0; i < 3; i++) {
          const ang = aimAngle + (i - 1) * 0.18;
          const spd = 510;
          const dmg = this.rollDamage(1.25);
          this.projectiles.push({
            uid: this.nextUid++,
            fromPlayer: true,
            kind: 'fire_orb',
            x: p.x + Math.cos(ang) * 18,
            y: p.y - 18 + Math.sin(ang) * 18,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            angle: ang,
            radius: 16,
            damage: dmg.amount,
            isCrit: dmg.isCrit,
            color: def.color,
            life: 0.95,
            maxLife: 0.95,
            aoeRadius: 115,
          });
        }
        break;
      }

      case 'sword_rain': {
        sfx.flyingSwords();
        const cx = target ? target.x : p.x + Math.cos(aimAngle) * 160;
        const cy = target ? target.y : p.y + Math.sin(aimAngle) * 160;
        // Grand Xianxia Formation on the ground + Sword Rain + Spark hits!
        this.vfx.push(
          {
            kind: 'formation',
            x: cx,
            y: cy,
            radius: 185,
            color: def.color,
            life: 2.0,
            maxLife: 2.0,
          },
          {
            kind: 'sword_rain',
            x: cx,
            y: cy,
            radius: 185,
            color: def.color,
            life: 0.8,
            maxLife: 0.8,
          }
        );
        this.camera.shake = Math.max(this.camera.shake, 7);
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - cx, e.y - cy) <= 190) {
            const dmg = this.rollDamage(2.5);
            this.damageEnemy(e, dmg.amount, dmg.isCrit, 130);
          }
        }
        break;
      }

      case 'ice_nova': {
        sfx.thunder();
        const radius = 195;
        this.vfx.push(
          {
            kind: 'formation',
            x: p.x,
            y: p.y,
            radius,
            color: '#7dd3fc',
            life: 2.2,
            maxLife: 2.2,
          },
          {
            kind: 'ice_nova',
            x: p.x,
            y: p.y,
            radius,
            color: '#bae6fd',
            life: 0.72,
            maxLife: 0.72,
          }
        );
        this.camera.shake = Math.max(this.camera.shake, 6);
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - p.x, e.y - p.y) <= radius) {
            const dmg = this.rollDamage(1.9);
            e.freezeTimer = 3.5;
            this.damageEnemy(e, dmg.amount, dmg.isCrit, 160);
            this.addFloatingText(e.x, e.y - 54, 'ĐÓNG BĂNG!', '#bae6fd', 11);
          }
        }
        break;
      }

      case 'blood_thunder': {
        sfx.thunder();
        const cx = target ? target.x : p.x + Math.cos(aimAngle) * 150;
        const cy = target ? target.y : p.y + Math.sin(aimAngle) * 150;
        this.camera.shake = Math.max(this.camera.shake, 8);
        this.vfx.push({
          kind: 'formation',
          x: cx,
          y: cy,
          radius: 175,
          color: '#f43f5e',
          life: 1.9,
          maxLife: 1.9,
        });
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          this.vfx.push({
            kind: 'lightning',
            x: cx + Math.cos(a) * 65,
            y: cy + Math.sin(a) * 40,
            radius: 75,
            color: def.color,
            life: 0.55 + i * 0.06,
            maxLife: 0.55 + i * 0.06,
          });
        }
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - cx, e.y - cy) <= 185) {
            const dmg = this.rollDamage(2.75);
            this.damageEnemy(e, dmg.amount, dmg.isCrit, 180);
          }
        }
        break;
      }

      case 'shadow_blink': {
        sfx.jump(true);
        const map = this.getMap();
        this.vfx.push({
          kind: 'blink_afterimage',
          x: p.x,
          y: p.y,
          radius: 40,
          color: def.color,
          life: 0.4,
          maxLife: 0.4,
        });
        if (target) {
          const ang = Math.atan2(target.y - p.y, target.x - p.x);
          p.x = Math.max(60, Math.min(map.width - 60, target.x + Math.cos(ang) * 44));
          p.y = Math.max(90, Math.min(map.height - 80, target.y + Math.sin(ang) * 44));
          p.dir = vectorToDir(target.x - p.x, target.y - p.y, p.dir);
          p.invulnTimer = 0.5;
          const dmg = Math.round(this.stats.atk * 3.05 * this.stats.critMult);
          this.damageEnemy(target, dmg, true, 160);
          sfx.hit(true);
          this.vfx.push({
            kind: 'circular_slash',
            x: target.x,
            y: target.y - 22,
            radius: 110,
            color: def.color,
            life: 0.32,
            maxLife: 0.32,
          });
          this.addFloatingText(p.x, p.y - 60, 'THUẤN DI BẠO KÍCH!', def.color, 13);
        } else {
          p.x = Math.max(60, Math.min(map.width - 60, p.x + Math.cos(aimAngle) * 200));
          p.y = Math.max(90, Math.min(map.height - 80, p.y + Math.sin(aimAngle) * 200));
        }
        break;
      }

      case 'lava_spikes': {
        sfx.thunder();
        const map = this.getMap();
        this.camera.shake = Math.max(this.camera.shake, 8);
        for (let i = 1; i <= 4; i++) {
          const sx = Math.max(60, Math.min(map.width - 60, p.x + Math.cos(aimAngle) * i * 72));
          const sy = Math.max(90, Math.min(map.height - 80, p.y + Math.sin(aimAngle) * i * 72));
          this.vfx.push({
            kind: 'lava_spike',
            x: sx,
            y: sy,
            radius: 85,
            color: def.color,
            life: 0.65 + i * 0.05,
            maxLife: 0.65 + i * 0.05,
          });
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - sx, e.y - sy) <= 78) {
              const dmg = this.rollDamage(1.85);
              this.damageEnemy(e, dmg.amount, dmg.isCrit, 140);
            }
          }
        }
        break;
      }

      case 'fox_tornado': {
        sfx.ascend();
        const cx = target ? target.x : p.x + Math.cos(aimAngle) * 140;
        const cy = target ? target.y : p.y + Math.sin(aimAngle) * 140;
        this.vfx.push(
          {
            kind: 'formation',
            x: cx,
            y: cy,
            radius: 145,
            color: def.color,
            life: 3.4,
            maxLife: 3.4,
          },
          {
            kind: 'tornado',
            x: cx,
            y: cy,
            radius: 135,
            color: def.color,
            life: 3.4,
            maxLife: 3.4,
            tickTimer: 0,
            damagePerTick: 0.75,
          }
        );
        break;
      }

      case 'ascend': {
        sfx.ascend();
        p.ascendTimer = 12;
        p.ascendTick = 0;
        this.recalcStats(false);
        this.camera.shake = Math.max(this.camera.shake, 8);
        this.vfx.push({
          kind: 'formation',
          x: p.x,
          y: p.y,
          radius: 160,
          color: def.color,
          life: 2.2,
          maxLife: 2.2,
        });
        this.addFloatingText(p.x, p.y - 68, def.name.toUpperCase() + '!', def.color, 16);
        break;
      }
    }
  }

  private performBasicCombo(): void {
    const p = this.player;
    const target = this.getTargetEnemy();
    let aimAngle = p.dir === 0 ? Math.PI / 2 : p.dir === 1 ? -Math.PI / 2 : p.dir === 2 ? Math.PI : 0;
    if (target && Math.hypot(target.x - p.x, target.y - p.y) < 380) {
      aimAngle = Math.atan2(target.y - p.y, target.x - p.x);
      p.dir = vectorToDir(target.x - p.x, target.y - p.y, p.dir);
      p.facing = target.x >= p.x ? 1 : -1;
    }

    p.attackTimer = 0.34 / this.stats.attackSpeed;
    p.attackAnimTimer = 0.22;
    p.comboResetTimer = 1.1;

    const step = p.comboStep;
    p.comboStep = ((p.comboStep + 1) % 3) as 0 | 1 | 2;
    sfx.slash(step);

    const glow = this.getEquippedWeaponColor();
    const reach = step === 2 ? 120 : 95;
    this.vfx.push({
      kind: step === 2 ? 'circular_slash' : 'slash',
      x: p.x + Math.cos(aimAngle) * (step === 2 ? 0 : 38),
      y: p.y - 22 + Math.sin(aimAngle) * (step === 2 ? 0 : 38),
      angle: aimAngle,
      radius: reach,
      color: glow,
      life: 0.22,
      maxLife: 0.22,
    });

    let hitMelee = false;
    const mult = step === 2 ? 1.48 : step === 1 ? 1.12 : 1.0;
    for (const e of [...this.enemies]) {
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (dist <= reach) {
        hitMelee = true;
        const dmg = this.rollDamage(mult);
        this.damageEnemy(e, dmg.amount, dmg.isCrit, step === 2 ? 170 : 95);
        sfx.hit(dmg.isCrit);
      }
    }

    if (step === 2 || !hitMelee) {
      const spd = 590;
      const dmg = this.rollDamage(step === 2 ? 1.18 : 0.78);
      this.projectiles.push({
        uid: this.nextUid++,
        fromPlayer: true,
        kind: 'sword_qi',
        x: p.x + Math.cos(aimAngle) * 20,
        y: p.y - 20 + Math.sin(aimAngle) * 20,
        vx: Math.cos(aimAngle) * spd,
        vy: Math.sin(aimAngle) * spd,
        angle: aimAngle,
        radius: 14,
        damage: dmg.amount,
        isCrit: dmg.isCrit,
        color: glow,
        life: 0.45,
        maxLife: 0.45,
        pierce: 2,
        hitUids: new Set(),
      });
    }
  }

  public getPathAccentColor(): string {
    return CULTIVATION_PATHS[this.player.path].primaryColor;
  }

  private getEquippedWeaponColor(): string {
    const wpn = this.player.equipment.weapon ? ITEM_MAP.get(this.player.equipment.weapon) : null;
    return wpn?.visual.glow ?? wpn?.visual.primary ?? this.getPathAccentColor();
  }

  private rollDamage(mult: number): { amount: number; isCrit: boolean } {
    const variance = 0.92 + Math.random() * 0.16;
    const isCrit = Math.random() < this.stats.critChance;
    const raw = this.stats.atk * mult * variance * (isCrit ? this.stats.critMult : 1);
    return { amount: Math.max(1, Math.round(raw)), isCrit };
  }

  public update(dt: number): void {
    const cdt = Math.min(dt, 0.05);
    this.time += cdt;
    if (this.paused || !this.loggedIn) return;

    const wasAscended = this.player.ascendTimer > 0;
    this.updatePlayer(cdt);
    if (wasAscended && this.player.ascendTimer <= 0) {
      this.recalcStats(false);
    }

    this.updateEnemies(cdt);
    this.updateProjectiles(cdt);
    this.updateLoot(cdt);
    this.updateEffects(cdt);

    const map = this.getMap();
    this.spawnTimer -= cdt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 1.8;
      const normalCount = this.enemies.filter((e) => !e.isBoss).length;
      if (normalCount < 13) this.spawnMapEnemy(map, false);
    }

    this.saveTimer += cdt;
    if (this.saveTimer >= 6) {
      this.saveTimer = 0;
      this.saveNow();
    }

    this.camera.x += (this.player.x - this.camera.x) * Math.min(1, cdt * 8);
    this.camera.y += (this.player.y - this.camera.y) * Math.min(1, cdt * 8);
    this.camera.shake = Math.max(0, this.camera.shake - cdt * 26);
  }

  private isInSafeZone(x: number, y: number): boolean {
    const sz = this.getMap().safeZone;
    return Boolean(sz && Math.hypot(x - sz.x, y - sz.y) <= sz.r);
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    const map = this.getMap();

    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
    p.hurtAnimTimer = Math.max(0, p.hurtAnimTimer - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.shieldTimer = Math.max(0, p.shieldTimer - dt);
    p.tribulationTimer = Math.max(0, p.tribulationTimer - dt);

    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.comboStep = 0;
    }

    for (const k of [1, 2, 3, 4, 5, 6] as SkillSlotIndex[]) {
      p.skillCooldowns[k] = Math.max(0, p.skillCooldowns[k] - dt);
    }

    let ix = 0;
    let iy = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;

    if (p.autoFarm && ix === 0 && iy === 0) {
      this.runAutoFarmStep();
    } else {
      if (ix !== 0 || iy !== 0) {
        p.meditating = false;
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;
        p.dir = vectorToDir(ix, iy, p.dir);
        if (ix !== 0) p.facing = ix > 0 ? 1 : -1;
      }

      const speedMult = p.flying ? 1.4 : 1.0;
      p.vx = p.meditating ? 0 : ix * this.stats.moveSpeed * speedMult;
      p.vy = p.meditating ? 0 : iy * this.stats.moveSpeed * speedMult;

      if ((this.keys.has('Digit1') || this.keys.has('KeyJ')) && p.attackTimer <= 0 && !p.meditating) {
        this.performBasicCombo();
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    p.x = Math.max(48, Math.min(map.width - 48, p.x));
    p.y = Math.max(96, Math.min(map.height - 60, p.y));

    // Collide with solid trees/buildings only when NOT sword-flying!
    if (!p.flying) {
      for (const prop of map.props) {
        if (!prop.solidRadius) continue;
        const dx = p.x - prop.x;
        const dy = p.y - prop.y;
        const dist = Math.hypot(dx, dy);
        const minDist = prop.solidRadius + 14;
        if (dist > 0 && dist < minDist) {
          const push = minDist - dist;
          p.x += (dx / dist) * push;
          p.y += (dy / dist) * push;
        }
      }
    } else {
      p.mp = Math.max(0, p.mp - 2.6 * dt);
      if (p.mp <= 0.5) p.flying = false;
    }

    if (Math.hypot(p.vx, p.vy) > 15) {
      p.walkCycle += dt * 9;
    }

    const inSafe = this.isInSafeZone(p.x, p.y);
    if (p.meditating) {
      p.hp = Math.min(this.stats.maxHp, p.hp + this.stats.maxHp * 0.14 * dt);
      p.mp = Math.min(this.stats.maxMp, p.mp + this.stats.maxMp * 0.22 * this.stats.mpRegenMult * dt);
      if (p.path === 'ma' && Math.random() < dt * 2.2) {
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - p.x, e.y - p.y) < 180) {
            this.damageEnemy(e, Math.round(this.stats.atk * 0.45), false, 0);
            p.hp = Math.min(this.stats.maxHp, p.hp + Math.round(this.stats.maxHp * 0.03));
          }
        }
      }
    } else if (inSafe) {
      p.hp = Math.min(this.stats.maxHp, p.hp + this.stats.maxHp * 0.18 * dt);
      p.mp = Math.min(this.stats.maxMp, p.mp + this.stats.maxMp * 0.24 * this.stats.mpRegenMult * dt);
    } else if (!p.flying) {
      p.hp = Math.min(this.stats.maxHp, p.hp + this.stats.maxHp * 0.015 * dt);
      p.mp = Math.min(this.stats.maxMp, p.mp + this.stats.maxMp * 0.05 * this.stats.mpRegenMult * dt);
    }

    if (p.ascendTimer > 0) {
      p.ascendTimer = Math.max(0, p.ascendTimer - dt);
      p.ascendTick -= dt;
      if (p.ascendTick <= 0) {
        p.ascendTick = 0.42;
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - p.x, e.y - p.y) < 180) {
            const dmg = this.rollDamage(0.65);
            this.damageEnemy(e, dmg.amount, dmg.isCrit, 60);
          }
        }
      }
    }
  }

  private runAutoFarmStep(): void {
    const p = this.player;
    if (p.hp < this.stats.maxHp * 0.35 && p.elixirs > 0) this.useElixir();
    if ((p.mp < this.stats.maxMp * 0.2 || p.hp < this.stats.maxHp * 0.4) && !p.meditating) {
      const closest = this.enemies.reduce(
        (m, e) => Math.min(m, Math.hypot(e.x - p.x, e.y - p.y)),
        Infinity
      );
      if (closest > 170) p.meditating = true;
    }
    if (p.meditating) {
      p.vx = 0;
      p.vy = 0;
      if (p.hp >= this.stats.maxHp * 0.85 && p.mp >= this.stats.maxMp * 0.85) p.meditating = false;
      return;
    }

    const target = this.getTargetEnemy();
    if (!target) {
      p.vx = 0;
      p.vy = 0;
      return;
    }

    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    p.dir = vectorToDir(dx, dy, p.dir);
    p.facing = dx >= 0 ? 1 : -1;

    if (dist > 80) {
      const spd = this.stats.moveSpeed * (p.flying ? 1.3 : 0.95);
      p.vx = (dx / dist) * spd;
      p.vy = (dy / dist) * spd;
    } else {
      p.vx = 0;
      p.vy = 0;
    }

    if (p.realmIndex >= 3 && p.skillCooldowns[6] <= 0 && p.mp >= 46 && p.ascendTimer <= 0) {
      this.castSkill(6);
    } else if (p.realmIndex >= 2 && p.skillCooldowns[5] <= 0 && p.mp >= 34 && dist < 300) {
      this.castSkill(5);
    } else if (p.realmIndex >= 1 && p.skillCooldowns[4] <= 0 && p.mp >= 32 && dist < 320) {
      this.castSkill(4);
    } else if (p.skillCooldowns[2] <= 0 && p.mp >= 18 && dist < 380) {
      this.castSkill(2);
    } else if (p.attackTimer <= 0 && dist < 240) {
      this.performBasicCombo();
    }
  }

  private damageEnemy(enemy: EnemyEntity, rawDmg: number, isCrit: boolean, knockback: number): void {
    const finalDmg = Math.max(1, Math.round(rawDmg - enemy.def * 0.55));
    enemy.hp -= finalDmg;
    enemy.hitFlash = 0.12;
    this.player.targetEnemyUid = enemy.uid;

    if (knockback !== 0) {
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const d = Math.hypot(dx, dy) || 1;
      const mult = enemy.isBoss ? 0.2 : 1;
      enemy.x += (dx / d) * knockback * 0.08 * mult;
      enemy.y += (dy / d) * knockback * 0.08 * mult;
    }

    const hitGain = Math.max(1, Math.round(enemy.tuVi * 0.05));
    this.player.tuVi += hitGain;
    this.player.tiemNang += Math.max(1, Math.round(hitGain * 0.72));

    if (this.stats.lifeSteal > 0) {
      this.player.hp = Math.min(this.stats.maxHp, this.player.hp + finalDmg * this.stats.lifeSteal);
    }

    this.addFloatingText(
      enemy.x + (Math.random() - 0.5) * 18,
      enemy.y - enemy.height - 6,
      isCrit ? `${finalDmg}!` : `${finalDmg}`,
      isCrit ? '#fde047' : '#ff4d4d',
      isCrit ? 18 : 14
    );

    if (isCrit) this.camera.shake = Math.max(this.camera.shake, 4);
    if (enemy.hp <= 0) this.onEnemyKilled(enemy);
  }

  private onEnemyKilled(enemy: EnemyEntity): void {
    const idx = this.enemies.indexOf(enemy);
    if (idx !== -1) this.enemies.splice(idx, 1);

    const p = this.player;
    if (p.targetEnemyUid === enemy.uid) p.targetEnemyUid = null;

    p.kills += 1;
    p.tuVi += enemy.tuVi;
    p.tiemNang += enemy.tiemNang;

    if (enemy.isBoss) {
      p.bossKills += 1;
      this.camera.shake = 10;
      this.callbacks.onToast(`Trảm diệt ${enemy.name}! Nhận mưa Linh Thạch & Tu Vi!`, 'gold');
    } else {
      p.killsSinceBoss += 1;
    }

    this.addFloatingText(enemy.x, enemy.y - enemy.height - 20, `+${enemy.tuVi} Tu Vi`, '#e5c985', 11);

    if (this.canBreakthrough() && p.tuVi - enemy.tuVi < getRealm(p.realmIndex).tuViRequired) {
      this.callbacks.onToast('Tu Vi đã viên mãn! Bấm C để Độ Kiếp Đột Phá Cảnh Giới!', 'realm');
    }

    const count = enemy.isBoss ? 8 : 2;
    const each = Math.max(1, Math.round(enemy.spiritStones / count));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 80;
      this.loot.push({
        uid: this.nextUid++,
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        kind: 'stone',
        value: each,
        life: 25,
      });
    }

    if (enemy.isBoss || Math.random() < 0.22) {
      this.loot.push({
        uid: this.nextUid++,
        x: enemy.x,
        y: enemy.y,
        vx: (Math.random() - 0.5) * 90,
        vy: (Math.random() - 0.5) * 90,
        kind: enemy.isBoss ? 'elixir' : 'qi_orb',
        value: enemy.isBoss ? 2 : 0.2,
        life: 25,
      });
    }

    this.vfx.push({
      kind: 'explosion',
      x: enemy.x,
      y: enemy.y - 18,
      radius: enemy.isBoss ? 110 : 52,
      color: enemy.color,
      life: 0.42,
      maxLife: 0.42,
    });

    const hasBoss = this.enemies.some((e) => e.isBoss);
    if (!hasBoss && p.killsSinceBoss >= BOSS_KILL_THRESHOLD) {
      p.killsSinceBoss = 0;
      this.spawnBoss();
    }
    this.callbacks.onUiDirty();
  }

  private damagePlayer(rawDmg: number): void {
    const p = this.player;
    if (p.invulnTimer > 0) return;
    if (this.isInSafeZone(p.x, p.y)) return;

    let dmg = Math.max(1, Math.round(rawDmg - this.stats.def * 0.65));
    if (p.shieldTimer > 0) dmg = Math.max(1, Math.round(dmg * 0.6));

    p.hp -= dmg;
    p.invulnTimer = 0.3;
    p.hurtAnimTimer = 0.22;
    p.meditating = false;
    this.camera.shake = Math.max(this.camera.shake, 5);
    sfx.hurt();
    this.addFloatingText(p.x, p.y - 54, `-${dmg}`, '#f87171', 14);

    if (p.hp <= 0) {
      const lost = Math.min(p.spiritStones, Math.floor(p.spiritStones * 0.1));
      p.spiritStones -= lost;
      this.loadMap('thanhvan', 380, 650);
      p.hp = this.stats.maxHp;
      p.mp = this.stats.maxMp;
      p.invulnTimer = 1.5;
      this.callbacks.onToast(
        lost > 0
          ? `Trọng thương! Hồi sinh tại Thanh Vân Tông (-${lost} Linh Thạch).`
          : 'Trọng thương! Hồi sinh tại Thanh Vân Tông.',
        'danger'
      );
      this.saveNow();
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const map = this.getMap();
    const playerInSafe = this.isInSafeZone(p.x, p.y);

    for (const e of this.enemies) {
      e.animTime += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.freezeTimer = Math.max(0, e.freezeTimer - dt);
      e.attackTimer = Math.max(0, e.attackTimer - dt);

      const speedMult = e.freezeTimer > 0 ? 0.35 : 1;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const aggroRange = e.isBoss ? 560 : 340;

      if (!playerInSafe && dist < aggroRange) {
        e.dir = vectorToDir(dx, dy, e.dir);
        e.facing = dx >= 0 ? 1 : -1;
        if (dist > e.attackRange * 0.8) {
          e.vx = (dx / dist) * e.speed * speedMult;
          e.vy = (dy / dist) * e.speed * speedMult;
        } else {
          e.vx = 0;
          e.vy = 0;
        }

        if (dist <= e.attackRange + 22 && e.attackTimer <= 0) {
          e.attackTimer = e.attackCooldown * (e.freezeTimer > 0 ? 1.5 : 1);
          if (e.ranged) {
            const ang = Math.atan2(dy, dx);
            const shots = e.isBoss ? 3 : 1;
            for (let s = 0; s < shots; s++) {
              const spread = shots === 1 ? 0 : (s - 1) * 0.25;
              const spd = e.isBoss ? 330 : 280;
              this.projectiles.push({
                uid: this.nextUid++,
                fromPlayer: false,
                kind: e.isBoss ? 'boss_flame' : 'enemy_orb',
                x: e.x,
                y: e.y - 22,
                vx: Math.cos(ang + spread) * spd,
                vy: Math.sin(ang + spread) * spd,
                angle: ang + spread,
                radius: e.isBoss ? 12 : 8,
                damage: e.atk,
                color: e.isBoss ? '#f97316' : '#c084fc',
                life: 2.2,
                maxLife: 2.2,
              });
            }
          } else {
            this.damagePlayer(e.atk);
          }
        }
      } else {
        e.patrolTimer -= dt;
        if (e.patrolTimer <= 0) {
          e.patrolTimer = 1.6 + Math.random() * 2.2;
          const a = Math.random() * Math.PI * 2;
          e.vx = Math.cos(a) * e.speed * 0.35 * speedMult;
          e.vy = Math.sin(a) * e.speed * 0.35 * speedMult;
          e.dir = vectorToDir(e.vx, e.vy, e.dir);
        }
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      // Push enemies out of safe zone
      if (map.safeZone) {
        const sx = e.x - map.safeZone.x;
        const sy = e.y - map.safeZone.y;
        const sd = Math.hypot(sx, sy) || 1;
        const minSafe = map.safeZone.r + 36;
        if (sd < minSafe) {
          e.x = map.safeZone.x + (sx / sd) * minSafe;
          e.y = map.safeZone.y + (sy / sd) * minSafe;
        }
      }

      e.x = Math.max(60, Math.min(map.width - 60, e.x));
      e.y = Math.max(100, Math.min(map.height - 70, e.y));
    }

    // Soft enemy separation
    for (let i = 0; i < this.enemies.length; i++) {
      for (let j = i + 1; j < this.enemies.length; j++) {
        const a = this.enemies[i];
        const b = this.enemies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minD = 38;
        if (d > 0 && d < minD) {
          const push = (minD - d) * 0.5;
          a.x -= (dx / d) * push;
          a.y -= (dy / d) * push;
          b.x += (dx / d) * push;
          b.y += (dy / d) * push;
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    const map = this.getMap();

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (proj.life <= 0 || proj.x < 0 || proj.x > map.width || proj.y < 0 || proj.y > map.height) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.fromPlayer) {
        let removed = false;
        for (const e of [...this.enemies]) {
          if (proj.hitUids?.has(e.uid)) continue;
          if (Math.hypot(e.x - proj.x, e.y - 20 - proj.y) <= proj.radius + Math.max(e.width, e.height) * 0.42) {
            proj.hitUids?.add(e.uid);
            if (proj.aoeRadius) {
              sfx.thunder();
              this.vfx.push({
                kind: 'explosion',
                x: proj.x,
                y: proj.y,
                radius: proj.aoeRadius,
                color: proj.color,
                life: 0.45,
                maxLife: 0.45,
              });
              for (const foe of [...this.enemies]) {
                if (Math.hypot(foe.x - proj.x, foe.y - 20 - proj.y) <= proj.aoeRadius) {
                  this.damageEnemy(foe, proj.damage, Boolean(proj.isCrit), 120);
                }
              }
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
            const kb = proj.pullStrength ? -proj.pullStrength : 90;
            this.damageEnemy(e, proj.damage, Boolean(proj.isCrit), kb);
            sfx.hit(Boolean(proj.isCrit));

            if (proj.pierce !== undefined) {
              proj.pierce -= 1;
              if (proj.pierce <= 0) {
                this.projectiles.splice(i, 1);
                removed = true;
                break;
              }
            } else {
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          }
        }
        if (removed) continue;
      } else {
        if (this.isInSafeZone(proj.x, proj.y)) {
          this.projectiles.splice(i, 1);
          continue;
        }
        if (Math.hypot(p.x - proj.x, p.y - 20 - proj.y) <= proj.radius + 18) {
          this.damagePlayer(proj.damage);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateLoot(dt: number): void {
    const p = this.player;
    for (let i = this.loot.length - 1; i >= 0; i--) {
      const drop = this.loot[i];
      drop.life -= dt;
      if (drop.life <= 0) {
        this.loot.splice(i, 1);
        continue;
      }

      drop.vx *= Math.pow(0.03, dt);
      drop.vy *= Math.pow(0.03, dt);
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;

      const dx = p.x - drop.x;
      const dy = p.y - drop.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 175) {
        drop.x += (dx / dist) * 420 * dt;
        drop.y += (dy / dist) * 420 * dt;
      }

      if (dist < 30) {
        if (drop.kind === 'stone') {
          p.spiritStones += drop.value;
          sfx.coin();
          this.addFloatingText(p.x, p.y - 52, `+${drop.value} Linh Thạch`, '#fde047', 11);
        } else if (drop.kind === 'elixir') {
          p.elixirs += drop.value;
          sfx.elixir();
          this.addFloatingText(p.x, p.y - 52, `+${drop.value} Linh Đan`, '#4ade80', 12);
        } else {
          const heal = Math.round(this.stats.maxHp * drop.value);
          p.hp = Math.min(this.stats.maxHp, p.hp + heal);
          p.mp = Math.min(this.stats.maxMp, p.mp + Math.round(this.stats.maxMp * drop.value));
          sfx.elixir();
          this.addFloatingText(p.x, p.y - 52, `+${heal} HP/MP`, '#56d6b0', 11);
        }
        this.loot.splice(i, 1);
        this.callbacks.onUiDirty();
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.vfx.length - 1; i >= 0; i--) {
      const fx = this.vfx[i];
      fx.life -= dt;
      if (fx.kind === 'tornado' && fx.damagePerTick) {
        fx.tickTimer = (fx.tickTimer ?? 0) - dt;
        if (fx.tickTimer <= 0) {
          fx.tickTimer = 0.32;
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - fx.x, e.y - fx.y) <= fx.radius) {
              const dmg = this.rollDamage(fx.damagePerTick);
              this.damageEnemy(e, dmg.amount, dmg.isCrit, 0);
              e.x += (fx.x - e.x) * 0.14;
              e.y += (fx.y - e.y) * 0.14;
            }
          }
        }
      }
      if (fx.life <= 0) this.vfx.splice(i, 1);
    }
  }

  private spawnMapEnemy(map: MapDefinition, initial: boolean): void {
    const id = map.enemyPool[Math.floor(Math.random() * map.enemyPool.length)];
    const tpl = ENEMY_TEMPLATES[id];
    if (!tpl) return;

    let x = 140 + Math.random() * (map.width - 280);
    let y = 140 + Math.random() * (map.height - 260);
    if (map.safeZone && Math.hypot(x - map.safeZone.x, y - map.safeZone.y) < map.safeZone.r + 120) {
      x = map.safeZone.x + map.safeZone.r + 220 + Math.random() * 650;
    }
    if (!initial && Math.hypot(x - this.player.x, y - this.player.y) < 260) return;

    const realmScale = map.id === 'hanphach' && this.player.realmIndex >= 10 ? 1 + (this.player.realmIndex - 9) * 0.45 : 1;
    this.enemies.push(this.instantiateEnemy(tpl, x, y, realmScale));
  }

  private spawnBoss(): void {
    const map = this.getMap();
    const tpl = ENEMY_TEMPLATES[map.bossId];
    if (!tpl) return;
    const realmBoost = map.id === 'hanphach' && this.player.realmIndex >= 10 ? (this.player.realmIndex - 9) * 0.5 : 0;
    const scale = 1 + this.player.bossKills * 0.18 + realmBoost;
    let x = Math.min(map.width - 240, Math.max(240, this.player.x + 260));
    const y = Math.min(map.height - 200, Math.max(200, this.player.y));
    if (map.safeZone && Math.hypot(x - map.safeZone.x, y - map.safeZone.y) < map.safeZone.r + 160) {
      x = map.safeZone.x + map.safeZone.r + 240;
    }

    const boss = this.instantiateEnemy(tpl, x, y, scale);
    this.enemies.push(boss);
    this.player.targetEnemyUid = boss.uid;
    sfx.bossSpawn();
    this.camera.shake = 10;
    this.callbacks.onToast(`ĐẠI YÊU ${boss.name} giáng lâm tại ${map.name}!`, 'danger');
    this.callbacks.onUiDirty();
  }

  private instantiateEnemy(tpl: EnemyTemplate, x: number, y: number, scale: number): EnemyEntity {
    const maxHp = Math.round(tpl.hp * scale);
    const stones = Math.round(
      (tpl.spiritStonesMin + Math.random() * (tpl.spiritStonesMax - tpl.spiritStonesMin)) * scale
    );
    return {
      uid: this.nextUid++,
      templateId: tpl.id,
      name: tpl.name,
      visual: tpl.visual,
      isBoss: Boolean(tpl.isBoss),
      flying: Boolean(tpl.flying),
      x,
      y,
      vx: 0,
      vy: 0,
      facing: -1,
      dir: 0,
      width: tpl.width,
      height: tpl.height,
      color: tpl.color,
      accentColor: tpl.accentColor,
      hp: maxHp,
      maxHp,
      atk: Math.round(tpl.atk * scale),
      def: Math.round(tpl.def * scale),
      speed: tpl.speed,
      tuVi: Math.round(tpl.tuVi * scale),
      tiemNang: Math.round(tpl.tiemNang * scale),
      spiritStones: stones,
      ranged: Boolean(tpl.ranged),
      attackRange: tpl.attackRange,
      attackCooldown: tpl.attackCooldown,
      attackTimer: 0.6,
      hitFlash: 0,
      freezeTimer: 0,
      knockVx: 0,
      patrolDir: 1,
      patrolTimer: 1.5,
      animTime: Math.random() * 6,
    };
  }

  public addFloatingText(x: number, y: number, text: string, color: string, size: number): void {
    this.texts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      size,
      life: 0.85,
      maxLife: 0.85,
    });
  }
}
