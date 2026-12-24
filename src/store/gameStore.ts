// src/store/gameStore.ts
import { create } from 'zustand';
import { Money, moneyFromDollars, type MoneyStr } from '../core/bigMoney';
import { processOfflineProgress, simulateStep } from '../core/engine';
import {
  clearLocalStorageSave,
  CURRENT_SAVE_VERSION,
  deserializeSave,
  loadFromLocalStorage,
  saveToLocalStorage,
  serializeSave,
} from '../core/persistence';
import { createInitialCrypto } from '../data/crypto';
import { createInitialStocks } from '../data/stocks';
import type { ActiveTab, GameState, Language, ThemeMode } from '../types/game';
import {
  createBusinessAdvancedSlice,
  type BusinessAdvancedActions,
} from './businessAdvancedSlice';
import {
  createBusinessBasicSlice,
  type BusinessBasicActions,
} from './businessBasicSlice';
import {
  createEarningsProfileSlice,
  type EarningsProfileActions,
} from './earningsProfileSlice';
import { createInvestingSlice, type InvestingActions } from './investingSlice';
import { createItemsSlice, type ItemsActions } from './itemsSlice';

export function createInitialGameState(nowMs = Date.now()): GameState {
  return {
    meta: {
      saveVersion: CURRENT_SAVE_VERSION,
      createdAt: nowMs,
      lastSavedAt: nowMs,
      lastTickAt: nowMs,
      trustedElapsedSec: 0,
      clockTamperDetected: false,
    },
    settings: {
      theme: 'dark',
      language: 'ru',
      soundEnabled: true,
      hapticsEnabled: true,
      ownerName: 'RichMan',
      features: {
        expandedEdition: false,
      },
    },
    activeTab: 'earnings',
    cash: Money.zero,
    maxBusinessSlots: 10,
    earnings: {
      clickLevel: 1,
      selectedCardSkin: 'classic',
      unlockedCardSkins: ['classic'],
      activeBooster: null,
      recentClickTimestamps: [],
      clickBlockedUntil: 0,
    },
    businesses: [],
    investing: {
      stocks: createInitialStocks(),
      realEstate: {},
      crypto: createInitialCrypto(),
      lastMarketTickAt: nowMs,
    },
    items: {
      garageCapacity: 2,
      hangarCapacity: 1,
      cars: [],
      aircrafts: [],
      yachts: [],
      islands: [],
      collections: {
        coins: [],
        paintings: [],
        jewels: [],
        stamps: [],
        unique: [],
        nft: [],
      },
    },
    profile: {
      primaryCarId: null,
      primaryAircraftId: null,
      unlockedInsignias: {
        richman: null,
        investor: null,
        business_empire: null,
        monopoly: null,
        the_owner: null,
      },
      stats: {
        totalClicks: 0,
        playTimeSec: 0,
        earnedFromClicks: Money.zero,
        earnedFromBusiness: Money.zero,
        earnedFromDividends: Money.zero,
        earnedFromTrading: Money.zero,
        earnedFromRent: Money.zero,
      },
    },
    expanded: {
      taxesOwed: Money.zero,
      taxCycleStartedAt: nowMs,
      residence: {
        owned: false,
        silver: { unlocked: false, capacityKg: 1000, storedKg: 0, currentPricePerKg: moneyFromDollars(950n) },
        gold: { unlocked: false, capacityKg: 500, storedKg: 0, currentPricePerKg: moneyFromDollars(85_000n) },
        diamonds: { unlocked: false, capacityKg: 50, storedKg: 0, currentPricePerKg: moneyFromDollars(4_500_000n) },
      },
      accountLevel: 1,
      extraBusinessSlots: 0,
    },
    pendingOfflineReport: null,
  };
}

export interface GameStore
  extends GameState,
    EarningsProfileActions,
    InvestingActions,
    BusinessBasicActions,
    BusinessAdvancedActions,
    ItemsActions {
  setActiveTab: (tab: ActiveTab) => void;
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (lang: Language) => void;
  setOwnerName: (name: string) => void;
  toggleSound: () => void;
  toggleHaptics: () => void;
  toggleExpandedEdition: () => void;

  tick: (nowMs?: number) => void;
  syncOnResume: (nowMs?: number) => void;
  dismissOfflineReport: () => void;
  saveNow: () => void;
  exportSaveJson: () => string;
  importSaveJson: (raw: string) => boolean;
  hardReset: () => void;

  addCash: (amount: MoneyStr) => void;
  spendCash: (amount: MoneyStr) => boolean;
}

function hydrateInitialState(): GameState {
  const nowMs = Date.now();
  const loaded = loadFromLocalStorage();
  if (!loaded) return createInitialGameState(nowMs);

  const patched: GameState = {
    ...loaded,
    investing: {
      ...loaded.investing,
      stocks:
        Object.keys(loaded.investing.stocks).length === 50
          ? loaded.investing.stocks
          : { ...createInitialStocks(), ...loaded.investing.stocks },
      crypto:
        Object.keys(loaded.investing.crypto).length >= 12
          ? loaded.investing.crypto
          : { ...createInitialCrypto(), ...loaded.investing.crypto },
    },
  };

  const { nextState } = processOfflineProgress(patched, nowMs);
  return nextState;
}

export const useGameStore = create<GameStore>((set, get, store) => ({
  ...hydrateInitialState(),
  ...createEarningsProfileSlice(set, get, store),
  ...createInvestingSlice(set, get, store),
  ...createBusinessBasicSlice(set, get, store),
  ...createBusinessAdvancedSlice(set, get, store),
  ...createItemsSlice(set, get, store),

  setActiveTab: (activeTab) => set({ activeTab }),

  setTheme: (theme) => {
    set((s) => ({ settings: { ...s.settings, theme } }));
    saveToLocalStorage(get());
  },

  setLanguage: (language) => {
    set((s) => ({ settings: { ...s.settings, language } }));
    saveToLocalStorage(get());
  },

  setOwnerName: (ownerName) => {
    const trimmed = ownerName.trim().slice(0, 24) || 'RichMan';
    set((s) => ({ settings: { ...s.settings, ownerName: trimmed } }));
    saveToLocalStorage(get());
  },

  toggleSound: () => {
    set((s) => ({ settings: { ...s.settings, soundEnabled: !s.settings.soundEnabled } }));
    saveToLocalStorage(get());
  },

  toggleHaptics: () => {
    set((s) => ({ settings: { ...s.settings, hapticsEnabled: !s.settings.hapticsEnabled } }));
    saveToLocalStorage(get());
  },

  toggleExpandedEdition: () => {
    set((s) => ({
      settings: {
        ...s.settings,
        features: {
          ...s.settings.features,
          expandedEdition: !s.settings.features.expandedEdition,
        },
      },
    }));
    saveToLocalStorage(get());
  },

  tick: (nowMs = Date.now()) => {
    const current = get();
    const deltaSec = Math.floor((nowMs - current.meta.lastTickAt) / 1000);
    if (deltaSec <= 0) return;

    if (deltaSec > 15) {
      const { nextState } = processOfflineProgress(current, nowMs);
      set(nextState);
      return;
    }

    const { state: nextState } = simulateStep(current, deltaSec, nowMs);
    set(nextState);
  },

  syncOnResume: (nowMs = Date.now()) => {
    const { nextState } = processOfflineProgress(get(), nowMs);
    set(nextState);
    saveToLocalStorage(nextState);
  },

  dismissOfflineReport: () => set({ pendingOfflineReport: null }),

  saveNow: () => saveToLocalStorage(get()),

  exportSaveJson: () => serializeSave(get()),

  importSaveJson: (raw) => {
    const restored = deserializeSave(raw);
    if (!restored) return false;
    const { nextState } = processOfflineProgress(restored, Date.now());
    set(nextState);
    saveToLocalStorage(nextState);
    return true;
  },

  hardReset: () => {
    clearLocalStorageSave();
    const fresh = createInitialGameState(Date.now());
    set(fresh);
    saveToLocalStorage(fresh);
  },

  addCash: (amount) => {
    set((s) => ({ cash: Money.add(s.cash, amount) }));
  },

  spendCash: (amount) => {
    const current = get();
    if (Money.lt(current.cash, amount)) return false;
    set({ cash: Money.sub(current.cash, amount) });
    saveToLocalStorage(get());
    return true;
  },
}));
