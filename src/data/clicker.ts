// src/data/clicker.ts
import { moneyFromDollars, type MoneyStr } from '../core/bigMoney';
import type { CardSkinId } from '../types/game';

export interface ClickerLevelConfig {
  level: number;
  perClick: MoneyStr;
  upgradeCost: MoneyStr | null;
}

export const MAX_CLICK_LEVEL = 25;

export const CLICKER_LEVELS: ClickerLevelConfig[] = Array.from(
  { length: MAX_CLICK_LEVEL },
  (_, idx) => {
    const level = idx + 1;
    const rawPerClick = Math.round(2 * Math.pow(1.58, idx));
    const rawNextCost =
      level < MAX_CLICK_LEVEL ? Math.round(40 * Math.pow(1.88, idx)) : null;

    return {
      level,
      perClick: moneyFromDollars(rawPerClick),
      upgradeCost: rawNextCost !== null ? moneyFromDollars(rawNextCost) : null,
    };
  }
);

export function getClickerConfig(level: number): ClickerLevelConfig {
  const clamped = Math.max(1, Math.min(MAX_CLICK_LEVEL, level));
  return CLICKER_LEVELS[clamped - 1];
}

export interface CardSkinConfig {
  id: CardSkinId;
  nameRu: string;
  nameEn: string;
  unlockNetWorth: MoneyStr;
  gradientClass: string;
  accentClass: string;
  textClass: string;
  badgeText: string;
}

export const CARD_SKINS: CardSkinConfig[] = [
  {
    id: 'classic',
    nameRu: 'Классическая',
    nameEn: 'Classic',
    unlockNetWorth: moneyFromDollars(0n),
    gradientClass: 'from-slate-800 via-slate-900 to-indigo-950',
    accentClass: 'bg-indigo-400/20 border-indigo-400/30',
    textClass: 'text-white',
    badgeText: 'CLASSIC',
  },
  {
    id: 'silver',
    nameRu: 'Серебряная',
    nameEn: 'Silver',
    unlockNetWorth: moneyFromDollars(50_000n),
    gradientClass: 'from-slate-300 via-slate-400 to-slate-600',
    accentClass: 'bg-white/25 border-white/40',
    textClass: 'text-slate-950',
    badgeText: 'SILVER',
  },
  {
    id: 'gold',
    nameRu: 'Золотая',
    nameEn: 'Gold',
    unlockNetWorth: moneyFromDollars(1_000_000n),
    gradientClass: 'from-amber-300 via-yellow-500 to-amber-700',
    accentClass: 'bg-amber-950/20 border-amber-200/40',
    textClass: 'text-amber-950',
    badgeText: 'GOLD EDITION',
  },
  {
    id: 'platinum',
    nameRu: 'Платиновая',
    nameEn: 'Platinum',
    unlockNetWorth: moneyFromDollars(50_000_000n),
    gradientClass: 'from-cyan-900 via-slate-800 to-sky-950',
    accentClass: 'bg-cyan-300/15 border-cyan-300/30',
    textClass: 'text-cyan-50',
    badgeText: 'PLATINUM',
  },
  {
    id: 'black',
    nameRu: 'Чёрная',
    nameEn: 'Black',
    unlockNetWorth: moneyFromDollars(1_000_000_000n),
    gradientClass: 'from-zinc-900 via-neutral-950 to-black',
    accentClass: 'bg-amber-400/15 border-amber-400/35',
    textClass: 'text-amber-100',
    badgeText: 'BLACK PRIVATE',
  },
  {
    id: 'diamond',
    nameRu: 'Бриллиантовая',
    nameEn: 'Diamond',
    unlockNetWorth: moneyFromDollars(1_000_000_000_000n),
    gradientClass: 'from-sky-400 via-indigo-600 to-fuchsia-700',
    accentClass: 'bg-white/20 border-white/40',
    textClass: 'text-white',
    badgeText: 'DIAMOND INFINITE',
  },
];

export function getCardSkin(id: CardSkinId): CardSkinConfig {
  return CARD_SKINS.find((s) => s.id === id) ?? CARD_SKINS[0];
}
