import type { PlayerState, SaveData } from '../types';

const STORAGE_KEY = 'rpg_farm_2d_save_v1';

export function saveProgress(player: PlayerState): void {
  const data: SaveData = {
    version: 1,
    level: player.level,
    exp: player.exp,
    gold: player.gold,
    statPoints: player.statPoints,
    allocated: { ...player.allocated },
    equipment: { ...player.equipment },
    ownedItems: [...player.ownedItems],
    hpPotions: player.hpPotions,
    mpPotions: player.mpPotions,
    kills: player.kills,
    bossKills: player.bossKills,
    killsSinceBoss: player.killsSinceBoss,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadProgress(): SaveData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed || parsed.version !== 1) return null;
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
