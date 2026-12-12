import { CULTIVATION_PATHS, PATH_LIST } from '../data/paths';
import { getRealm } from '../data/realms';
import {
  createAccount,
  deleteAccount,
  ensureSampleAccounts,
  exportAccountJson,
  getLastAccountId,
  importAccountJson,
  listAccounts,
  verifyLogin,
} from '../engine/storage';
import type { GameEngine } from '../game/engine';
import { CHAR_SRCS, drawLpcActor, drawXianxiaFormation, getImg, getItemIconSrc } from '../game/naAssets';
import type { AccountSaveFile, CultivationPath } from '../types';

type MenuTab = 'saves' | 'login' | 'create';

export class AccountMenu {
  private engine: GameEngine;
  private titleScreen = document.getElementById('title-screen')!;
  private ingameHud = document.getElementById('ingame-hud')!;
  private backdrop = document.getElementById('modal-account')!;
  private tabsEl = document.getElementById('acc-tabs')!;
  private bodyEl = document.getElementById('acc-body')!;
  private closeBtn = document.getElementById('acc-close-btn')!;
  private fileInput = document.getElementById('save-file-input') as HTMLInputElement;

  private activeTab: MenuTab = 'saves';
  private selectedPath: CultivationPath = 'tien';
  private errorMsg = '';
  private previewCanvases = new Map<CultivationPath, HTMLCanvasElement>();
  private onToast: (msg: string, tone?: 'info' | 'gold' | 'danger' | 'realm') => void;
  private onOpenHelp: () => void;

  constructor(
    engine: GameEngine,
    onToast: (msg: string, tone?: 'info' | 'gold' | 'danger' | 'realm') => void,
    onOpenHelp: () => void
  ) {
    this.engine = engine;
    this.onToast = onToast;
    this.onOpenHelp = onOpenHelp;

    // Seed 3 sample accounts on first run
    listAccounts();

    // Title Screen Wooden Buttons (Image 3 style!)
    document.getElementById('title-btn-play')!.addEventListener('click', () => {
      this.open('create');
    });

    document.getElementById('title-btn-continue')!.addEventListener('click', () => {
      const accounts = listAccounts();
      const lastId = getLastAccountId();
      const target =
        accounts.find((a) => a.accountId === lastId) ??
        accounts.find((a) => !a.passwordHash) ??
        accounts[0];
      if (!target) {
        this.open('create');
        return;
      }
      if (target.passwordHash) {
        this.open('saves');
      } else {
        this.enterWithAccount(target);
      }
    });

    document.getElementById('title-btn-accounts')!.addEventListener('click', () => {
      this.open('saves');
    });

    document.getElementById('title-btn-help')!.addEventListener('click', () => {
      this.onOpenHelp();
    });

    this.closeBtn.addEventListener('click', () => {
      this.close();
    });

    this.fileInput.addEventListener('change', () => {
      const file = this.fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = importAccountJson(String(reader.result ?? ''));
        if (!res.ok) {
          this.errorMsg = res.error;
          this.render();
        } else {
          this.errorMsg = '';
          this.onToast(`Đã nhập file save của ${res.account.characterName}!`, 'gold');
          this.enterWithAccount(res.account);
        }
        this.fileInput.value = '';
      };
      reader.readAsText(file);
    });

    this.showTitleScreen();
  }

  public showTitleScreen(): void {
    this.backdrop.classList.add('hidden');
    this.ingameHud.classList.add('hidden');
    this.titleScreen.classList.remove('hidden');
  }

  public isOpen(): boolean {
    return !this.backdrop.classList.contains('hidden');
  }

  public open(preferredTab?: MenuTab): void {
    this.engine.saveNow();
    this.engine.paused = true;
    this.engine.clearInputs();
    this.activeTab = preferredTab ?? (listAccounts().length > 0 ? 'saves' : 'create');
    this.errorMsg = '';
    this.backdrop.classList.remove('hidden');
    this.render();
  }

  public close(): void {
    this.backdrop.classList.add('hidden');
    if (this.engine.loggedIn) {
      this.engine.paused = false;
    }
  }

  public tickPreviews(time: number): void {
    if (!this.isOpen()) return;
    this.previewCanvases.forEach((canvas, path) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);
      const pathDef = CULTIVATION_PATHS[path];
      drawXianxiaFormation(ctx, cw / 2, ch * 0.84, 38, pathDef.primaryColor, time * 1.4, path === this.selectedPath ? 0.85 : 0.4);
      const frame = path === this.selectedPath ? 1 + (Math.floor(time * 8) % 8) : 0;
      drawLpcActor(ctx, CHAR_SRCS[path], 0, frame, cw / 2, ch * 0.88, 1.55);
      const wpnId = path === 'ma' ? 'wpn_blood_blade' : path === 'yeu' ? 'wpn_quykhu' : 'wpn_qingfeng';
      const wpnImg = getImg(getItemIconSrc(wpnId));
      if (wpnImg) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(wpnImg, Math.round(cw * 0.73), Math.round(ch * 0.22 + Math.sin(time * 5) * 3), 20, 36);
      }
    });
  }

  private enterWithAccount(acc: AccountSaveFile): void {
    this.engine.loadAccount(acc);
    this.titleScreen.classList.add('hidden');
    this.ingameHud.classList.remove('hidden');
    this.close();
  }

  private render(): void {
    const accounts = listAccounts();
    this.previewCanvases.clear();

    const tabs: { id: MenuTab; label: string }[] = [
      { id: 'saves', label: `File Save (${accounts.length})` },
      { id: 'login', label: 'Đăng Nhập' },
      { id: 'create', label: 'Tạo Đạo Hữu (Tiên · Ma · Yêu)' },
    ];

    this.tabsEl.innerHTML = '';
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.className = `antique-btn ${this.activeTab === t.id ? 'primary' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        this.activeTab = t.id;
        this.errorMsg = '';
        this.render();
      });
      this.tabsEl.appendChild(btn);
    }

    if (this.activeTab === 'saves') this.renderSavesTab(accounts);
    else if (this.activeTab === 'login') this.renderLoginTab();
    else this.renderCreateTab();
  }

  private renderSavesTab(accounts: AccountSaveFile[]): void {
    const errorHtml = this.errorMsg ? `<div class="acc-error">${this.errorMsg}</div>` : '';

    const cardsHtml = accounts
      .map((acc) => {
        const pathDef = CULTIVATION_PATHS[acc.path];
        const realm = getRealm(acc.realmIndex);
        const isActive = this.engine.loggedIn && this.engine.player.accountId === acc.accountId;
        const dateStr = new Date(acc.updatedAt).toLocaleString('vi-VN');
        const hasPwd = Boolean(acc.passwordHash);
        return `
          <div class="save-card">
            <div>
              <div class="save-title-row">
                <span class="save-char-name">${escapeHtml(acc.characterName)}</span>
                <span class="path-pill" style="color:${pathDef.primaryColor};border-color:${pathDef.primaryColor}">${pathDef.name}</span>
                ${hasPwd ? '<span class="path-pill" style="color:#fde047;border-color:#fde047">Có MK</span>' : ''}
                ${isActive ? '<span class="path-pill" style="color:#56d6b0;border-color:#56d6b0">Đang Chơi</span>' : ''}
              </div>
              <div class="save-meta">
                TK: <strong>${escapeHtml(acc.username)}</strong> ·
                <span style="color:${realm.color}">${realm.name}</span> ·
                Tu Vi: <strong>${acc.tuVi.toLocaleString('vi-VN')}</strong> ·
                Linh Thạch: <strong>${acc.spiritStones.toLocaleString('vi-VN')}</strong>
              </div>
              <div class="save-time">Lưu lúc: ${dateStr} · Yêu thú: ${acc.kills} · Boss: ${acc.bossKills}</div>
            </div>
            <div class="save-actions">
              <button class="antique-btn primary play-save-btn" data-id="${acc.accountId}">
                ${isActive ? 'Tiếp Tục' : hasPwd ? 'Đăng Nhập' : 'Vào Chơi'}
              </button>
              <button class="antique-btn export-save-btn" data-id="${acc.accountId}">Xuất .json</button>
              <button class="antique-btn danger del-save-btn" data-id="${acc.accountId}">Xóa</button>
            </div>
          </div>
        `;
      })
      .join('');

    this.bodyEl.innerHTML = `
      ${errorHtml}
      <div class="save-list">${cardsHtml || '<p style="text-align:center">Chưa có file save nào.</p>'}</div>
      <div class="save-hint">
        Tài khoản mẫu: <strong>tien_demo</strong> &amp; <strong>ma_demo</strong> vào ngay không cần mật khẩu · Acc GM <strong>admin</strong> mật khẩu <code>admin</code> (Quy Khư Tiên Đế).
      </div>
      <div class="save-footer-bar">
        <div class="save-footer-left">
          <button id="btn-import-json" class="antique-btn">Nhập File Save (.json)</button>
          <button id="btn-restore-samples" class="antique-btn">Khôi Phục 3 Acc Mẫu</button>
        </div>
        <button id="btn-new-char-shortcut" class="antique-btn primary">Tạo Nhân Vật Mới</button>
      </div>
    `;

    document.getElementById('btn-import-json')?.addEventListener('click', () => this.fileInput.click());
    document.getElementById('btn-restore-samples')?.addEventListener('click', () => {
      ensureSampleAccounts(true);
      this.onToast('Đã khôi phục 3 tài khoản mẫu!', 'gold');
      this.render();
    });
    document.getElementById('btn-new-char-shortcut')?.addEventListener('click', () => {
      this.activeTab = 'create';
      this.render();
    });

    this.bodyEl.querySelectorAll<HTMLButtonElement>('.play-save-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const acc = accounts.find((a) => a.accountId === btn.dataset.id);
        if (!acc) return;
        if (this.engine.loggedIn && this.engine.player.accountId === acc.accountId) {
          this.close();
          return;
        }
        if (acc.passwordHash) {
          const pwd = window.prompt(`Nhập mật khẩu cho tài khoản "${acc.username}":`) ?? '';
          const check = verifyLogin(acc.username, pwd);
          if (!check.ok) {
            this.errorMsg = check.error;
            this.render();
            return;
          }
          this.enterWithAccount(check.account);
        } else {
          this.enterWithAccount(acc);
        }
      });
    });

    this.bodyEl.querySelectorAll<HTMLButtonElement>('.export-save-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id!;
        const acc = accounts.find((a) => a.accountId === id);
        if (this.engine.loggedIn && this.engine.player.accountId === id) this.engine.saveNow();
        const json = exportAccountJson(id);
        if (!json || !acc) return;
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tutienky-${acc.username}-${acc.path}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.onToast(`Đã xuất file tutienky-${acc.username}-${acc.path}.json!`, 'gold');
      });
    });

    this.bodyEl.querySelectorAll<HTMLButtonElement>('.del-save-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const acc = accounts.find((a) => a.accountId === btn.dataset.id);
        if (!acc) return;
        if (window.confirm(`Xóa vĩnh viễn tài khoản "${acc.username}"?`)) {
          deleteAccount(acc.accountId);
          if (this.engine.player.accountId === acc.accountId) {
            this.engine.logout();
          }
          this.render();
        }
      });
    });
  }

  private renderLoginTab(): void {
    const errorHtml = this.errorMsg ? `<div class="acc-error">${this.errorMsg}</div>` : '';
    this.bodyEl.innerHTML = `
      ${errorHtml}
      <form id="login-form" class="auth-form" autocomplete="off">
        <label>
          <span>Tên Tài Khoản (vd: admin, tien_demo, ma_demo)</span>
          <input id="login-username" name="ttk_user" type="text" autocomplete="off" placeholder="Nhập tên tài khoản..." required />
        </label>
        <label>
          <span>Mật Khẩu (admin: admin · acc khác để trống)</span>
          <input id="login-password" name="ttk_pass" type="password" autocomplete="new-password" placeholder="Để trống nếu không đặt..." />
        </label>
        <div class="create-footer">
          <button type="button" id="btn-login-import" class="antique-btn">Nhập File .json</button>
          <button type="submit" class="antique-btn primary">Đăng Nhập</button>
        </div>
      </form>
    `;

    document.getElementById('btn-login-import')?.addEventListener('click', () => this.fileInput.click());
    document.getElementById('login-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const u = (document.getElementById('login-username') as HTMLInputElement).value;
      const p = (document.getElementById('login-password') as HTMLInputElement).value;
      const res = verifyLogin(u, p);
      if (!res.ok) {
        this.errorMsg = res.error;
        this.render();
        return;
      }
      this.enterWithAccount(res.account);
    });
  }

  private renderCreateTab(): void {
    const errorHtml = this.errorMsg ? `<div class="acc-error">${this.errorMsg}</div>` : '';

    const pathCardsHtml = PATH_LIST.map((pathDef) => {
      const selected = pathDef.id === this.selectedPath;
      return `
        <div class="path-card ${selected ? 'selected' : ''}" data-path="${pathDef.id}">
          <canvas class="path-preview-canvas" data-path="${pathDef.id}" width="96" height="112"></canvas>
          <div class="path-card-name" style="color:${pathDef.primaryColor}">${pathDef.name}</div>
          <div class="path-card-title">${pathDef.title}</div>
          <p class="path-card-desc">${pathDef.description}</p>
          <ul class="path-perks">
            ${pathDef.perks.map((pk) => `<li>${pk}</li>`).join('')}
          </ul>
        </div>
      `;
    }).join('');

    this.bodyEl.innerHTML = `
      ${errorHtml}
      <form id="create-form" class="create-form" autocomplete="off">
        <div class="create-inputs">
          <label>
            <span>Tên Tài Khoản *</span>
            <input id="reg-username" name="ttk_reg_u" type="text" maxlength="20" autocomplete="off" placeholder="vd: dao_huu_01" required />
          </label>
          <label>
            <span>Mật Khẩu (tùy chọn)</span>
            <input id="reg-password" name="ttk_reg_p" type="password" maxlength="24" autocomplete="new-password" placeholder="Để trống nếu vào nhanh" />
          </label>
          <label>
            <span>Đạo Hiệu / Tên Nhân Vật *</span>
            <input id="reg-charname" name="ttk_reg_c" type="text" maxlength="20" autocomplete="off" placeholder="vd: Thanh Vân Tử" required />
          </label>
        </div>

        <div class="path-grid">${pathCardsHtml}</div>

        <div class="create-footer">
          <button type="button" id="btn-create-import" class="antique-btn">Nhập File Save (.json)</button>
          <button type="submit" class="antique-btn primary">Khai Mở Đạo Đồ — Vào Game</button>
        </div>
      </form>
    `;

    this.bodyEl.querySelectorAll<HTMLCanvasElement>('.path-preview-canvas').forEach((cv) => {
      this.previewCanvases.set(cv.dataset.path as CultivationPath, cv);
    });

    this.bodyEl.querySelectorAll<HTMLElement>('.path-card').forEach((card) => {
      card.addEventListener('click', () => {
        this.selectedPath = card.dataset.path as CultivationPath;
        this.bodyEl.querySelectorAll('.path-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
      });
    });

    document.getElementById('btn-create-import')?.addEventListener('click', () => this.fileInput.click());

    document.getElementById('create-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = (document.getElementById('reg-username') as HTMLInputElement).value;
      const password = (document.getElementById('reg-password') as HTMLInputElement).value;
      const charName = (document.getElementById('reg-charname') as HTMLInputElement).value;
      const res = createAccount(username, password, charName, this.selectedPath);
      if (!res.ok) {
        this.errorMsg = res.error;
        this.render();
        return;
      }
      this.enterWithAccount(res.account);
    });
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
