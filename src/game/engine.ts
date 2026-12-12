import { ENEMY_TEMPLATES } from '../data/enemies';
import { ITEM_MAP } from '../data/items';
import { MAPS } from '../data/maps';
import { getRealm, REALMS } from '../data/realms';
import { SKILL_MAP } from '../data/skills';
import { sfx } from '../engine/audio';
import { clearProgress, loadProgress, saveProgress } from '../engine/storage';
import type {
  EnemyEntity,
  EnemyTemplate,
  EquipmentSlot,
  FloatingText,
  LootDrop,
  MapDefinition,
  MapId,
  Particle,
  PlayerState,
  PlayerStats,
  Projectile,
  SkillSlotIndex,
  SkyStrike,
  SlashEffect,
  StatKey,
} from '../types';
import { computePlayerStats, getStatUpgradeCost } from './stats';

const GRAVITY = 1280;
const BOSS_KILL_THRESHOLD = 14;

export interface GameCallbacks {
  onToast: (message: string, tone?: 'info' | 'gold' | 'danger' | 'realm') => void;
  onUiDirty: () => void;
  onToggleShop: () => void;
  onToggleStats: () => void;
}

export class GameEngine {
  public player: PlayerState;
  public stats: PlayerStats;
  public enemies: EnemyEntity[] = [];
  public projectiles: Projectile[] = [];
  public skyStrikes: SkyStrike[] = [];
  public loot: LootDrop[] = [];
  public texts: FloatingText[] = [];
  public particles: Particle[] = [];
  public slashes: SlashEffect[] = [];

  public camera = { x: 0, y: 0, shake: 0 };
  public paused = false;
  public time = 0;

  private keys = new Set<string>();
  private nextUid = 1;
  private spawnTimer = 0;
  private saveTimer = 0;
  private dropThroughTimer = 0;
  private callbacks: GameCallbacks;

  constructor(callbacks: GameCallbacks) {
    this.callbacks = callbacks;
    this.player = this.createInitialPlayer();
    this.stats = computePlayerStats(this.player);
    this.player.hp = this.stats.maxHp;
    this.player.mp = this.stats.maxMp;
    this.loadMap(this.player.mapId, this.player.mapId === 'qingyun' ? 320 : 220, this.getMap().groundY);
  }

  public getMap(): MapDefinition {
    return MAPS[this.player.mapId];
  }

  private createInitialPlayer(): PlayerState {
    const saved = loadProgress();
    const mapId: MapId = saved?.mapId && MAPS[saved.mapId] ? saved.mapId : 'qingyun';
    return {
      x: 320,
      y: 660,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      flying: false,
      meditating: false,
      autoFarm: false,
      mapId,
      realmIndex: saved?.realmIndex ?? 0,
      tuVi: saved?.tuVi ?? 0,
      tiemNang: saved?.tiemNang ?? 60,
      spiritStones: saved?.spiritStones ?? 50,
      hp: 140,
      mp: 90,
      elixirs: saved?.elixirs ?? 3,
      allocated: saved?.allocated ?? { hp: 0, mp: 0, atk: 0, def: 0, crit: 0 },
      equipment: saved?.equipment ?? { sword: null, robe: null, relic: null },
      ownedItems: saved?.ownedItems ?? [],
      kills: saved?.kills ?? 0,
      bossKills: saved?.bossKills ?? 0,
      killsSinceBoss: saved?.killsSinceBoss ?? 0,
      targetEnemyUid: null,
      comboStep: 0,
      comboResetTimer: 0,
      attackTimer: 0,
      attackAnimTimer: 0,
      invulnTimer: 0,
      ascendTimer: 0,
      ascendTick: 0,
      tribulationTimer: 0,
      walkCycle: 0,
      skillCooldowns: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    };
  }

  public resetSave(): void {
    clearProgress();
    this.player = this.createInitialPlayer();
    this.recalcStats(true);
    this.loadMap('qingyun', 320, MAPS.qingyun.groundY);
    this.callbacks.onToast('Đã tái sinh về Luyện Khí Sơ Kỳ tại Thanh Vân Sơn!', 'info');
    this.callbacks.onUiDirty();
  }

  public loadMap(mapId: MapId, spawnX: number, spawnY: number): void {
    this.player.mapId = mapId;
    this.player.x = spawnX;
    this.player.y = spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.flying = false;
    this.player.meditating = false;
    this.player.targetEnemyUid = null;

    this.enemies = [];
    this.projectiles = [];
    this.skyStrikes = [];
    this.loot = [];
    this.slashes = [];
    this.particles = [];

    const map = this.getMap();
    for (let i = 0; i < 9; i++) {
      this.spawnMapEnemy(map, true);
    }

    this.camera.x = this.player.x;
    this.camera.y = this.player.y - 120;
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
    this.keys.add(code);

    if (code === 'KeyB') {
      this.callbacks.onToggleShop();
      return;
    }
    if (code === 'KeyC') {
      this.callbacks.onToggleStats();
      return;
    }
    if (this.paused) return;

    // Jump or toggle Ngự Kiếm Phi Hành (mid-air jump enters flying mode!)
    if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') {
      this.player.meditating = false;
      if (this.player.onGround) {
        this.player.vy = -560;
        this.player.onGround = false;
        sfx.jump(false);
        this.spawnBurst(this.player.x, this.player.y, '#e2e8f0', 6, 90);
      } else if (!this.player.flying && this.player.mp > 6) {
        this.player.flying = true;
        this.player.vy = -120;
        sfx.jump(true);
        this.spawnBurst(this.player.x, this.player.y, '#38bdf8', 10, 120);
      }
    }

    // Drop down from flying / one-way platform
    if (code === 'KeyS' || code === 'ArrowDown') {
      if (this.player.flying) {
        this.player.flying = false;
      } else if (this.player.onGround && this.player.y < this.getMap().groundY - 5) {
        this.dropThroughTimer = 0.25;
        this.player.onGround = false;
      }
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

    // Skill hotkeys: 1-5 OR J/K/L/U/I
    if (code === 'Digit1' || code === 'KeyJ' || code === 'Enter') this.castSkill(1);
    else if (code === 'Digit2' || code === 'KeyK') this.castSkill(2);
    else if (code === 'Digit3' || code === 'KeyL') this.castSkill(3);
    else if (code === 'Digit4' || code === 'KeyU') this.castSkill(4);
    else if (code === 'Digit5' || code === 'KeyI') this.castSkill(5);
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
      this.player.autoFarm
        ? '🤖 Đã bật Tự Động Tu Luyện (Auto-Farm) — Bấm T để tắt'
        : '⏹ Đã tắt Tự Động Tu Luyện',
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
      if (d < bestDist && d < 900) {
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

    // Check NPC first
    if (map.npc && Math.hypot(p.x - map.npc.x, p.y - map.npc.y) < 115) {
      this.callbacks.onToggleShop();
      return;
    }

    // Check portals
    for (const portal of map.portals) {
      if (Math.hypot(p.x - portal.x, p.y - portal.y) < 95) {
        sfx.portal();
        this.loadMap(portal.targetMap, portal.targetX, portal.targetY);
        this.callbacks.onToast(`🌀 Đã truyền tống đến ${MAPS[portal.targetMap].name}!`, 'info');
        saveProgress(this.player);
        return;
      }
    }
  }

  public travelToMap(mapId: MapId): void {
    if (this.player.mapId === mapId) return;
    sfx.portal();
    const map = MAPS[mapId];
    this.loadMap(mapId, mapId === 'qingyun' ? 320 : 210, map.groundY);
    this.callbacks.onToast(`🌀 Đã Ngự Kiếm đến ${map.name}!`, 'info');
    saveProgress(this.player);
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
    p.tiemNang += 120 * p.realmIndex;
    p.tribulationTimer = 1.1;

    const newRealm = getRealm(p.realmIndex);
    this.recalcStats(true);
    sfx.breakthrough();
    this.camera.shake = 12;

    this.skyStrikes.push({
      x: p.x,
      y: p.y,
      radius: 130,
      color: '#fde047',
      life: 0.75,
      maxLife: 0.75,
      isLightning: true,
    });
    this.spawnBurst(p.x, p.y - 30, '#fde047', 34, 290);
    this.addFloatingText(p.x, p.y - 95, `⚡ ĐỘT PHÁ ${newRealm.name.toUpperCase()}!`, '#fde047', 21);
    this.callbacks.onToast(
      `⚡ Độ Kiếp thành công! Tấn thăng ${newRealm.name} — Hồi đầy HP/MP & nhận thêm Tiềm Năng!`,
      'realm'
    );
    saveProgress(p);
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
    saveProgress(p);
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
      saveProgress(p);
      return;
    }

    const slot = item.category as EquipmentSlot;
    const owned = p.ownedItems.includes(item.id);
    if (owned) {
      p.equipment[slot] = item.id;
      this.recalcStats(false);
      sfx.coin();
      this.callbacks.onToast(`Đã trang bị ${item.name}!`, 'info');
      saveProgress(p);
      return;
    }

    if (item.minRealm !== undefined && p.realmIndex < item.minRealm) {
      this.callbacks.onToast(`Cần đạt cảnh giới ${getRealm(item.minRealm).shortName}!`, 'danger');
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
    saveProgress(p);
  }

  public useElixir(): void {
    const p = this.player;
    if (p.elixirs <= 0) {
      this.callbacks.onToast('Hết Linh Đan! Bấm B vào Tiên Bảo Các để mua thêm.', 'info');
      return;
    }
    if (p.hp >= this.stats.maxHp - 1 && p.mp >= this.stats.maxMp - 1) return;

    p.elixirs -= 1;
    const healHp = Math.round(this.stats.maxHp * 0.6);
    const healMp = Math.round(this.stats.maxMp * 0.6);
    p.hp = Math.min(this.stats.maxHp, p.hp + healHp);
    p.mp = Math.min(this.stats.maxMp, p.mp + healMp);
    sfx.elixir();
    this.addFloatingText(p.x, p.y - 68, `+${healHp} HP · +${healMp} MP`, '#4ade80', 14);
    this.spawnBurst(p.x, p.y - 30, '#4ade80', 14, 140);
    this.callbacks.onUiDirty();
  }

  public castSkill(slot: SkillSlotIndex): void {
    const def = SKILL_MAP.get(slot);
    if (!def) return;
    const p = this.player;

    if (p.realmIndex < def.unlockRealm) {
      this.callbacks.onToast(
        `Cần Đột Phá lên ${getRealm(def.unlockRealm).shortName} để mở ${def.name}!`,
        'info'
      );
      return;
    }

    if (slot === 3) {
      // Toggle Tụ Linh Tĩnh Tâm (NRO Gồng KI!)
      if (p.skillCooldowns[3] > 0) return;
      p.meditating = !p.meditating;
      p.skillCooldowns[3] = def.cooldown;
      if (p.meditating) {
        p.vx = 0;
        sfx.meditate();
        this.addFloatingText(p.x, p.y - 72, '☯️ TỤ LINH KHÍ', '#4ade80', 14);
      }
      return;
    }

    p.meditating = false;

    if (slot === 1) {
      if (p.attackTimer <= 0) this.performSwordCombo();
      return;
    }

    if (p.skillCooldowns[slot] > 0) return;
    if (p.mp < def.mpCost) {
      this.addFloatingText(p.x, p.y - 68, 'Thiếu Linh Lực! (Bấm 3 gồng KI)', '#38bdf8', 13);
      return;
    }

    p.mp -= def.mpCost;
    p.skillCooldowns[slot] = def.cooldown;

    const target = this.getTargetEnemy();
    if (target) {
      p.facing = target.x >= p.x ? 1 : -1;
    }

    if (slot === 2) {
      // Vạn Kiếm Quy Tông: 5 piercing flying swords toward locked target or facing direction
      sfx.flyingSwords();
      p.attackAnimTimer = 0.22;
      const originX = p.x + p.facing * 20;
      const originY = p.y - 34;
      const baseAngle = target
        ? Math.atan2(target.y - target.height * 0.5 - originY, target.x - originX)
        : p.facing === 1
          ? 0
          : Math.PI;

      const swordColor = this.getEquippedSwordGlow();
      for (let i = 0; i < 5; i++) {
        const offsetAngle = (i - 2) * 0.085;
        const ang = baseAngle + offsetAngle;
        const speed = 700 + i * 22;
        const dmg = this.rollDamage(0.92);
        this.projectiles.push({
          uid: this.nextUid++,
          fromPlayer: true,
          kind: 'flying_sword',
          x: originX,
          y: originY + (i - 2) * 7,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          angle: ang,
          radius: 13,
          damage: dmg.amount,
          isCrit: dmg.isCrit,
          color: swordColor,
          life: 0.95,
          maxLife: 0.95,
          pierce: 4,
          hitUids: new Set(),
        });
      }
      this.camera.shake = Math.max(this.camera.shake, 4);
    } else if (slot === 4) {
      // Thái Cực Kiếm Trận: Sky thunder sword array at target (or ahead of hero)
      sfx.thunder();
      p.attackAnimTimer = 0.25;
      const strikeX = target ? target.x : p.x + p.facing * 180;
      const strikeY = target ? target.y : p.y;
      const radius = 155;

      this.skyStrikes.push({
        x: strikeX,
        y: strikeY,
        radius,
        color: '#c084fc',
        life: 0.55,
        maxLife: 0.55,
        isLightning: true,
      });
      this.camera.shake = Math.max(this.camera.shake, 9);
      this.spawnBurst(strikeX, strikeY - 30, '#c084fc', 26, 260);

      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - strikeX, e.y - strikeY) <= radius + e.width * 0.5) {
          const dmg = this.rollDamage(2.65);
          this.damageEnemy(e, dmg.amount, dmg.isCrit, 280);
        }
      }
    } else if (slot === 5) {
      // Kiếm Ý Hóa Thần (Transformation Buff)
      sfx.ascend();
      p.ascendTimer = 12;
      p.ascendTick = 0;
      this.recalcStats(false);
      this.camera.shake = Math.max(this.camera.shake, 9);
      this.spawnBurst(p.x, p.y - 34, '#facc15', 30, 260);
      this.addFloatingText(p.x, p.y - 86, '🔥 KIẾM Ý HÓA THẦN!', '#facc15', 19);
    }
  }

  private performSwordCombo(): void {
    const p = this.player;
    const target = this.getTargetEnemy();
    if (target && Math.hypot(target.x - p.x, target.y - p.y) < 360) {
      p.facing = target.x >= p.x ? 1 : -1;
    }

    p.attackTimer = 0.34 / this.stats.attackSpeed;
    p.attackAnimTimer = 0.19;
    p.comboResetTimer = 1.1;

    const step = p.comboStep;
    p.comboStep = ((p.comboStep + 1) % 3) as 0 | 1 | 2;
    sfx.slash(step);

    const swordGlow = this.getEquippedSwordGlow();
    const reach = step === 2 ? 128 : 98;
    this.slashes.push({
      x: p.x + p.facing * 26,
      y: p.y - 34,
      facing: p.facing,
      radius: reach,
      color: step === 2 ? '#fde047' : swordGlow,
      style: step === 0 ? 'slash' : step === 1 ? 'thrust' : 'spin',
      life: 0.16,
      maxLife: 0.16,
    });

    // Melee cleave in front of hero
    let hitMelee = false;
    const mult = step === 2 ? 1.45 : step === 1 ? 1.1 : 1.0;
    for (const e of [...this.enemies]) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const inFront = step === 2 ? Math.abs(dx) < reach : dx * p.facing > -24 && Math.abs(dx) < reach;
      if (inFront && Math.abs(dy) < 92) {
        hitMelee = true;
        const dmg = this.rollDamage(mult);
        this.damageEnemy(e, dmg.amount, dmg.isCrit, step === 2 ? 230 : 120);
        sfx.hit(dmg.isCrit);
      }
    }

    // Combo finisher OR ranged sword-qi wave when target is slightly farther (great for keyboard play!)
    if (step === 2 || !hitMelee) {
      const ox = p.x + p.facing * 24;
      const oy = p.y - 34;
      const ang =
        target && Math.hypot(target.x - p.x, target.y - p.y) < 460
          ? Math.atan2(target.y - target.height * 0.5 - oy, target.x - ox)
          : p.facing === 1
            ? 0
            : Math.PI;
      const spd = 620;
      const dmg = this.rollDamage(step === 2 ? 1.15 : 0.72);
      this.projectiles.push({
        uid: this.nextUid++,
        fromPlayer: true,
        kind: 'sword_qi',
        x: ox,
        y: oy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        angle: ang,
        radius: 12,
        damage: dmg.amount,
        isCrit: dmg.isCrit,
        color: step === 2 ? '#fde047' : swordGlow,
        life: 0.45,
        maxLife: 0.45,
        pierce: 2,
        hitUids: new Set(),
      });
    }
  }

  private getEquippedSwordGlow(): string {
    const swd = this.player.equipment.sword ? ITEM_MAP.get(this.player.equipment.sword) : null;
    return swd?.visual?.swordGlow ?? '#38bdf8';
  }

  private rollDamage(mult: number): { amount: number; isCrit: boolean } {
    const variance = 0.92 + Math.random() * 0.16;
    const isCrit = Math.random() < this.stats.critChance;
    const raw = this.stats.atk * mult * variance * (isCrit ? this.stats.critMult : 1);
    return { amount: Math.max(1, Math.round(raw)), isCrit };
  }

  public update(dt: number): void {
    if (this.paused) return;
    const cdt = Math.min(dt, 0.05);
    this.time += cdt;
    this.dropThroughTimer = Math.max(0, this.dropThroughTimer - cdt);

    const wasAscended = this.player.ascendTimer > 0;
    this.updatePlayer(cdt);
    if (wasAscended && this.player.ascendTimer <= 0) {
      this.recalcStats(false);
    }

    this.updateEnemies(cdt);
    this.updateProjectiles(cdt);
    this.updateLoot(cdt);
    this.updateEffects(cdt);

    // Maintain enemy population on current map
    const map = this.getMap();
    this.spawnTimer -= cdt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 1.9;
      const normalCount = this.enemies.filter((e) => !e.isBoss).length;
      if (normalCount < 10) {
        this.spawnMapEnemy(map, false);
      }
    }

    // Autosave
    this.saveTimer += cdt;
    if (this.saveTimer >= 7) {
      this.saveTimer = 0;
      saveProgress(this.player);
    }

    // Smooth camera clamped to map
    const targetCamX = this.player.x;
    const targetCamY = this.player.y - 110;
    this.camera.x += (targetCamX - this.camera.x) * Math.min(1, cdt * 7.5);
    this.camera.y += (targetCamY - this.camera.y) * Math.min(1, cdt * 6);
    this.camera.shake = Math.max(0, this.camera.shake - cdt * 26);
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    const map = this.getMap();

    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.tribulationTimer = Math.max(0, p.tribulationTimer - dt);

    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.comboStep = 0;
    }

    for (const k of [1, 2, 3, 4, 5] as SkillSlotIndex[]) {
      p.skillCooldowns[k] = Math.max(0, p.skillCooldowns[k] - dt);
    }

    // Input direction
    let moveX = 0;
    let moveY = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;

    // Auto-Farm AI (when enabled and player isn't pressing movement keys)
    if (p.autoFarm && moveX === 0 && moveY === 0) {
      this.runAutoFarmStep(dt);
    } else {
      if (moveX !== 0 || moveY !== 0) {
        p.meditating = false;
      }

      if (p.meditating) {
        p.vx *= 0.8;
      } else {
        if (moveX !== 0) p.facing = moveX > 0 ? 1 : -1;
        p.vx = moveX * this.stats.moveSpeed;
      }

      if (p.flying) {
        p.vy = moveY * this.stats.moveSpeed * 0.92;
        if (moveY === 0) {
          p.vy = Math.sin(this.time * 4) * 14;
        }
        // Subtle MP drain while sword-flying (like NRO Khinh Công)
        p.mp = Math.max(0, p.mp - 3.5 * dt);
        if (p.mp <= 0.5) {
          p.flying = false;
        }
        // Sword flight particles
        if (Math.random() < 0.45) {
          this.particles.push({
            x: p.x - p.facing * 14,
            y: p.y + 2,
            vx: -p.vx * 0.25 + (Math.random() - 0.5) * 30,
            vy: 15 + Math.random() * 20,
            radius: 3.5,
            color: this.getEquippedSwordGlow(),
            life: 0.25,
            maxLife: 0.25,
          });
        }
      } else {
        p.vy += GRAVITY * dt;
      }

      // Hold 1 / J to auto-combo
      if ((this.keys.has('Digit1') || this.keys.has('KeyJ')) && p.attackTimer <= 0 && !p.meditating) {
        this.performSwordCombo();
      }
    }

    // Apply position & platform collision
    const prevY = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    p.x = Math.max(40, Math.min(map.width - 40, p.x));
    p.y = Math.max(95, p.y);

    p.onGround = false;

    // Ground collision
    if (p.y >= map.groundY) {
      p.y = map.groundY;
      p.vy = 0;
      p.onGround = true;
      if (moveY >= 0) p.flying = false;
    }

    // One-way platform landing
    if (!p.flying && p.vy >= 0 && this.dropThroughTimer <= 0) {
      for (const plat of map.platforms) {
        const withinX = p.x >= plat.x - 12 && p.x <= plat.x + plat.w + 12;
        if (withinX && prevY <= plat.y + 8 && p.y >= plat.y) {
          p.y = plat.y;
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }
    }

    if (Math.abs(p.vx) > 20 && p.onGround) {
      p.walkCycle += dt * 11;
    }

    // Passive & Meditation & Safe Zone Regen
    const inSafe = map.safeZoneMaxX !== undefined && p.x <= map.safeZoneMaxX;
    if (p.meditating) {
      p.hp = Math.min(this.stats.maxHp, p.hp + this.stats.maxHp * 0.14 * dt);
      p.mp = Math.min(this.stats.maxMp, p.mp + this.stats.maxMp * 0.22 * dt);
      if (Math.random() < 0.45) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 48,
          y: p.y - 4,
          vx: (Math.random() - 0.5) * 16,
          vy: -65 - Math.random() * 55,
          radius: 3.2,
          color: '#4ade80',
          life: 0.55,
          maxLife: 0.55,
        });
      }
    } else if (inSafe) {
      p.hp = Math.min(this.stats.maxHp, p.hp + this.stats.maxHp * 0.18 * dt);
      p.mp = Math.min(this.stats.maxMp, p.mp + this.stats.maxMp * 0.24 * dt);
    } else if (!p.flying) {
      p.hp = Math.min(this.stats.maxHp, p.hp + this.stats.maxHp * 0.014 * dt);
      p.mp = Math.min(this.stats.maxMp, p.mp + this.stats.maxMp * 0.045 * dt);
    }

    // Active Skill 5: Kiếm Ý Hóa Thần orbiting spirit swords auto-strike nearby foes
    if (p.ascendTimer > 0) {
      p.ascendTimer = Math.max(0, p.ascendTimer - dt);
      p.ascendTick -= dt;
      if (Math.random() < 0.5) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 38,
          y: p.y - Math.random() * 52,
          vx: (Math.random() - 0.5) * 24,
          vy: -75 - Math.random() * 50,
          radius: 3,
          color: '#fde047',
          life: 0.35,
          maxLife: 0.35,
        });
      }
      if (p.ascendTick <= 0) {
        p.ascendTick = 0.42;
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - p.x, e.y - p.y) < 165) {
            const dmg = this.rollDamage(0.6);
            this.damageEnemy(e, dmg.amount, dmg.isCrit, 80);
          }
        }
      }
    }
  }

  private runAutoFarmStep(dt: number): void {
    const p = this.player;
    // Use elixir if low HP
    if (p.hp < this.stats.maxHp * 0.35 && p.elixirs > 0) {
      this.useElixir();
    }
    // Meditate if low HP or MP and no immediate danger
    if ((p.mp < this.stats.maxMp * 0.2 || p.hp < this.stats.maxHp * 0.4) && !p.meditating) {
      const closestDist = this.enemies.reduce(
        (min, e) => Math.min(min, Math.hypot(e.x - p.x, e.y - p.y)),
        Infinity
      );
      if (closestDist > 180) {
        p.meditating = true;
      }
    }
    if (p.meditating) {
      p.vx = 0;
      p.vy = p.flying ? 0 : p.vy + GRAVITY * dt;
      if (p.hp >= this.stats.maxHp * 0.85 && p.mp >= this.stats.maxMp * 0.85) {
        p.meditating = false;
      }
      return;
    }

    const target = this.getTargetEnemy();
    if (!target) {
      p.vx = 0;
      p.vy = p.flying ? 0 : p.vy + GRAVITY * dt;
      return;
    }

    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const dist = Math.hypot(dx, dy);
    p.facing = dx >= 0 ? 1 : -1;

    // Fly automatically if target is high above
    if (dy < -75 && p.mp > 12) {
      p.flying = true;
    } else if (dy > 40 && p.flying) {
      p.flying = false;
    }

    if (Math.abs(dx) > 80) {
      p.vx = Math.sign(dx) * this.stats.moveSpeed * 0.92;
    } else {
      p.vx = 0;
    }

    if (p.flying) {
      p.vy = Math.abs(dy) > 24 ? Math.sign(dy) * this.stats.moveSpeed * 0.8 : 0;
    } else {
      p.vy += GRAVITY * dt;
    }

    // Cast skills smartly
    if (p.realmIndex >= 2 && p.skillCooldowns[5] <= 0 && p.mp >= 48 && p.ascendTimer <= 0) {
      this.castSkill(5);
    } else if (p.realmIndex >= 1 && p.skillCooldowns[4] <= 0 && p.mp >= 34 && dist < 340) {
      this.castSkill(4);
    } else if (p.skillCooldowns[2] <= 0 && p.mp >= 18 && dist < 420) {
      this.castSkill(2);
    } else if (p.attackTimer <= 0 && dist < 240) {
      this.performSwordCombo();
    }
  }

  private damageEnemy(enemy: EnemyEntity, rawDmg: number, isCrit: boolean, knockback: number): void {
    const finalDmg = Math.max(1, Math.round(rawDmg - enemy.def * 0.55));
    enemy.hp -= finalDmg;
    enemy.hitFlash = 0.12;
    this.player.targetEnemyUid = enemy.uid;

    const dir = enemy.x >= this.player.x ? 1 : -1;
    enemy.knockVx += dir * knockback * (enemy.isBoss ? 0.2 : 1);

    // NRO-style: EVERY hit gives a bit of Tu Vi & Tiem Nang!
    const hitGain = Math.max(1, Math.round(enemy.tuVi * 0.04));
    this.player.tuVi += hitGain;
    this.player.tiemNang += Math.max(1, Math.round(hitGain * 0.7));

    if (this.stats.lifeSteal > 0) {
      this.player.hp = Math.min(this.stats.maxHp, this.player.hp + finalDmg * this.stats.lifeSteal);
    }

    this.addFloatingText(
      enemy.x + (Math.random() - 0.5) * 20,
      enemy.y - enemy.height - 10,
      isCrit ? `${finalDmg}!` : `${finalDmg}`,
      isCrit ? '#fde047' : '#ffffff',
      isCrit ? 19 : 14
    );

    if (isCrit) this.camera.shake = Math.max(this.camera.shake, 4.5);
    this.spawnBurst(enemy.x, enemy.y - enemy.height * 0.5, isCrit ? '#fde047' : enemy.color, isCrit ? 9 : 5, 145);

    if (enemy.hp <= 0) {
      this.onEnemyKilled(enemy);
    }
  }

  private onEnemyKilled(enemy: EnemyEntity): void {
    const idx = this.enemies.indexOf(enemy);
    if (idx !== -1) this.enemies.splice(idx, 1);

    const p = this.player;
    if (p.targetEnemyUid === enemy.uid) {
      p.targetEnemyUid = null;
    }

    p.kills += 1;
    p.tuVi += enemy.tuVi;
    p.tiemNang += enemy.tiemNang;

    if (enemy.isBoss) {
      p.bossKills += 1;
      this.camera.shake = 12;
      this.callbacks.onToast(`🏆 Trảm diệt ${enemy.name}! Nhận mưa Linh Thạch & Tu Vi!`, 'gold');
    } else {
      p.killsSinceBoss += 1;
    }

    this.addFloatingText(
      enemy.x,
      enemy.y - enemy.height - 26,
      `+${enemy.tuVi} Tu Vi · +${enemy.tiemNang} TN`,
      '#c084fc',
      12
    );

    // Notify when ready for breakthrough
    if (this.canBreakthrough() && p.tuVi - enemy.tuVi < getRealm(p.realmIndex).tuViRequired) {
      this.callbacks.onToast('⚡ Tu Vi đã viên mãn! Bấm C để Độ Kiếp Đột Phá Cảnh Giới!', 'realm');
    }

    // Drop spirit stones
    const count = enemy.isBoss ? 8 : 2;
    const each = Math.max(1, Math.round(enemy.spiritStones / count));
    for (let i = 0; i < count; i++) {
      this.loot.push({
        uid: this.nextUid++,
        x: enemy.x,
        y: enemy.y - 24,
        vx: (Math.random() - 0.5) * 190,
        vy: -180 - Math.random() * 140,
        kind: 'stone',
        value: each,
        life: 25,
      });
    }

    if (enemy.isBoss || Math.random() < 0.2) {
      this.loot.push({
        uid: this.nextUid++,
        x: enemy.x,
        y: enemy.y - 28,
        vx: (Math.random() - 0.5) * 120,
        vy: -220,
        kind: enemy.isBoss ? 'elixir' : 'qi_orb',
        value: enemy.isBoss ? 2 : 0.2,
        life: 25,
      });
    }

    this.spawnBurst(enemy.x, enemy.y - enemy.height * 0.5, enemy.color, enemy.isBoss ? 30 : 12, 220);

    // Spawn Boss on current map every BOSS_KILL_THRESHOLD kills
    const hasBoss = this.enemies.some((e) => e.isBoss);
    if (!hasBoss && p.killsSinceBoss >= BOSS_KILL_THRESHOLD) {
      p.killsSinceBoss = 0;
      this.spawnBoss();
    }

    this.callbacks.onUiDirty();
  }

  private damagePlayer(rawDmg: number): void {
    const p = this.player;
    const map = this.getMap();
    if (p.invulnTimer > 0) return;
    if (map.safeZoneMaxX !== undefined && p.x <= map.safeZoneMaxX) return;

    const dmg = Math.max(1, Math.round(rawDmg - this.stats.def * 0.65));
    p.hp -= dmg;
    p.invulnTimer = 0.3;
    p.meditating = false;
    this.camera.shake = Math.max(this.camera.shake, 5);
    sfx.hurt();
    this.addFloatingText(p.x, p.y - 66, `-${dmg}`, '#f87171', 15);
    this.spawnBurst(p.x, p.y - 30, '#f87171', 7, 130);

    if (p.hp <= 0) {
      const lost = Math.min(p.spiritStones, Math.floor(p.spiritStones * 0.1));
      p.spiritStones -= lost;
      this.loadMap('qingyun', 320, MAPS.qingyun.groundY);
      p.hp = this.stats.maxHp;
      p.mp = this.stats.maxMp;
      p.invulnTimer = 1.5;
      this.callbacks.onToast(
        lost > 0
          ? `💀 Trọng thương! Được đưa về Thanh Vân Sơn hồi phục (-${lost} Linh Thạch).`
          : '💀 Trọng thương! Được đưa về Thanh Vân Sơn hồi phục.',
        'danger'
      );
      saveProgress(p);
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const map = this.getMap();
    const playerInSafe = map.safeZoneMaxX !== undefined && p.x <= map.safeZoneMaxX;
    const minEnemyX = (map.safeZoneMaxX ?? 120) + 50;

    for (const e of this.enemies) {
      e.animTime += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackTimer = Math.max(0, e.attackTimer - dt);
      e.knockVx *= Math.pow(0.002, dt);

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const aggroRange = e.isBoss ? 720 : 420;

      if (!playerInSafe && dist < aggroRange) {
        e.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > e.attackRange * 0.78) {
          e.vx = Math.sign(dx) * e.speed;
        } else {
          e.vx = 0;
        }

        if (e.flying) {
          const desiredY = Math.min(map.groundY - 60, Math.max(180, p.y - 45));
          e.vy = (desiredY - e.y) * 2.2;
        } else {
          e.vy += GRAVITY * dt;
        }

        if (dist <= e.attackRange + 24 && e.attackTimer <= 0) {
          e.attackTimer = e.attackCooldown;
          if (e.ranged) {
            const oy = e.y - e.height * 0.5;
            const ang = Math.atan2(p.y - 34 - oy, p.x - e.x);
            const shots = e.isBoss ? 3 : 1;
            for (let s = 0; s < shots; s++) {
              const spread = shots === 1 ? 0 : (s - 1) * 0.22;
              const spd = e.isBoss ? 380 : 320;
              this.projectiles.push({
                uid: this.nextUid++,
                fromPlayer: false,
                kind: e.isBoss ? 'boss_flame' : 'enemy_orb',
                x: e.x,
                y: oy,
                vx: Math.cos(ang + spread) * spd,
                vy: Math.sin(ang + spread) * spd,
                angle: ang + spread,
                radius: e.isBoss ? 11 : 7,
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
          e.patrolTimer = 1.8 + Math.random() * 2.2;
          e.patrolDir = Math.random() < 0.5 ? -1 : 1;
        }
        e.facing = e.patrolDir;
        e.vx = e.patrolDir * e.speed * 0.35;
        if (e.flying) {
          e.vy = Math.sin(this.time * 2.5 + e.uid) * 35;
        } else {
          e.vy += GRAVITY * dt;
        }
      }

      e.x += (e.vx + e.knockVx) * dt;
      e.y += e.vy * dt;

      // Clamp to combat zone
      if (e.x < minEnemyX) {
        e.x = minEnemyX;
        e.patrolDir = 1;
      }
      if (e.x > map.width - 70) {
        e.x = map.width - 70;
        e.patrolDir = -1;
      }
      if (!e.flying && e.y >= map.groundY) {
        e.y = map.groundY;
        e.vy = 0;
      }
      if (e.flying) {
        e.y = Math.max(150, Math.min(map.groundY - 50, e.y));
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

      if (proj.life <= 0 || proj.x < 0 || proj.x > map.width) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.fromPlayer) {
        if (Math.random() < 0.55) {
          this.particles.push({
            x: proj.x,
            y: proj.y,
            vx: -proj.vx * 0.08,
            vy: -proj.vy * 0.08,
            radius: 3.2,
            color: proj.color,
            life: 0.16,
            maxLife: 0.16,
          });
        }

        let removed = false;
        for (const e of [...this.enemies]) {
          if (proj.hitUids?.has(e.uid)) continue;
          const ey = e.y - e.height * 0.5;
          if (Math.hypot(e.x - proj.x, ey - proj.y) <= proj.radius + Math.max(e.width, e.height) * 0.45) {
            proj.hitUids?.add(e.uid);
            this.damageEnemy(e, proj.damage, Boolean(proj.isCrit), 110);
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
        if (map.safeZoneMaxX !== undefined && proj.x <= map.safeZoneMaxX) {
          this.projectiles.splice(i, 1);
          continue;
        }
        if (Math.hypot(p.x - proj.x, p.y - 32 - proj.y) <= proj.radius + 20) {
          this.damagePlayer(proj.damage);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateLoot(dt: number): void {
    const p = this.player;
    const map = this.getMap();

    for (let i = this.loot.length - 1; i >= 0; i--) {
      const drop = this.loot[i];
      drop.life -= dt;
      if (drop.life <= 0) {
        this.loot.splice(i, 1);
        continue;
      }

      drop.vy += GRAVITY * 0.65 * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.vx *= Math.pow(0.08, dt);

      if (drop.y >= map.groundY - 8) {
        drop.y = map.groundY - 8;
        drop.vy = 0;
      }

      // Auto-magnet when nearby
      const dx = p.x - drop.x;
      const dy = p.y - 26 - drop.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 175) {
        drop.x += (dx / dist) * 440 * dt;
        drop.y += (dy / dist) * 440 * dt;
      }

      if (dist < 34) {
        if (drop.kind === 'stone') {
          p.spiritStones += drop.value;
          sfx.coin();
          this.addFloatingText(p.x, p.y - 62, `+${drop.value} Linh Thạch`, '#fde047', 12);
        } else if (drop.kind === 'elixir') {
          p.elixirs += drop.value;
          sfx.elixir();
          this.addFloatingText(p.x, p.y - 62, `+${drop.value} Linh Đan!`, '#4ade80', 14);
        } else {
          const heal = Math.round(this.stats.maxHp * drop.value);
          p.hp = Math.min(this.stats.maxHp, p.hp + heal);
          p.mp = Math.min(this.stats.maxMp, p.mp + Math.round(this.stats.maxMp * drop.value));
          sfx.elixir();
          this.addFloatingText(p.x, p.y - 62, `+${heal} Sinh/Linh Lực`, '#38bdf8', 12);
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
      if (pt.gravity) pt.vy += pt.gravity * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.skyStrikes.length - 1; i >= 0; i--) {
      this.skyStrikes[i].life -= dt;
      if (this.skyStrikes[i].life <= 0) this.skyStrikes.splice(i, 1);
    }
  }

  private spawnMapEnemy(map: MapDefinition, initial: boolean): void {
    const id = map.enemyPool[Math.floor(Math.random() * map.enemyPool.length)];
    const tpl = ENEMY_TEMPLATES[id];
    if (!tpl) return;

    const minX = (map.safeZoneMaxX ?? 180) + 120;
    const maxX = map.width - 180;
    let x = minX + Math.random() * (maxX - minX);
    if (!initial && Math.abs(x - this.player.x) < 280) {
      x = Math.min(maxX, Math.max(minX, this.player.x + (Math.random() < 0.5 ? 420 : -420)));
    }
    const y = tpl.flying ? map.groundY - 140 - Math.random() * 140 : map.groundY;
    this.enemies.push(this.instantiateEnemy(tpl, x, y, 1));
  }

  private spawnBoss(): void {
    const map = this.getMap();
    const tpl = ENEMY_TEMPLATES[map.bossId];
    if (!tpl) return;
    const scale = 1 + this.player.bossKills * 0.18;
    const minX = (map.safeZoneMaxX ?? 220) + 200;
    const x = Math.min(map.width - 260, Math.max(minX, this.player.x + this.player.facing * 320));
    const y = tpl.flying ? map.groundY - 160 : map.groundY;

    const boss = this.instantiateEnemy(tpl, x, y, scale);
    this.enemies.push(boss);
    this.player.targetEnemyUid = boss.uid;
    sfx.bossSpawn();
    this.camera.shake = 10;
    this.callbacks.onToast(`⚠️ ĐẠI YÊU ${boss.name} giáng lâm tại ${map.name}!`, 'danger');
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
      knockVx: 0,
      patrolDir: Math.random() < 0.5 ? -1 : 1,
      patrolTimer: 1.5,
      animTime: Math.random() * 6,
    };
  }

  public addFloatingText(x: number, y: number, text: string, color: string, size: number): void {
    this.texts.push({
      x,
      y,
      vy: -46,
      text,
      color,
      size,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, maxSpeed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * maxSpeed;
      const life = 0.25 + Math.random() * 0.28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 2.5 + Math.random() * 3.5,
        color,
        life,
        maxLife: life,
      });
    }
  }
}
