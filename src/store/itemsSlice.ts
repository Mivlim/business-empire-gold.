// src/store/itemsSlice.ts
import type { StateCreator } from 'zustand';
import { Money } from '../core/bigMoney';
import { saveToLocalStorage } from '../core/persistence';
import {
  COLLECTION_CATALOG,
  getGarageExpandCost,
  getHangarExpandCost,
  LUXURY_AIRCRAFTS,
  LUXURY_CARS,
  LUXURY_ISLANDS,
  LUXURY_RESALE_RATIO,
  LUXURY_YACHTS,
  RESIDENCE_PURCHASE_COST,
} from '../data/items';
import type { CollectionCategory, OwnedIsland, OwnedLuxuryItem } from '../types/game';
import type { GameStore } from './gameStore';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export type ResidenceResource = 'silver' | 'gold' | 'diamonds';

export interface ItemsActions {
  expandGarage: () => boolean;
  expandHangar: () => boolean;
  buyLuxuryCar: (catalogId: string) => boolean;
  sellLuxuryCar: (itemId: string) => boolean;
  buyLuxuryAircraft: (catalogId: string) => boolean;
  sellLuxuryAircraft: (itemId: string) => boolean;
  buyLuxuryYacht: (catalogId: string) => boolean;
  sellLuxuryYacht: (itemId: string) => boolean;
  buyLuxuryIsland: (catalogId: string) => boolean;
  sellLuxuryIsland: (islandId: string) => boolean;
  dockYachtAtIsland: (islandId: string, yachtId: string) => boolean;
  undockYachtFromIsland: (islandId: string, yachtId: string) => void;
  buyCollectionItem: (catalogId: string) => boolean;
  sellCollectionItem: (category: CollectionCategory, itemId: string) => boolean;
  buyResidence: () => boolean;
  unlockResidenceVault: (resource: ResidenceResource) => boolean;
  tradeResidenceVault: (resource: ResidenceResource, mode: 'buy' | 'sell', kg: number) => boolean;
}

export const createItemsSlice: StateCreator<GameStore, [], [], ItemsActions> = (set, get) => ({
  expandGarage: () => {
    const state = get();
    const cost = getGarageExpandCost(state.items.garageCapacity);
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      items: { ...s.items, garageCapacity: s.items.garageCapacity + 2 },
    }));
    saveToLocalStorage(get());
    return true;
  },

  expandHangar: () => {
    const state = get();
    const cost = getHangarExpandCost(state.items.hangarCapacity);
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      items: { ...s.items, hangarCapacity: s.items.hangarCapacity + 1 },
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyLuxuryCar: (catalogId) => {
    const state = get();
    if (state.items.cars.length >= state.items.garageCapacity) return false;
    const spec = LUXURY_CARS.find((c) => c.catalogId === catalogId);
    if (!spec || Money.lt(state.cash, spec.price)) return false;

    const item: OwnedLuxuryItem = {
      id: makeId('lcar'),
      catalogId: spec.catalogId,
      name: spec.name,
      purchasePrice: spec.price,
      resaleRatio: LUXURY_RESALE_RATIO,
      purchasedAt: Date.now(),
    };

    set((s) => ({
      cash: Money.sub(s.cash, spec.price),
      items: { ...s.items, cars: [item, ...s.items.cars] },
      profile: {
        ...s.profile,
        primaryCarId: s.profile.primaryCarId ?? item.id,
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellLuxuryCar: (itemId) => {
    const state = get();
    const item = state.items.cars.find((c) => c.id === itemId);
    if (!item) return false;

    const refund = Money.mulRatio(item.purchasePrice, item.resaleRatio);
    set((s) => ({
      cash: Money.add(s.cash, refund),
      items: { ...s.items, cars: s.items.cars.filter((c) => c.id !== itemId) },
      profile: {
        ...s.profile,
        primaryCarId: s.profile.primaryCarId === itemId ? null : s.profile.primaryCarId,
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyLuxuryAircraft: (catalogId) => {
    const state = get();
    if (state.items.aircrafts.length >= state.items.hangarCapacity) return false;
    const spec = LUXURY_AIRCRAFTS.find((a) => a.catalogId === catalogId);
    if (!spec || Money.lt(state.cash, spec.price)) return false;

    const item: OwnedLuxuryItem = {
      id: makeId('lair'),
      catalogId: spec.catalogId,
      name: spec.name,
      purchasePrice: spec.price,
      resaleRatio: LUXURY_RESALE_RATIO,
      purchasedAt: Date.now(),
    };

    set((s) => ({
      cash: Money.sub(s.cash, spec.price),
      items: { ...s.items, aircrafts: [item, ...s.items.aircrafts] },
      profile: {
        ...s.profile,
        primaryAircraftId: s.profile.primaryAircraftId ?? item.id,
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellLuxuryAircraft: (itemId) => {
    const state = get();
    const item = state.items.aircrafts.find((a) => a.id === itemId);
    if (!item) return false;

    const refund = Money.mulRatio(item.purchasePrice, item.resaleRatio);
    set((s) => ({
      cash: Money.add(s.cash, refund),
      items: { ...s.items, aircrafts: s.items.aircrafts.filter((a) => a.id !== itemId) },
      profile: {
        ...s.profile,
        primaryAircraftId:
          s.profile.primaryAircraftId === itemId ? null : s.profile.primaryAircraftId,
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyLuxuryYacht: (catalogId) => {
    const state = get();
    const spec = LUXURY_YACHTS.find((y) => y.catalogId === catalogId);
    if (!spec || Money.lt(state.cash, spec.price)) return false;

    const item: OwnedLuxuryItem = {
      id: makeId('lych'),
      catalogId: spec.catalogId,
      name: spec.name,
      purchasePrice: spec.price,
      resaleRatio: LUXURY_RESALE_RATIO,
      purchasedAt: Date.now(),
    };

    set((s) => ({
      cash: Money.sub(s.cash, spec.price),
      items: { ...s.items, yachts: [item, ...s.items.yachts] },
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellLuxuryYacht: (itemId) => {
    const state = get();
    const item = state.items.yachts.find((y) => y.id === itemId);
    if (!item) return false;

    const refund = Money.mulRatio(item.purchasePrice, item.resaleRatio);
    set((s) => ({
      cash: Money.add(s.cash, refund),
      items: {
        ...s.items,
        yachts: s.items.yachts.filter((y) => y.id !== itemId),
        islands: s.items.islands.map((isl) => ({
          ...isl,
          dockedYachtIds: isl.dockedYachtIds.filter((id) => id !== itemId),
        })),
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyLuxuryIsland: (catalogId) => {
    const state = get();
    if (state.items.islands.some((i) => i.catalogId === catalogId)) return false;
    const spec = LUXURY_ISLANDS.find((i) => i.catalogId === catalogId);
    if (!spec || Money.lt(state.cash, spec.price)) return false;

    const island: OwnedIsland = {
      id: makeId('lisl'),
      catalogId: spec.catalogId,
      name: state.settings.language === 'ru' ? spec.nameRu : spec.nameEn,
      purchasePrice: spec.price,
      resaleRatio: LUXURY_RESALE_RATIO,
      purchasedAt: Date.now(),
      dockedYachtIds: [],
      maxYachtSlots: spec.maxYachtSlots,
    };

    set((s) => ({
      cash: Money.sub(s.cash, spec.price),
      items: { ...s.items, islands: [island, ...s.items.islands] },
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellLuxuryIsland: (islandId) => {
    const state = get();
    const island = state.items.islands.find((i) => i.id === islandId);
    if (!island) return false;

    const refund = Money.mulRatio(island.purchasePrice, island.resaleRatio);
    set((s) => ({
      cash: Money.add(s.cash, refund),
      items: { ...s.items, islands: s.items.islands.filter((i) => i.id !== islandId) },
    }));
    saveToLocalStorage(get());
    return true;
  },

  dockYachtAtIsland: (islandId, yachtId) => {
    const state = get();
    const island = state.items.islands.find((i) => i.id === islandId);
    const yacht = state.items.yachts.find((y) => y.id === yachtId);
    if (!island || !yacht) return false;
    if (island.dockedYachtIds.includes(yachtId)) return false;
    if (island.dockedYachtIds.length >= island.maxYachtSlots) return false;

    set((s) => ({
      items: {
        ...s.items,
        islands: s.items.islands.map((isl) => {
          const cleaned = isl.dockedYachtIds.filter((id) => id !== yachtId);
          return isl.id === islandId
            ? { ...isl, dockedYachtIds: [...cleaned, yachtId] }
            : { ...isl, dockedYachtIds: cleaned };
        }),
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  undockYachtFromIsland: (islandId, yachtId) => {
    set((s) => ({
      items: {
        ...s.items,
        islands: s.items.islands.map((isl) =>
          isl.id === islandId
            ? { ...isl, dockedYachtIds: isl.dockedYachtIds.filter((id) => id !== yachtId) }
            : isl
        ),
      },
    }));
    saveToLocalStorage(get());
  },

  buyCollectionItem: (catalogId) => {
    const state = get();
    const spec = COLLECTION_CATALOG.find((c) => c.catalogId === catalogId);
    if (!spec) return false;

    const currentList = state.items.collections[spec.category];
    if (currentList.some((i) => i.catalogId === catalogId)) return false;

    const itemName = state.settings.language === 'ru' ? spec.nameRu : spec.nameEn;

    if (spec.category === 'nft') {
      const nftCoin = Object.values(state.investing.crypto).find((c) => c.isNftCurrency);
      const etrPrice = spec.etrPrice ?? 0;
      if (!nftCoin || etrPrice <= 0 || nftCoin.ownedAmount < etrPrice) return false;

      const usdValueAtPurchase = Money.mulRatio(nftCoin.currentPrice, etrPrice);
      const ownedNft: OwnedLuxuryItem = {
        id: makeId('nft'),
        catalogId: spec.catalogId,
        name: itemName,
        purchasePrice: usdValueAtPurchase,
        resaleRatio: 1.0,
        purchasedAt: Date.now(),
      };

      const remainingEtr = Number(Math.max(0, nftCoin.ownedAmount - etrPrice).toFixed(4));
      set((s) => ({
        investing: {
          ...s.investing,
          crypto: {
            ...s.investing.crypto,
            [nftCoin.id]: {
              ...nftCoin,
              ownedAmount: remainingEtr,
              averageBuyPrice: remainingEtr === 0 ? Money.zero : nftCoin.averageBuyPrice,
            },
          },
        },
        items: {
          ...s.items,
          collections: {
            ...s.items.collections,
            nft: [...s.items.collections.nft, ownedNft],
          },
        },
      }));
      saveToLocalStorage(get());
      return true;
    }

    if (Money.lt(state.cash, spec.priceUsd)) return false;
    const ownedItem: OwnedLuxuryItem = {
      id: makeId('col'),
      catalogId: spec.catalogId,
      name: itemName,
      purchasePrice: spec.priceUsd,
      resaleRatio: LUXURY_RESALE_RATIO,
      purchasedAt: Date.now(),
    };

    set((s) => ({
      cash: Money.sub(s.cash, spec.priceUsd),
      items: {
        ...s.items,
        collections: {
          ...s.items.collections,
          [spec.category]: [...s.items.collections[spec.category], ownedItem],
        },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellCollectionItem: (category, itemId) => {
    const state = get();
    const list = state.items.collections[category];
    const item = list.find((i) => i.id === itemId);
    if (!item) return false;

    if (category === 'nft') {
      const spec = COLLECTION_CATALOG.find((c) => c.catalogId === item.catalogId);
      const nftCoin = Object.values(state.investing.crypto).find((c) => c.isNftCurrency);
      const etrRefund = spec?.etrPrice ?? 0;

      if (nftCoin && etrRefund > 0) {
        set((s) => ({
          investing: {
            ...s.investing,
            crypto: {
              ...s.investing.crypto,
              [nftCoin.id]: {
                ...nftCoin,
                ownedAmount: Number((nftCoin.ownedAmount + etrRefund).toFixed(4)),
              },
            },
          },
          items: {
            ...s.items,
            collections: {
              ...s.items.collections,
              nft: s.items.collections.nft.filter((i) => i.id !== itemId),
            },
          },
        }));
      } else {
        set((s) => ({
          cash: Money.add(s.cash, item.purchasePrice),
          items: {
            ...s.items,
            collections: {
              ...s.items.collections,
              nft: s.items.collections.nft.filter((i) => i.id !== itemId),
            },
          },
        }));
      }
      saveToLocalStorage(get());
      return true;
    }

    const refund = Money.mulRatio(item.purchasePrice, item.resaleRatio);
    set((s) => ({
      cash: Money.add(s.cash, refund),
      items: {
        ...s.items,
        collections: {
          ...s.items.collections,
          [category]: s.items.collections[category].filter((i) => i.id !== itemId),
        },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyResidence: () => {
    const state = get();
    if (!state.settings.features.expandedEdition || state.expanded.residence.owned) return false;
    if (Money.lt(state.cash, RESIDENCE_PURCHASE_COST)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, RESIDENCE_PURCHASE_COST),
      expanded: {
        ...s.expanded,
        residence: { ...s.expanded.residence, owned: true },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  unlockResidenceVault: (resource) => {
    const state = get();
    if (!state.expanded.residence.owned || state.expanded.residence[resource].unlocked) {
      return false;
    }

    const meetsQuest =
      resource === 'silver'
        ? state.items.cars.length >= 5
        : resource === 'gold'
          ? state.businesses.some((b) => b.type === 'football' && b.superLeagueWon)
          : state.businesses.some((b) => b.type === 'oil_gas' && b.stage >= 63);

    if (!meetsQuest) return false;

    set((s) => ({
      expanded: {
        ...s.expanded,
        residence: {
          ...s.expanded.residence,
          [resource]: { ...s.expanded.residence[resource], unlocked: true },
        },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  tradeResidenceVault: (resource, mode, rawKg) => {
    const state = get();
    const vault = state.expanded.residence[resource];
    if (!state.expanded.residence.owned || !vault.unlocked || rawKg <= 0) return false;

    const kg = Math.floor(rawKg);
    if (mode === 'buy') {
      const canStore = Math.min(kg, vault.capacityKg - vault.storedKg);
      if (canStore <= 0) return false;
      const cost = Money.mulInt(vault.currentPricePerKg, canStore);
      if (Money.lt(state.cash, cost)) return false;

      set((s) => ({
        cash: Money.sub(s.cash, cost),
        expanded: {
          ...s.expanded,
          residence: {
            ...s.expanded.residence,
            [resource]: { ...vault, storedKg: vault.storedKg + canStore },
          },
        },
      }));
    } else {
      const canSell = Math.min(kg, vault.storedKg);
      if (canSell <= 0) return false;
      const proceeds = Money.mulInt(vault.currentPricePerKg, canSell);

      set((s) => ({
        cash: Money.add(s.cash, proceeds),
        expanded: {
          ...s.expanded,
          residence: {
            ...s.expanded.residence,
            [resource]: { ...vault, storedKg: vault.storedKg - canSell },
          },
        },
      }));
    }

    saveToLocalStorage(get());
    return true;
  },
});
