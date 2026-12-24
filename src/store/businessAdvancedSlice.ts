// src/store/businessAdvancedSlice.ts
import type { StateCreator } from 'zustand';
import { Money, moneyFromDollars, type MoneyStr } from '../core/bigMoney';
import { saveToLocalStorage } from '../core/persistence';
import {
  BANK_INITIAL_VAULT_CAPACITY,
  BANK_MAX_VAULT_LEVEL,
  BANK_OPEN_COST,
  calculateClubRating,
  DEALERSHIP_OPEN_COST,
  DEALERSHIP_SHOWROOM_SLOT_COST,
  DEALERSHIP_TIERS,
  evaluateAllMergers,
  FOOTBALL_LEAGUES,
  FOOTBALL_OPEN_COST,
  FOOTBALL_SPONSORS,
  GAS_WELL_PRICE,
  generateDealershipListings,
  generateItCandidates,
  getBankVaultUpgradeSpec,
  getItWorkstationExpandCost,
  getMergerStageUpgradeSpec,
  getOilGasContractRequirements,
  IT_CONTRACT_TEMPLATES,
  IT_OPEN_COST,
  OIL_GAS_MAX_STAGE,
  OIL_GAS_OPEN_COST,
  OIL_WELL_PRICE,
  type MergerId,
} from '../data/businessesAdvanced';
import type {
  BankBusiness,
  CarPriceTier,
  DealershipBusiness,
  FootballBusiness,
  FootballPlayer,
  ItBusiness,
  ItRole,
  MergerBusiness,
  OilGasBusiness,
} from '../types/game';
import { getEffectiveMaxSlots } from './businessBasicSlice';
import type { GameStore } from './gameStore';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export interface MatchResult {
  played: boolean;
  outcome: 'win' | 'draw' | 'loss';
  prize: MoneyStr;
  promoted: boolean;
  wonSuperLeague: boolean;
}

export interface BusinessAdvancedActions {
  openDealership: (customName?: string) => boolean;
  openItCompany: (customName?: string) => boolean;
  openFootballClub: (customName?: string) => boolean;
  openBank: (customName?: string) => boolean;
  openOilGas: (customName?: string) => boolean;
  openAirlineExpanded: (customName?: string) => boolean;

  unlockDealershipTier: (businessId: string, tier: CarPriceTier) => boolean;
  expandDealershipShowroom: (businessId: string) => boolean;
  refreshDealershipMarket: (businessId: string) => void;
  inspectDealershipListing: (businessId: string, listingId: string) => boolean;
  buyDealershipListing: (businessId: string, listingId: string) => boolean;
  startDealershipRepair: (businessId: string, carId: string) => boolean;
  sellDealershipCar: (businessId: string, carId: string) => boolean;

  expandItOffice: (businessId: string, addSeats: number) => boolean;
  refreshItCandidates: (businessId: string) => void;
  hireItEmployee: (businessId: string, candidateId: string) => boolean;
  fireItEmployee: (businessId: string, employeeId: string) => boolean;
  startItContract: (businessId: string, templateId: string) => boolean;

  expandFootballSquad: (businessId: string) => boolean;
  buyFootballPlayer: (businessId: string, player: FootballPlayer) => boolean;
  sellFootballPlayer: (businessId: string, playerId: string) => boolean;
  playFootballMatch: (businessId: string) => MatchResult | null;
  signFootballSponsor: (businessId: string, sponsorId: string) => boolean;

  setBankRates: (businessId: string, depositRate: number, creditRate: number) => void;
  startBankVaultUpgrade: (businessId: string) => boolean;

  buyOilGasWells: (businessId: string, kind: 'oil' | 'gas', qty: number) => boolean;
  buyMissingWellsForNextStage: (businessId: string) => boolean;
  startOilGasStageUpgrade: (businessId: string) => boolean;

  executeCorporateMerger: (mergerId: MergerId) => boolean;
  startMergerStageUpgrade: (businessId: string) => boolean;
}

export const createBusinessAdvancedSlice: StateCreator<
  GameStore,
  [],
  [],
  BusinessAdvancedActions
> = (set, get) => ({
  openDealership: (customName) => {
    const state = get();
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    if (Money.lt(state.cash, DEALERSHIP_OPEN_COST)) return false;

    const biz: DealershipBusiness = {
      id: makeId('dlr'),
      type: 'dealership',
      name: customName?.trim() || (state.settings.language === 'ru' ? 'Автосалон' : 'Car Dealership'),
      createdAt: Date.now(),
      totalInvested: DEALERSHIP_OPEN_COST,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      unlockedTiers: ['budget'],
      showroomCapacity: 4,
      marketListings: generateDealershipListings(['budget'], 6),
      lastMarketRefreshAt: Date.now(),
      inventory: [],
    };

    set((s) => ({
      cash: Money.sub(s.cash, DEALERSHIP_OPEN_COST),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  openItCompany: (customName) => {
    const state = get();
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    if (Money.lt(state.cash, IT_OPEN_COST)) return false;

    const biz: ItBusiness = {
      id: makeId('it'),
      type: 'it',
      name: customName?.trim() || (state.settings.language === 'ru' ? 'IT-компания' : 'IT Company'),
      createdAt: Date.now(),
      totalInvested: IT_OPEN_COST,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      workstationCapacity: 8,
      employees: [],
      candidatesPool: generateItCandidates(8),
      activeContracts: [],
    };

    set((s) => ({
      cash: Money.sub(s.cash, IT_OPEN_COST),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  openFootballClub: (customName) => {
    const state = get();
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    if (Money.lt(state.cash, FOOTBALL_OPEN_COST)) return false;

    const starterSquad: FootballPlayer[] = Array.from({ length: 11 }, (_, i) => ({
      id: makeId('plr'),
      name: `Игрок #${i + 1}`,
      position: i === 0 ? 'GK' : i <= 4 ? 'DEF' : i <= 8 ? 'MID' : 'FWD',
      rating: 56 + (i % 6),
      age: 21 + (i % 8),
      marketValue: moneyFromDollars(180_000n),
    }));

    const biz: FootballBusiness = {
      id: makeId('fc'),
      type: 'football',
      name: customName?.trim() || (state.settings.language === 'ru' ? 'ФК Империя' : 'FC Empire'),
      createdAt: Date.now(),
      totalInvested: FOOTBALL_OPEN_COST,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      squadCapacity: 15,
      leagueLevel: 1,
      clubRating: calculateClubRating(starterSquad),
      players: starterSquad,
      activeSponsor: null,
      superLeagueWon: false,
    };

    set((s) => ({
      cash: Money.sub(s.cash, FOOTBALL_OPEN_COST),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  openBank: (customName) => {
    const state = get();
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    if (Money.lt(state.cash, BANK_OPEN_COST)) return false;

    const biz: BankBusiness = {
      id: makeId('bnk'),
      type: 'bank',
      name: customName?.trim() || (state.settings.language === 'ru' ? 'Коммерческий банк' : 'Empire Bank'),
      createdAt: Date.now(),
      totalInvested: BANK_OPEN_COST,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      vaultLevel: 1,
      vaultCapacity: BANK_INITIAL_VAULT_CAPACITY,
      vaultBalance: Money.pct(BANK_INITIAL_VAULT_CAPACITY, 5),
      depositRate: 6.8,
      creditRate: 9.6,
      vaultUpgradeEndsAt: null,
    };

    set((s) => ({
      cash: Money.sub(s.cash, BANK_OPEN_COST),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  openOilGas: (customName) => {
    const state = get();
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    if (Money.lt(state.cash, OIL_GAS_OPEN_COST)) return false;

    const biz: OilGasBusiness = {
      id: makeId('oil'),
      type: 'oil_gas',
      name:
        customName?.trim() ||
        (state.settings.language === 'ru' ? 'Нефтегазовая корпорация' : 'Oil & Gas Corp.'),
      createdAt: Date.now(),
      totalInvested: OIL_GAS_OPEN_COST,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      stage: 1,
      oilWells: 1,
      gasWells: 10,
      stageUpgradeEndsAt: null,
    };

    set((s) => ({
      cash: Money.sub(s.cash, OIL_GAS_OPEN_COST),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  openAirlineExpanded: (customName) => {
    const state = get();
    if (!state.settings.features.expandedEdition) return false;
    if (state.businesses.length >= getEffectiveMaxSlots(state)) return false;
    const cost = moneyFromDollars(350_000_000n);
    if (Money.lt(state.cash, cost)) return false;

    const biz: MergerBusiness = {
      id: makeId('air'),
      type: 'airline',
      name: customName?.trim() || (state.settings.language === 'ru' ? 'Авиакомпания' : 'Global Airlines'),
      createdAt: Date.now(),
      totalInvested: cost,
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      stage: 1,
      maxStage: 6,
      baseHourlyIncome: moneyFromDollars(22_000_000n),
      stageUpgradeEndsAt: null,
    };

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: [biz, ...s.businesses],
    }));
    saveToLocalStorage(get());
    return true;
  },

  unlockDealershipTier: (businessId, tier) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'dealership') return false;
    if (target.unlockedTiers.includes(tier)) return false;

    const spec = DEALERSHIP_TIERS.find((t) => t.tier === tier);
    if (!spec || Money.lt(state.cash, spec.licenseCost)) return false;

    const nextTiers = [...target.unlockedTiers, tier];
    set((s) => ({
      cash: Money.sub(s.cash, spec.licenseCost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'dealership'
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, spec.licenseCost),
              unlockedTiers: nextTiers,
              marketListings: generateDealershipListings(nextTiers, 6),
              lastMarketRefreshAt: Date.now(),
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  expandDealershipShowroom: (businessId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'dealership') return false;

    const cost = Money.mulRatio(DEALERSHIP_SHOWROOM_SLOT_COST, Math.pow(1.35, target.showroomCapacity - 4));
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'dealership'
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, cost),
              showroomCapacity: b.showroomCapacity + 2,
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  refreshDealershipMarket: (businessId) => {
    set((s) => ({
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'dealership'
          ? {
              ...b,
              marketListings: generateDealershipListings(b.unlockedTiers, 6),
              lastMarketRefreshAt: Date.now(),
            }
          : b
      ),
    }));
  },

  inspectDealershipListing: (businessId, listingId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'dealership') return false;

    const listing = target.marketListings.find((l) => l.id === listingId);
    if (!listing || listing.inspected) return false;

    const spec = DEALERSHIP_TIERS.find((t) => t.tier === listing.tier);
    if (!spec || Money.lt(state.cash, spec.inspectFee)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, spec.inspectFee),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'dealership'
          ? {
              ...b,
              marketListings: b.marketListings.map((l) =>
                l.id === listingId ? { ...l, inspected: true } : l
              ),
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyDealershipListing: (businessId, listingId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'dealership') return false;
    if (target.inventory.length >= target.showroomCapacity) return false;

    const listing = target.marketListings.find((l) => l.id === listingId);
    if (!listing || Money.lt(state.cash, listing.askingPrice)) return false;

    const needsRepair = Money.gt(listing.repairCost, Money.zero);

    set((s) => ({
      cash: Money.sub(s.cash, listing.askingPrice),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'dealership'
          ? {
              ...b,
              marketListings: b.marketListings.filter((l) => l.id !== listingId),
              inventory: [
                ...b.inventory,
                {
                  id: makeId('car'),
                  modelName: listing.modelName,
                  tier: listing.tier,
                  purchasePrice: listing.askingPrice,
                  marketValue: listing.marketValue,
                  repairCost: listing.repairCost,
                  repairDurationSec: listing.repairDurationSec,
                  status: needsRepair ? 'needs_repair' : 'ready',
                  repairEndsAt: null,
                },
              ],
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  startDealershipRepair: (businessId, carId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'dealership') return false;

    const car = target.inventory.find((c) => c.id === carId);
    if (!car || car.status !== 'needs_repair') return false;
    if (Money.lt(state.cash, car.repairCost)) return false;

    const endsAt = Date.now() + car.repairDurationSec * 1000;
    set((s) => ({
      cash: Money.sub(s.cash, car.repairCost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'dealership'
          ? {
              ...b,
              inventory: b.inventory.map((c) =>
                c.id === carId ? { ...c, status: 'repairing', repairEndsAt: endsAt } : c
              ),
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellDealershipCar: (businessId, carId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'dealership') return false;

    const car = target.inventory.find((c) => c.id === carId);
    if (!car || car.status === 'repairing') return false;

    const salePrice =
      car.status === 'ready'
        ? car.marketValue
        : Money.max(
            Money.pct(car.purchasePrice, 35),
            Money.sub(car.marketValue, Money.mulRatio(car.repairCost, 1.25))
          );

    const spentTotal =
      car.status === 'ready' ? Money.add(car.purchasePrice, car.repairCost) : car.purchasePrice;
    const netProfit = Money.sub(salePrice, spentTotal);

    set((s) => ({
      cash: Money.add(s.cash, salePrice),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'dealership'
          ? {
              ...b,
              totalEarned: Money.gt(netProfit, Money.zero)
                ? Money.add(b.totalEarned, netProfit)
                : b.totalEarned,
              inventory: b.inventory.filter((c) => c.id !== carId),
            }
          : b
      ),
      profile: {
        ...s.profile,
        stats: {
          ...s.profile.stats,
          earnedFromBusiness: Money.gt(netProfit, Money.zero)
            ? Money.add(s.profile.stats.earnedFromBusiness, netProfit)
            : s.profile.stats.earnedFromBusiness,
        },
      },
    }));
    saveToLocalStorage(get());
    return true;
  },

  expandItOffice: (businessId, addSeats) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'it' || addSeats <= 0) return false;

    const cost = getItWorkstationExpandCost(target.workstationCapacity, addSeats);
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'it'
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, cost),
              workstationCapacity: b.workstationCapacity + addSeats,
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  refreshItCandidates: (businessId) => {
    set((s) => ({
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'it'
          ? { ...b, candidatesPool: generateItCandidates(8) }
          : b
      ),
    }));
  },

  hireItEmployee: (businessId, candidateId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'it') return false;
    if (target.employees.length >= target.workstationCapacity) return false;

    const candidate = target.candidatesPool.find((c) => c.id === candidateId);
    if (!candidate) return false;

    const hireFee = Money.mulInt(candidate.hourlySalary, 2);
    if (Money.lt(state.cash, hireFee)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, hireFee),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'it'
          ? {
              ...b,
              employees: [...b.employees, candidate],
              candidatesPool: b.candidatesPool.filter((c) => c.id !== candidateId),
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  fireItEmployee: (businessId, employeeId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'it') return false;

    const emp = target.employees.find((e) => e.id === employeeId);
    if (!emp || emp.assignedContractId !== null) return false;

    set((s) => ({
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'it'
          ? { ...b, employees: b.employees.filter((e) => e.id !== employeeId) }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  startItContract: (businessId, templateId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'it') return false;

    const tpl = IT_CONTRACT_TEMPLATES.find((c) => c.id === templateId);
    if (!tpl) return false;

    const freeStaff = target.employees.filter((e) => e.assignedContractId === null);
    const chosenIds: string[] = [];
    let totalSkill = 0;

    for (const [roleKey, neededCount] of Object.entries(tpl.requiredRoles)) {
      const role = roleKey as ItRole;
      const count = neededCount ?? 0;
      const pool = freeStaff
        .filter((e) => e.role === role)
        .sort((a, b) => b.skill - a.skill);
      if (pool.length < count) return false;

      for (let i = 0; i < count; i++) {
        chosenIds.push(pool[i].id);
        totalSkill += pool[i].skill;
      }
    }

    if (totalSkill < tpl.requiredTotalSkill) return false;

    const contractId = makeId('cnt');
    const now = Date.now();
    const chosenSet = new Set(chosenIds);

    set((s) => ({
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'it'
          ? {
              ...b,
              employees: b.employees.map((e) =>
                chosenSet.has(e.id) ? { ...e, assignedContractId: contractId } : e
              ),
              activeContracts: [
                ...b.activeContracts,
                {
                  id: contractId,
                  templateId: tpl.id,
                  title: state.settings.language === 'ru' ? tpl.titleRu : tpl.titleEn,
                  requiredRoles: tpl.requiredRoles,
                  requiredTotalSkill: tpl.requiredTotalSkill,
                  payout: tpl.payout,
                  durationSec: tpl.durationSec,
                  startedAt: now,
                  endsAt: now + tpl.durationSec * 1000,
                  assignedEmployeeIds: chosenIds,
                },
              ],
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  expandFootballSquad: (businessId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'football') return false;

    const cost = Money.mulRatio(moneyFromDollars(2_500_000n), Math.pow(1.4, target.squadCapacity - 15));
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'football'
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, cost),
              squadCapacity: b.squadCapacity + 3,
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyFootballPlayer: (businessId, player) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'football') return false;
    if (target.players.length >= target.squadCapacity) return false;
    if (Money.lt(state.cash, player.marketValue)) return false;

    const nextPlayers = [...target.players, player];
    const nextRating = calculateClubRating(nextPlayers);

    set((s) => ({
      cash: Money.sub(s.cash, player.marketValue),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'football'
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, player.marketValue),
              players: nextPlayers,
              clubRating: nextRating,
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  sellFootballPlayer: (businessId, playerId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'football') return false;

    const player = target.players.find((p) => p.id === playerId);
    if (!player) return false;

    const resale = Money.pct(player.marketValue, 80);
    const nextPlayers = target.players.filter((p) => p.id !== playerId);
    const nextRating = calculateClubRating(nextPlayers);

    set((s) => ({
      cash: Money.add(s.cash, resale),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'football'
          ? { ...b, players: nextPlayers, clubRating: nextRating }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  playFootballMatch: (businessId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'football') return null;

    const league =
      FOOTBALL_LEAGUES.find((l) => l.level === target.leagueLevel) ?? FOOTBALL_LEAGUES[0];
    const diff = target.clubRating - league.targetRating;
    const winChance = Math.max(0.12, Math.min(0.92, 0.5 + diff * 0.045));
    const roll = Math.random();

    let outcome: MatchResult['outcome'] = 'loss';
    let prize: MoneyStr = Money.zero;
    let promoted = false;
    let wonSuperLeague = false;

    if (roll < winChance) {
      outcome = 'win';
      prize = league.winPrize;
      if (target.leagueLevel < 5 && target.clubRating >= league.targetRating) {
        promoted = true;
      } else if (target.leagueLevel === 5) {
        wonSuperLeague = true;
      }
    } else if (roll < winChance + 0.2) {
      outcome = 'draw';
      prize = Money.pct(league.winPrize, 35);
    }

    set((s) => ({
      cash: Money.add(s.cash, prize),
      businesses: s.businesses.map((b) => {
        if (b.id !== businessId || b.type !== 'football') return b;
        const nextPlayers =
          outcome === 'win' && b.players.length > 0
            ? b.players.map((p, idx) =>
                idx === Math.floor(Math.random() * b.players.length)
                  ? { ...p, rating: Math.min(99, p.rating + 1) }
                  : p
              )
            : b.players;
        return {
          ...b,
          leagueLevel: promoted ? Math.min(5, b.leagueLevel + 1) : b.leagueLevel,
          superLeagueWon: b.superLeagueWon || wonSuperLeague,
          players: nextPlayers,
          clubRating: calculateClubRating(nextPlayers),
          totalEarned: Money.add(b.totalEarned, prize),
        };
      }),
      profile: {
        ...s.profile,
        stats: {
          ...s.profile.stats,
          earnedFromBusiness: Money.add(s.profile.stats.earnedFromBusiness, prize),
        },
      },
    }));
    saveToLocalStorage(get());

    return { played: true, outcome, prize, promoted, wonSuperLeague };
  },

  signFootballSponsor: (businessId, sponsorId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'football') return false;

    const offer = FOOTBALL_SPONSORS.find((sp) => sp.id === sponsorId);
    if (!offer || target.clubRating < offer.minRating) return false;

    set((s) => ({
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'football'
          ? {
              ...b,
              activeSponsor: {
                id: offer.id,
                brandName: offer.brandName,
                hourlyIncome: offer.hourlyIncome,
                endsAt: Date.now() + offer.durationSec * 1000,
              },
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  setBankRates: (businessId, depositRate, creditRate) => {
    const dep = Math.max(5.0, Math.min(10.0, Number(depositRate.toFixed(1))));
    const cred = Math.max(6.0, Math.min(14.0, Number(creditRate.toFixed(1))));
    set((s) => ({
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'bank'
          ? { ...b, depositRate: dep, creditRate: cred }
          : b
      ),
    }));
  },

  startBankVaultUpgrade: (businessId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'bank') return false;
    if (target.vaultLevel >= BANK_MAX_VAULT_LEVEL || target.vaultUpgradeEndsAt !== null) {
      return false;
    }

    const { cost, durationSec } = getBankVaultUpgradeSpec(target.vaultLevel);
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'bank'
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, cost),
              vaultUpgradeEndsAt: Date.now() + durationSec * 1000,
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyOilGasWells: (businessId, kind, qty) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'oil_gas' || qty <= 0) return false;

    const unit = kind === 'oil' ? OIL_WELL_PRICE : GAS_WELL_PRICE;
    const cost = Money.mulInt(unit, qty);
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'oil_gas'
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, cost),
              oilWells: kind === 'oil' ? b.oilWells + qty : b.oilWells,
              gasWells: kind === 'gas' ? b.gasWells + qty : b.gasWells,
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  buyMissingWellsForNextStage: (businessId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'oil_gas' || target.stage >= OIL_GAS_MAX_STAGE) return false;

    const req = getOilGasContractRequirements(target.stage);
    const oilNeed = Math.max(0, req.requiredOilWells - target.oilWells);
    const gasNeed = Math.max(0, req.requiredGasWells - target.gasWells);
    if (oilNeed === 0 && gasNeed === 0) return false;

    const totalCost = Money.add(
      Money.mulInt(OIL_WELL_PRICE, oilNeed),
      Money.mulInt(GAS_WELL_PRICE, gasNeed)
    );
    if (Money.lt(state.cash, totalCost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, totalCost),
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'oil_gas'
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, totalCost),
              oilWells: b.oilWells + oilNeed,
              gasWells: b.gasWells + gasNeed,
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  startOilGasStageUpgrade: (businessId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (!target || target.type !== 'oil_gas') return false;
    if (target.stage >= OIL_GAS_MAX_STAGE || target.stageUpgradeEndsAt !== null) return false;

    const req = getOilGasContractRequirements(target.stage);
    if (target.oilWells < req.requiredOilWells || target.gasWells < req.requiredGasWells) {
      return false;
    }

    set((s) => ({
      businesses: s.businesses.map((b) =>
        b.id === businessId && b.type === 'oil_gas'
          ? { ...b, stageUpgradeEndsAt: Date.now() + req.durationSec * 1000 }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },

  executeCorporateMerger: (mergerId) => {
    const state = get();
    const evalItem = evaluateAllMergers(state).find((m) => m.id === mergerId);
    if (!evalItem || !evalItem.canMerge) return false;
    if (Money.lt(state.cash, evalItem.cashFee)) return false;

    const consumedSet = new Set(evalItem.consumedBusinessIds);
    const absorbedInvested = Money.sum(
      state.businesses.filter((b) => consumedSet.has(b.id)).map((b) => b.totalInvested)
    );

    const merged: MergerBusiness = {
      id: makeId(mergerId),
      type: mergerId,
      name: state.settings.language === 'ru' ? evalItem.nameRu : evalItem.nameEn,
      createdAt: Date.now(),
      totalInvested: Money.add(absorbedInvested, evalItem.cashFee),
      totalEarned: Money.zero,
      taxFrozen: false,
      incomeBoostUntil: 0,
      incomeBoostMultiplier: 1,
      stage: 1,
      maxStage: evalItem.maxStage,
      baseHourlyIncome: evalItem.baseHourlyIncome,
      stageUpgradeEndsAt: null,
    };

    set((s) => ({
      cash: Money.sub(s.cash, evalItem.cashFee),
      businesses: [merged, ...s.businesses.filter((b) => !consumedSet.has(b.id))],
    }));
    saveToLocalStorage(get());
    return true;
  },

  startMergerStageUpgrade: (businessId) => {
    const state = get();
    const target = state.businesses.find((b) => b.id === businessId);
    if (
      !target ||
      (target.type !== 'clothing_brand' &&
        target.type !== 'space_agency' &&
        target.type !== 'holding' &&
        target.type !== 'airline' &&
        target.type !== 'hotel')
    ) {
      return false;
    }
    if (target.stage >= target.maxStage || target.stageUpgradeEndsAt !== null) return false;

    const { cost, durationSec } = getMergerStageUpgradeSpec(target.type, target.stage);
    if (Money.lt(state.cash, cost)) return false;

    set((s) => ({
      cash: Money.sub(s.cash, cost),
      businesses: s.businesses.map((b) =>
        b.id === businessId &&
        (b.type === 'clothing_brand' ||
          b.type === 'space_agency' ||
          b.type === 'holding' ||
          b.type === 'airline' ||
          b.type === 'hotel')
          ? {
              ...b,
              totalInvested: Money.add(b.totalInvested, cost),
              stageUpgradeEndsAt: Date.now() + durationSec * 1000,
            }
          : b
      ),
    }));
    saveToLocalStorage(get());
    return true;
  },
});
