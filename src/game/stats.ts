import { ITEM_MAP } from '../data/items';
import { CULTIVATION_PATHS } from '../data/paths';
import { getRealm } from '../data/realms';
import type { EquipmentSlot, PlayerState, PlayerStats, StatKey } from '../types';

export function getStatUpgradeCost(stat: StatKey, currentLevel: number): number {
  const base: Record<StatKey, number> = {
    hp: 35,
    mp: 35,
    atk: 55,
    def: 45,
    crit: 90,
  };
  return Math.round(base[stat] * Math.pow(1.22, currentLevel));
}

export function computePlayerStats(player: PlayerState): PlayerStats {
  const realm = getRealm(player.realmIndex);
  const path = CULTIVATION_PATHS[player.path];
  const al = player.allocated;

  let maxHp = 140 + realm.bonusHp + al.hp * 26;
  let maxMp = 90 + realm.bonusMp + al.mp * 16;
  let atk = 20 + realm.bonusAtk + al.atk * 5;
  let def = 3 + realm.bonusDef + al.def * 3;
  let critChance = 0.08 + path.bonuses.critBonus + al.crit * 0.02;
  let moveSpeed = 240 + path.bonuses.moveSpeedBonus + player.realmIndex * 7;
  let attackSpeed = 1 + path.bonuses.attackSpeedBonus + player.realmIndex * 0.03;
  let lifeSteal = path.bonuses.lifeStealBonus;

  const slots: EquipmentSlot[] = ['sword', 'robe', 'relic'];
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

  // Apply cultivation path multipliers
  maxHp *= path.bonuses.hpMult;
  maxMp *= path.bonuses.mpMult;
  atk *= path.bonuses.atkMult;
  def *= path.bonuses.defMult;

  // Active Skill 5: Ascension / Transformation Buff
  if (player.ascendTimer > 0) {
    atk *= 1.75;
    attackSpeed += 0.35;
    critChance += 0.25;
    lifeSteal += 0.1;
    moveSpeed += 45;
  }

  return {
    maxHp: Math.round(maxHp),
    maxMp: Math.round(maxMp),
    atk: Math.round(atk),
    def: Math.round(def),
    critChance: Math.min(0.88, critChance),
    critMult: 1.85,
    moveSpeed: Math.min(460, Math.round(moveSpeed)),
    attackSpeed: Math.min(2.8, attackSpeed),
    lifeSteal: Math.min(0.45, lifeSteal),
    mpRegenMult: path.bonuses.mpRegenMult,
  };
}
