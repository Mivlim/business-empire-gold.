// src/core/engine.ts
import { Money, moneyFromDollars, moneyToApproxNumber, type MoneyStr } from './bigMoney';
import type {
  BankBusiness,
  BusinessEntity,
  GameState,
  InsigniaId,
  NetWorthBreakdown,
  OfflineReport,
  OilGasBusiness,
} from '../types/game';

export const MARKET_TICK_INTERVAL_MS = 15_000;
export const MAX_OFFLINE_SEC = 7 * 24 * 3600;
export const CLOCK_ROLLBACK_TOLERANCE_MS = 60_000;
export const TAX_FREEZE_WINDOW_MS = 72 * 3600 * 1000;

export const INSIGNIA_THRESHOLDS = {
  richmanNetWorth: moneyFromDollars(1_000_000n),
  businessEmpireEarned: moneyFromDollars(100_000_000_000_000n),
  monopolyNetWorth: moneyFromDollars(500_000_000_000_000n),
  theOwnerNetWorth: moneyFromDollars(5_000_000_000_000_000n),
};

export function calculateBankMetrics(bank: BankBusiness): {
  hourlyNetIncome: MoneyStr;
  vaultHourlyFlow: MoneyStr;
} {
  const depositAppeal = Math.max(0, (bank.depositRate - 4.5) * 0.045);
  const creditPenalty = Math.max(0, (bank.creditRate - 7.0) * 0.018);
  const netGrowthRatio = depositAppeal - creditPenalty;

  const vaultHourlyFlow = Money.mulRatio(bank.vaultCapacity, netGrowthRatio);

  const creditUtilization = Math.max(
    0.15,
    Math.min(0.85, 0.82 - Math.max(0, bank.creditRate - 9.6) * 0.08)
  );

  const effectiveCreditYield = (bank.creditRate / 100) * creditUtilization * 0.014;
  const effectiveDepositCost = (bank.depositRate / 100) * 0.0085;

  const grossCreditIncome = Money.mulRatio(bank.vaultBalance, effectiveCreditYield);
  const depositExpense = Money.mulRatio(bank.vaultBalance, effectiveDepositCost);

  return {
    hourlyNetIncome: Money.sub(grossCreditIncome, depositExpense),
    vaultHourlyFlow,
  };
}

export function calculateOilGasHourlyIncome(oil: OilGasBusiness): MoneyStr {
  const oilPerWell = moneyFromDollars(95_000n);
  const gasPerWell = moneyFromDollars(14_000n);
  const stageMultiplier = 1 + (oil.stage - 1) * 0.025;
  const raw = Money.add(
    Money.mulInt(oilPerWell, oil.oilWells),
    Money.mulInt(gasPerWell, oil.gasWells)
  );
  return Money.mulRatio(raw, stageMultiplier);
}

export function calculateBusinessHourlyNet(biz: BusinessEntity, nowMs: number): MoneyStr {
  if (biz.taxFrozen) return Money.zero;

  let base: MoneyStr = Money.zero;

  switch (biz.type) {
    case 'shop':
    case 'factory': {
      const factor = Math.pow(1.48, Math.max(0, biz.upgrade.level - 1));
      base = Money.mulRatio(biz.upgrade.baseHourlyIncome, factor);
      break;
    }
    case 'taxi':
    case 'shipping': {
      base = Money.sum(biz.vehicles.map((v) => v.hourlyIncome));
      break;
    }
    case 'construction':
    case 'dealership': {
      base = Money.zero;
      break;
    }
    case 'it': {
      const totalSalaries = Money.sum(biz.employees.map((e) => e.hourlySalary));
      base = Money.neg(totalSalaries);
      break;
    }
    case 'football': {
      if (biz.activeSponsor && biz.activeSponsor.endsAt > nowMs) {
        base = biz.activeSponsor.hourlyIncome;
      }
      break;
    }
    case 'bank': {
      base = calculateBankMetrics(biz).hourlyNetIncome;
      break;
    }
    case 'oil_gas': {
      base = calculateOilGasHourlyIncome(biz);
      break;
    }
    case 'clothing_brand':
    case 'space_agency':
    case 'holding':
    case 'airline':
    case 'hotel': {
      const stageFactor = Math.pow(1.65, Math.max(0, biz.stage - 1));
      base = Money.mulRatio(biz.baseHourlyIncome, stageFactor);
      break;
    }
  }

  if (biz.incomeBoostUntil > nowMs && Money.gt(base, Money.zero)) {
    return Money.mulRatio(base, biz.incomeBoostMultiplier);
  }
  return base;
}

export function calculateHourlyDividends(state: GameState): MoneyStr {
  let total = Money.zero;
  for (const stock of Object.values(state.investing.stocks)) {
    if (stock.ownedShares <= 0) continue;
    const positionValue = Money.mulInt(stock.currentPrice, stock.ownedShares);
    const hourlyDiv = Money.pct(positionValue, stock.dividendPercentPerHour);
    total = Money.add(total, hourlyDiv);
  }
  return total;
}

export function calculateHourlyRent(state: GameState): MoneyStr {
  let total = Money.zero;
  for (const prop of Object.values(state.investing.realEstate)) {
    total = Money.add(total, Money.mulRatio(prop.baseHourlyRent, prop.rentMultiplier));
  }
  return total;
}

export function calculateTotalHourlyNet(state: GameState, nowMs: number): MoneyStr {
  const bizSum = Money.sum(state.businesses.map((b) => calculateBusinessHourlyNet(b, nowMs)));
  const divSum = calculateHourlyDividends(state);
  const rentSum = calculateHourlyRent(state);
  return Money.add(Money.add(bizSum, divSum), rentSum);
}

export function calculateNetWorthBreakdown(state: GameState): NetWorthBreakdown {
  const cash = Money.max(Money.zero, state.cash);

  const businesses = Money.sum(
    state.businesses.map((b) => {
      if (b.type === 'bank') {
        return Money.add(b.totalInvested, Money.pct(b.vaultBalance, 10));
      }
      return b.totalInvested;
    })
  );

  const stocks = Money.sum(
    Object.values(state.investing.stocks).map((s) => Money.mulInt(s.currentPrice, s.ownedShares))
  );

  const realEstate = Money.sum(
    Object.values(state.investing.realEstate).map((r) => r.purchasePrice)
  );

  const vehiclesAndIslands = Money.sum([
    ...state.items.cars.map((i) => i.purchasePrice),
    ...state.items.aircrafts.map((i) => i.purchasePrice),
    ...state.items.yachts.map((i) => i.purchasePrice),
    ...state.items.islands.map((i) => i.purchasePrice),
  ]);

  const nonNftCollections = Money.sum([
    ...state.items.collections.coins.map((i) => i.purchasePrice),
    ...state.items.collections.paintings.map((i) => i.purchasePrice),
    ...state.items.collections.jewels.map((i) => i.purchasePrice),
    ...state.items.collections.stamps.map((i) => i.purchasePrice),
    ...state.items.collections.unique.map((i) => i.purchasePrice),
  ]);

  const cryptoValue = Money.sum(
    Object.values(state.investing.crypto).map((c) => Money.mulRatio(c.currentPrice, c.ownedAmount))
  );
  const nftValue = Money.sum(state.items.collections.nft.map((i) => i.purchasePrice));
  const cryptoAndNft = Money.add(cryptoValue, nftValue);

  const total = Money.sum([
    cash,
    businesses,
    stocks,
    realEstate,
    vehiclesAndIslands,
    nonNftCollections,
    cryptoAndNft,
  ]);

  return {
    cash,
    businesses,
    stocks,
    realEstate,
    vehiclesAndIslands,
    collections: nonNftCollections,
    cryptoAndNft,
    total,
  };
}

export function evaluateInsignias(
  state: GameState,
  nowMs: number
): Record<InsigniaId, number | null> {
  const next = { ...state.profile.unlockedInsignias };
  const nw = calculateNetWorthBreakdown(state);

  if (!next.richman && Money.gte(nw.total, INSIGNIA_THRESHOLDS.richmanNetWorth)) {
    next.richman = nowMs;
  }

  if (!next.investor) {
    const stockList = Object.values(state.investing.stocks);
    const allBoughtOut =
      stockList.length > 0 && stockList.every((s) => s.ownedShares >= s.totalShares);
    const hasHolding = state.businesses.some((b) => b.type === 'holding');
    if (allBoughtOut && hasHolding) {
      next.investor = nowMs;
    }
  }

  if (
    !next.business_empire &&
    Money.gte(state.profile.stats.earnedFromBusiness, INSIGNIA_THRESHOLDS.businessEmpireEarned)
  ) {
    next.business_empire = nowMs;
  }

  if (!next.monopoly) {
    const hasHolding = state.businesses.some((b) => b.type === 'holding');
    const hasOilMax = state.businesses.some((b) => b.type === 'oil_gas' && b.stage >= 63);
    if (Money.gte(nw.total, INSIGNIA_THRESHOLDS.monopolyNetWorth) && (hasHolding || hasOilMax)) {
      next.monopoly = nowMs;
    }
  }

  if (!next.the_owner && Money.gte(nw.total, INSIGNIA_THRESHOLDS.theOwnerNetWorth)) {
    next.the_owner = nowMs;
  }

  return next;
}

function stepMarketPrice(
  current: MoneyStr,
  minPrice: MoneyStr,
  maxPrice: MoneyStr,
  wavePhase: number,
  waveSpeed: number,
  volatility: number
): { nextPrice: MoneyStr; nextPhase: number } {
  const nextPhase = (wavePhase + waveSpeed) % (Math.PI * 2);
  const minN = moneyToApproxNumber(minPrice);
  const maxN = moneyToApproxNumber(maxPrice);
  const currN = moneyToApproxNumber(current);
  const span = Math.max(0.01, maxN - minN);

  const waveTarget = minN + span * (0.5 + 0.38 * Math.sin(nextPhase));
  const pull = (waveTarget - currN) * 0.14;
  const noise = (Math.random() * 2 - 1) * span * volatility;
  const clamped = Math.max(minN, Math.min(maxN, currN + pull + noise));

  return {
    nextPrice: moneyFromDollars(clamped),
    nextPhase,
  };
}

export function tickMarkets(state: GameState, nowMs: number): GameState['investing'] {
  const nextStocks = { ...state.investing.stocks };
  for (const [id, stock] of Object.entries(nextStocks)) {
    const { nextPrice, nextPhase } = stepMarketPrice(
      stock.currentPrice,
      stock.minPrice,
      stock.maxPrice,
      stock.wavePhase,
      stock.waveSpeed,
      0.035
    );
    const history = [...stock.priceHistory, moneyToApproxNumber(nextPrice)].slice(-60);
    nextStocks[id] = {
      ...stock,
      currentPrice: nextPrice,
      wavePhase: nextPhase,
      priceHistory: history,
    };
  }

  const nextCrypto = { ...state.investing.crypto };
  for (const [id, coin] of Object.entries(nextCrypto)) {
    const { nextPrice, nextPhase } = stepMarketPrice(
      coin.currentPrice,
      coin.minPrice,
      coin.maxPrice,
      coin.wavePhase,
      coin.waveSpeed,
      coin.volatility
    );
    const history = [...coin.priceHistory, moneyToApproxNumber(nextPrice)].slice(-60);
    nextCrypto[id] = {
      ...coin,
      currentPrice: nextPrice,
      wavePhase: nextPhase,
      priceHistory: history,
    };
  }

  return {
    ...state.investing,
    stocks: nextStocks,
    crypto: nextCrypto,
    lastMarketTickAt: nowMs,
  };
}

export interface TickOutcome {
  state: GameState;
  businessDelta: MoneyStr;
  dividendsDelta: MoneyStr;
  rentDelta: MoneyStr;
  retiredVehicles: number;
  completedProjects: number;
  completedContracts: number;
}

export function simulateStep(state: GameState, deltaSeconds: number, nowMs: number): TickOutcome {
  if (deltaSeconds <= 0) {
    return {
      state,
      businessDelta: Money.zero,
      dividendsDelta: Money.zero,
      rentDelta: Money.zero,
      retiredVehicles: 0,
      completedProjects: 0,
      completedContracts: 0,
    };
  }

  const hourFraction = deltaSeconds / 3600;
  let businessDelta = Money.zero;
  let retiredVehicles = 0;
  let completedProjects = 0;
  let completedContracts = 0;

  const updatedBusinesses: BusinessEntity[] = state.businesses.map((biz) => {
    const hourlyNet = calculateBusinessHourlyNet(biz, nowMs);
    const stepCash = Money.mulRatio(hourlyNet, hourFraction);
    businessDelta = Money.add(businessDelta, stepCash);

    let nextBiz: BusinessEntity = {
      ...biz,
      totalEarned: Money.gt(stepCash, Money.zero)
        ? Money.add(biz.totalEarned, stepCash)
        : biz.totalEarned,
    };

    switch (nextBiz.type) {
      case 'shop':
      case 'factory': {
        if (
          nextBiz.upgrade.upgradeEndsAt !== null &&
          nowMs >= nextBiz.upgrade.upgradeEndsAt &&
          nextBiz.upgrade.pendingLevel !== null
        ) {
          nextBiz = {
            ...nextBiz,
            upgrade: {
              ...nextBiz.upgrade,
              level: nextBiz.upgrade.pendingLevel,
              upgradeEndsAt: null,
              pendingLevel: null,
            },
          };
        }
        break;
      }

      case 'taxi':
      case 'shipping': {
        const surviving = [];
        for (const v of nextBiz.vehicles) {
          const drivenKm = v.kmPerHour * hourFraction;
          const remainingKm = v.remainingKm - drivenKm;
          if (remainingKm > 0) {
            surviving.push({ ...v, remainingKm });
          } else {
            retiredVehicles += 1;
          }
        }
        nextBiz = { ...nextBiz, vehicles: surviving };
        break;
      }

      case 'construction': {
        const ongoing = [];
        let payoutSum = Money.zero;
        let profitSum = Money.zero;
        for (const p of nextBiz.activeProjects) {
          if (nowMs >= p.endsAt) {
            payoutSum = Money.add(payoutSum, p.payout);
            profitSum = Money.add(profitSum, Money.sub(p.payout, p.cost));
            completedProjects += 1;
          } else {
            ongoing.push(p);
          }
        }
        if (Money.gt(payoutSum, Money.zero)) {
          businessDelta = Money.add(businessDelta, payoutSum);
          nextBiz = {
            ...nextBiz,
            activeProjects: ongoing,
            completedProfit: Money.add(nextBiz.completedProfit, profitSum),
            totalEarned: Money.add(nextBiz.totalEarned, payoutSum),
          };
        }
        break;
      }

      case 'dealership': {
        const nextInv = nextBiz.inventory.map((car) => {
          if (car.status === 'repairing' && car.repairEndsAt !== null && nowMs >= car.repairEndsAt) {
            return { ...car, status: 'ready' as const, repairEndsAt: null };
          }
          return car;
        });
        nextBiz = { ...nextBiz, inventory: nextInv };
        break;
      }

      case 'it': {
        const remainingContracts = [];
        const freedEmployeeIds = new Set<string>();
        let payoutSum = Money.zero;
        let bizCompleted = 0;

        for (const contract of nextBiz.activeContracts) {
          if (nowMs >= contract.endsAt) {
            payoutSum = Money.add(payoutSum, contract.payout);
            contract.assignedEmployeeIds.forEach((id) => freedEmployeeIds.add(id));
            bizCompleted += 1;
            completedContracts += 1;
          } else {
            remainingContracts.push(contract);
          }
        }

        if (bizCompleted > 0) {
          businessDelta = Money.add(businessDelta, payoutSum);
          nextBiz = {
            ...nextBiz,
            activeContracts: remainingContracts,
            employees: nextBiz.employees.map((e) =>
              freedEmployeeIds.has(e.id) ? { ...e, assignedContractId: null } : e
            ),
            totalEarned: Money.add(nextBiz.totalEarned, payoutSum),
          };
        }
        break;
      }

      case 'football': {
        if (nextBiz.activeSponsor && nowMs >= nextBiz.activeSponsor.endsAt) {
          nextBiz = { ...nextBiz, activeSponsor: null };
        }
        break;
      }

      case 'bank': {
        const { vaultHourlyFlow } = calculateBankMetrics(nextBiz);
        const vaultDelta = Money.mulRatio(vaultHourlyFlow, hourFraction);
        const nextVault = Money.min(
          nextBiz.vaultCapacity,
          Money.max(Money.zero, Money.add(nextBiz.vaultBalance, vaultDelta))
        );
        let nextLevel = nextBiz.vaultLevel;
        let nextCap = nextBiz.vaultCapacity;
        let nextUpgradeEnd = nextBiz.vaultUpgradeEndsAt;

        if (nextUpgradeEnd !== null && nowMs >= nextUpgradeEnd) {
          nextLevel = Math.min(35, nextLevel + 1);
          nextCap = Money.mulRatio(nextCap, 1.42);
          nextUpgradeEnd = null;
        }

        nextBiz = {
          ...nextBiz,
          vaultBalance: nextVault,
          vaultLevel: nextLevel,
          vaultCapacity: nextCap,
          vaultUpgradeEndsAt: nextUpgradeEnd,
        };
        break;
      }

      case 'oil_gas': {
        if (nextBiz.stageUpgradeEndsAt !== null && nowMs >= nextBiz.stageUpgradeEndsAt) {
          nextBiz = {
            ...nextBiz,
            stage: Math.min(63, nextBiz.stage + 1),
            stageUpgradeEndsAt: null,
          };
        }
        break;
      }

      case 'clothing_brand':
      case 'space_agency':
      case 'holding':
      case 'airline':
      case 'hotel': {
        if (nextBiz.stageUpgradeEndsAt !== null && nowMs >= nextBiz.stageUpgradeEndsAt) {
          nextBiz = {
            ...nextBiz,
            stage: Math.min(nextBiz.maxStage, nextBiz.stage + 1),
            stageUpgradeEndsAt: null,
          };
        }
        break;
      }
    }

    return nextBiz;
  });

  const dividendsDelta = Money.mulRatio(calculateHourlyDividends(state), hourFraction);
  const rentDelta = Money.mulRatio(calculateHourlyRent(state), hourFraction);
  const totalCashDelta = Money.add(Money.add(businessDelta, dividendsDelta), rentDelta);

  let nextExpanded = state.expanded;
  let finalBusinesses = updatedBusinesses;
  if (state.settings.features.expandedEdition) {
    const taxableIncome = Money.add(Money.max(Money.zero, businessDelta), rentDelta);
    const newTax = Money.pct(taxableIncome, 10);
    const taxesOwed = Money.add(state.expanded.taxesOwed, newTax);
    const overdue =
      Money.gt(taxesOwed, Money.zero) &&
      nowMs - state.expanded.taxCycleStartedAt > TAX_FREEZE_WINDOW_MS;

    nextExpanded = { ...state.expanded, taxesOwed };
    if (overdue) {
      finalBusinesses = updatedBusinesses.map((b) => ({ ...b, taxFrozen: true }));
    }
  }

  const activeBooster =
    state.earnings.activeBooster && nowMs < state.earnings.activeBooster.expiresAt
      ? state.earnings.activeBooster
      : null;

  const nextInvesting =
    nowMs - state.investing.lastMarketTickAt >= MARKET_TICK_INTERVAL_MS
      ? tickMarkets(state, nowMs)
      : state.investing;

  const intermediateState: GameState = {
    ...state,
    cash: Money.add(state.cash, totalCashDelta),
    businesses: finalBusinesses,
    investing: nextInvesting,
    earnings: { ...state.earnings, activeBooster },
    expanded: nextExpanded,
    profile: {
      ...state.profile,
      stats: {
        ...state.profile.stats,
        playTimeSec: state.profile.stats.playTimeSec + deltaSeconds,
        earnedFromBusiness: Money.gt(businessDelta, Money.zero)
          ? Money.add(state.profile.stats.earnedFromBusiness, businessDelta)
          : state.profile.stats.earnedFromBusiness,
        earnedFromDividends: Money.add(state.profile.stats.earnedFromDividends, dividendsDelta),
        earnedFromRent: Money.add(state.profile.stats.earnedFromRent, rentDelta),
      },
    },
    meta: {
      ...state.meta,
      lastTickAt: nowMs,
      trustedElapsedSec: state.meta.trustedElapsedSec + deltaSeconds,
    },
  };

  const unlockedInsignias = evaluateInsignias(intermediateState, nowMs);

  return {
    state: {
      ...intermediateState,
      profile: {
        ...intermediateState.profile,
        unlockedInsignias,
      },
    },
    businessDelta,
    dividendsDelta,
    rentDelta,
    retiredVehicles,
    completedProjects,
    completedContracts,
  };
}

export function processOfflineProgress(
  state: GameState,
  nowMs: number
): { nextState: GameState; report: OfflineReport | null } {
  const rawDeltaMs = nowMs - state.meta.lastTickAt;

  if (rawDeltaMs < -CLOCK_ROLLBACK_TOLERANCE_MS) {
    const report: OfflineReport = {
      elapsedSec: 0,
      clockTampered: true,
      netCashDelta: Money.zero,
      businessDelta: Money.zero,
      dividendsEarned: Money.zero,
      rentEarned: Money.zero,
      retiredVehiclesCount: 0,
      completedProjectsCount: 0,
      completedContractsCount: 0,
    };
    return {
      nextState: {
        ...state,
        meta: {
          ...state.meta,
          lastTickAt: nowMs,
          lastSavedAt: nowMs,
          clockTamperDetected: true,
        },
        pendingOfflineReport: report,
      },
      report,
    };
  }

  const clampedSec = Math.min(MAX_OFFLINE_SEC, Math.floor(rawDeltaMs / 1000));
  if (clampedSec < 1) {
    return { nextState: state, report: null };
  }

  let current = state;
  let totalBiz = Money.zero;
  let totalDiv = Money.zero;
  let totalRent = Money.zero;
  let totalRetired = 0;
  let totalProjects = 0;
  let totalContracts = 0;

  const CHUNK_SEC = 600;
  let remaining = clampedSec;
  let simulatedClock = state.meta.lastTickAt;

  while (remaining > 0) {
    const step = Math.min(CHUNK_SEC, remaining);
    simulatedClock += step * 1000;
    const out = simulateStep(current, step, simulatedClock);
    current = out.state;
    totalBiz = Money.add(totalBiz, out.businessDelta);
    totalDiv = Money.add(totalDiv, out.dividendsDelta);
    totalRent = Money.add(totalRent, out.rentDelta);
    totalRetired += out.retiredVehicles;
    totalProjects += out.completedProjects;
    totalContracts += out.completedContracts;
    remaining -= step;
  }

  const netCashDelta = Money.add(Money.add(totalBiz, totalDiv), totalRent);
  const showModal = clampedSec >= 60;

  const report: OfflineReport | null = showModal
    ? {
        elapsedSec: clampedSec,
        clockTampered: false,
        netCashDelta,
        businessDelta: totalBiz,
        dividendsEarned: totalDiv,
        rentEarned: totalRent,
        retiredVehiclesCount: totalRetired,
        completedProjectsCount: totalProjects,
        completedContractsCount: totalContracts,
      }
    : null;

  return {
    nextState: {
      ...current,
      meta: {
        ...current.meta,
        lastTickAt: nowMs,
        clockTamperDetected: false,
      },
      pendingOfflineReport: report,
    },
    report,
  };
}
