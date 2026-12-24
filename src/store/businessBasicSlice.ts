// src/store/businessBasicSlice.ts
import type { StateCreator } from 'zustand';
import { Money, type MoneyStr } from '../core/bigMoney';
import { saveToLocalStorage } from '../core/persistence';
import {
  BUILDER_HIRE_COST,
  calculateProjectEconomics,
  CONSTRUCTION_MATERIALS,
  CONSTRUCTION_OPEN_COST,
  CONSTRUCTION_PROJECTS,
  FACTORY_TIERS,
  getParkingExpandCost,
  getPassiveUpgradeSpec,
  SHIPPING_OPEN_COST,
  SHIPPING_VEHICLES,
  SHOP_TIERS,
  TAXI_OPEN_COST,
  TAXI_VEHICLES,
} from '../data/businessesBasic';
import type {
  BusinessEntity,
  ConstructionBusiness,
  FactoryBusiness,
  FleetVehicle,
  GameState,
  MaterialId,
  ShippingBusiness,
  ShopBusiness,
  TaxiBusiness,
} from '../types/game';
import type { GameStore } from './gameStore';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getEffectiveMaxSlots(state: GameState): number {
  return (
    state.maxBusinessSlots +
    (state.settings.features.expandedEdition ? state.expanded.extraBusinessSlots : 0)
  );
}

export interface BusinessBasicActions {
  renameBusiness: (businessId: string, newName: string) => void;
  sellBusiness: (businessId: string) => boolean;
  boostBusinessIncome: (businessId: string, multiplier?: number, durationSec?: number) => void;
  accelerateBusinessTimers: (businessId: string, reductionRatio?: number) => void;
  payExpandedTaxes: () => boolean;
  openShop: (tier: ShopBusiness['tier'], customName?: string) => boolean;
  openFactory: (tier: FactoryBusiness['tier'], customName?: string) => boolean;
  openTaxi: (customName?: string) => boolean;
  openShipping: (customName?: string) => boolean;
  openConstruction: (customName?: string) => boolean;
  startPassiveUpgrade: (businessId: string) => boolean;
  expandFleetParking: (businessId: string, slotsToAdd: number) => boolean;
  buyFleetVehicle: (businessId: string, modelId: string, qty?: number) => boolean;
  sellFleetVehicle: (businessId: string, vehicleId: string) => boolean;
  hireBuilders: (businessId: string, count: number) => boolean;
  buyConstructionMaterial: (businessId: string, materialId: MaterialId, qty: number) => boolean;
  buyMissingMaterialsForProject: (businessId: string, templateId: string) => boolean;
  startConstructionProject: (businessId: string, templateId: string) => boolean;
}

export const createBusinessBasicSlice: StateCreator<
  GameStore,
  [],
  [],
  BusinessBasicActions
> = (set, get) => ({
  renameBusiness: (businessId, newName) => {
    const clean = newName.trim().slice(0, 32);
    if (!clean) return;
    set((s) => ({
      businesses: s.businesses.map((b) => (b.id === businessId ? { ...b, name: clean } : b)),
    }));
    saveToLocalStorage(get());
  },

  sellBusiness: (businessId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target) return false;

    const refund = Money.pct(target.totalInvested, 60);
    set((s) => ({
      cash: Money.add(s.cash, refund),
      businesses: s.businesses.filter((b) => b.id !== businessId),
    }));
    saveToLocalStorage(get());
    return true;
  },

  boostBusinessIncome: (businessId, multiplier = 1.5, durationSec = 1800) => {
    const until = Date.now() + durationSec * 1000;
    set((s) => ({
      businesses: s.businesses.map((b) =>
        b.id === businessId
          ? { ...b, incomeBoostUntil: until, incomeBoostMultiplier: multiplier }
          : b
      ),
    }));
    saveToLocalStorage(get());
  },

  accelerateBusinessTimers: (businessId, reductionRatio = 0.35) => {
    const now = Date.now();
    const cut = (endsAt: number | null): number | null => {
      if (endsAt === null || endsAt <= now) return endsAt;
      const remaining = endsAt - now;
      const nextRemaining = Math.max(1000, Math.floor(remaining * (1 - reductionRatio)));
      return now + nextRemaining;
    };

    set((s) => ({
      businesses: s.businesses.map((b): BusinessEntity => {
        if (b.id !== businessId) return b;
        switch (b.type) {
          case 'shop':
          case 'factory':
            return { ...b, upgrade: { ...b.upgrade, upgradeEndsAt: cut(b.upgrade.upgradeEndsAt) } };
          case 'construction':
            return {
              ...b,
              activeProjects: b.activeProjects.map((p) => ({ ...p, endsAt: cut(p.endsAt) ?? now })),
            };
          case 'dealership':
            return {
              ...b,
              inventory: b.inventory.map((c) => ({ ...c, repairEndsAt: cut(c.repairEndsAt) })),
            };
          case 'it':
            return {
              ...b,
              activeContracts: b.activeContracts.map((c) => ({
                ...c,
                endsAt: cut(c.endsAt) ?? now,
              })),
            };
          case 'bank':
            return { ...b, vaultUpgradeEndsAt: cut(b.vaultUpgradeEndsAt) };
          case 'oil_gas':
          case 'clothing_brand':
          case 'space_agency':
          case 'holding':
          case 'airline':
          case 'hotel':
            return { ...b, stageUpgradeEndsAt: cut(b.stageUpgradeEndsAt) };
          default:
            return b;
        }
      }),
    }));
    saveToLocalStorage(get());
  },

  payExpandedTaxes: () => {
    const state = get();
    const owed = state.expanded.taxesOwed;
    if (Money.lte(owed, Money.zero) || Money.lt(state.cash, owed)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, owed),
      businesses: s.businesses.map((b) => ({ ...b, taxFrozen: false })),
      expanded: {
        ...s.expanded,
        taxesOwed: Money.zero,
        taxCycleStartedAt: Date.now(),
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  openShop: (tier, customName) => {
    const state = get();
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    const spec = SHOP_TIERS.find((t) => t.tier === tier);
    if (!spec || Money.lt(state.cash, spec.openCost)) return false;

    const biz: ShopBusiness = {
      id: makeId('shop'),
      type: 'shop',
      tier,
      name: customName?.trim() || (state.settings.language === 'ru' ? spec.nameRu : spec.nameEn),
      createdAt: Date.now(),
      totalInvested: spec.openCost,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      upgrade: {
        level: 1,
        maxLevel: spec.maxLevel,
        baseHourlyIncome: spec.baseHourlyIncome,
        upgradeEndsAt: null,
        pendingLevel: null,
      },
    };

    set((s) => ({
      cash: Money.sub(s.cash, spec.openCost),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  openFactory: (tier, customName) => {
    const state = get();
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    const spec = FACTORY_TIERS.find((t) => t.tier === tier);
    if (!spec || Money.lt(state.cash, spec.openCost)) return false;

    const biz: FactoryBusiness = {
      id: makeId('fac'),
      type: 'factory',
      tier,
      name: customName?.trim() || (state.settings.language === 'ru' ? spec.nameRu : spec.nameEn),
      createdAt: Date.now(),
      totalInvested: spec.openCost,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      upgrade: {
        level: 1,
        maxLevel: spec.maxLevel,
        baseHourlyIncome: spec.baseHourlyIncome,
        upgradeEndsAt: null,
        pendingLevel: null,
      },
    };

    set((s) => ({
      cash: Money.sub(s.cash, spec.openCost),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  openTaxi: (customName) => {
    const state = get();
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    if (Money.lt(state.cash, TAXI_OPEN_COST)) return false;

    const biz: TaxiBusiness = {
      id: makeId('taxi'),
      type: 'taxi',
      name: customName?.trim() || (state.settings.language === 'ru' ? 'Таксопарк' : 'Taxi Company'),
      createdAt: Date.now(),
      totalInvested: TAXI_OPEN_COST,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      parkingCapacity: 5,
      vehicles: [],
    };

    set((s) => ({
      cash: Money.sub(s.cash, TAXI_OPEN_COST),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  openShipping: (customName) => {
    const state = get();
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    if (Money.lt(state.cash, SHIPPING_OPEN_COST)) return false;

    const biz: ShippingBusiness = {
      id: makeId('ship'),
      type: 'shipping',
      name:
        customName?.trim() ||
        (state.settings.language === 'ru' ? 'Транспортная компания' : 'Shipping Company'),
      createdAt: Date.now(),
      totalInvested: SHIPPING_OPEN_COST,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      parkingCapacity: 6,
      vehicles: [],
    };

    set((s) => ({
      cash: Money.sub(s.cash, SHIPPING_OPEN_COST),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  openConstruction: (customName) => {
    const state = get();
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    if (Money.lt(state.cash, CONSTRUCTION_OPEN_COST)) return false;

    const biz: ConstructionBusiness = {
      id: makeId('cons'),
      type: 'construction',
      name:
        customName?.trim() ||
        (state.settings.language === 'ru' ? 'Строительная компания' : 'Construction Co.'),
      createdAt: Date.now(),
      totalInvested: CONSTRUCTION_OPEN_COST,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      totalBuilders: 5,
      materials: { concrete: 0, metal: 0, wood: 0, brick: 0, glass: 0 },
      activeProjects: [],
      completedProfit: Money.zero,
    };

    set((s) => ({
      cash: Money.sub(s.cash, CONSTRUCTION_OPEN_COST),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  startPassiveUpgrade: (businessId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || (target.type !== 'shop' && target.type !== 'factory')) return false;
    if (target.upgrade.upgradeEndsAt !== null) return false;
    if (target.upgrade.level >= target.upgrade.maxLevel) return false;

    const { cost, durationSec } = getPassiveUpgradeSpec(
      target.type,
      target.tier,
      target.upgrade.level
    );
    if (Money.lt(state.cash, cost)) return false;

    const endsAt = Date.now() + durationSec * 1000;
    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && (b.type === 'shop' || b.type === 'factory')
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, cost),
              upgrade: {
                ...b.upgrade,
                upgradeEndsAt: endsAt,
                pendingLevel: b.upgrade.level + 1,
              },
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  expandFleetParking: (businessId, slotsToAdd) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || (target.type !== 'taxi' && target.type !== 'shipping') || slotsToAdd <= 0) {
      return false;
    }

    const cost = getParkingExpandCost(target.type, target.parkingCapacity, slotsToAdd);
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && (b.type === 'taxi' || b.type === 'shipping')
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, cost),
              parkingCapacity: b.parkingCapacity + slotsToAdd,
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyFleetVehicle: (businessId, modelId, rawQty = 1) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || (target.type !== 'taxi' && target.type !== 'shipping')) return false;

    const catalog = target.type === 'taxi' ? TAXI_VEHICLES : SHIPPING_VEHICLES;
    const spec = catalog.find((v) => v.modelId === modelId);
    if (!spec) return false;

    const freeSlots = target.parkingCapacity - target.vehicles.length;
    const qty = Math.min(freeSlots, Math.max(0, Math.floor(rawQty)));
    if (qty <= 0) return false;

    const totalCost = Money.mulInt(spec.price, qty);
    if (Money.lt(state.cash, totalCost)) return false;

    const newVehicles: FleetVehicle[] = Array.from({ length: qty }, () => ({
      id: makeId('veh'),
      modelId: spec.modelId,
      category: spec.category,
      hourlyIncome: spec.hourlyIncome,
      kmPerHour: spec.kmPerHour,
      remainingKm: spec.maxKm,
      maxKm: spec.maxKm,
      purchasePrice: spec.price,
    }));

    set((s) => ({
      cash: Money.sub(s.cash, totalCost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && (b.type === 'taxi' || b.type === 'shipping')
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, totalCost),
              vehicles: [...b.vehicles, ...newVehicles],
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellFleetVehicle: (businessId, vehicleId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || (target.type !== 'taxi' && target.type !== 'shipping')) return false;

    const veh = target.vehicles.find((v) => v.id === vehicleId);
    if (!veh) return false;

    const wearRatio = Math.max(0.05, veh.remainingKm / Math.max(1, veh.maxKm));
    const resale = Money.mulRatio(veh.purchasePrice, wearRatio * 0.65);

    set((s) => ({
      cash: Money.add(s.cash, resale),
      businesses: s.businesses.map((b) =>
        b.id === businessId && (b.type === 'taxi' || b.type === 'shipping')
          ? { ...b, vehicles: b.vehicles.filter((v) => v.id !== vehicleId) }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  hireBuilders: (businessId, count) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'construction' || count <= 0) return false;

    const cost = Money.mulInt(BUILDER_HIRE_COST, count);
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'construction'
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, cost),
              totalBuilders: b.totalBuilders + count,
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyConstructionMaterial: (businessId, materialId, qty) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'construction' || qty <= 0) return false;

    const matSpec = CONSTRUCTION_MATERIALS.find((m) => m.id === materialId);
    if (!matSpec) return false;

    const cost = Money.mulInt(matSpec.unitPrice, qty);
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'construction'
          ? {
              ...b,
              materials: {
                ...b.materials,
                [materialId]: (b.materials[materialId] ?? 0) + qty,
              },
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyMissingMaterialsForProject: (businessId, templateId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'construction') return false;

    const tpl = CONSTRUCTION_PROJECTS.find((p) => p.id === templateId);
    if (!tpl) return false;

    let totalCost: MoneyStr = Money.zero;
    const nextMaterials = { ...target.materials };

    for (const mat of CONSTRUCTION_MATERIALS) {
      const needed = tpl.materials[mat.id] ?? 0;
      const have = target.materials[mat.id] ?? 0;
      const deficit = Math.max(0, needed - have);
      if (deficit > 0) {
        totalCost = Money.add(totalCost, Money.mulInt(mat.unitPrice, deficit));
        nextMaterials[mat.id] = have + deficit;
      }
    }

    if (Money.lte(totalCost, Money.zero) || Money.lt(state.cash, totalCost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, totalCost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'construction' ? { ...b, materials: nextMaterials } : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  startConstructionProject: (businessId, templateId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'construction') return false;

    const tpl = CONSTRUCTION_PROJECTS.find((p) => p.id === templateId);
    if (!tpl) return false;

    const busyBuilders = target.activeProjects.reduce((acc, p) => acc + p.buildersAssigned, 0);
    const freeBuilders = target.totalBuilders - busyBuilders;
    if (freeBuilders < tpl.requiredBuilders) return false;

    for (const mat of CONSTRUCTION_MATERIALS) {
      if ((target.materials[mat.id] ?? 0) < (tpl.materials[mat.id] ?? 0)) {
        return false;
      }
    }

    const nextMaterials = { ...target.materials };
    for (const mat of CONSTRUCTION_MATERIALS) {
      nextMaterials[mat.id] = (nextMaterials[mat.id] ?? 0) - (tpl.materials[mat.id] ?? 0);
    }

    const { materialCost, payout } = calculateProjectEconomics(tpl);
    const now = Date.now();

    set((s) => ({
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'construction'
          ? {
              ...b,
              materials: nextMaterials,
              activeProjects: [
                ...b.activeProjects,
                {
                  id: makeId('prj'),
                  templateId: tpl.id,
                  name: state.settings.language === 'ru' ? tpl.nameRu : tpl.nameEn,
                  buildersAssigned: tpl.requiredBuilders,
                  startedAt: now,
                  endsAt: now + tpl.durationSec * 1000,
                  cost: materialCost,
                  payout,
                },
              ],
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },
});
