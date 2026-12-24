// src/store/investingSlice.ts
import type { StateCreator } from 'zustand';
import { Money, toBig } from '../core/bigMoney';
import { saveToLocalStorage } from '../core/persistence';
import { getRealEstateById } from '../data/realEstate';
import type { GameStore } from './gameStore';

export interface InvestingActions {
  buyStock: (stockId: string, shares: number) => boolean;
  sellStock: (stockId: string, shares: number) => boolean;
  buyRealEstate: (propertyId: string) => boolean;
  upgradeRealEstate: (propertyId: string, upgradeId: string) => boolean;
  sellRealEstate: (propertyId: string) => boolean;
  buyCrypto: (cryptoId: string, amount: number) => boolean;
  sellCrypto: (cryptoId: string, amount: number) => boolean;
}

export const createInvestingSlice: StateCreator<
  GameStore,
  [],
  [],
  InvestingActions
> = (set, get) => ({
  buyStock: (stockId, rawShares) => {
    const state = get();
    const stock = state.investing.stocks[stockId];
    if (!stock) return false;

    const available = stock.totalShares - stock.ownedShares;
    const shares = Math.min(available, Math.floor(rawShares));
    if (shares <= 0) return false;

    const cost = Money.mulInt(stock.currentPrice, shares);
    if (Money.lt(state.cash, cost)) return false;

    const prevValue = Money.mulInt(stock.averageBuyPrice, stock.ownedShares);
    const totalSharesAfter = stock.ownedShares + shares;
    const newAvg = Money.divInt(Money.add(prevValue, cost), totalSharesAfter);

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      investing: {
        ...s.investing,
        stocks: {
          ...s.investing.stocks,
          [stockId]: {
            ...stock,
            ownedShares: totalSharesAfter,
            averageBuyPrice: newAvg,
          },
        },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellStock: (stockId, rawShares) => {
    const state = get();
    const stock = state.investing.stocks[stockId];
    if (!stock || stock.ownedShares <= 0) return false;

    const shares = Math.min(stock.ownedShares, Math.floor(rawShares));
    if (shares <= 0) return false;

    const proceeds = Money.mulInt(stock.currentPrice, shares);
    const costBasis = Money.mulInt(stock.averageBuyPrice, shares);
    const realizedProfit = Money.sub(proceeds, costBasis);
    const remaining = stock.ownedShares - shares;

    set((s) => ({
      cash: Money.add(s.cash, proceeds),
      investing: {
        ...s.investing,
        stocks: {
          ...s.investing.stocks,
          [stockId]: {
            ...stock,
            ownedShares: remaining,
            averageBuyPrice: remaining === 0 ? Money.zero : stock.averageBuyPrice,
          },
        },
      },
      profile: {
        ...s.profile,
        stats: {
          ...s.profile.stats,
          earnedFromTrading: Money.gt(realizedProfit, Money.zero)
            ? Money.add(s.profile.stats.earnedFromTrading, realizedProfit)
            : s.profile.stats.earnedFromTrading,
        },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyRealEstate: (propertyId) => {
    const state = get();
    if (state.investing.realEstate[propertyId]) return false;

    const item = getRealEstateById(propertyId);
    if (!item || Money.lt(state.cash, item.price)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, item.price),
      investing: {
        ...s.investing,
        realEstate: {
          ...s.investing.realEstate,
          [propertyId]: {
            propertyId,
            purchasedAt: Date.now(),
            purchasePrice: item.price,
            baseHourlyRent: item.baseHourlyRent,
            purchasedUpgradeIds: [],
            rentMultiplier: 1.0,
          },
        },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  upgradeRealEstate: (propertyId, upgradeId) => {
    const state = get();
    const owned = state.investing.realEstate[propertyId];
    const catalog = getRealEstateById(propertyId);
    if (!owned || !catalog) return false;
    if (owned.purchasedUpgradeIds.includes(upgradeId)) return false;

    const upgrade = catalog.upgrades.find((u) => u.id === upgradeId);
    if (!upgrade) return false;

    const cost = Money.mulRatio(catalog.price, upgrade.costRatio);
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      investing: {
        ...s.investing,
        realEstate: {
          ...s.investing.realEstate,
          [propertyId]: {
            ...owned,
            purchasedUpgradeIds: [...owned.purchasedUpgradeIds, upgradeId],
            rentMultiplier: Number((owned.rentMultiplier + upgrade.rentBoost).toFixed(4)),
            purchasePrice: Money.add(owned.purchasePrice, cost),
          },
        },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellRealEstate: (propertyId) => {
    const state = get();
    const owned = state.investing.realEstate[propertyId];
    if (!owned) return false;

    const resaleValue = Money.pct(owned.purchasePrice, 85);
    const nextEstate = { ...state.investing.realEstate };
    delete nextEstate[propertyId];

    set((s) => ({
      cash: Money.add(s.cash, resaleValue),
      investing: {
        ...s.investing,
        realEstate: nextEstate,
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyCrypto: (cryptoId, rawAmount) => {
    const state = get();
    const coin = state.investing.crypto[cryptoId];
    if (!coin || !Number.isFinite(rawAmount) || rawAmount <= 0) return false;

    const available = Math.max(0, coin.totalSupply - coin.ownedAmount);
    const amount = Math.min(available, Number(rawAmount.toFixed(4)));
    if (amount <= 0) return false;

    const cost = Money.mulRatio(coin.currentPrice, amount);
    if (toBig(cost) <= 0n || Money.lt(state.cash, cost)) return false;

    const prevValue = Money.mulRatio(coin.averageBuyPrice, coin.ownedAmount);
    const totalAfter = Number((coin.ownedAmount + amount).toFixed(4));
    const newAvg =
      totalAfter > 0
        ? Money.mulRatio(Money.add(prevValue, cost), 1 / totalAfter)
        : Money.zero;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      investing: {
        ...s.investing,
        crypto: {
          ...s.investing.crypto,
          [cryptoId]: {
            ...coin,
            ownedAmount: totalAfter,
            averageBuyPrice: newAvg,
          },
        },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellCrypto: (cryptoId, rawAmount) => {
    const state = get();
    const coin = state.investing.crypto[cryptoId];
    if (!coin || coin.ownedAmount <= 0 || rawAmount <= 0) return false;

    const amount = Math.min(coin.ownedAmount, Number(rawAmount.toFixed(4)));
    if (amount <= 0) return false;

    const proceeds = Money.mulRatio(coin.currentPrice, amount);
    const costBasis = Money.mulRatio(coin.averageBuyPrice, amount);
    const realizedProfit = Money.sub(proceeds, costBasis);
    const remaining = Number(Math.max(0, coin.ownedAmount - amount).toFixed(4));

    set((s) => ({
      cash: Money.add(s.cash, proceeds),
      investing: {
        ...s.investing,
        crypto: {
          ...s.investing.crypto,
          [cryptoId]: {
            ...coin,
            ownedAmount: remaining,
            averageBuyPrice: remaining === 0 ? Money.zero : coin.averageBuyPrice,
          },
        },
      },
      profile: {
        ...s.profile,
        stats: {
          ...s.profile.stats,
          earnedFromTrading: Money.gt(realizedProfit, Money.zero)
            ? Money.add(s.profile.stats.earnedFromTrading, realizedProfit)
            : s.profile.stats.earnedFromTrading,
        },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },
});
