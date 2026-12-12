import { BOSS_TEMPLATES, ENEMY_TEMPLATES } from '../data/enemies';
import { ITEM_MAP } from '../data/items';
import { SKILL_MAP } from '../data/skills';
import { sfx } from '../engine/audio';
import { clearProgress, loadProgress, saveProgress } from '../engine/storage';
import type {
  EnemyEntity,
  EnemyTemplate,
  EquipmentSlot,
  FloatingText,
  LootDrop,
  Particle,
  PlayerState,
  PlayerStats,
  Projectile,
  SkillKey,
  SlashEffect,
  StatKey,
  WorldProp,
} from '../types';
import { computePlayerStats, expRequiredForLevel } from './stats';
import {
  BOSS_KILL_THRESHOLD,
  generateWorldProps,
  MERCHANT_POS,
  SAFE_ZONE_RADIUS,
  WORLD_RADIUS,
} from './world';

export interface GameCallbacks {
  onToast: (message: string, tone?: 'info' | 'gold' | 'danger' | 'level') => void;
  onUiDirty: () => void;
  onToggleShop: () => void;
  onToggleStats: () => void;
}

export class GameEngine {
  public player: PlayerState;
  public stats: PlayerStats;
  public enemies: EnemyEntity[] = [];
  public projectiles: Projectile[] = [];
  public loot: LootDrop[] = [];
  public texts: FloatingText[] = [];
  public particles: Particle[] = [];
  public slashes: SlashEffect[] = [];
  public props: WorldProp[] = generateWorldProps();

  public camera = { x: 0, y: 0, shake: 0 };
  public mouseScreen = { x: 0, y: 0 };
  public mouseDown = false;
  public paused = false;
  public time = 0;

  private keys = new Set<string>();
  private nextUid = 1;
  private spawnTimer = 0;
  private saveTimer = 0;
  private callbacks: GameCallbacks;

  constructor(callbacks: GameCallbacks) {
    this.callbacks = callbacks;
    this.player = this.createInitialPlayer();
    this.stats = computePlayerStats(this.player);
    this.player.hp = this.stats.maxHp;
    this.player.mp = this.stats.maxMp;
    this.seedInitialEnemies();
  }

  private createInitialPlayer(): PlayerState {
    const saved = loadProgress();
    const level = saved?.level ?? 1;
    return {
      x: 0,
      y: 40,
      vx: 0,
      vy: 0,
      radius: 17,
      facingAngle: 0,
      level,
      exp: saved?.exp ?? 0,
      expToNext: expRequiredForLevel(level),
      gold: saved?.gold ?? 40,
      hp: 115,
      mp: 75,
      statPoints: saved?.statPoints ?? 0,
      allocated: saved?.allocated ?? { str: 0, vit: 0, agi: 0, int: 0 },
      equipment: saved?.equipment ?? { weapon: null, armor: null, accessory: null },
      ownedItems: saved?.ownedItems ?? [],
      hpPotions: saved?.hpPotions ?? 3,
      mpPotions: saved?.mpPotions ?? 2,
      kills: saved?.kills ?? 0,
      bossKills: saved?.bossKills ?? 0,
      killsSinceBoss: saved?.killsSinceBoss ?? 0,
      attackTimer: 0,
      attackSwingTimer: 0,
      attackSwingAngle: 0,
      invulnTimer: 0,
      dashTimer: 0,
      dashVx: 0,
      dashVy: 0,
      bladeStormTimer: 0,
      bladeStormTick: 0,
      skillCooldowns: { Q: 0, SHIFT: 0, E: 0, R: 0 },
    };
  }

  public resetSave(): void {
    clearProgress();
    this.player = this.createInitialPlayer();
    this.recalcStats(true);
    this.enemies = [];
    this.projectiles = [];
    this.loot = [];
    this.texts = [];
    this.particles = [];
    this.slashes = [];
    this.seedInitialEnemies();
    this.callbacks.onToast('Đã đặt lại dữ liệu lưu. Chúc bạn cày cấp vui vẻ!', 'info');
    this.callbacks.onUiDirty();
  }

  public recalcStats(refill = false): void {
    const prevMaxHp = this.stats?.maxHp || 115;
    const prevMaxMp = this.stats?.maxMp || 75;
    this.stats = computePlayerStats(this.player);
    if (refill) {
      this.player.hp = this.stats.maxHp;
      this.player.mp = this.stats.maxMp;
    } else {
      const hpDiff = Math.max(0, this.stats.maxHp - prevMaxHp);
      const mpDiff = Math.max(0, this.stats.maxMp - prevMaxMp);
      this.player.hp = Math.min(this.stats.maxHp, this.player.hp + hpDiff);
      this.player.mp = Math.min(this.stats.maxMp, this.player.mp + mpDiff);
    }
    this.callbacks.onUiDirty();
  }

  private seedInitialEnemies(): void {
    for (let i = 0; i < 24; i++) {
      this.spawnRandomEnemy();
    }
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

    if (code === 'KeyQ') this.castSkill('Q');
    else if (code === 'ShiftLeft' || code === 'ShiftRight') this.castSkill('SHIFT');
    else if (code === 'KeyE') this.castSkill('E');
    else if (code === 'KeyR') this.castSkill('R');
    else if (code === 'Digit1') this.usePotion('hp');
    else if (code === 'Digit2') this.usePotion('mp');
    else if (code === 'KeyF') {
      const d = Math.hypot(this.player.x - MERCHANT_POS.x, this.player.y - MERCHANT_POS.y);
      if (d < 110) this.callbacks.onToggleShop();
    }
  }

  public handleKeyUp(code: string): void {
    this.keys.delete(code);
  }

  public clearInputs(): void {
    this.keys.clear();
    this.mouseDown = false;
  }

  public setMouseScreen(x: number, y: number): void {
    this.mouseScreen.x = x;
    this.mouseScreen.y = y;
  }

  public getMouseWorld(canvasWidth: number, canvasHeight: number): { x: number; y: number } {
    return {
      x: this.camera.x + (this.mouseScreen.x - canvasWidth / 2),
      y: this.camera.y + (this.mouseScreen.y - canvasHeight / 2),
    };
  }

  public update(dt: number, canvasWidth: number, canvasHeight: number): void {
    if (this.paused) return;

    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    this.updateAim(canvasWidth, canvasHeight);
    this.updatePlayer(clampedDt);
    this.updateEnemies(clampedDt);
    this.updateProjectiles(clampedDt);
    this.updateLoot(clampedDt);
    this.updateEffects(clampedDt);

    // Maintain enemy population
    this.spawnTimer -= clampedDt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 1.4;
      const normalCount = this.enemies.filter((e) => !e.isBoss).length;
      if (normalCount < 32) {
        this.spawnRandomEnemy();
      }
    }

    // Periodic autosave
    this.saveTimer += clampedDt;
    if (this.saveTimer >= 8) {
      this.saveTimer = 0;
      saveProgress(this.player);
    }

    // Smooth camera follow + screen shake decay
    this.camera.x += (this.player.x - this.camera.x) * Math.min(1, clampedDt * 9);
    this.camera.y += (this.player.y - this.camera.y) * Math.min(1, clampedDt * 9);
    this.camera.shake = Math.max(0, this.camera.shake - clampedDt * 28);
  }

  private updateAim(canvasWidth: number, canvasHeight: number): void {
    const mw = this.getMouseWorld(canvasWidth, canvasHeight);
    this.player.facingAngle = Math.atan2(mw.y - this.player.y, mw.x - this.player.x);
  }

  private updatePlayer(dt: number): void {
    const p = this.player;

    // Tick timers & cooldowns
    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.attackSwingTimer = Math.max(0, p.attackSwingTimer - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    for (const k of ['Q', 'SHIFT', 'E', 'R'] as SkillKey[]) {
      p.skillCooldowns[k] = Math.max(0, p.skillCooldowns[k] - dt);
    }

    // Movement
    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.vx = p.dashVx;
      p.vy = p.dashVy;
      // Trail particles
      this.particles.push({
        x: p.x + (Math.random() - 0.5) * 10,
        y: p.y + (Math.random() - 0.5) * 10,
        vx: -p.dashVx * 0.1,
        vy: -p.dashVy * 0.1,
        radius: 9,
        color: '#a78bfa',
        life: 0.22,
        maxLife: 0.22,
      });
    } else {
      let ix = 0;
      let iy = 0;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
      const len = Math.hypot(ix, iy);
      if (len > 0) {
        ix /= len;
        iy /= len;
      }
      p.vx = ix * this.stats.moveSpeed;
      p.vy = iy * this.stats.moveSpeed;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Keep inside world bounds
    const distFromCenter = Math.hypot(p.x, p.y);
    if (distFromCenter > WORLD_RADIUS - p.radius) {
      const scale = (WORLD_RADIUS - p.radius) / distFromCenter;
      p.x *= scale;
      p.y *= scale;
    }

    // Collide smoothly with world props
    for (const prop of this.props) {
      const dx = p.x - prop.x;
      const dy = p.y - prop.y;
      const dist = Math.hypot(dx, dy);
      const minDist = p.radius + prop.radius * 0.72;
      if (dist > 0 && dist < minDist) {
        const push = minDist - dist;
        p.x += (dx / dist) * push;
        p.y += (dy / dist) * push;
      }
    }

    // Passive regen (fast in village safe zone!)
    const inSafeZone = Math.hypot(p.x, p.y) <= SAFE_ZONE_RADIUS;
    const hpRegen = inSafeZone ? this.stats.maxHp * 0.16 : this.stats.maxHp * 0.012;
    const mpRegen = inSafeZone ? this.stats.maxMp * 0.22 : this.stats.maxMp * 0.045;
    p.hp = Math.min(this.stats.maxHp, p.hp + hpRegen * dt);
    p.mp = Math.min(this.stats.maxMp, p.mp + mpRegen * dt);

    // Basic Attack (left click or Space)
    if ((this.mouseDown || this.keys.has('Space')) && p.attackTimer <= 0) {
      this.performBasicAttack();
    }

    // Active Ultimate: Blade Storm (R)
    if (p.bladeStormTimer > 0) {
      p.bladeStormTimer = Math.max(0, p.bladeStormTimer - dt);
      p.bladeStormTick -= dt;
      if (p.bladeStormTick <= 0) {
        p.bladeStormTick = 0.28;
        const radius = 135;
        let hitAny = false;
        for (const enemy of [...this.enemies]) {
          const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
          if (dist <= radius + enemy.radius) {
            hitAny = true;
            const dmg = this.rollDamage(0.85 * this.stats.magicPower);
            this.damageEnemy(enemy, dmg.amount, dmg.isCrit, 120);
            // Extra lifesteal from ultimate
            p.hp = Math.min(this.stats.maxHp, p.hp + Math.max(2, dmg.amount * 0.08));
          }
        }
        if (hitAny) sfx.hit(false);
      }
    }
  }

  private rollDamage(multiplier: number): { amount: number; isCrit: boolean } {
    const variance = 0.9 + Math.random() * 0.2;
    const isCrit = Math.random() < this.stats.critChance;
    const raw = this.stats.atk * multiplier * variance * (isCrit ? this.stats.critMult : 1);
    return { amount: Math.max(1, Math.round(raw)), isCrit };
  }

  private performBasicAttack(): void {
    const p = this.player;
    p.attackTimer = 0.42 / this.stats.attackSpeed;
    p.attackSwingTimer = 0.16;
    p.attackSwingAngle = p.facingAngle;

    const range = 78;
    const arc = Math.PI * 0.72;
    sfx.slash();

    this.slashes.push({
      x: p.x,
      y: p.y,
      angle: p.facingAngle,
      arc,
      radius: range,
      color: '#e2e8f0',
      life: 0.15,
      maxLife: 0.15,
    });

    for (const enemy of [...this.enemies]) {
      const dx = enemy.x - p.x;
      const dy = enemy.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > range + enemy.radius) continue;

      const angleToEnemy = Math.atan2(dy, dx);
      const diff = Math.abs(normalizeAngle(angleToEnemy - p.facingAngle));
      if (diff <= arc * 0.55 || dist < 34) {
        const dmg = this.rollDamage(1.0);
        this.damageEnemy(enemy, dmg.amount, dmg.isCrit, 180);
        sfx.hit(dmg.isCrit);
      }
    }
  }

  public castSkill(key: SkillKey): void {
    const def = SKILL_MAP.get(key);
    if (!def) return;
    const p = this.player;

    if (p.level < def.unlockLevel) {
      this.callbacks.onToast(`Cần Lv.${def.unlockLevel} để mở khóa ${def.name}!`, 'info');
      return;
    }
    if (p.skillCooldowns[key] > 0) return;
    if (p.mp < def.mpCost) {
      this.addFloatingText(p.x, p.y - 24, 'Thiếu MP!', '#60a5fa', 13);
      return;
    }

    p.mp -= def.mpCost;
    p.skillCooldowns[key] = def.cooldown;
    sfx.skill(key);

    if (key === 'Q') {
      // Xoáy Kiếm 360
      const radius = 122;
      this.slashes.push({
        x: p.x,
        y: p.y,
        angle: p.facingAngle,
        arc: Math.PI * 2,
        radius,
        color: '#38bdf8',
        life: 0.25,
        maxLife: 0.25,
      });
      this.camera.shake = Math.max(this.camera.shake, 5);
      for (const enemy of [...this.enemies]) {
        const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
        if (dist <= radius + enemy.radius) {
          const dmg = this.rollDamage(1.85);
          this.damageEnemy(enemy, dmg.amount, dmg.isCrit, 340);
        }
      }
      this.spawnBurst(p.x, p.y, '#38bdf8', 16, 220);
    } else if (key === 'SHIFT') {
      // Lướt Bóng
      const speed = 720;
      p.dashTimer = 0.22;
      p.invulnTimer = 0.35;
      p.dashVx = Math.cos(p.facingAngle) * speed;
      p.dashVy = Math.sin(p.facingAngle) * speed;
      // Immediate pierce strike along short dash path
      for (const enemy of [...this.enemies]) {
        const dx = enemy.x - p.x;
        const dy = enemy.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 170) {
          const angleDiff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - p.facingAngle));
          if (angleDiff < 0.55) {
            const dmg = this.rollDamage(1.35);
            this.damageEnemy(enemy, dmg.amount, dmg.isCrit, 160);
          }
        }
      }
    } else if (key === 'E') {
      // Cầu Lửa nổ lan
      const speed = 520;
      const dmg = this.rollDamage(2.2 * this.stats.magicPower);
      this.projectiles.push({
        uid: this.nextUid++,
        fromPlayer: true,
        x: p.x + Math.cos(p.facingAngle) * 20,
        y: p.y + Math.sin(p.facingAngle) * 20,
        vx: Math.cos(p.facingAngle) * speed,
        vy: Math.sin(p.facingAngle) * speed,
        radius: 12,
        damage: dmg.amount,
        isCrit: dmg.isCrit,
        color: '#fb923c',
        life: 1.2,
        maxLife: 1.2,
        aoeRadius: 115,
      });
    } else if (key === 'R') {
      // Bão Kiếm Ultimate
      p.bladeStormTimer = 4.5;
      p.bladeStormTick = 0;
      this.camera.shake = Math.max(this.camera.shake, 8);
      this.spawnBurst(p.x, p.y, '#facc15', 24, 240);
      this.addFloatingText(p.x, p.y - 34, '⚡ BÃO KIẾM!', '#facc15', 16);
    }
  }

  public usePotion(kind: 'hp' | 'mp'): void {
    const p = this.player;
    if (kind === 'hp') {
      if (p.hpPotions <= 0) {
        this.callbacks.onToast('Hết Bình Máu! Mở Cửa Hàng (B) để mua thêm.', 'info');
        return;
      }
      if (p.hp >= this.stats.maxHp - 1) return;
      p.hpPotions -= 1;
      const heal = Math.round(this.stats.maxHp * 0.45);
      p.hp = Math.min(this.stats.maxHp, p.hp + heal);
      sfx.potion();
      this.addFloatingText(p.x, p.y - 26, `+${heal} HP`, '#4ade80', 15);
      this.spawnBurst(p.x, p.y, '#4ade80', 10, 110);
    } else {
      if (p.mpPotions <= 0) {
        this.callbacks.onToast('Hết Bình Mana! Mở Cửa Hàng (B) để mua thêm.', 'info');
        return;
      }
      if (p.mp >= this.stats.maxMp - 1) return;
      p.mpPotions -= 1;
      const restore = Math.round(this.stats.maxMp * 0.5);
      p.mp = Math.min(this.stats.maxMp, p.mp + restore);
      sfx.potion();
      this.addFloatingText(p.x, p.y - 26, `+${restore} MP`, '#60a5fa', 15);
      this.spawnBurst(p.x, p.y, '#60a5fa', 10, 110);
    }
    this.callbacks.onUiDirty();
  }

  public allocateStat(stat: StatKey): void {
    if (this.player.statPoints <= 0) return;
    this.player.statPoints -= 1;
    this.player.allocated[stat] += 1;
    this.recalcStats(false);
    sfx.coin();
    saveProgress(this.player);
  }

  public buyOrEquipItem(itemId: string): void {
    const item = ITEM_MAP.get(itemId);
    if (!item) return;
    const p = this.player;

    if (item.category === 'consumable' && item.consumableEffect) {
      if (p.gold < item.price) {
        this.callbacks.onToast('Chưa đủ vàng để mua vật phẩm này!', 'danger');
        return;
      }
      p.gold -= item.price;
      if (item.consumableEffect.type === 'hp_potion') {
        p.hpPotions += item.consumableEffect.amount;
      } else {
        p.mpPotions += item.consumableEffect.amount;
      }
      sfx.buy();
      this.callbacks.onToast(`Đã mua ${item.name}!`, 'gold');
      this.callbacks.onUiDirty();
      saveProgress(p);
      return;
    }

    const slot = item.category as EquipmentSlot;
    const alreadyOwned = p.ownedItems.includes(item.id);

    if (alreadyOwned) {
      p.equipment[slot] = item.id;
      this.recalcStats(false);
      sfx.coin();
      this.callbacks.onToast(`Đã trang bị ${item.name}!`, 'info');
      saveProgress(p);
      return;
    }

    if (item.minLevel && p.level < item.minLevel) {
      this.callbacks.onToast(`Cần đạt Lv.${item.minLevel} để mua ${item.name}!`, 'danger');
      return;
    }

    if (p.gold < item.price) {
      this.callbacks.onToast(`Thiếu ${item.price - p.gold} vàng để mua ${item.name}!`, 'danger');
      return;
    }

    p.gold -= item.price;
    p.ownedItems.push(item.id);
    p.equipment[slot] = item.id;
    this.recalcStats(false);
    sfx.buy();
    this.callbacks.onToast(`Đã mua & trang bị ${item.name}!`, 'gold');
    saveProgress(p);
  }

  private damageEnemy(enemy: EnemyEntity, rawDmg: number, isCrit: boolean, knockback: number): void {
    const finalDmg = Math.max(1, Math.round(rawDmg - enemy.def * 0.55));
    enemy.hp -= finalDmg;
    enemy.hitFlash = 0.12;

    // Knockback away from player
    const dx = enemy.x - this.player.x;
    const dy = enemy.y - this.player.y;
    const dist = Math.hypot(dx, dy) || 1;
    const kbFactor = enemy.isBoss ? 0.25 : 1;
    enemy.knockVx += (dx / dist) * knockback * kbFactor;
    enemy.knockVy += (dy / dist) * knockback * kbFactor;

    // Lifesteal
    if (this.stats.lifeSteal > 0) {
      const heal = finalDmg * this.stats.lifeSteal;
      this.player.hp = Math.min(this.stats.maxHp, this.player.hp + heal);
    }

    this.addFloatingText(
      enemy.x + (Math.random() - 0.5) * 16,
      enemy.y - enemy.radius - 6,
      isCrit ? `${finalDmg}!` : `${finalDmg}`,
      isCrit ? '#facc15' : '#ffffff',
      isCrit ? 18 : 13
    );

    if (isCrit) {
      this.camera.shake = Math.max(this.camera.shake, 4.5);
    }
    this.spawnBurst(enemy.x, enemy.y, isCrit ? '#facc15' : enemy.color, isCrit ? 9 : 5, 130);

    if (enemy.hp <= 0) {
      this.onEnemyKilled(enemy);
    }
  }

  private onEnemyKilled(enemy: EnemyEntity): void {
    const idx = this.enemies.indexOf(enemy);
    if (idx !== -1) this.enemies.splice(idx, 1);

    const p = this.player;
    p.kills += 1;
    if (enemy.isBoss) {
      p.bossKills += 1;
      this.camera.shake = Math.max(this.camera.shake, 11);
      this.callbacks.onToast(`🏆 Hạ gục ${enemy.name}! Nhận mưa vàng & EXP!`, 'gold');
    } else {
      p.killsSinceBoss += 1;
    }

    // Grant EXP immediately
    this.gainExp(enemy.exp);
    this.addFloatingText(enemy.x, enemy.y - 22, `+${enemy.exp} EXP`, '#c084fc', 12);

    // Spawn gold drops (boss drops multiple coins + orbs)
    const dropCount = enemy.isBoss ? 7 : 2;
    const goldPerCoin = Math.max(1, Math.round(enemy.gold / dropCount));
    for (let i = 0; i < dropCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 90;
      this.loot.push({
        uid: this.nextUid++,
        x: enemy.x,
        y: enemy.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        kind: 'gold',
        value: goldPerCoin,
        life: 25,
      });
    }

    // Chance to drop HP/MP orb
    if (enemy.isBoss || Math.random() < 0.24) {
      this.loot.push({
        uid: this.nextUid++,
        x: enemy.x,
        y: enemy.y,
        vx: (Math.random() - 0.5) * 90,
        vy: (Math.random() - 0.5) * 90,
        kind: Math.random() < 0.65 ? 'hp_orb' : 'mp_orb',
        value: enemy.isBoss ? 0.35 : 0.16,
        life: 25,
      });
    }

    this.spawnBurst(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 28 : 12, 200);

    // Spawn Boss every BOSS_KILL_THRESHOLD normal kills if none active
    const hasBoss = this.enemies.some((e) => e.isBoss);
    if (!hasBoss && p.killsSinceBoss >= BOSS_KILL_THRESHOLD) {
      p.killsSinceBoss = 0;
      this.spawnBoss();
    }

    this.callbacks.onUiDirty();
  }

  private gainExp(amount: number): void {
    const p = this.player;
    p.exp += amount;
    let leveledUp = false;
    while (p.exp >= p.expToNext) {
      p.exp -= p.expToNext;
      p.level += 1;
      p.expToNext = expRequiredForLevel(p.level);
      p.statPoints += 3;
      leveledUp = true;
    }
    if (leveledUp) {
      this.recalcStats(true);
      sfx.levelUp();
      this.spawnBurst(p.x, p.y, '#facc15', 26, 230);
      this.addFloatingText(p.x, p.y - 38, `LEVEL UP! Lv.${p.level}`, '#facc15', 20);
      this.callbacks.onToast(`🎉 Lên cấp ${p.level}! Hồi đầy HP/MP & nhận +3 điểm tiềm năng (C).`, 'level');
      saveProgress(p);
    }
  }

  private damagePlayer(rawDmg: number): void {
    const p = this.player;
    if (p.invulnTimer > 0) return;
    // Safe zone protects player
    if (Math.hypot(p.x, p.y) <= SAFE_ZONE_RADIUS) return;

    const dmg = Math.max(1, Math.round(rawDmg - this.stats.def * 0.65));
    p.hp -= dmg;
    p.invulnTimer = 0.28;
    this.camera.shake = Math.max(this.camera.shake, 5);
    sfx.hurt();
    this.addFloatingText(p.x, p.y - 26, `-${dmg}`, '#f87171', 15);
    this.spawnBurst(p.x, p.y, '#f87171', 7, 130);

    if (p.hp <= 0) {
      // Respawn at village safe zone (gentle penalty: lose 10% gold, never lose items/level)
      const lostGold = Math.min(p.gold, Math.floor(p.gold * 0.1));
      p.gold -= lostGold;
      p.x = 0;
      p.y = 40;
      p.hp = this.stats.maxHp;
      p.mp = this.stats.maxMp;
      p.invulnTimer = 1.5;
      this.callbacks.onToast(
        lostGold > 0
          ? `💀 Bạn đã gục ngã! Hồi sinh tại Làng (-${lostGold} vàng).`
          : '💀 Bạn đã gục ngã! Hồi sinh an toàn tại Làng.',
        'danger'
      );
      this.callbacks.onUiDirty();
      saveProgress(p);
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const playerInSafe = Math.hypot(p.x, p.y) <= SAFE_ZONE_RADIUS;

    for (const e of this.enemies) {
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackTimer = Math.max(0, e.attackTimer - dt);

      // Decay knockback
      e.knockVx *= Math.pow(0.001, dt);
      e.knockVy *= Math.pow(0.001, dt);

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const aggroRange = e.isBoss ? 540 : 340;

      if (!playerInSafe && dist < aggroRange) {
        if (e.ranged && dist < e.attackRange * 0.85) {
          // Strafe / keep distance slightly
          e.vx = (-dx / dist) * e.speed * 0.35;
          e.vy = (-dy / dist) * e.speed * 0.35;
        } else if (dist > e.attackRange - 6) {
          e.vx = (dx / dist) * e.speed;
          e.vy = (dy / dist) * e.speed;
        } else {
          e.vx = 0;
          e.vy = 0;
        }

        // Attack
        if (dist <= e.attackRange + p.radius && e.attackTimer <= 0) {
          e.attackTimer = e.attackCooldown;
          if (e.ranged) {
            const angle = Math.atan2(dy, dx);
            const shots = e.isBoss ? 3 : 1;
            for (let s = 0; s < shots; s++) {
              const spread = shots === 1 ? 0 : (s - 1) * 0.26;
              const spd = e.isBoss ? 310 : 280;
              this.projectiles.push({
                uid: this.nextUid++,
                fromPlayer: false,
                x: e.x,
                y: e.y,
                vx: Math.cos(angle + spread) * spd,
                vy: Math.sin(angle + spread) * spd,
                radius: e.isBoss ? 8 : 6,
                damage: e.atk,
                color: e.isBoss ? '#f97316' : '#f43f5e',
                life: 2.2,
                maxLife: 2.2,
              });
            }
          } else {
            this.damagePlayer(e.atk);
          }
        }
      } else {
        // Gentle wander
        e.wanderTimer -= dt;
        if (e.wanderTimer <= 0) {
          e.wanderTimer = 1.5 + Math.random() * 2.5;
          e.wanderAngle = Math.random() * Math.PI * 2;
        }
        e.vx = Math.cos(e.wanderAngle) * e.speed * 0.35;
        e.vy = Math.sin(e.wanderAngle) * e.speed * 0.35;
      }

      e.x += (e.vx + e.knockVx) * dt;
      e.y += (e.vy + e.knockVy) * dt;

      // Keep enemies OUTSIDE village safe zone
      const centerDist = Math.hypot(e.x, e.y) || 1;
      const minSafe = SAFE_ZONE_RADIUS + e.radius + 16;
      if (centerDist < minSafe) {
        e.x = (e.x / centerDist) * minSafe;
        e.y = (e.y / centerDist) * minSafe;
      }
      // Keep inside world border
      if (centerDist > WORLD_RADIUS - e.radius) {
        e.x = (e.x / centerDist) * (WORLD_RADIUS - e.radius);
        e.y = (e.y / centerDist) * (WORLD_RADIUS - e.radius);
      }
    }

    // Soft enemy-enemy separation
    for (let i = 0; i < this.enemies.length; i++) {
      for (let j = i + 1; j < this.enemies.length; j++) {
        const a = this.enemies[i];
        const b = this.enemies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.radius + b.radius + 4;
        if (dist > 0 && dist < minDist) {
          const push = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (proj.fromPlayer) {
        // Fireball trail
        this.particles.push({
          x: proj.x,
          y: proj.y,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          radius: 5,
          color: '#fdba74',
          life: 0.18,
          maxLife: 0.18,
        });

        let exploded = false;
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - proj.x, e.y - proj.y) <= proj.radius + e.radius) {
            exploded = true;
            break;
          }
        }

        if (exploded || proj.life <= 0) {
          if (proj.aoeRadius) {
            sfx.explosion();
            this.camera.shake = Math.max(this.camera.shake, 6);
            this.spawnBurst(proj.x, proj.y, '#fb923c', 22, 230);
            this.slashes.push({
              x: proj.x,
              y: proj.y,
              angle: 0,
              arc: Math.PI * 2,
              radius: proj.aoeRadius,
              color: '#fb923c',
              life: 0.22,
              maxLife: 0.22,
            });
            for (const e of [...this.enemies]) {
              if (Math.hypot(e.x - proj.x, e.y - proj.y) <= proj.aoeRadius + e.radius) {
                this.damageEnemy(e, proj.damage, Boolean(proj.isCrit), 240);
              }
            }
          }
          this.projectiles.splice(i, 1);
          continue;
        }
      } else {
        // Enemy projectile disappears if enters safe zone or hits player
        if (Math.hypot(proj.x, proj.y) < SAFE_ZONE_RADIUS - 10) {
          this.projectiles.splice(i, 1);
          continue;
        }
        if (Math.hypot(p.x - proj.x, p.y - proj.y) <= proj.radius + p.radius) {
          this.damagePlayer(proj.damage);
          this.projectiles.splice(i, 1);
          continue;
        }
        if (proj.life <= 0) {
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateLoot(dt: number): void {
    const p = this.player;
    const magnetRange = 135;

    for (let i = this.loot.length - 1; i >= 0; i--) {
      const drop = this.loot[i];
      drop.life -= dt;
      if (drop.life <= 0) {
        this.loot.splice(i, 1);
        continue;
      }

      drop.vx *= Math.pow(0.02, dt);
      drop.vy *= Math.pow(0.02, dt);

      const dx = p.x - drop.x;
      const dy = p.y - drop.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < magnetRange) {
        const pull = 390;
        drop.vx = (dx / dist) * pull;
        drop.vy = (dy / dist) * pull;
      }

      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;

      if (dist < p.radius + 14) {
        if (drop.kind === 'gold') {
          p.gold += drop.value;
          sfx.coin();
          this.addFloatingText(p.x, p.y - 20, `+${drop.value}G`, '#fbbf24', 12);
        } else if (drop.kind === 'hp_orb') {
          const heal = Math.round(this.stats.maxHp * drop.value);
          p.hp = Math.min(this.stats.maxHp, p.hp + heal);
          sfx.potion();
          this.addFloatingText(p.x, p.y - 20, `+${heal} HP`, '#4ade80', 12);
        } else {
          const mp = Math.round(this.stats.maxMp * drop.value);
          p.mp = Math.min(this.stats.maxMp, p.mp + mp);
          sfx.potion();
          this.addFloatingText(p.x, p.y - 20, `+${mp} MP`, '#60a5fa', 12);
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
      pt.vx *= Math.pow(0.05, dt);
      pt.vy *= Math.pow(0.05, dt);
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life -= dt;
      if (s.life <= 0) this.slashes.splice(i, 1);
    }
  }

  private spawnRandomEnemy(): void {
    // Pick template weighted gently toward player level & zones
    const tpl = ENEMY_TEMPLATES[Math.floor(Math.random() * ENEMY_TEMPLATES.length)];
    const angle = Math.random() * Math.PI * 2;
    const dist = tpl.minDist + Math.random() * (tpl.maxDist - tpl.minDist);
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;

    // Avoid spawning right on top of the player
    if (Math.hypot(x - this.player.x, y - this.player.y) < 260) return;

    this.enemies.push(this.instantiateEnemy(tpl, x, y, 1));
  }

  private spawnBoss(): void {
    const bossTpl =
      this.player.level >= 5 ? BOSS_TEMPLATES[1] : BOSS_TEMPLATES[0];
    // Scale boss slightly with bossKills so replay stays exciting
    const scale = 1 + this.player.bossKills * 0.25;
    const angle = Math.atan2(this.player.y, this.player.x) + (Math.random() - 0.5) * 0.8;
    const dist = Math.max(SAFE_ZONE_RADIUS + 200, Math.min(950, Math.hypot(this.player.x, this.player.y) + 220));
    const x = Math.cos(angle) * dist;
    const y = Math.sin(angle) * dist;

    const boss = this.instantiateEnemy(bossTpl, x, y, scale);
    this.enemies.push(boss);
    sfx.bossSpawn();
    this.camera.shake = Math.max(this.camera.shake, 9);
    this.callbacks.onToast(`⚠️ ${boss.name} đã xuất hiện! Xem chấm đỏ lớn trên bản đồ!`, 'danger');
  }

  private instantiateEnemy(tpl: EnemyTemplate, x: number, y: number, scale: number): EnemyEntity {
    const maxHp = Math.round(tpl.hp * scale);
    const gold = Math.round(
      (tpl.goldMin + Math.random() * (tpl.goldMax - tpl.goldMin)) * scale
    );
    return {
      uid: this.nextUid++,
      templateId: tpl.id,
      name: tpl.name,
      isBoss: Boolean(tpl.isBoss),
      x,
      y,
      vx: 0,
      vy: 0,
      radius: tpl.radius,
      color: tpl.color,
      accentColor: tpl.accentColor,
      hp: maxHp,
      maxHp,
      atk: Math.round(tpl.atk * scale),
      def: Math.round(tpl.def * scale),
      speed: tpl.speed,
      exp: Math.round(tpl.exp * scale),
      gold,
      ranged: Boolean(tpl.ranged),
      attackRange: tpl.attackRange,
      attackCooldown: tpl.attackCooldown,
      attackTimer: 0.4,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 1 + Math.random() * 2,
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
      life: 0.78,
      maxLife: 0.78,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, maxSpeed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * maxSpeed;
      const life = 0.25 + Math.random() * 0.25;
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

function normalizeAngle(a: number): number {
  let res = a;
  while (res > Math.PI) res -= Math.PI * 2;
  while (res < -Math.PI) res += Math.PI * 2;
  return res;
}
