import { CULTIVATION_PATHS, PATH_LIST } from '../data/paths';
import { getRealm } from '../data/realms';
import {
  createAccount,
  deleteAccount,
  ensureSampleAccounts,
  exportAccountJson,
  importAccountJson,
  listAccounts,
  verifyLogin,
} from '../engine/storage';
import type { GameEngine } from '../game/engine';
import { drawPathPortrait } from '../game/spriteLoader';
import type { AccountSaveFile, CultivationPath } from '../types';

type MenuTab = 'saves' | 'login' | 'create';

export class AccountMenu {
  private engine: GameEngine;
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

  constructor(
    engine: GameEngine,
    onToast: (msg: string, tone?: 'info' | 'gold' | 'danger' | 'realm') => void
  ) {
    this.engine = engine;
    this.onToast = onToast;

    // Default to 'create' if no accounts exist yet
    if (listAccounts().length === 0) {
      this.activeTab = 'create';
    }

    this.closeBtn.addEventListener('click', () => {
      if (this.engine.loggedIn) this.close();
    });

    this.fileInput.addEventListener('change', () => {
      const file = this.fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result ?? '');
        const res = importAccountJson(text);
        if (!res.ok) {
          this.errorMsg = res.error;
          this.render();
        } else {
          this.errorMsg = '';
          this.onToast(`📂 Đã nhập file save của ${res.account.characterName}!`, 'gold');
          this.enterWithAccount(res.account);
        }
        this.fileInput.value = '';
      };
      reader.readAsText(file);
    });

    this.open();
  }

  public isOpen(): boolean {
    return !this.backdrop.classList.contains('hidden');
  }

  public open(preferredTab?: MenuTab): void {
    this.engine.saveNow();
    this.engine.paused = true;
    this.engine.clearInputs();
    if (preferredTab) {
      this.activeTab = preferredTab;
    } else if (listAccounts().length === 0) {
      this.activeTab = 'create';
    } else {
      this.activeTab = 'saves';
    }
    this.errorMsg = '';
    this.backdrop.classList.remove('hidden');
    this.closeBtn.classList.toggle('hidden', !this.engine.loggedIn);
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
      const anim = path === this.selectedPath ? 'attack1' : 'idle';
      drawPathPortrait(canvas, path, time, anim, path === this.selectedPath ? 1.05 : 0.92);
    });
  }

  private enterWithAccount(acc: AccountSaveFile): void {
    this.engine.loadAccount(acc);
    this.close();
  }

  private render(): void {
    const accounts = listAccounts();
    this.previewCanvases.clear();

    const tabs: { id: MenuTab; label: string }[] = [
      { id: 'saves', label: `💾 File Save (${accounts.length})` },
      { id: 'login', label: '🔑 Đăng Nhập' },
      { id: 'create', label: '✨ Tạo Nhân Vật (Tiên · Ma · Yêu)' },
    ];

    this.tabsEl.innerHTML = '';
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.className = `tab-btn ${this.activeTab === t.id ? 'active' : ''}`;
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

    if (accounts.length === 0) {
      this.bodyEl.innerHTML = `
        ${errorHtml}
        <div class="empty-saves">
          <p>Chưa có tài khoản / file save nào trên máy này.</p>
          <div class="empty-actions">
            <button id="btn-go-create" class="action-btn accent">✨ Tạo Nhân Vật Tiên · Ma · Yêu</button>
            <button id="btn-import-empty" class="action-btn">📂 Nhập File Save (.json)</button>
          </div>
        </div>
      `;
      document.getElementById('btn-go-create')?.addEventListener('click', () => {
        this.activeTab = 'create';
        this.render();
      });
      document.getElementById('btn-import-empty')?.addEventListener('click', () => {
        this.fileInput.click();
      });
      return;
    }

    const cardsHtml = accounts
      .map((acc) => {
        const pathDef = CULTIVATION_PATHS[acc.path];
        const realm = getRealm(acc.realmIndex);
        const isActive = this.engine.loggedIn && this.engine.player.accountId === acc.accountId;
        const dateStr = new Date(acc.updatedAt).toLocaleString('vi-VN');
        const hasPwd = Boolean(acc.passwordHash);
        return `
          <div class="save-card ${isActive ? 'active-save' : ''}" style="border-color:${pathDef.primaryColor}66">
            <div class="save-left">
              <div class="save-title-row">
                <span class="save-char-name">${escapeHtml(acc.characterName)}</span>
                <span class="path-pill" style="color:${pathDef.primaryColor};border-color:${pathDef.primaryColor}88">${pathDef.name}</span>
                ${hasPwd ? '<span class="lock-tag" title="Tài khoản có mật khẩu">🔒</span>' : ''}
                ${isActive ? '<span class="playing-tag">Đang chơi</span>' : ''}
              </div>
              <div class="save-meta">
                TK: <strong>${escapeHtml(acc.username)}</strong> ·
                <span style="color:${realm.color}">${realm.name}</span> ·
                Tu Vi: <strong>${acc.tuVi.toLocaleString('vi-VN')}</strong> ·
                Linh Thạch: <strong>${acc.spiritStones.toLocaleString('vi-VN')}</strong>
              </div>
              <div class="save-time">Lưu gần nhất: ${dateStr} · Yêu thú: ${acc.kills} · Boss: ${acc.bossKills}</div>
            </div>
            <div class="save-actions">
              <button class="buy-btn play-save-btn" data-id="${acc.accountId}">
                ${isActive ? 'Tiếp Tục' : hasPwd ? 'Đăng Nhập' : 'Vào Chơi'}
              </button>
              <button class="action-btn export-save-btn" data-id="${acc.accountId}" title="Tải file save .json về máy">⬇ Xuất</button>
              <button class="danger-btn del-save-btn" data-id="${acc.accountId}" title="Xóa tài khoản này">✕</button>
            </div>
          </div>
        `;
      })
      .join('');

    this.bodyEl.innerHTML = `
      ${errorHtml}
      <div class="save-list">${cardsHtml}</div>
      <div class="save-hint">
        💡 Mẹo: Acc mẫu <strong>tien_demo</strong> &amp; <strong>ma_demo</strong> vào ngay không cần mật khẩu · Acc GM <strong>admin</strong> mật khẩu là <code>admin</code> (Full Quy Khư Cảnh + 6 phi kiếm).
      </div>
      <div class="save-footer-bar">
        <div class="save-footer-left">
          <button id="btn-import-json" class="action-btn">📂 Nhập File Save (.json)</button>
          <button id="btn-restore-samples" class="action-btn">🎁 Khôi Phục Acc Mẫu</button>
        </div>
        <button id="btn-new-char-shortcut" class="action-btn accent">➕ Tạo Nhân Vật Mới</button>
      </div>
    `;

    document.getElementById('btn-import-json')?.addEventListener('click', () => this.fileInput.click());
    document.getElementById('btn-restore-samples')?.addEventListener('click', () => {
      ensureSampleAccounts(true);
      this.onToast('🎁 Đã khôi phục 3 tài khoản mẫu (tien_demo, ma_demo, admin)!', 'gold');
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
        if (this.engine.loggedIn && this.engine.player.accountId === id) {
          this.engine.saveNow();
        }
        const json = exportAccountJson(id);
        if (!json || !acc) return;
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `save-${acc.username}-${acc.path}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.onToast(`💾 Đã xuất file save-${acc.username}-${acc.path}.json!`, 'gold');
      });
    });

    this.bodyEl.querySelectorAll<HTMLButtonElement>('.del-save-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const acc = accounts.find((a) => a.accountId === btn.dataset.id);
        if (!acc) return;
        if (window.confirm(`Xóa vĩnh viễn tài khoản "${acc.username}" (${acc.characterName})?`)) {
          deleteAccount(acc.accountId);
          if (this.engine.player.accountId === acc.accountId) {
            this.engine.loggedIn = false;
            this.closeBtn.classList.add('hidden');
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
          <input id="login-username" name="game_login_user" type="text" autocomplete="off" placeholder="Nhập tên tài khoản..." required />
        </label>
        <label>
          <span>Mật Khẩu (acc mẫu admin: <code>admin</code> · acc khác để trống)</span>
          <input id="login-password" name="game_login_pass" type="password" autocomplete="new-password" placeholder="Để trống nếu không đặt..." />
        </label>
        <div class="auth-form-actions">
          <button type="submit" class="action-btn accent">🔑 Đăng Nhập Vào Tu Luyện</button>
          <button type="button" id="btn-login-import" class="action-btn">📂 Nhập File Save (.json)</button>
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
        <div class="path-card ${selected ? 'selected' : ''}" data-path="${pathDef.id}" style="--path-color:${pathDef.primaryColor}">
          <canvas class="path-preview-canvas" data-path="${pathDef.id}" width="150" height="124"></canvas>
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
            <input id="reg-username" name="game_reg_user" type="text" maxlength="20" autocomplete="off" placeholder="vd: duc03" required />
          </label>
          <label>
            <span>Mật Khẩu (tùy chọn)</span>
            <input id="reg-password" name="game_reg_pass" type="password" maxlength="24" autocomplete="new-password" placeholder="Để trống nếu muốn vào nhanh" />
          </label>
          <label>
            <span>Đạo Hiệu / Tên Nhân Vật *</span>
            <input id="reg-charname" name="game_reg_char" type="text" maxlength="20" autocomplete="off" placeholder="vd: Thanh Vân Tử" required />
          </label>
        </div>

        <div class="path-section-label">Chọn Thể Hệ Tu Luyện (Model &amp; Bộ Kỹ Năng Riêng):</div>
        <div class="path-grid">${pathCardsHtml}</div>

        <div class="create-footer">
          <button type="button" id="btn-create-import" class="action-btn">📂 Có sẵn File Save? Nhập .json</button>
          <button type="submit" class="action-btn accent">⚔️ Khai Mở Đạo Đồ — Vào Game!</button>
        </div>
      </form>
    `;

    this.bodyEl.querySelectorAll<HTMLCanvasElement>('.path-preview-canvas').forEach((cv) => {
      const path = cv.dataset.path as CultivationPath;
      this.previewCanvases.set(path, cv);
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
