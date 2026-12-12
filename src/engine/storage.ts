import type { AccountSaveFile, CultivationPath, PlayerState } from '../types';

const ACCOUNTS_KEY = 'ngu_kiem_tu_tien_accounts_v3';
const LAST_ACCOUNT_KEY = 'ngu_kiem_tu_tien_last_account_v3';
const SEEDED_KEY = 'ngu_kiem_tu_tien_seeded_v3';

function simpleHash(input: string): string {
  if (!input) return '';
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function readAll(): AccountSaveFile[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AccountSaveFile[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((a) => a && a.version === 3 && a.accountId);
  } catch {
    return [];
  }
}

function writeAll(list: AccountSaveFile[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

export function createSampleAccounts(): AccountSaveFile[] {
  const now = Date.now();
  return [
    {
      version: 3,
      accountId: 'sample_tien_demo',
      username: 'tien_demo',
      passwordHash: '',
      characterName: 'Thanh Vân Kiếm Tử',
      path: 'tien',
      updatedAt: now - 1000,
      mapId: 'qingyun',
      realmIndex: 2, // Trúc Cơ Cảnh (đủ mở cả 5 skill!)
      tuVi: 420,
      tiemNang: 240,
      spiritStones: 380,
      elixirs: 6,
      allocated: { hp: 2, mp: 2, atk: 3, def: 1, crit: 2 },
      equipment: { sword: 'swd_qingfeng', robe: 'rob_azure_lotus', relic: 'rel_jade_gourd' },
      ownedItems: ['swd_qingfeng', 'rob_azure_lotus', 'rel_jade_gourd'],
      kills: 24,
      bossKills: 1,
      killsSinceBoss: 4,
    },
    {
      version: 3,
      accountId: 'sample_ma_demo',
      username: 'ma_demo',
      passwordHash: '',
      characterName: 'Huyết Sát Ma Tôn',
      path: 'ma',
      updatedAt: now - 2000,
      mapId: 'youming',
      realmIndex: 5, // Kim Đan Cảnh
      tuVi: 1850,
      tiemNang: 680,
      spiritStones: 1150,
      elixirs: 10,
      allocated: { hp: 4, mp: 3, atk: 6, def: 3, crit: 5 },
      equipment: {
        sword: 'swd_blood_dragon',
        robe: 'rob_black_tortoise',
        relic: 'rel_bagua_mirror',
      },
      ownedItems: ['swd_blood_dragon', 'rob_black_tortoise', 'rel_bagua_mirror'],
      kills: 76,
      bossKills: 4,
      killsSinceBoss: 6,
    },
    {
      version: 3,
      accountId: 'sample_admin_gm',
      username: 'admin',
      passwordHash: simpleHash('admin'),
      characterName: 'Quy Khư Tiên Đế (GM)',
      path: 'yeu',
      updatedAt: now,
      mapId: 'tianjie',
      realmIndex: 15, // Quy Khư Cảnh (Tiên Đế)
      tuVi: 999999,
      tiemNang: 50000,
      spiritStones: 99999,
      elixirs: 99,
      allocated: { hp: 15, mp: 12, atk: 20, def: 15, crit: 12 },
      equipment: {
        sword: 'swd_immortal_emperor',
        robe: 'rob_nine_heavens',
        relic: 'rel_chaos_pearl',
      },
      ownedItems: ['swd_immortal_emperor', 'rob_nine_heavens', 'rel_chaos_pearl'],
      kills: 500,
      bossKills: 36,
      killsSinceBoss: 12,
    },
  ];
}

export function ensureSampleAccounts(force = false): void {
  const existing = readAll();
  const alreadySeeded = localStorage.getItem(SEEDED_KEY) === '1';
  if (!force && (alreadySeeded || existing.length > 0)) return;

  const samples = createSampleAccounts();
  const merged = [...existing];
  for (const s of samples) {
    if (!merged.some((a) => a.username.toLowerCase() === s.username.toLowerCase())) {
      merged.push(s);
    }
  }
  writeAll(merged);
  try {
    localStorage.setItem(SEEDED_KEY, '1');
  } catch {
    // Ignore
  }
}

export function listAccounts(): AccountSaveFile[] {
  ensureSampleAccounts(false);
  return readAll().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getAccountById(accountId: string): AccountSaveFile | undefined {
  return readAll().find((a) => a.accountId === accountId);
}

export function getLastAccountId(): string | null {
  try {
    return localStorage.getItem(LAST_ACCOUNT_KEY);
  } catch {
    return null;
  }
}

export function setLastAccountId(accountId: string | null): void {
  try {
    if (accountId) localStorage.setItem(LAST_ACCOUNT_KEY, accountId);
    else localStorage.removeItem(LAST_ACCOUNT_KEY);
  } catch {
    // Ignore
  }
}

export function createAccount(
  username: string,
  password: string,
  characterName: string,
  path: CultivationPath
): { ok: true; account: AccountSaveFile } | { ok: false; error: string } {
  const cleanUser = username.trim();
  const cleanChar = characterName.trim() || cleanUser;
  if (cleanUser.length < 2) {
    return { ok: false, error: 'Tên tài khoản cần ít nhất 2 ký tự.' };
  }

  const all = readAll();
  if (all.some((a) => a.username.toLowerCase() === cleanUser.toLowerCase())) {
    return { ok: false, error: 'Tên tài khoản này đã tồn tại! Hãy đăng nhập hoặc chọn tên khác.' };
  }

  const acc: AccountSaveFile = {
    version: 3,
    accountId: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    username: cleanUser,
    passwordHash: simpleHash(password.trim()),
    characterName: cleanChar,
    path,
    updatedAt: Date.now(),
    mapId: 'qingyun',
    realmIndex: 0,
    tuVi: 0,
    tiemNang: 60,
    spiritStones: 60,
    elixirs: 3,
    allocated: { hp: 0, mp: 0, atk: 0, def: 0, crit: 0 },
    equipment: { sword: null, robe: null, relic: null },
    ownedItems: [],
    kills: 0,
    bossKills: 0,
    killsSinceBoss: 0,
  };

  all.push(acc);
  writeAll(all);
  setLastAccountId(acc.accountId);
  return { ok: true, account: acc };
}

export function verifyLogin(
  username: string,
  password: string
): { ok: true; account: AccountSaveFile } | { ok: false; error: string } {
  const cleanUser = username.trim();
  const all = readAll();
  const acc = all.find((a) => a.username.toLowerCase() === cleanUser.toLowerCase());
  if (!acc) {
    return { ok: false, error: 'Không tìm thấy tài khoản này. Bạn có thể bấm Tạo Tài Khoản Mới!' };
  }
  if (acc.passwordHash && acc.passwordHash !== simpleHash(password.trim())) {
    return { ok: false, error: 'Mật khẩu không chính xác!' };
  }
  setLastAccountId(acc.accountId);
  return { ok: true, account: acc };
}

export function saveAccountFromPlayer(player: PlayerState): void {
  if (!player.accountId) return;
  const all = readAll();
  const idx = all.findIndex((a) => a.accountId === player.accountId);
  if (idx === -1) return;

  all[idx] = {
    ...all[idx],
    characterName: player.characterName,
    path: player.path,
    updatedAt: Date.now(),
    mapId: player.mapId,
    realmIndex: player.realmIndex,
    tuVi: player.tuVi,
    tiemNang: player.tiemNang,
    spiritStones: player.spiritStones,
    elixirs: player.elixirs,
    allocated: { ...player.allocated },
    equipment: { ...player.equipment },
    ownedItems: [...player.ownedItems],
    kills: player.kills,
    bossKills: player.bossKills,
    killsSinceBoss: player.killsSinceBoss,
  };
  writeAll(all);
}

export function deleteAccount(accountId: string): void {
  const all = readAll().filter((a) => a.accountId !== accountId);
  writeAll(all);
  if (getLastAccountId() === accountId) {
    setLastAccountId(all[0]?.accountId ?? null);
  }
}

export function exportAccountJson(accountId: string): string | null {
  const acc = getAccountById(accountId);
  if (!acc) return null;
  return JSON.stringify(acc, null, 2);
}

export function importAccountJson(
  jsonText: string
): { ok: true; account: AccountSaveFile } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<AccountSaveFile>;
    if (!parsed || parsed.version !== 3 || !parsed.username || !parsed.path) {
      return { ok: false, error: 'File save không đúng định dạng Ngự Kiếm Tu Tiên v3.' };
    }
    const validPaths: CultivationPath[] = ['tien', 'ma', 'yeu'];
    if (!validPaths.includes(parsed.path)) {
      return { ok: false, error: 'Thể hệ tu luyện trong file save không hợp lệ.' };
    }

    const all = readAll();
    const accountId = parsed.accountId || `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const normalized: AccountSaveFile = {
      version: 3,
      accountId,
      username: parsed.username,
      passwordHash: parsed.passwordHash ?? '',
      characterName: parsed.characterName || parsed.username,
      path: parsed.path,
      updatedAt: Date.now(),
      mapId: parsed.mapId ?? 'qingyun',
      realmIndex: Math.max(0, Math.min(15, parsed.realmIndex ?? 0)),
      tuVi: parsed.tuVi ?? 0,
      tiemNang: parsed.tiemNang ?? 0,
      spiritStones: parsed.spiritStones ?? 0,
      elixirs: parsed.elixirs ?? 3,
      allocated: parsed.allocated ?? { hp: 0, mp: 0, atk: 0, def: 0, crit: 0 },
      equipment: parsed.equipment ?? { sword: null, robe: null, relic: null },
      ownedItems: Array.isArray(parsed.ownedItems) ? parsed.ownedItems : [],
      kills: parsed.kills ?? 0,
      bossKills: parsed.bossKills ?? 0,
      killsSinceBoss: parsed.killsSinceBoss ?? 0,
    };

    const existingIdx = all.findIndex(
      (a) =>
        a.accountId === normalized.accountId ||
        a.username.toLowerCase() === normalized.username.toLowerCase()
    );
    if (existingIdx !== -1) {
      all[existingIdx] = normalized;
    } else {
      all.push(normalized);
    }
    writeAll(all);
    setLastAccountId(normalized.accountId);
    return { ok: true, account: normalized };
  } catch {
    return { ok: false, error: 'Không thể đọc file JSON. Hãy kiểm tra lại file save.' };
  }
}
