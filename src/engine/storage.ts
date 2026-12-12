import type { PlayerState, SaveData } from '../types';

const STORAGE_KEY = 'ngu_kiem_tu_tien_2d_save_v2';

export function saveProgress(player: PlayerState): void {
  const data: SaveData = {
    version: 2,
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
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export function loadProgress(): SaveData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed || parsed.version !== 2) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
