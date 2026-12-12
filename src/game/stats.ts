import { ITEM_MAP } from '../data/items';
import type { EquipmentSlot, PlayerState, PlayerStats } from '../types';

export function expRequiredForLevel(level: number): number {
  return Math.floor(85 * Math.pow(level, 1.38));
}

export function computePlayerStats(player: PlayerState): PlayerStats {
  const { str, vit, agi, int: intl } = player.allocated;

  let maxHp = 115 + (player.level - 1) * 22 + vit * 18;
  let maxMp = 75 + (player.level - 1) * 10 + intl * 12;
  let atk = 18 + (player.level - 1) * 4 + str * 4;
  let def = 3 + Math.floor((player.level - 1) * 1.2) + vit * 2;
  let critChance = 0.08 + agi * 0.012;
  let moveSpeed = 210 + agi * 4;
  let attackSpeed = 1 + agi * 0.025;
  let lifeSteal = 0;
  const magicPower = 1 + intl * 0.06;

  const slots: EquipmentSlot[] = ['weapon', 'armor', 'accessory'];
  for (const slot of slots) {
    const id = player.equipment[slot];
    if (!id) continue;
    const item = ITEM_MAP.get(id);
    if (!item?.bonus) continue;
    const b = item.bonus;
    if (b.maxHp) maxHp += b.maxHp;
    if (b.maxMp) maxMp += b.maxMp;
    if (b.atk) atk += b.atk;
    if (b.def) def += b.def;
    if (b.critChance) critChance += b.critChance;
    if (b.moveSpeed) moveSpeed += b.moveSpeed;
    if (b.attackSpeed) attackSpeed += b.attackSpeed;
    if (b.lifeSteal) lifeSteal += b.lifeSteal;
  }

  return {
    maxHp: Math.round(maxHp),
    maxMp: Math.round(maxMp),
    atk: Math.round(atk),
    def: Math.round(def),
    critChance: Math.min(0.75, critChance),
    critMult: 1.75,
    moveSpeed: Math.min(400, moveSpeed),
    attackSpeed: Math.min(2.6, attackSpeed),
    lifeSteal: Math.min(0.35, lifeSteal),
    magicPower,
  };
}
