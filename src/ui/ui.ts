import { ITEM_MAP, SHOP_ITEMS } from '../data/items';
import { MAP_LIST, MAPS } from '../data/maps';
import { CULTIVATION_PATHS, getSkillsForPath } from '../data/paths';
import { getRealm, REALMS } from '../data/realms';
import { sfx } from '../engine/audio';
import { exportAccountJson } from '../engine/storage';
import type { GameEngine } from '../game/engine';
import {
  CHAR_SRCS,
  drawLpcActor,
  drawXianxiaFormation,
  getImg,
  getItemIconSrc,
} from '../game/naAssets';
import { drawPixelSkillIcon } from '../game/pixelArt';
import { getStatUpgradeCost } from '../game/stats';
import type { EquipmentSlot, ShopItem, SkillSlotIndex, StatKey } from '../types';

export type InvTab = 'equip' | 'skills' | 'realm' | 'world' | 'settings';
type BagSubTab = 'owned' | 'shop_equip' | 'shop_elixir';

const LEFT_SLOTS: { slot: EquipmentSlot; label: string; short: string }[] = [
  { slot: 'weapon', label: 'Vũ Khí', short: 'KIẾM' },
  { slot: 'armor', label: 'Giáp', short: 'GIÁP' },
  { slot: 'pendant', label: 'Pháp Bội', short: 'BỘI' },
];

const RIGHT_SLOTS: { slot: EquipmentSlot; label: string; short: string }[] = [
  { slot: 'relic', label: 'Pháp Bảo', short: 'BẢO' },
  { slot: 'mount', label: 'Phi Hành', short: 'PHI' },
  { slot: 'boots', label: 'Hành Ngoa', short: 'GIÀY' },
];

const STAT_META: { key: StatKey; name: string; desc: string }[] = [
  { key: 'hp', name: 'Khí Huyết (HP)', desc: '+26 HP tối đa' },
  { key: 'mp', name: 'Linh Lực (MP)', desc: '+16 MP tối đa' },
  { key: 'atk', name: 'Kiếm Công (ATK)', desc: '+5 Sức Đánh' },
  { key: 'def', name: 'Hộ Thể (DEF)', desc: '+3 Phòng Thủ' },
  { key: 'crit', name: 'Hội Tâm (CRIT)', desc: '+2% Bạo Kích' },
];

export class GameUI {
  private engine: GameEngine;
  private activeInvTab: InvTab = 'equip';
  private activeBagSub: BagSubTab = 'shop_equip';
  private selectedItemId: string | null = 'wpn_qingfeng';
  private dollCanvas: HTMLCanvasElement | null = null;
  private onOpenAccountMenu: () => void;

  // HUD
  private elCharName = document.getElementById('hud-char-name')!;
  private elPathTag = document.getElementById('hud-path-tag')!;
  private elRealm = document.getElementById('hud-realm')!;
  private elStones = document.getElementById('hud-stones')!;
  private elTiemNang = document.getElementById('hud-tiemnang')!;
  private elMode = document.getElementById('hud-mode')!;
  private elZone = document.getElementById('hud-zone')!;
  private elBarHp = document.getElementById('bar-hp')!;
  private elTextHp = document.getElementById('text-hp')!;
  private elBarMp = document.getElementById('bar-mp')!;
  private elTextMp = document.getElementById('text-mp')!;
  private elBarTuVi = document.getElementById('bar-tuvi')!;
  private elTextTuVi = document.getElementById('text-tuvi')!;
  private elBreakDot = document.getElementById('breakthrough-dot')!;
  private elElixirCount = document.getElementById('count-elixir')!;
  private elSkillBar = document.getElementById('skill-bar')!;
  private elBossHud = document.getElementById('boss-hud')!;
  private elBossName = document.getElementById('boss-name')!;
  private elBossHpText = document.getElementById('boss-hp-text')!;
  private elBarBoss = document.getElementById('bar-boss')!;
  private elToastContainer = document.getElementById('toast-container')!;
  private minimapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
  private btnAuto = document.getElementById('btn-auto')!;

  // Modals
  private modalInv = document.getElementById('modal-inventory')!;
  private modalWorld = document.getElementById('modal-world')!;
  private modalHelp = document.getElementById('modal-help')!;
  private elInvTitle = document.getElementById('inv-title')!;
  private elInvStones = document.getElementById('inv-stones')!;
  private elInvOwnedCount = document.getElementById('inv-owned-count')!;
  private elInvSidebar = document.getElementById('inv-sidebar')!;
  private elInvContent = document.getElementById('inv-content')!;
  private worldCanvas = document.getElementById('world-map-canvas') as HTMLCanvasElement;
  private worldNodesEl = document.getElementById('world-map-nodes')!;

  constructor(engine: GameEngine, onOpenAccountMenu: () => void) {
    this.engine = engine;
    this.onOpenAccountMenu = onOpenAccountMenu;

    // Real hand-drawn CC0 elixir icon on Q slot
    const elxEl = document.getElementById('icon-elixir') as HTMLImageElement | null;
    if (elxEl) elxEl.src = getItemIconSrc('elx_1');

    this.buildSkillBar();
    this.bindEvents();
  }

  public buildSkillBar(): void {
    const skills = getSkillsForPath(this.engine.player.path);
    this.elSkillBar.innerHTML = '';
    for (const sk of skills) {
      const btn = document.createElement('button');
      btn.className = 'skill-slot';
      btn.dataset.slot = String(sk.slot);
      btn.title = `[${sk.slot} / ${sk.altKey}] ${sk.name} (${sk.mpCost} MP · Hồi ${sk.cooldown}s)\n${sk.description}`;
      btn.innerHTML = `
        <span class="sk-key">${sk.slot}/${sk.altKey}</span>
        ${sk.mpCost > 0 ? `<span class="sk-mp">${sk.mpCost}</span>` : ''}
        <canvas width="32" height="32" class="sk-canvas"></canvas>
        <span class="sk-name">${sk.name}</span>
        <div class="cd-overlay hidden"></div>
      `;
      const cv = btn.querySelector('canvas')!;
      drawPixelSkillIcon(cv, sk.pixelIcon, sk.color);
      btn.addEventListener('click', () => this.engine.castSkill(sk.slot));
      this.elSkillBar.appendChild(btn);
    }
  }

  private bindEvents(): void {
    document.getElementById('btn-bag')!.addEventListener('click', () => this.openInventory('equip'));
    document.getElementById('btn-realm')!.addEventListener('click', () => this.openInventory('realm'));
    document.getElementById('btn-world')!.addEventListener('click', () => this.openWorldMap());
    document.getElementById('btn-open-world-mini')!.addEventListener('click', () => this.openWorldMap());
    document.getElementById('inv-btn-world-shortcut')!.addEventListener('click', () => this.openWorldMap());
    this.btnAuto.addEventListener('click', () => this.engine.toggleAutoFarm());

    // Direct visible LOGOUT button!
    document.getElementById('btn-logout')!.addEventListener('click', () => {
      if (window.confirm('Lưu tiến trình và Đăng Xuất về màn hình chính?')) {
        this.closeAllModals();
        this.engine.logout();
      }
    });

    document.getElementById('slot-elixir')!.addEventListener('click', () => this.engine.useElixir());
    document.getElementById('slot-target')!.addEventListener('click', () => this.engine.cycleTarget());

    this.elInvSidebar.querySelectorAll<HTMLButtonElement>('.side-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as InvTab;
        if (tab === 'world') {
          this.openWorldMap();
          return;
        }
        this.activeInvTab = tab;
        this.renderInventory();
      });
    });

    document.querySelectorAll<HTMLElement>('[data-close]').forEach((el) => {
      el.addEventListener('click', () => this.closeAllModals());
    });

    [this.modalInv, this.modalWorld, this.modalHelp].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) this.closeAllModals();
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') this.closeAllModals();
    });
  }

  public openHelp(): void {
    this.closeAllModals();
    this.modalHelp.classList.remove('hidden');
    if (this.engine.loggedIn) this.engine.paused = true;
  }

  public openInventory(tab: InvTab = 'equip'): void {
    if (!this.engine.loggedIn) return;
    if (tab === 'world') {
      this.openWorldMap();
      return;
    }
    const alreadyOpen = !this.modalInv.classList.contains('hidden') && this.activeInvTab === tab;
    this.closeAllModals();
    if (!alreadyOpen) {
      this.activeInvTab = tab;
      this.modalInv.classList.remove('hidden');
      this.engine.paused = true;
      this.engine.clearInputs();
      this.renderInventory();
    }
  }

  public openWorldMap(): void {
    if (!this.engine.loggedIn) return;
    const alreadyOpen = !this.modalWorld.classList.contains('hidden');
    this.closeAllModals();
    if (!alreadyOpen) {
      this.modalWorld.classList.remove('hidden');
      this.engine.paused = true;
      this.engine.clearInputs();
      this.renderWorldMap();
    }
  }

  public closeAllModals(): void {
    this.modalInv.classList.add('hidden');
    this.modalWorld.classList.add('hidden');
    this.modalHelp.classList.add('hidden');
    this.dollCanvas = null;
    if (this.engine.loggedIn) {
      this.engine.paused = false;
    }
  }

  public refreshModals(): void {
    if (!this.modalInv.classList.contains('hidden')) {
      this.renderInventory();
    }
  }

  public showToast(message: string, tone: 'info' | 'gold' | 'danger' | 'realm' = 'info'): void {
    const toast = document.createElement('div');
    toast.className = `toast toast-${tone}`;
    toast.textContent = message;
    this.elToastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 280);
    }, 2900);
  }

  public updateHud(): void {
    const p = this.engine.player;
    const st = this.engine.stats;
    const realm = getRealm(p.realmIndex);
    const pathDef = CULTIVATION_PATHS[p.path];
    const map = this.engine.getMap();
    const maxRealm = p.realmIndex >= REALMS.length - 1;

    this.elCharName.textContent = p.characterName;
    this.elPathTag.textContent = pathDef.name;
    this.elPathTag.style.color = pathDef.primaryColor;
    this.elPathTag.style.borderColor = pathDef.primaryColor;

    this.elRealm.textContent = realm.name;
    this.elRealm.style.color = realm.color;
    this.elStones.textContent = p.spiritStones.toLocaleString('vi-VN');
    this.elTiemNang.textContent = p.tiemNang.toLocaleString('vi-VN');
    this.elZone.textContent = map.name;

    const hpPct = Math.max(0, Math.min(100, (p.hp / st.maxHp) * 100));
    const mpPct = Math.max(0, Math.min(100, (p.mp / st.maxMp) * 100));
    const tuViPct = maxRealm ? 100 : Math.max(0, Math.min(100, (p.tuVi / realm.tuViRequired) * 100));

    this.elBarHp.style.width = `${hpPct}%`;
    this.elTextHp.textContent = `${Math.ceil(p.hp)}/${st.maxHp}`;
    this.elBarMp.style.width = `${mpPct}%`;
    this.elTextMp.textContent = `${Math.floor(p.mp)}/${st.maxMp}`;
    this.elBarTuVi.style.width = `${tuViPct}%`;
    this.elTextTuVi.textContent = maxRealm
      ? 'TIÊN ĐẾ'
      : `${p.tuVi.toLocaleString('vi-VN')}/${realm.tuViRequired.toLocaleString('vi-VN')}`;

    this.elMode.textContent =
      p.ascendTimer > 0
        ? `Chân Thân ${p.ascendTimer.toFixed(1)}s`
        : p.meditating
          ? 'Tụ Linh Khí'
          : p.flying
            ? 'Ngự Kiếm'
            : `Công ${st.atk} · Thủ ${st.def}`;

    this.elElixirCount.textContent = `${p.elixirs}`;
    this.btnAuto.classList.toggle('active-auto', p.autoFarm);
    this.elBreakDot.classList.toggle('hidden', !this.engine.canBreakthrough());

    // Update 6 skill slots
    const pathSkills = getSkillsForPath(p.path);
    this.elSkillBar.querySelectorAll<HTMLButtonElement>('.skill-slot').forEach((btn) => {
      const slot = Number(btn.dataset.slot) as SkillSlotIndex;
      const def = pathSkills.find((s) => s.slot === slot)!;
      const cd = p.skillCooldowns[slot];
      const overlay = btn.querySelector<HTMLDivElement>('.cd-overlay')!;

      const locked = p.realmIndex < def.unlockRealm;
      const lowMp = def.mpCost > 0 && p.mp < def.mpCost;
      const activeToggle =
        (def.behavior === 'meditate' && p.meditating) ||
        (def.behavior === 'ascend' && p.ascendTimer > 0);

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

    // Boss bar
    const boss = this.engine.enemies.find((e) => e.isBoss);
    if (boss) {
      this.elBossHud.classList.remove('hidden');
      this.elBossName.textContent = boss.name;
      this.elBossHpText.textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`;
      this.elBarBoss.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    } else {
      this.elBossHud.classList.add('hidden');
    }

    // Top-right crisp pixel minimap
    this.drawMinimap();

    // Animate real CC0 hero sprite + floating vertical sword + Xianxia Formation inside Hành Trang!
    if (this.dollCanvas && !this.modalInv.classList.contains('hidden')) {
      const ctx = this.dollCanvas.getContext('2d');
      if (ctx) {
        const cw = this.dollCanvas.width;
        const ch = this.dollCanvas.height;
        ctx.clearRect(0, 0, cw, ch);
        drawXianxiaFormation(ctx, cw / 2, ch * 0.84, 46, pathDef.primaryColor, this.engine.time, 0.58);
        const frame = 1 + (Math.floor(this.engine.time * 7) % 8);
        drawLpcActor(ctx, CHAR_SRCS[p.path], 0, frame, cw / 2, ch * 0.87, 1.9);
        const wpnId = p.equipment.weapon ?? (p.path === 'ma' ? 'wpn_blood_blade' : p.path === 'yeu' ? 'wpn_quykhu' : 'wpn_qingfeng');
        const wpnImg = getImg(getItemIconSrc(wpnId));
        if (wpnImg) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(wpnImg, Math.round(cw * 0.74), Math.round(ch * 0.24 + Math.sin(this.engine.time * 4) * 4), 24, 44);
        }
      }
    }
  }

  private drawMinimap(): void {
    const ctx = this.minimapCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const map = this.engine.getMap();
    ctx.clearRect(0, 0, w, h);

    // Biome tint
    ctx.fillStyle =
      map.biome === 'volcano'
        ? '#3b1512'
        : map.biome === 'snow'
          ? '#1e3a52'
          : map.biome === 'swamp'
            ? '#241b30'
            : '#1d3625';
    ctx.fillRect(0, 0, w, h);

    if (map.safeZone) {
      ctx.fillStyle = 'rgba(86, 214, 176, 0.35)';
      ctx.beginPath();
      ctx.arc(
        (map.safeZone.x / map.width) * w,
        (map.safeZone.y / map.height) * h,
        (map.safeZone.r / map.width) * w,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Portals
    ctx.fillStyle = '#56d6b0';
    for (const pt of map.portals) {
      ctx.fillRect(Math.round((pt.x / map.width) * w) - 2, 6, 4, h - 12);
    }

    // Enemies
    for (const e of this.engine.enemies) {
      const ex = Math.round((e.x / map.width) * w);
      const ey = Math.round((e.y / map.height) * h);
      ctx.fillStyle = e.isBoss ? '#fde047' : '#ef4444';
      const sz = e.isBoss ? 5 : 3;
      ctx.fillRect(ex - 1, ey - 1, sz, sz);
    }

    // Player
    const px = Math.round((this.engine.player.x / map.width) * w);
    const py = Math.round((this.engine.player.y / map.height) * h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 2, py - 2, 4, 4);
  }

  private renderInventory(): void {
    const p = this.engine.player;
    this.elInvStones.textContent = p.spiritStones.toLocaleString('vi-VN');
    this.elInvOwnedCount.textContent = `${p.ownedItems.length}`;

    const titles: Record<InvTab, string> = {
      equip: 'Hành Trang · Trang Bị & Tiên Bảo Các',
      skills: 'Đạo Thuật · Bí Tịch Chiêu Thức',
      realm: 'Đột Phá · 16 Đại Cảnh Giới',
      world: 'Thế Giới · Huyền Hoang',
      settings: 'Tài Khoản · Lưu Trữ & Cài Đặt',
    };
    this.elInvTitle.textContent = titles[this.activeInvTab];

    this.elInvSidebar.querySelectorAll<HTMLButtonElement>('.side-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === this.activeInvTab);
    });

    this.dollCanvas = null;
    if (this.activeInvTab === 'equip') this.renderEquipTab();
    else if (this.activeInvTab === 'skills') this.renderSkillsTab();
    else if (this.activeInvTab === 'realm') this.renderRealmTab();
    else if (this.activeInvTab === 'settings') this.renderSettingsTab();
  }

  private renderEquipTab(): void {
    const p = this.engine.player;
    const st = this.engine.stats;

    const renderSlot = (slot: EquipmentSlot, label: string, short: string): string => {
      const eqId = p.equipment[slot];
      const item = eqId ? ITEM_MAP.get(eqId) : null;
      return `
        <div class="doll-slot">
          <div class="doll-slot-box ${item ? `rarity-${item.rarity}` : ''}" data-eq-slot="${slot}" data-item-id="${item?.id ?? ''}" title="${item ? item.name : label}">
            ${
              item
                ? `<img class="pixel-item-img" src="${getItemIconSrc(item.id)}" alt="${item.name}" />`
                : `<span class="doll-slot-empty">${short}</span>`
            }
          </div>
          <span class="doll-slot-lbl">${label}</span>
        </div>
      `;
    };

    const itemsToShow: ShopItem[] =
      this.activeBagSub === 'owned'
        ? SHOP_ITEMS.filter((i) => p.ownedItems.includes(i.id))
        : this.activeBagSub === 'shop_equip'
          ? SHOP_ITEMS.filter((i) => i.category !== 'consumable')
          : SHOP_ITEMS.filter((i) => i.category === 'consumable');

    if (!this.selectedItemId || !ITEM_MAP.has(this.selectedItemId)) {
      this.selectedItemId = itemsToShow[0]?.id ?? SHOP_ITEMS[0].id;
    }
    const selItem = ITEM_MAP.get(this.selectedItemId)!;

    const ownedSel = selItem.category !== 'consumable' && p.ownedItems.includes(selItem.id);
    const equippedSel =
      selItem.category !== 'consumable' && p.equipment[selItem.category as EquipmentSlot] === selItem.id;
    const realmLocked =
      selItem.minRealm !== undefined && p.realmIndex < selItem.minRealm && !ownedSel;

    let actionText = `Mua · ${selItem.price} Linh Thạch`;
    let actionDisabled = false;
    if (equippedSel) {
      actionText = 'Tháo Trang Bị';
    } else if (ownedSel) {
      actionText = 'Trang Bị Ngay';
    } else if (realmLocked) {
      actionText = `Cần ${getRealm(selItem.minRealm!).shortName}`;
      actionDisabled = true;
    }

    this.elInvContent.innerHTML = `
      <div class="equip-tab-grid">
        <div class="doll-column">
          <div class="doll-box">
            <div class="doll-slot-col">
              ${LEFT_SLOTS.map((s) => renderSlot(s.slot, s.label, s.short)).join('')}
            </div>
            <div class="doll-center">
              <canvas id="doll-hero-canvas" width="112" height="156"></canvas>
            </div>
            <div class="doll-slot-col">
              ${RIGHT_SLOTS.map((s) => renderSlot(s.slot, s.label, s.short)).join('')}
            </div>
          </div>
          <div class="doll-stats-grid">
            <div class="doll-stat-cell"><span>Công</span><strong>${st.atk}</strong></div>
            <div class="doll-stat-cell"><span>Khí Huyết</span><strong>${st.maxHp}</strong></div>
            <div class="doll-stat-cell"><span>Linh Lực</span><strong>${st.maxMp}</strong></div>
            <div class="doll-stat-cell"><span>Hộ Thể</span><strong>${st.def}</strong></div>
            <div class="doll-stat-cell"><span>Bạo Kích</span><strong>${Math.round(st.critChance * 100)}%</strong></div>
            <div class="doll-stat-cell"><span>Hút Máu</span><strong>${Math.round(st.lifeSteal * 100)}%</strong></div>
          </div>
        </div>

        <div class="bag-column">
          <div class="bag-subtabs">
            <button class="bag-subtab ${this.activeBagSub === 'shop_equip' ? 'active' : ''}" data-sub="shop_equip">Tiên Bảo Các</button>
            <button class="bag-subtab ${this.activeBagSub === 'owned' ? 'active' : ''}" data-sub="owned">Túi Đồ (${p.ownedItems.length})</button>
            <button class="bag-subtab ${this.activeBagSub === 'shop_elixir' ? 'active' : ''}" data-sub="shop_elixir">Đan Dược</button>
          </div>

          <div class="bag-grid">
            ${
              itemsToShow.length === 0
                ? '<div style="grid-column:1/-1;text-align:center;padding:24px;color:#9c8663">Chưa có trang bị nào. Chuyển sang tab Tiên Bảo Các để mua!</div>'
                : itemsToShow
                    .map((item) => {
                      const isSel = item.id === selItem.id;
                      const isEq =
                        item.category !== 'consumable' &&
                        p.equipment[item.category as EquipmentSlot] === item.id;
                      const isOwn = item.category !== 'consumable' && p.ownedItems.includes(item.id);
                      const tag = isEq ? 'Mặc' : isOwn ? 'Có' : `${item.price}`;
                      return `
                        <div class="bag-cell rarity-${item.rarity} ${isSel ? 'selected' : ''}" data-select-item="${item.id}" title="${item.name}">
                          <img class="pixel-item-img" src="${getItemIconSrc(item.id)}" alt="${item.name}" />
                          <span class="bag-cell-tag">${tag}</span>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>

          <div class="item-inspector">
            <div class="inspector-info">
              <div class="inspector-name">${selItem.name}</div>
              <div class="inspector-bonus">${formatBonus(selItem)}</div>
              <div class="inspector-desc">${selItem.description}</div>
            </div>
            <button id="btn-item-action" class="antique-btn primary" ${actionDisabled ? 'disabled' : ''}>${actionText}</button>
          </div>
        </div>
      </div>
    `;

    this.dollCanvas = document.getElementById('doll-hero-canvas') as HTMLCanvasElement;

    this.elInvContent.querySelectorAll<HTMLButtonElement>('.bag-subtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeBagSub = btn.dataset.sub as BagSubTab;
        this.renderEquipTab();
      });
    });

    this.elInvContent.querySelectorAll<HTMLElement>('[data-select-item]').forEach((cell) => {
      cell.addEventListener('click', () => {
        this.selectedItemId = cell.dataset.selectItem!;
        this.renderEquipTab();
      });
    });

    this.elInvContent.querySelectorAll<HTMLElement>('.doll-slot-box').forEach((box) => {
      box.addEventListener('click', () => {
        const id = box.dataset.itemId;
        if (id) {
          this.selectedItemId = id;
          this.renderEquipTab();
        }
      });
    });

    document.getElementById('btn-item-action')?.addEventListener('click', () => {
      this.engine.buyOrEquipItem(selItem.id);
      this.renderEquipTab();
    });
  }

  private renderSkillsTab(): void {
    const p = this.engine.player;
    const skills = getSkillsForPath(p.path);
    const pathDef = CULTIVATION_PATHS[p.path];

    this.elInvContent.innerHTML = `
      <div style="margin-bottom:10px;color:#d9c49d;font-size:12.5px">
        Thể hệ hiện tại: <strong style="color:${pathDef.primaryColor}">${pathDef.name} — ${pathDef.title}</strong> · ${pathDef.tagline}
      </div>
      <div class="skills-list">
        ${skills
          .map((sk) => {
            const unlocked = p.realmIndex >= sk.unlockRealm;
            return `
              <div class="skill-info-card" style="opacity:${unlocked ? 1 : 0.6}">
                <canvas class="skill-info-icon" width="44" height="44" data-sk-icon="${sk.pixelIcon}" data-sk-col="${sk.color}"></canvas>
                <div>
                  <div class="skill-info-title">[${sk.slot} / ${sk.altKey}] ${sk.name}</div>
                  <div class="skill-info-meta">
                    ${sk.mpCost > 0 ? `${sk.mpCost} Linh Lực` : 'Không tốn MP'} · Hồi ${sk.cooldown}s ·
                    ${unlocked ? 'Đã Lĩnh Hội' : `Mở ở ${getRealm(sk.unlockRealm).name}`}
                  </div>
                  <div class="skill-info-desc">${sk.description}</div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;

    this.elInvContent.querySelectorAll<HTMLCanvasElement>('canvas[data-sk-icon]').forEach((cv) => {
      drawPixelSkillIcon(cv, cv.dataset.skIcon!, cv.dataset.skCol!);
    });
  }

  private renderRealmTab(): void {
    const p = this.engine.player;
    const realm = getRealm(p.realmIndex);
    const maxRealm = p.realmIndex >= REALMS.length - 1;
    const nextRealm = maxRealm ? null : getRealm(p.realmIndex + 1);
    const canBreak = this.engine.canBreakthrough();

    const ladderHtml = REALMS.map((r) => {
      const state =
        r.index < p.realmIndex ? 'done' : r.index === p.realmIndex ? 'current' : 'locked';
      return `<span class="realm-step ${state}" style="${state === 'current' ? `border-color:${r.color};color:${r.color}` : ''}">${r.index + 1}. ${r.name}</span>`;
    }).join('');

    const statRowsHtml = STAT_META.map((m) => {
      const cost = getStatUpgradeCost(m.key, p.allocated[m.key]);
      const canBuy = p.tiemNang >= cost;
      return `
        <div class="stat-row">
          <div>
            <div class="stat-name">${m.name} (Bậc ${p.allocated[m.key]})</div>
            <div class="stat-desc">${m.desc}</div>
          </div>
          <button class="antique-btn ${canBuy ? 'primary' : ''}" data-stat="${m.key}" ${canBuy ? '' : 'disabled'}>+${cost} TN</button>
        </div>
      `;
    }).join('');

    this.elInvContent.innerHTML = `
      <div class="realm-card">
        <div>
          <div class="realm-card-title" style="color:${realm.color}">${realm.name}</div>
          <div class="realm-card-sub">
            ${
              maxRealm
                ? 'Đã chứng đạo Quy Khư Cảnh (Tiên Đế)!'
                : `Tu Vi: ${p.tuVi.toLocaleString('vi-VN')} / ${realm.tuViRequired.toLocaleString('vi-VN')} · Kế tiếp: ${nextRealm!.name}`
            }
          </div>
        </div>
        ${
          maxRealm
            ? '<span style="color:#fde047;font-weight:800">QUY KHƯ TIÊN ĐẾ</span>'
            : `<button id="btn-breakthrough" class="antique-btn ${canBreak ? 'primary' : ''}" ${canBreak ? '' : 'disabled'}>Độ Kiếp Đột Phá</button>`
        }
      </div>

      <div class="realm-ladder">${ladderHtml}</div>

      <div style="margin-bottom:8px;font-size:12.5px;color:#e6d5b2">
        Tiềm Năng hiện có: <strong style="color:#fde047">${p.tiemNang.toLocaleString('vi-VN')}</strong> · Yêu thú: <strong>${p.kills}</strong> · Boss: <strong>${p.bossKills}</strong>
      </div>

      <div class="stat-allocate-list">${statRowsHtml}</div>
    `;

    document.getElementById('btn-breakthrough')?.addEventListener('click', () => {
      this.engine.attemptBreakthrough();
      this.renderRealmTab();
    });

    this.elInvContent.querySelectorAll<HTMLButtonElement>('[data-stat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.engine.upgradeStat(btn.dataset.stat as StatKey);
        this.renderRealmTab();
      });
    });
  }

  private renderSettingsTab(): void {
    const p = this.engine.player;
    this.elInvContent.innerHTML = `
      <div class="settings-panel">
        <div class="settings-card">
          <div>
            <h4>Lưu Trữ &amp; File Save</h4>
            <p>Nhân vật hiện tại: <strong>${p.characterName}</strong> (${CULTIVATION_PATHS[p.path].name} · ${getRealm(p.realmIndex).name})</p>
          </div>
          <div class="settings-actions">
            <button id="set-save-now" class="antique-btn primary">Lưu Ngay</button>
            <button id="set-export-json" class="antique-btn">Xuất File Save (.json)</button>
            <button id="set-switch-acc" class="antique-btn">Đổi Tài Khoản</button>
          </div>
        </div>

        <div class="settings-card">
          <div>
            <h4>Cài Đặt Trải Nghiệm</h4>
            <p>Bật/tắt âm thanh hiệu ứng 8-bit và chế độ Tự Động Đánh (Auto-Farm).</p>
          </div>
          <div class="settings-actions">
            <button id="set-toggle-sound" class="antique-btn">${sfx.muted ? 'Đang Tắt Tiếng → Bật' : 'Đang Bật Tiếng → Tắt'}</button>
            <button id="set-toggle-auto" class="antique-btn ${p.autoFarm ? 'active-auto' : ''}">${p.autoFarm ? 'Tự Đánh: ĐANG BẬT' : 'Tự Đánh: TẮT'}</button>
          </div>
        </div>

        <div class="settings-card" style="border-color:#a83838">
          <div>
            <h4 style="color:#fca5a5">Đăng Xuất Khỏi Tài Khoản</h4>
            <p>Tự động lưu toàn bộ dữ liệu và quay về Màn Hình Gỗ Chính để đăng nhập tài khoản khác.</p>
          </div>
          <button id="set-logout" class="antique-btn danger">Đăng Xuất Ngay</button>
        </div>
      </div>
    `;

    document.getElementById('set-save-now')?.addEventListener('click', () => {
      this.engine.saveNow();
      this.showToast('Đã lưu tiến trình tu luyện!', 'gold');
    });

    document.getElementById('set-export-json')?.addEventListener('click', () => {
      this.engine.saveNow();
      const json = exportAccountJson(p.accountId);
      if (!json) return;
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tutienky-${p.characterName}-${p.path}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.showToast('Đã tải file save .json về máy!', 'gold');
    });

    document.getElementById('set-switch-acc')?.addEventListener('click', () => {
      this.closeAllModals();
      this.onOpenAccountMenu();
    });

    document.getElementById('set-toggle-sound')?.addEventListener('click', () => {
      sfx.muted = !sfx.muted;
      this.renderSettingsTab();
    });

    document.getElementById('set-toggle-auto')?.addEventListener('click', () => {
      this.engine.toggleAutoFarm();
      this.renderSettingsTab();
    });

    document.getElementById('set-logout')?.addEventListener('click', () => {
      this.closeAllModals();
      this.engine.logout();
    });
  }

  private renderWorldMap(): void {
    const ctx = this.worldCanvas.getContext('2d');
    if (ctx) {
      const w = this.worldCanvas.width;
      const h = this.worldCanvas.height;
      ctx.imageSmoothingEnabled = false;

      // Ocean background
      ctx.fillStyle = '#1f496e';
      ctx.fillRect(0, 0, w, h);

      // Stylized pixel continent of Huyền Hoang (Reference Image 2 layout!)
      // Central green mainland (Thanh Vân + Lạc Nguyên)
      ctx.fillStyle = '#4c8c42';
      ctx.fillRect(240, 65, 390, 250);
      ctx.fillStyle = '#62a84f';
      ctx.fillRect(280, 90, 310, 195);

      // North-East swamp land (U Trạch Quốc)
      ctx.fillStyle = '#4c4659';
      ctx.fillRect(570, 35, 250, 190);
      ctx.fillStyle = '#3b3547';
      ctx.fillRect(610, 60, 190, 130);

      // West volcano land (Xích Mạch Quốc)
      ctx.fillStyle = '#5c261d';
      ctx.fillRect(45, 70, 235, 230);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(110, 140, 24, 130);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(118, 148, 8, 90);

      // South frozen continent (Hàn Phách Quốc)
      ctx.fillStyle = '#b9def2';
      ctx.fillRect(175, 310, 385, 135);
      ctx.fillStyle = '#e6f6ff';
      ctx.fillRect(220, 330, 290, 95);

      // Dashed golden travel routes connecting nations (exact Image 2 touch!)
      ctx.save();
      ctx.strokeStyle = '#ebd08e';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      const drawn = new Set<string>();
      for (const m of MAP_LIST) {
        for (const targetId of m.connections) {
          const key = [m.id, targetId].sort().join('-');
          if (drawn.has(key)) continue;
          drawn.add(key);
          const t = MAPS[targetId];
          ctx.beginPath();
          ctx.moveTo((m.worldMapPos.x / 100) * w, (m.worldMapPos.y / 100) * h);
          ctx.lineTo((t.worldMapPos.x / 100) * w, (t.worldMapPos.y / 100) * h);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Place interactive Nation Pins
    const p = this.engine.player;
    this.worldNodesEl.innerHTML = MAP_LIST.map((m) => {
      const isHere = p.mapId === m.id;
      const tooLow = p.realmIndex < m.recommendedRealmIndex;
      const statusText = isHere
        ? 'Bạn ở đây'
        : tooLow
          ? `Khuyên ${getRealm(m.recommendedRealmIndex).shortName}+`
          : 'Hợp cảnh giới';
      const statusClass = isHere ? 'here' : tooLow ? 'low' : 'ok';
      return `
        <button class="world-node ${isHere ? 'here' : tooLow ? 'warn' : ''}" data-map-id="${m.id}" style="left:${m.worldMapPos.x}%;top:${m.worldMapPos.y}%">
          <div class="wn-title">${m.name}</div>
          <div class="wn-sub">${m.regionTitle}</div>
          <div class="wn-status ${statusClass}">${statusText}</div>
        </button>
      `;
    }).join('');

    this.worldNodesEl.querySelectorAll<HTMLButtonElement>('[data-map-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mapId = btn.dataset.mapId as keyof typeof MAPS;
        this.engine.travelToMap(mapId);
        this.closeAllModals();
      });
    });
  }
}

function formatBonus(item: ShopItem): string {
  if (!item.bonus) return 'Đan dược hồi phục Khí Huyết & Linh Lực';
  const parts: string[] = [];
  const b = item.bonus;
  if (b.atk) parts.push(`+${b.atk} Công`);
  if (b.def) parts.push(`+${b.def} Thủ`);
  if (b.maxHp) parts.push(`+${b.maxHp} HP`);
  if (b.maxMp) parts.push(`+${b.maxMp} MP`);
  if (b.critChance) parts.push(`+${Math.round(b.critChance * 100)}% Bạo`);
  if (b.attackSpeed) parts.push(`+${Math.round(b.attackSpeed * 100)}% Tốc Đánh`);
  if (b.moveSpeed) parts.push(`+${b.moveSpeed} Tốc Chạy`);
  if (b.lifeSteal) parts.push(`+${Math.round(b.lifeSteal * 100)}% Hút Máu`);
  return parts.join(' · ');
}
