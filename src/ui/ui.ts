import { ITEM_MAP, SHOP_ITEMS } from '../data/items';
import { SKILLS } from '../data/skills';
import { sfx } from '../engine/audio';
import type { GameEngine } from '../game/engine';
import { getZoneInfo } from '../game/world';
import type { EquipmentSlot, ItemCategory, ShopItem, StatKey } from '../types';

const CATEGORY_TABS: { id: ItemCategory; label: string }[] = [
  { id: 'weapon', label: '⚔️ Vũ Khí' },
  { id: 'armor', label: '🛡️ Giáp' },
  { id: 'accessory', label: '💍 Phụ Kiện' },
  { id: 'consumable', label: '🧪 Vật Phẩm' },
];

const SLOT_LABELS: Record<EquipmentSlot, string> = {
  weapon: 'Vũ Khí',
  armor: 'Giáp',
  accessory: 'Phụ Kiện',
};

const STAT_META: { key: StatKey; name: string; desc: string }[] = [
  { key: 'str', name: 'STR (Sức Mạnh)', desc: '+4 Công mỗi điểm' },
  { key: 'vit', name: 'VIT (Thể Lực)', desc: '+18 HP tối đa, +2 Giáp' },
  { key: 'agi', name: 'AGI (Nhanh Nhẹn)', desc: '+1.2% Chí mạng, +2.5% Tốc đánh, +4 Tốc chạy' },
  { key: 'int', name: 'INT (Trí Tuệ)', desc: '+12 MP tối đa, +6% Sát thương kỹ năng phép' },
];

export class GameUI {
  private engine: GameEngine;
  private activeShopTab: ItemCategory = 'weapon';

  // HUD Elements
  private elLevel = document.getElementById('hud-level')!;
  private elZone = document.getElementById('hud-zone')!;
  private elGold = document.getElementById('hud-gold')!;
  private elBarHp = document.getElementById('bar-hp')!;
  private elTextHp = document.getElementById('text-hp')!;
  private elBarMp = document.getElementById('bar-mp')!;
  private elTextMp = document.getElementById('text-mp')!;
  private elBarExp = document.getElementById('bar-exp')!;
  private elTextExp = document.getElementById('text-exp')!;
  private elMiniStats = document.getElementById('hud-stats')!;
  private elKills = document.getElementById('hud-kills')!;
  private elBossKills = document.getElementById('hud-boss-kills')!;
  private elStatBadge = document.getElementById('stat-points-dot')!;
  private elHpPotCount = document.getElementById('count-hp-pot')!;
  private elMpPotCount = document.getElementById('count-mp-pot')!;
  private elSkillBar = document.getElementById('skill-bar')!;
  private elBossHud = document.getElementById('boss-hud')!;
  private elBossName = document.getElementById('boss-name')!;
  private elBossHpText = document.getElementById('boss-hp-text')!;
  private elBarBoss = document.getElementById('bar-boss')!;
  private elToastContainer = document.getElementById('toast-container')!;

  // Modals
  private modalShop = document.getElementById('modal-shop')!;
  private modalStats = document.getElementById('modal-stats')!;
  private modalHelp = document.getElementById('modal-help')!;
  private elShopGold = document.getElementById('shop-gold')!;
  private elShopTabs = document.getElementById('shop-tabs')!;
  private elShopGrid = document.getElementById('shop-grid')!;
  private elEquippedList = document.getElementById('equipped-list')!;
  private elStatsContent = document.getElementById('stats-content')!;
  private btnMute = document.getElementById('btn-mute')!;

  constructor(engine: GameEngine) {
    this.engine = engine;
    this.buildSkillBar();
    this.bindEvents();
    this.refreshModals();
  }

  private buildSkillBar(): void {
    this.elSkillBar.innerHTML = '';
    for (const sk of SKILLS) {
      const btn = document.createElement('button');
      btn.className = 'slot skill-slot';
      btn.dataset.skill = sk.key;
      const keyLabel = sk.key === 'SHIFT' ? 'SHF' : sk.key;
      btn.title = `[${sk.key}] ${sk.name} (${sk.mpCost} MP · Hồi ${sk.cooldown}s)\n${sk.description}`;
      btn.innerHTML = `
        <span class="slot-key">${keyLabel}</span>
        <span class="slot-icon">${sk.icon}</span>
        <span class="slot-label">${sk.name}</span>
        <span class="slot-mp">${sk.mpCost}MP</span>
        <div class="cd-overlay hidden"></div>
      `;
      btn.addEventListener('click', () => this.engine.castSkill(sk.key));
      this.elSkillBar.appendChild(btn);
    }
  }

  private bindEvents(): void {
    document.getElementById('btn-shop')!.addEventListener('click', () => this.toggleModal('shop'));
    document.getElementById('btn-stats')!.addEventListener('click', () => this.toggleModal('stats'));
    document.getElementById('btn-help')!.addEventListener('click', () => this.toggleModal('help'));
    document.getElementById('slot-hp-pot')!.addEventListener('click', () => this.engine.usePotion('hp'));
    document.getElementById('slot-mp-pot')!.addEventListener('click', () => this.engine.usePotion('mp'));

    this.btnMute.addEventListener('click', () => {
      sfx.muted = !sfx.muted;
      this.btnMute.textContent = sfx.muted ? '🔇' : '🔊';
    });

    document.getElementById('btn-reset-save')!.addEventListener('click', () => {
      if (window.confirm('Bạn có chắc muốn xóa tiến trình và chơi lại từ Lv.1?')) {
        this.engine.resetSave();
        this.closeAllModals();
      }
    });

    document.querySelectorAll<HTMLElement>('[data-close]').forEach((el) => {
      el.addEventListener('click', () => this.closeAllModals());
    });

    [this.modalShop, this.modalStats, this.modalHelp].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) this.closeAllModals();
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        this.closeAllModals();
      } else if (e.code === 'KeyM') {
        sfx.muted = !sfx.muted;
        this.btnMute.textContent = sfx.muted ? '🔇' : '🔊';
      }
    });
  }

  public toggleModal(which: 'shop' | 'stats' | 'help'): void {
    const map = {
      shop: this.modalShop,
      stats: this.modalStats,
      help: this.modalHelp,
    };
    const target = map[which];
    const wasOpen = !target.classList.contains('hidden');
    this.closeAllModals();
    if (!wasOpen) {
      target.classList.remove('hidden');
      this.engine.paused = true;
      this.engine.clearInputs();
      this.refreshModals();
    }
  }

  public closeAllModals(): void {
    this.modalShop.classList.add('hidden');
    this.modalStats.classList.add('hidden');
    this.modalHelp.classList.add('hidden');
    this.engine.paused = false;
  }

  public showToast(message: string, tone: 'info' | 'gold' | 'danger' | 'level' = 'info'): void {
    const toast = document.createElement('div');
    toast.className = `toast toast-${tone}`;
    toast.textContent = message;
    this.elToastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 300);
    }, 2900);
  }

  public updateHud(): void {
    const p = this.engine.player;
    const st = this.engine.stats;
    const zone = getZoneInfo(p.x, p.y);

    this.elLevel.textContent = `Lv.${p.level}`;
    this.elZone.textContent = `${zone.name} · ${zone.recommendedLevel}`;
    this.elZone.style.color = zone.color;
    this.elGold.textContent = p.gold.toLocaleString('vi-VN');

    const hpPct = Math.max(0, Math.min(100, (p.hp / st.maxHp) * 100));
    const mpPct = Math.max(0, Math.min(100, (p.mp / st.maxMp) * 100));
    const expPct = Math.max(0, Math.min(100, (p.exp / p.expToNext) * 100));

    this.elBarHp.style.width = `${hpPct}%`;
    this.elTextHp.textContent = `${Math.ceil(p.hp)} / ${st.maxHp}`;
    this.elBarMp.style.width = `${mpPct}%`;
    this.elTextMp.textContent = `${Math.floor(p.mp)} / ${st.maxMp}`;
    this.elBarExp.style.width = `${expPct}%`;
    this.elTextExp.textContent = `${p.exp} / ${p.expToNext}`;

    this.elMiniStats.textContent = `ATK ${st.atk} · DEF ${st.def} · CRIT ${Math.round(st.critChance * 100)}%`;
    this.elKills.textContent = `${p.kills}`;
    this.elBossKills.textContent = `${p.bossKills}`;
    this.elHpPotCount.textContent = `${p.hpPotions}`;
    this.elMpPotCount.textContent = `${p.mpPotions}`;

    if (p.statPoints > 0) {
      this.elStatBadge.textContent = `${p.statPoints}`;
      this.elStatBadge.classList.remove('hidden');
    } else {
      this.elStatBadge.classList.add('hidden');
    }

    // Update skill slots
    const slots = this.elSkillBar.querySelectorAll<HTMLButtonElement>('.skill-slot');
    slots.forEach((slot) => {
      const key = slot.dataset.skill as 'Q' | 'SHIFT' | 'E' | 'R';
      const def = SKILLS.find((s) => s.key === key)!;
      const cd = p.skillCooldowns[key];
      const overlay = slot.querySelector<HTMLDivElement>('.cd-overlay')!;

      const locked = p.level < def.unlockLevel;
      const lowMp = p.mp < def.mpCost;

      slot.classList.toggle('locked', locked);
      slot.classList.toggle('low-mp', !locked && lowMp);

      if (locked) {
        overlay.classList.remove('hidden');
        overlay.textContent = `Lv.${def.unlockLevel}`;
      } else if (cd > 0) {
        overlay.classList.remove('hidden');
        overlay.textContent = cd.toFixed(1);
      } else {
        overlay.classList.add('hidden');
      }
    });

    // Boss HUD
    const boss = this.engine.enemies.find((e) => e.isBoss);
    if (boss) {
      this.elBossHud.classList.remove('hidden');
      this.elBossName.textContent = boss.name;
      this.elBossHpText.textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`;
      this.elBarBoss.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    } else {
      this.elBossHud.classList.add('hidden');
    }
  }

  public refreshModals(): void {
    this.renderShop();
    this.renderStats();
  }

  private renderShop(): void {
    const p = this.engine.player;
    this.elShopGold.textContent = p.gold.toLocaleString('vi-VN');

    // Tabs
    this.elShopTabs.innerHTML = '';
    for (const tab of CATEGORY_TABS) {
      const btn = document.createElement('button');
      btn.className = `tab-btn ${this.activeShopTab === tab.id ? 'active' : ''}`;
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        this.activeShopTab = tab.id;
        this.renderShop();
      });
      this.elShopTabs.appendChild(btn);
    }

    // Items grid
    this.elShopGrid.innerHTML = '';
    const filtered = SHOP_ITEMS.filter((i) => i.category === this.activeShopTab);
    for (const item of filtered) {
      const card = document.createElement('div');
      card.className = `shop-item rarity-${item.rarity}`;

      const owned = item.category !== 'consumable' && p.ownedItems.includes(item.id);
      const equipped =
        item.category !== 'consumable' && p.equipment[item.category as EquipmentSlot] === item.id;
      const levelLocked = Boolean(item.minLevel && p.level < item.minLevel && !owned);
      const canAfford = p.gold >= item.price;

      let btnLabel = `Mua · ${item.price} G`;
      let btnClass = 'buy-btn';
      let disabled = false;

      if (equipped) {
        btnLabel = 'Đang Mặc';
        btnClass = 'buy-btn equipped';
        disabled = true;
      } else if (owned) {
        btnLabel = 'Trang Bị';
        btnClass = 'buy-btn equip';
      } else if (levelLocked) {
        btnLabel = `Cần Lv.${item.minLevel}`;
        btnClass = 'buy-btn locked';
        disabled = true;
      } else if (!canAfford) {
        btnClass = 'buy-btn cant-afford';
      }

      card.innerHTML = `
        <div class="item-top">
          <span class="item-icon">${item.icon}</span>
          <div>
            <div class="item-name">${item.name}</div>
            <div class="item-bonus">${formatBonus(item)}</div>
          </div>
        </div>
        <p class="item-desc">${item.description}</p>
        <button class="${btnClass}" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
      `;

      const buyBtn = card.querySelector('button')!;
      if (!disabled) {
        buyBtn.addEventListener('click', () => {
          this.engine.buyOrEquipItem(item.id);
          this.refreshModals();
        });
      }

      this.elShopGrid.appendChild(card);
    }

    // Equipped sidebar
    this.elEquippedList.innerHTML = '';
    (['weapon', 'armor', 'accessory'] as EquipmentSlot[]).forEach((slot) => {
      const eqId = p.equipment[slot];
      const eqItem = eqId ? ITEM_MAP.get(eqId) : null;
      const row = document.createElement('div');
      row.className = `equipped-row ${eqItem ? `rarity-${eqItem.rarity}` : ''}`;
      row.innerHTML = `
        <div class="eq-slot-name">${SLOT_LABELS[slot]}</div>
        <div class="eq-item-name">${eqItem ? `${eqItem.icon} ${eqItem.name}` : '— Trống —'}</div>
        ${eqItem ? `<div class="eq-item-bonus">${formatBonus(eqItem)}</div>` : ''}
      `;
      this.elEquippedList.appendChild(row);
    });
  }

  private renderStats(): void {
    const p = this.engine.player;
    const st = this.engine.stats;

    const rowsHtml = STAT_META.map(
      (m) => `
      <div class="stat-row">
        <div>
          <div class="stat-name">${m.name}: <strong>${p.allocated[m.key]}</strong></div>
          <div class="stat-desc">${m.desc}</div>
        </div>
        <button class="plus-btn" data-stat="${m.key}" ${p.statPoints <= 0 ? 'disabled' : ''}>+</button>
      </div>
    `
    ).join('');

    this.elStatsContent.innerHTML = `
      <div class="points-banner">
        Điểm tiềm năng hiện có: <strong>${p.statPoints}</strong>
      </div>
      <div class="stat-allocate-list">${rowsHtml}</div>
      <div class="derived-grid">
        <div><span>HP Tối Đa</span><strong>${st.maxHp}</strong></div>
        <div><span>MP Tối Đa</span><strong>${st.maxMp}</strong></div>
        <div><span>Sức Công (ATK)</span><strong>${st.atk}</strong></div>
        <div><span>Phòng Thủ (DEF)</span><strong>${st.def}</strong></div>
        <div><span>Tỷ Lệ Chí Mạng</span><strong>${Math.round(st.critChance * 100)}%</strong></div>
        <div><span>Tốc Độ Đánh</span><strong>${Math.round(st.attackSpeed * 100)}%</strong></div>
        <div><span>Tốc Độ Chạy</span><strong>${Math.round(st.moveSpeed)}</strong></div>
        <div><span>Hút Máu</span><strong>${Math.round(st.lifeSteal * 100)}%</strong></div>
      </div>
    `;

    this.elStatsContent.querySelectorAll<HTMLButtonElement>('.plus-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.stat as StatKey;
        this.engine.allocateStat(key);
        this.refreshModals();
      });
    });
  }
}

function formatBonus(item: ShopItem): string {
  if (!item.bonus) return 'Vật phẩm tiêu hao';
  const parts: string[] = [];
  const b = item.bonus;
  if (b.atk) parts.push(`+${b.atk} ATK`);
  if (b.def) parts.push(`+${b.def} DEF`);
  if (b.maxHp) parts.push(`+${b.maxHp} HP`);
  if (b.maxMp) parts.push(`+${b.maxMp} MP`);
  if (b.critChance) parts.push(`+${Math.round(b.critChance * 100)}% Crit`);
  if (b.attackSpeed) parts.push(`+${Math.round(b.attackSpeed * 100)}% ASPD`);
  if (b.moveSpeed) parts.push(`+${b.moveSpeed} Speed`);
  if (b.lifeSteal) parts.push(`+${Math.round(b.lifeSteal * 100)}% Hút máu`);
  return parts.join(' · ');
}
