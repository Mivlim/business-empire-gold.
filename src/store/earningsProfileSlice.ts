// src/store/earningsProfileSlice.ts
import type { StateCreator } from 'zustand';
import { Money, type MoneyStr } from '../core/bigMoney';
import { calculateNetWorthBreakdown } from '../core/engine';
import { saveToLocalStorage } from '../core/persistence';
import { CARD_SKINS, getClickerConfig, MAX_CLICK_LEVEL } from '../data/clicker';
import type { CardSkinId } from '../types/game';
import type { GameStore } from './gameStore';

const MAX_CLICKS_PER_SECOND = 14;
const AUTOCLICKER_SAMPLE_SIZE = 10;
const AUTOCLICKER_MIN_STDDEV_MS = 4.5;
const AUTOCLICKER_LOCK_MS = 5_000;

export interface TapResult {
  accepted: boolean;
  earned: MoneyStr;
  blockedReason?: 'rate_limit' | 'autoclicker';
}

export interface EarningsProfileActions {
  registerClick: (nowMs?: number) => TapResult;
  upgradeClicker: () => boolean;
  selectCardSkin: (skinId: CardSkinId) => boolean;
  syncUnlockedCardSkins: () => void;
  activateClickBooster: (multiplier?: number, durationSec?: number) => void;
  setPrimaryCar: (carId: string | null) => void;
  setPrimaryAircraft: (aircraftId: string | null) => void;
}

function isRoboticCadence(timestamps: number[]): boolean {
  if (timestamps.length < AUTOCLICKER_SAMPLE_SIZE) return false;
  const recent = timestamps.slice(-AUTOCLICKER_SAMPLE_SIZE);
  const diffs: number[] = [];
  for (let i = 1; i < recent.length; i++) {
    diffs.push(recent[i] - recent[i - 1]);
  }
  const mean = diffs.reduce((acc, d) => acc + d, 0) / diffs.length;
  if (mean > 160) return false;

  const variance =
    diffs.reduce((acc, d) => acc + Math.pow(d - mean, 2), 0) / diffs.length;
  const stdDev = Math.sqrt(variance);
  return stdDev < AUTOCLICKER_MIN_STDDEV_MS;
}

export const createEarningsProfileSlice: StateCreator<
  GameStore,
  [],
  [],
  EarningsProfileActions
> = (set, get) => ({
  registerClick: (nowMs = Date.now()) => {
    const state = get();
    const { earnings } = state;

    if (nowMs < earnings.clickBlockedUntil) {
      return { accepted: false, earned: Money.zero, blockedReason: 'autoclicker' };
    }

    const lastSecondClicks = earnings.recentClickTimestamps.filter((ts) => nowMs - ts < 1000);
    if (lastSecondClicks.length >= MAX_CLICKS_PER_SECOND) {
      return { accepted: false, earned: Money.zero, blockedReason: 'rate_limit' };
    }

    const updatedTimestamps = [...earnings.recentClickTimestamps, nowMs].slice(-12);

    if (isRoboticCadence(updatedTimestamps)) {
      set((s) => ({
        earnings: {
          ...s.earnings,
          recentClickTimestamps: [],
          clickBlockedUntil: nowMs + AUTOCLICKER_LOCK_MS,
        },
      }));
      return { accepted: false, earned: Money.zero, blockedReason: 'autoclicker' };
    }

    const cfg = getClickerConfig(earnings.clickLevel);
    const boostMult =
      earnings.activeBooster && nowMs < earnings.activeBooster.expiresAt
        ? earnings.activeBooster.multiplier
        : 1;
    const earned = boostMult > 1 ? Money.mulRatio(cfg.perClick, boostMult) : cfg.perClick;

    set((s) => ({
      cash: Money.add(s.cash, earned),
      earnings: {
        ...s.earnings,
        recentClickTimestamps: updatedTimestamps,
      },
      profile: {
        ...s.profile,
        stats: {
          ...s.profile.stats,
          totalClicks: s.profile.stats.totalClicks + 1,
          earnedFromClicks: Money.add(s.profile.stats.earnedFromClicks, earned),
        },
      },
    }));

    return { accepted: true, earned };
  },

  upgradeClicker: () => {
    const state = get();
    const currentLevel = state.earnings.clickLevel;
    if (currentLevel >= MAX_CLICK_LEVEL) return false;

    const cfg = getClickerConfig(currentLevel);
    if (!cfg.upgradeCost || Money.lt(state.cash, cfg.upgradeCost)) return false;

    const upgradeCost = cfg.upgradeCost;
    set((s) => ({
      cash: Money.sub(s.cash, upgradeCost),
      earnings: {
        ...s.earnings,
        clickLevel: s.earnings.clickLevel + 1,
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  syncUnlockedCardSkins: () => {
    const state = get();
    const nw = calculateNetWorthBreakdown(state).total;
    const unlockedSet = new Set<CardSkinId>(state.earnings.unlockedCardSkins);
    let changed = false;

    for (const skin of CARD_SKINS) {
      if (!unlockedSet.has(skin.id) && Money.gte(nw, skin.unlockNetWorth)) {
        unlockedSet.add(skin.id);
        changed = true;
      }
    }

    if (changed) {
      set((s) => ({
        earnings: {
          ...s.earnings,
          unlockedCardSkins: Array.from(unlockedSet),
        },
      }));
      saveToLocalStorage(get());
    }
  },

  selectCardSkin: (skinId) => {
    const state = get();
    if (!state.earnings.unlockedCardSkins.includes(skinId)) return false;
    set((s) => ({
      earnings: { ...s.earnings, selectedCardSkin: skinId },
    }));
    saveToLocalStorage(get());
    return true;
  },

  activateClickBooster: (multiplier = 2, durationSec = 180) => {
    const expiresAt = Date.now() + durationSec * 1000;
    set((s) => ({
      earnings: {
        ...s.earnings,
        activeBooster: { multiplier, expiresAt },
      },
    }));
    saveToLocalStorage(get());
  },

  setPrimaryCar: (carId) => {
    set((s) => ({
      profile: { ...s.profile, primaryCarId: carId },
    }));
    saveToLocalStorage(get());
  },

  setPrimaryAircraft: (aircraftId) => {
    set((s) => ({
      profile: { ...s.profile, primaryAircraftId: aircraftId },
    }));
    saveToLocalStorage(get());
  },
});
