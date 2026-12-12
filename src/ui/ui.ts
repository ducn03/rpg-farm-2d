import { ITEM_MAP, SHOP_ITEMS } from '../data/items';
import { MAP_LIST } from '../data/maps';
import { CULTIVATION_PATHS } from '../data/paths';
import { getRealm, REALMS } from '../data/realms';
import { getSkillsForPath } from '../data/skills';
import { sfx } from '../engine/audio';
import type { GameEngine } from '../game/engine';
import { drawPathPortrait } from '../game/spriteLoader';
import { getStatUpgradeCost } from '../game/stats';
import type { EquipmentSlot, ItemCategory, ShopItem, SkillSlotIndex, StatKey } from '../types';

const CATEGORY_TABS: { id: ItemCategory; label: string }[] = [
  { id: 'sword', label: '⚔️ Thần Binh' },
  { id: 'robe', label: '🥋 Đạo Bào' },
  { id: 'relic', label: '☯️ Pháp Bảo' },
  { id: 'consumable', label: '💊 Đan Dược' },
];

const SLOT_LABELS: Record<EquipmentSlot, string> = {
  sword: 'Thần Binh / Phi Kiếm',
  robe: 'Đạo Bào / Tiên Giáp',
  relic: 'Pháp Bảo Hộ Thân',
};

const STAT_META: { key: StatKey; name: string; desc: string }[] = [
  { key: 'hp', name: 'Sinh Lực (HP)', desc: '+26 HP tối đa mỗi bậc' },
  { key: 'mp', name: 'Linh Lực (KI)', desc: '+16 KI tối đa mỗi bậc' },
  { key: 'atk', name: 'Kiếm Công (ATK)', desc: '+5 Sức Đánh mỗi bậc' },
  { key: 'def', name: 'Hộ Thể (DEF)', desc: '+3 Phòng Thủ mỗi bậc' },
  { key: 'crit', name: 'Hội Tâm (CRIT)', desc: '+2% Tỷ Lệ Chí Mạng mỗi bậc' },
];

export class GameUI {
  private engine: GameEngine;
  private activeShopTab: ItemCategory = 'sword';
  private onOpenAccountMenu: () => void;

  private hudAvatarCanvas = document.getElementById('hud-avatar-canvas') as HTMLCanvasElement;
  private elCharName = document.getElementById('hud-char-name')!;
  private elPathTag = document.getElementById('hud-path-tag')!;
  private elRealm = document.getElementById('hud-realm')!;
  private elZone = document.getElementById('hud-zone')!;
  private elStones = document.getElementById('hud-stones')!;
  private elTiemNang = document.getElementById('hud-tiemnang')!;
  private elBarHp = document.getElementById('bar-hp')!;
  private elTextHp = document.getElementById('text-hp')!;
  private elBarMp = document.getElementById('bar-mp')!;
  private elTextMp = document.getElementById('text-mp')!;
  private elBarTuVi = document.getElementById('bar-tuvi')!;
  private elTextTuVi = document.getElementById('text-tuvi')!;
  private elMiniStats = document.getElementById('hud-stats')!;
  private elBreakDot = document.getElementById('breakthrough-dot')!;
  private elElixirCount = document.getElementById('count-elixir')!;
  private elSkillBar = document.getElementById('skill-bar')!;
  private elMapBar = document.getElementById('map-bar')!;
  private elBossHud = document.getElementById('boss-hud')!;
  private elBossName = document.getElementById('boss-name')!;
  private elBossHpText = document.getElementById('boss-hp-text')!;
  private elBarBoss = document.getElementById('bar-boss')!;
  private elToastContainer = document.getElementById('toast-container')!;

  private modalShop = document.getElementById('modal-shop')!;
  private modalStats = document.getElementById('modal-stats')!;
  private modalHelp = document.getElementById('modal-help')!;
  private elShopStones = document.getElementById('shop-stones')!;
  private elShopTabs = document.getElementById('shop-tabs')!;
  private elShopGrid = document.getElementById('shop-grid')!;
  private elEquippedList = document.getElementById('equipped-list')!;
  private elStatsContent = document.getElementById('stats-content')!;
  private btnAuto = document.getElementById('btn-auto')!;
  private btnMute = document.getElementById('btn-mute')!;

  constructor(engine: GameEngine, onOpenAccountMenu: () => void) {
    this.engine = engine;
    this.onOpenAccountMenu = onOpenAccountMenu;
    this.buildSkillBar();
    this.buildMapBar();
    this.bindEvents();
    this.refreshModals();
  }

  public buildSkillBar(): void {
    const skills = getSkillsForPath(this.engine.player.path);
    this.elSkillBar.innerHTML = '';
    for (const sk of skills) {
      const btn = document.createElement('button');
      btn.className = 'slot skill-slot';
      btn.dataset.slot = String(sk.slot);
      btn.title = `[${sk.slot} / ${sk.altKey}] ${sk.name} (${sk.mpCost} KI · Hồi ${sk.cooldown}s)\n${sk.description}`;
      btn.innerHTML = `
        <span class="slot-key">${sk.slot}/${sk.altKey}</span>
        <span class="slot-icon">${sk.icon}</span>
        <span class="slot-label">${sk.name}</span>
        ${sk.mpCost > 0 ? `<span class="slot-mp">${sk.mpCost}KI</span>` : ''}
        <div class="cd-overlay hidden"></div>
      `;
      btn.addEventListener('click', () => this.engine.castSkill(sk.slot));
      this.elSkillBar.appendChild(btn);
    }
  }

  private buildMapBar(): void {
    this.elMapBar.innerHTML = '';
    for (const m of MAP_LIST) {
      const btn = document.createElement('button');
      btn.className = 'map-chip';
      btn.dataset.map = m.id;
      btn.title = `${m.name} (${m.recommendedRealm})`;
      btn.textContent = m.name;
      btn.addEventListener('click', () => this.engine.travelToMap(m.id));
      this.elMapBar.appendChild(btn);
    }
  }

  private bindEvents(): void {
    this.btnAuto.addEventListener('click', () => this.engine.toggleAutoFarm());
    document.getElementById('btn-account')!.addEventListener('click', () => {
      this.closeAllModals();
      this.onOpenAccountMenu();
    });
    document.getElementById('btn-shop')!.addEventListener('click', () => this.toggleModal('shop'));
    document.getElementById('btn-stats')!.addEventListener('click', () => this.toggleModal('stats'));
    document.getElementById('btn-help')!.addEventListener('click', () => this.toggleModal('help'));
    document.getElementById('slot-elixir')!.addEventListener('click', () => this.engine.useElixir());
    document.getElementById('slot-target')!.addEventListener('click', () => this.engine.cycleTarget());

    this.btnMute.addEventListener('click', () => {
      sfx.muted = !sfx.muted;
      this.btnMute.textContent = sfx.muted ? '🔇' : '🔊';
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
      } else if (e.code === 'KeyM' && this.engine.loggedIn && !this.isTypingInInput(e)) {
        sfx.muted = !sfx.muted;
        this.btnMute.textContent = sfx.muted ? '🔇' : '🔊';
      }
    });
  }

  private isTypingInInput(e: KeyboardEvent): boolean {
    const tag = (e.target as HTMLElement | null)?.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA';
  }

  public toggleModal(which: 'shop' | 'stats' | 'help'): void {
    if (!this.engine.loggedIn) return;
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
    if (this.engine.loggedIn) {
      this.engine.paused = false;
    }
  }

  public showToast(message: string, tone: 'info' | 'gold' | 'danger' | 'realm' = 'info'): void {
    const toast = document.createElement('div');
    toast.className = `toast toast-${tone}`;
    toast.textContent = message;
    this.elToastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  public updateHud(): void {
    const p = this.engine.player;
    const st = this.engine.stats;
    const realm = getRealm(p.realmIndex);
    const pathDef = CULTIVATION_PATHS[p.path];
    const map = this.engine.getMap();
    const maxRealm = p.realmIndex >= REALMS.length - 1;

    // Animated live pixel-art hero avatar in HUD!
    drawPathPortrait(this.hudAvatarCanvas, p.path, this.engine.time, 'idle', 0.85);

    this.elCharName.textContent = p.characterName;
    this.elPathTag.textContent = pathDef.name;
    this.elPathTag.style.color = pathDef.primaryColor;
    this.elPathTag.style.borderColor = `${pathDef.primaryColor}88`;

    this.elRealm.textContent = realm.shortName;
    this.elRealm.style.borderColor = realm.color;
    this.elRealm.style.color = realm.color;
    this.elZone.textContent = `${map.name} · ${map.recommendedRealm}`;
    this.elStones.textContent = p.spiritStones.toLocaleString('vi-VN');
    this.elTiemNang.textContent = p.tiemNang.toLocaleString('vi-VN');

    const hpPct = Math.max(0, Math.min(100, (p.hp / st.maxHp) * 100));
    const mpPct = Math.max(0, Math.min(100, (p.mp / st.maxMp) * 100));
    const tuViPct = maxRealm ? 100 : Math.max(0, Math.min(100, (p.tuVi / realm.tuViRequired) * 100));

    this.elBarHp.style.width = `${hpPct}%`;
    this.elTextHp.textContent = `${Math.ceil(p.hp)} / ${st.maxHp}`;
    this.elBarMp.style.width = `${mpPct}%`;
    this.elTextMp.textContent = `${Math.floor(p.mp)} / ${st.maxMp}`;
    this.elBarTuVi.style.width = `${tuViPct}%`;
    this.elTextTuVi.textContent = maxRealm
      ? 'QUY KHƯ TIÊN ĐẾ'
      : `${p.tuVi.toLocaleString('vi-VN')} / ${realm.tuViRequired.toLocaleString('vi-VN')}`;

    const modeTag =
      p.ascendTimer > 0
        ? `🔥 CHÂN THÂN ${p.ascendTimer.toFixed(1)}s`
        : p.meditating
          ? '☯️ Đang tụ linh khí'
          : p.flying
            ? '🗡️ Đang ngự kiếm'
            : `ATK ${st.atk} · DEF ${st.def} · CRIT ${Math.round(st.critChance * 100)}%`;
    this.elMiniStats.textContent = modeTag;
    this.elElixirCount.textContent = `${p.elixirs}`;

    this.btnAuto.classList.toggle('active-auto', p.autoFarm);
    this.elBreakDot.classList.toggle('hidden', !this.engine.canBreakthrough());

    this.elMapBar.querySelectorAll<HTMLButtonElement>('.map-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.map === p.mapId);
    });

    const pathSkills = getSkillsForPath(p.path);
    this.elSkillBar.querySelectorAll<HTMLButtonElement>('.skill-slot').forEach((btn) => {
      const slot = Number(btn.dataset.slot) as SkillSlotIndex;
      const def = pathSkills.find((s) => s.slot === slot)!;
      const cd = p.skillCooldowns[slot];
      const overlay = btn.querySelector<HTMLDivElement>('.cd-overlay')!;

      const locked = p.realmIndex < def.unlockRealm;
      const lowMp = def.mpCost > 0 && p.mp < def.mpCost;
      const activeToggle = (slot === 3 && p.meditating) || (slot === 5 && p.ascendTimer > 0);

      btn.classList.toggle('locked', locked);
      btn.classList.toggle('low-mp', !locked && lowMp);
      btn.classList.toggle('active-skill', activeToggle);

      if (locked) {
        overlay.classList.remove('hidden');
        overlay.textContent = getRealm(def.unlockRealm).shortName;
      } else if (cd > 0) {
        overlay.classList.remove('hidden');
        overlay.textContent = cd.toFixed(1);
      } else {
        overlay.classList.add('hidden');
      }
    });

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
    this.elShopStones.textContent = p.spiritStones.toLocaleString('vi-VN');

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

    this.elShopGrid.innerHTML = '';
    const filtered = SHOP_ITEMS.filter((i) => i.category === this.activeShopTab);
    for (const item of filtered) {
      const card = document.createElement('div');
      card.className = `shop-item rarity-${item.rarity}`;

      const owned = item.category !== 'consumable' && p.ownedItems.includes(item.id);
      const equipped =
        item.category !== 'consumable' && p.equipment[item.category as EquipmentSlot] === item.id;
      const realmLocked = item.minRealm !== undefined && p.realmIndex < item.minRealm && !owned;
      const canAfford = p.spiritStones >= item.price;

      let btnLabel = `Mua · ${item.price} LT`;
      let btnClass = 'buy-btn';
      let disabled = false;

      if (equipped) {
        btnLabel = 'Đang Trang Bị';
        btnClass = 'buy-btn equipped';
        disabled = true;
      } else if (owned) {
        btnLabel = 'Trang Bị Ngay';
        btnClass = 'buy-btn equip';
      } else if (realmLocked) {
        btnLabel = `Cần ${getRealm(item.minRealm!).shortName}`;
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

    this.elEquippedList.innerHTML = '';
    (['sword', 'robe', 'relic'] as EquipmentSlot[]).forEach((slot) => {
      const eqId = p.equipment[slot];
      const eqItem = eqId ? ITEM_MAP.get(eqId) : null;
      const row = document.createElement('div');
      row.className = `equipped-row ${eqItem ? `rarity-${eqItem.rarity}` : ''}`;
      row.innerHTML = `
        <div class="eq-slot-name">${SLOT_LABELS[slot]}</div>
        <div class="eq-item-name">${eqItem ? `${eqItem.icon} ${eqItem.name}` : '— Chưa trang bị —'}</div>
        ${eqItem ? `<div class="eq-item-bonus">${formatBonus(eqItem)}</div>` : ''}
      `;
      this.elEquippedList.appendChild(row);
    });
  }

  private renderStats(): void {
    const p = this.engine.player;
    const st = this.engine.stats;
    const realm = getRealm(p.realmIndex);
    const pathDef = CULTIVATION_PATHS[p.path];
    const maxRealm = p.realmIndex >= REALMS.length - 1;
    const nextRealm = maxRealm ? null : getRealm(p.realmIndex + 1);
    const canBreak = this.engine.canBreakthrough();

    const rowsHtml = STAT_META.map((m) => {
      const cost = getStatUpgradeCost(m.key, p.allocated[m.key]);
      const canBuy = p.tiemNang >= cost;
      return `
        <div class="stat-row">
          <div>
            <div class="stat-name">${m.name} · <strong>Bậc ${p.allocated[m.key]}</strong></div>
            <div class="stat-desc">${m.desc}</div>
          </div>
          <button class="upgrade-btn ${canBuy ? '' : 'disabled'}" data-stat="${m.key}" ${canBuy ? '' : 'disabled'}>
            +${cost} TN
          </button>
        </div>
      `;
    }).join('');

    const ladderHtml = REALMS.map((r) => {
      const state =
        r.index < p.realmIndex ? 'done' : r.index === p.realmIndex ? 'current' : 'locked';
      return `<span class="realm-step ${state}" style="${state === 'current' ? `border-color:${r.color};color:${r.color}` : ''}">${r.index + 1}. ${r.name}</span>`;
    }).join('');

    this.elStatsContent.innerHTML = `
      <div class="realm-card">
        <div>
          <div class="realm-card-title" style="color:${realm.color}">${realm.name} · <span style="color:${pathDef.primaryColor}">${pathDef.name}</span></div>
          <div class="realm-card-sub">
            ${
              maxRealm
                ? 'Đã chứng đạo Quy Khư Cảnh (Tiên Đế)!'
                : `Tu Vi: ${p.tuVi.toLocaleString('vi-VN')} / ${realm.tuViRequired.toLocaleString('vi-VN')} → Kế tiếp: ${nextRealm!.name}`
            }
          </div>
        </div>
        ${
          maxRealm
            ? '<span class="max-tag">👑 QUY KHƯ TIÊN ĐẾ</span>'
            : `<button id="btn-breakthrough" class="break-btn ${canBreak ? 'ready' : ''}" ${canBreak ? '' : 'disabled'}>⚡ Độ Kiếp Đột Phá</button>`
        }
      </div>

      <div class="realm-ladder">${ladderHtml}</div>

      <div class="points-banner">
        Tiềm Năng khả dụng: <strong>${p.tiemNang.toLocaleString('vi-VN')}</strong> · Yêu thú: <strong>${p.kills}</strong> · Boss: <strong>${p.bossKills}</strong>
      </div>

      <div class="stat-allocate-list">${rowsHtml}</div>

      <div class="derived-grid">
        <div><span>Sinh Lực (HP)</span><strong>${st.maxHp}</strong></div>
        <div><span>Linh Lực (KI)</span><strong>${st.maxMp}</strong></div>
        <div><span>Kiếm Công (ATK)</span><strong>${st.atk}</strong></div>
        <div><span>Hộ Thể (DEF)</span><strong>${st.def}</strong></div>
        <div><span>Hội Tâm (CRIT)</span><strong>${Math.round(st.critChance * 100)}%</strong></div>
        <div><span>Tốc Xuất Kiếm</span><strong>${Math.round(st.attackSpeed * 100)}%</strong></div>
        <div><span>Tốc Ngự Kiếm</span><strong>${Math.round(st.moveSpeed)}</strong></div>
        <div><span>Hút Sinh Lực</span><strong>${Math.round(st.lifeSteal * 100)}%</strong></div>
      </div>
    `;

    document.getElementById('btn-breakthrough')?.addEventListener('click', () => {
      this.engine.attemptBreakthrough();
      this.refreshModals();
    });

    this.elStatsContent.querySelectorAll<HTMLButtonElement>('.upgrade-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.stat as StatKey;
        this.engine.upgradeStat(key);
        this.refreshModals();
      });
    });
  }
}

function formatBonus(item: ShopItem): string {
  if (!item.bonus) return 'Đan dược hồi phục tức thì';
  const parts: string[] = [];
  const b = item.bonus;
  if (b.atk) parts.push(`+${b.atk} ATK`);
  if (b.def) parts.push(`+${b.def} DEF`);
  if (b.maxHp) parts.push(`+${b.maxHp} HP`);
  if (b.maxMp) parts.push(`+${b.maxMp} KI`);
  if (b.critChance) parts.push(`+${Math.round(b.critChance * 100)}% Crit`);
  if (b.attackSpeed) parts.push(`+${Math.round(b.attackSpeed * 100)}% ASPD`);
  if (b.moveSpeed) parts.push(`+${b.moveSpeed} Speed`);
  if (b.lifeSteal) parts.push(`+${Math.round(b.lifeSteal * 100)}% Hút máu`);
  return parts.join(' · ');
}
