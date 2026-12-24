// src/data/businessesAdvanced.ts
import { Money, moneyFromDollars, type MoneyStr } from '../core/bigMoney';
import { calculateNetWorthBreakdown } from '../core/engine';
import type {
  BankBusiness,
  CarPriceTier,
  ConstructionBusiness,
  DealershipListing,
  FactoryBusiness,
  FootballPlayer,
  GameState,
  ItEmployee,
  ItRole,
  ShippingBusiness,
  ShopBusiness,
} from '../types/game';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const DEALERSHIP_OPEN_COST = moneyFromDollars(320_000n);
export const DEALERSHIP_SHOWROOM_SLOT_COST = moneyFromDollars(180_000n);

export interface CarTierSpec {
  tier: CarPriceTier;
  nameRu: string;
  nameEn: string;
  licenseCost: MoneyStr;
  inspectFee: MoneyStr;
  minMarketUsd: number;
  maxMarketUsd: number;
  models: string[];
}

export const DEALERSHIP_TIERS: CarTierSpec[] = [
  { tier: 'budget', nameRu: 'Бюджетный класс', nameEn: 'Budget Class', licenseCost: Money.zero, inspectFee: moneyFromDollars(850n), minMarketUsd: 12_000, maxMarketUsd: 38_000, models: ['Folks Golf VII', 'Toyoda Corolla', 'Kia Ceed GT', 'Mazda 3 Turbo', 'Honde Civic'] },
  { tier: 'mid', nameRu: 'Бизнес и спорт', nameEn: 'Business & Sport', licenseCost: moneyFromDollars(450_000n), inspectFee: moneyFromDollars(3_500n), minMarketUsd: 55_000, maxMarketUsd: 165_000, models: ['DMW M3 Comp', 'Mercedez C63', 'Oudi RS6 Avant', 'Nizzan GT-R', 'Supra A80 RZ'] },
  { tier: 'luxury', nameRu: 'Премиум и люкс', nameEn: 'Luxury Class', licenseCost: moneyFromDollars(3_200_000n), inspectFee: moneyFromDollars(18_000n), minMarketUsd: 240_000, maxMarketUsd: 780_000, models: ['Porche 911 GT3', 'Bentlay Continental', 'Rolce Cullinan', 'Aston DBS', 'Maybakh S680'] },
  { tier: 'supercar', nameRu: 'Суперкары', nameEn: 'Supercars', licenseCost: moneyFromDollars(22_000_000n), inspectFee: moneyFromDollars(95_000n), minMarketUsd: 1_200_000, maxMarketUsd: 4_800_000, models: ['Ferrary SF90', 'Lamborgini Revuelto', 'McLarin 765LT', 'Porche 918 Spyder', 'Ferrary LaF'] },
  { tier: 'hypercar', nameRu: 'Гиперкары', nameEn: 'Hypercars', licenseCost: moneyFromDollars(140_000_000n), inspectFee: moneyFromDollars(550_000n), minMarketUsd: 8_500_000, maxMarketUsd: 32_000_000, models: ['Bugati Chiron SS', 'Koenigseg Jesko', 'Pagani Utopia', 'Bugati La Voiture', 'Aston Valkyrie'] },
];

export function generateDealershipListings(
  unlockedTiers: CarPriceTier[],
  count = 6
): DealershipListing[] {
  const allowed = DEALERSHIP_TIERS.filter((t) => unlockedTiers.includes(t.tier));
  const pool = allowed.length > 0 ? allowed : [DEALERSHIP_TIERS[0]];

  return Array.from({ length: count }, () => {
    const spec = pick(pool);
    const marketUsd = randInt(spec.minMarketUsd, spec.maxMarketUsd);
    const isLemon = Math.random() < 0.32;
    const damage = {
      engine: isLemon ? randInt(45, 95) : randInt(0, 35),
      body: isLemon ? randInt(35, 85) : randInt(0, 30),
      suspension: isLemon ? randInt(30, 80) : randInt(0, 30),
      electronics: isLemon ? randInt(25, 75) : randInt(0, 25),
    };

    const avgDamage = (damage.engine + damage.body + damage.suspension + damage.electronics) / 4;
    const repairUsd = Math.round(marketUsd * ((avgDamage / 100) * 0.48));
    const askingRatio = isLemon ? 0.68 + Math.random() * 0.20 : 0.64 + Math.random() * 0.22;
    const askingUsd = Math.round(marketUsd * askingRatio);

    return {
      id: makeUid('lot'),
      modelName: pick(spec.models),
      tier: spec.tier,
      askingPrice: moneyFromDollars(askingUsd),
      marketValue: moneyFromDollars(marketUsd),
      damage,
      repairCost: moneyFromDollars(repairUsd),
      repairDurationSec: Math.max(45, Math.round(60 + avgDamage * 4.5)),
      inspected: false,
    };
  });
}

export const IT_OPEN_COST = moneyFromDollars(420_000n);

export interface ItRoleMeta {
  role: ItRole;
  nameRu: string;
  nameEn: string;
  minSkill: number;
  maxSkill: number;
  minHourlyUsd: number;
  maxHourlyUsd: number;
}

export const IT_ROLES: ItRoleMeta[] = [
  { role: 'junior', nameRu: 'Junior Dev', nameEn: 'Junior Dev', minSkill: 18, maxSkill: 45, minHourlyUsd: 2_800, maxHourlyUsd: 6_500 },
  { role: 'middle', nameRu: 'Middle Dev', nameEn: 'Middle Dev', minSkill: 46, maxSkill: 74, minHourlyUsd: 9_500, maxHourlyUsd: 21_000 },
  { role: 'senior', nameRu: 'Senior Dev', nameEn: 'Senior Dev', minSkill: 75, maxSkill: 99, minHourlyUsd: 28_000, maxHourlyUsd: 68_000 },
  { role: 'designer', nameRu: 'Дизайнер', nameEn: 'Designer', minSkill: 35, maxSkill: 95, minHourlyUsd: 8_000, maxHourlyUsd: 34_000 },
  { role: 'qa', nameRu: 'Тестировщик', nameEn: 'QA Engineer', minSkill: 30, maxSkill: 92, minHourlyUsd: 6_500, maxHourlyUsd: 26_000 },
  { role: 'teamlead', nameRu: 'Тимлид', nameEn: 'Team Lead', minSkill: 80, maxSkill: 100, minHourlyUsd: 45_000, maxHourlyUsd: 110_000 },
];

const FIRST_NAMES = ['Алексей', 'Дмитрий', 'Мария', 'Анна', 'Сергей', 'Елена', 'Иван', 'Кирилл', 'Ольга', 'Максим', 'Артём', 'Дарья'];
const LAST_INITIALS = ['К.', 'С.', 'В.', 'М.', 'П.', 'Н.', 'Р.', 'Т.', 'Л.', 'Г.'];

export function generateItCandidates(count = 8): ItEmployee[] {
  return Array.from({ length: count }, () => {
    const meta = pick(IT_ROLES);
    const skill = randInt(meta.minSkill, meta.maxSkill);
    const skillRatio = (skill - meta.minSkill) / Math.max(1, meta.maxSkill - meta.minSkill);
    const jitter = 0.8 + Math.random() * 0.45;
    const hourly = Math.round(
      (meta.minHourlyUsd + (meta.maxHourlyUsd - meta.minHourlyUsd) * skillRatio) * jitter
    );

    return {
      id: makeUid('emp'),
      name: `${pick(FIRST_NAMES)} ${pick(LAST_INITIALS)}`,
      role: meta.role,
      skill,
      hourlySalary: moneyFromDollars(hourly),
      assignedContractId: null,
    };
  });
}

export function getItWorkstationExpandCost(currentCapacity: number, addSeats: number): MoneyStr {
  const perSeat = moneyFromDollars(45_000n);
  const scale = 1 + Math.floor(currentCapacity / 10) * 0.45;
  return Money.mulInt(Money.mulRatio(perSeat, scale), addSeats);
}

export interface ItContractTemplate {
  id: string;
  titleRu: string;
  titleEn: string;
  requiredRoles: Partial<Record<ItRole, number>>;
  requiredTotalSkill: number;
  payout: MoneyStr;
  durationSec: number;
}

export const IT_CONTRACT_TEMPLATES: ItContractTemplate[] = [
  { id: 'it_c1', titleRu: 'Лендинг и бот для стартапа', titleEn: 'Startup Landing & Bot', requiredRoles: { junior: 2, designer: 1 }, requiredTotalSkill: 95, payout: moneyFromDollars(1_850_000n), durationSec: 1_800 },
  { id: 'it_c2', titleRu: 'Мобильное финтех-приложение', titleEn: 'Mobile Fintech App', requiredRoles: { junior: 2, middle: 2, designer: 1, qa: 1 }, requiredTotalSkill: 280, payout: moneyFromDollars(18_500_000n), durationSec: 5_400 },
  { id: 'it_c3', titleRu: 'Корпоративная ERP-платформа', titleEn: 'Enterprise ERP Platform', requiredRoles: { middle: 3, senior: 2, designer: 1, qa: 2, teamlead: 1 }, requiredTotalSkill: 590, payout: moneyFromDollars(145_000_000n), durationSec: 14_400 },
  { id: 'it_c4', titleRu: 'Облачная AI-инфраструктура', titleEn: 'Cloud AI Infrastructure', requiredRoles: { middle: 4, senior: 5, designer: 2, qa: 3, teamlead: 2 }, requiredTotalSkill: 1_180, payout: moneyFromDollars(2_400_000_000n), durationSec: 43_200 },
  { id: 'it_c5', titleRu: 'Глобальная операционная система', titleEn: 'Global Operating System', requiredRoles: { middle: 8, senior: 14, designer: 6, qa: 8, teamlead: 4 }, requiredTotalSkill: 3_100, payout: moneyFromDollars(28_000_000_000n), durationSec: 129_600 },
  { id: 'it_c6', titleRu: 'Квантовая нейросеть (Мегапроект)', titleEn: 'Quantum Neural Core (Megaproject)', requiredRoles: { senior: 28, designer: 10, qa: 14, teamlead: 8 }, requiredTotalSkill: 5_100, payout: moneyFromDollars(180_000_000_000n), durationSec: 324_000 },
];

export const FOOTBALL_OPEN_COST = moneyFromDollars(6_500_000n);

export const FOOTBALL_LEAGUES = [
  { level: 1, nameRu: 'Национальная лига', nameEn: 'National League', targetRating: 66, winPrize: moneyFromDollars(850_000n) },
  { level: 2, nameRu: 'Высший дивизион', nameEn: 'Premier Division', targetRating: 74, winPrize: moneyFromDollars(3_200_000n) },
  { level: 3, nameRu: 'Континентальный кубок', nameEn: 'Continental Cup', targetRating: 82, winPrize: moneyFromDollars(12_000_000n) },
  { level: 4, nameRu: 'Лига Чемпионов', nameEn: 'Champions League', targetRating: 88, winPrize: moneyFromDollars(45_000_000n) },
  { level: 5, nameRu: 'Мировая Суперлига', nameEn: 'World Super League', targetRating: 93, winPrize: moneyFromDollars(180_000_000n) },
];

const PLAYER_SURNAMES = [
  'Силва', 'Моралес', 'Де Брёйне', 'Ковалёв', 'Мбаппекс', 'Холанди', 'Росси',
  'Мюллер', 'Такахаси', 'Сантос', 'Гарсия', 'Берг', 'Новак', 'Фернандес',
];

export function generateTransferPlayers(leagueLevel: number, count = 8): FootballPlayer[] {
  const positions: FootballPlayer['position'][] = ['GK', 'DEF', 'MID', 'FWD'];
  const minR = Math.min(82, 54 + leagueLevel * 6);
  const maxR = Math.min(98, 72 + leagueLevel * 6);

  return Array.from({ length: count }, () => {
    const rating = randInt(minR, maxR);
    const age = randInt(18, 33);
    const priceUsd = Math.round(120_000 * Math.pow(1.21, Math.max(0, rating - 55)));
    return {
      id: makeUid('plr'),
      name: `${pick(['Л.', 'М.', 'К.', 'Р.', 'Д.', 'Э.', 'А.', 'Ф.'])} ${pick(PLAYER_SURNAMES)}`,
      position: pick(positions),
      rating,
      age,
      marketValue: moneyFromDollars(priceUsd),
    };
  });
}

export function calculateClubRating(players: FootballPlayer[]): number {
  if (players.length === 0) return 40;
  const topEleven = [...players].sort((a, b) => b.rating - a.rating).slice(0, 11);
  const sum = topEleven.reduce((acc, p) => acc + p.rating, 0);
  return Math.max(40, Math.round(sum / 11));
}

export interface SponsorOffer {
  id: string;
  brandName: string;
  minRating: number;
  hourlyIncome: MoneyStr;
  durationSec: number;
}

export const FOOTBALL_SPONSORS: SponsorOffer[] = [
  { id: 'sp_1', brandName: 'Local Energy Drink', minRating: 45, hourlyIncome: moneyFromDollars(180_000n), durationSec: 7_200 },
  { id: 'sp_2', brandName: 'Abibas Pro Kit', minRating: 65, hourlyIncome: moneyFromDollars(1_400_000n), durationSec: 14_400 },
  { id: 'sp_3', brandName: 'FlyEmirats Air', minRating: 78, hourlyIncome: moneyFromDollars(8_500_000n), durationSec: 21_600 },
  { id: 'sp_4', brandName: 'Viza Global Cup', minRating: 86, hourlyIncome: moneyFromDollars(32_000_000n), durationSec: 28_800 },
  { id: 'sp_5', brandName: 'Apex World Telecom', minRating: 92, hourlyIncome: moneyFromDollars(115_000_000n), durationSec: 43_200 },
];

export const BANK_OPEN_COST = moneyFromDollars(10_000_000n);
export const BANK_INITIAL_VAULT_CAPACITY = moneyFromDollars(4_000_000n);
export const BANK_MAX_VAULT_LEVEL = 35;

export function getBankVaultUpgradeSpec(currentLevel: number): {
  cost: MoneyStr;
  durationSec: number;
} {
  const cost = Money.mulRatio(moneyFromDollars(5_000_000n), Math.pow(1.28, Math.max(0, currentLevel - 1)));
  const durationSec = Math.round(300 * (1 + (currentLevel - 1) * 0.25));
  return { cost, durationSec };
}

export const OIL_GAS_OPEN_COST = moneyFromDollars(1_500_000_000n);
export const OIL_GAS_MAX_STAGE = 63;
export const OIL_WELL_PRICE = moneyFromDollars(680_000_000n);
export const GAS_WELL_PRICE = moneyFromDollars(26_000_000n);

export function getOilGasContractRequirements(currentStage: number): {
  requiredOilWells: number;
  requiredGasWells: number;
  durationSec: number;
} {
  const s = Math.max(1, Math.min(OIL_GAS_MAX_STAGE - 1, currentStage));
  const progress = s / (OIL_GAS_MAX_STAGE - 1);
  const requiredOilWells = Math.max(5, Math.round(5 + 40_000 * Math.pow(progress, 3.35)));
  const requiredGasWells = Math.max(60, Math.round(60 + 513_000 * Math.pow(progress, 3.4)));
  const durationSec = Math.round(600 + s * 180);
  return { requiredOilWells, requiredGasWells, durationSec };
}

export type MergerId = 'clothing_brand' | 'space_agency' | 'holding' | 'airline' | 'hotel';

export interface MergerRequirementCheck {
  labelRu: string;
  labelEn: string;
  met: boolean;
}

export interface MergerEvaluation {
  id: MergerId;
  nameRu: string;
  nameEn: string;
  descRu: string;
  descEn: string;
  expandedOnly?: boolean;
  cashFee: MoneyStr;
  maxStage: number;
  baseHourlyIncome: MoneyStr;
  requirements: MergerRequirementCheck[];
  consumedBusinessIds: string[];
  canMerge: boolean;
}

export function evaluateAllMergers(state: GameState): MergerEvaluation[] {
  const nw = calculateNetWorthBreakdown(state);

  const largeShop10 = state.businesses.find(
    (b): b is ShopBusiness =>
      b.type === 'shop' && b.tier === 'large_chain' && b.upgrade.level >= 10
  );
  const smallFac20 = state.businesses.find(
    (b): b is FactoryBusiness =>
      b.type === 'factory' && b.tier === 'small' && b.upgrade.level >= 20
  );
  const shipForClothing = state.businesses.find((b): b is ShippingBusiness => {
    if (b.type !== 'shipping') return false;
    const trucks = b.vehicles.filter((v) => v.category === 'long_truck').length;
    const vans = b.vehicles.filter((v) => v.category === 'city_van').length;
    return trucks >= 2 && vans >= 8;
  });
  const clothingFee = moneyFromDollars(3_000_000n);
  const clothingReqs: MergerRequirementCheck[] = [
    { labelRu: 'Крупная сеть магазинов (10 ур.)', labelEn: 'Large Shop Chain (Lv. 10)', met: Boolean(largeShop10) },
    { labelRu: 'Малый завод (20 ур.)', labelEn: 'Small Factory (Lv. 20)', met: Boolean(smallFac20) },
    { labelRu: 'Транспортная: от 2 фур и 8 фургонов', labelEn: 'Shipping: 2+ trucks & 8+ vans', met: Boolean(shipForClothing) },
    { labelRu: 'Взнос $3 млн', labelEn: '$3M merger fee', met: Money.gte(state.cash, clothingFee) },
  ];

  const largeFac50 = state.businesses.find(
    (b): b is FactoryBusiness =>
      b.type === 'factory' && b.tier === 'large' && b.upgrade.level >= 50
  );
  const shipForSpace = state.businesses.find((b): b is ShippingBusiness => {
    if (b.type !== 'shipping') return false;
    const trucks = b.vehicles.filter((v) => v.category === 'long_truck').length;
    const vans = b.vehicles.filter((v) => v.category === 'city_van').length;
    return trucks >= 100 && vans >= 250;
  });
  const consForSpace = state.businesses.find(
    (b): b is ConstructionBusiness =>
      b.type === 'construction' && Money.gte(b.completedProfit, moneyFromDollars(60_000_000n))
  );
  const spaceFee = moneyFromDollars(250_000_000n);
  const spaceReqs: MergerRequirementCheck[] = [
    { labelRu: 'Крупный завод (50 ур.)', labelEn: 'Large Factory (Lv. 50)', met: Boolean(largeFac50) },
    { labelRu: 'Транспортная: от 100 фур и 250 фургонов', labelEn: 'Shipping: 100+ trucks & 250+ vans', met: Boolean(shipForSpace) },
    { labelRu: 'Стройкомпания с прибылью > $60 млн', labelEn: 'Construction profit > $60M', met: Boolean(consForSpace) },
    { labelRu: 'Взнос $250 млн', labelEn: '$250M merger fee', met: Money.gte(state.cash, spaceFee) },
  ];

  const megaBank = state.businesses.find(
    (b): b is BankBusiness =>
      b.type === 'bank' && Money.gte(b.vaultBalance, moneyFromDollars(420_000_000_000n))
  );
  const hasStockPortfolio = Money.gte(nw.stocks, moneyFromDollars(40_000_000_000n));
  const holdingFee = moneyFromDollars(5_000_000_000n);
  const holdingReqs: MergerRequirementCheck[] = [
    { labelRu: 'Банк с хранилищем свыше $420 млрд', labelEn: 'Bank with > $420B in Vault', met: Boolean(megaBank) },
    { labelRu: 'Портфель акций свыше $40 млрд', labelEn: 'Stock portfolio > $40B', met: hasStockPortfolio },
    { labelRu: 'Взнос $5 млрд', labelEn: '$5B merger fee', met: Money.gte(state.cash, holdingFee) },
  ];

  const list: MergerEvaluation[] = [
    {
      id: 'clothing_brand',
      nameRu: 'Бренд одежды',
      nameEn: 'Clothing Brand',
      descRu: '4 этапа запуска: дизайнеры, пошив, звёздная реклама и глобальные продажи.',
      descEn: '4 launch stages: designers, tailoring, celebrity ads & global retail.',
      cashFee: clothingFee,
      maxStage: 4,
      baseHourlyIncome: moneyFromDollars(390_000n),
      requirements: clothingReqs,
      consumedBusinessIds: [largeShop10?.id, smallFac20?.id, shipForClothing?.id].filter(Boolean) as string[],
      canMerge: clothingReqs.every((r) => r.met),
    },
    {
      id: 'space_agency',
      nameRu: 'Космическое агентство',
      nameEn: 'Space Agency',
      descRu: '5 стадий космических программ: от спутников до орбитальных станций.',
      descEn: '5 space program stages: from satellites to orbital hubs.',
      cashFee: spaceFee,
      maxStage: 5,
      baseHourlyIncome: moneyFromDollars(18_000_000n),
      requirements: spaceReqs,
      consumedBusinessIds: [largeFac50?.id, shipForSpace?.id, consForSpace?.id].filter(Boolean) as string[],
      canMerge: spaceReqs.every((r) => r.met),
    },
    {
      id: 'holding',
      nameRu: 'Холдинговая компания',
      nameEn: 'Holding Company',
      descRu: '4 стадии эндгейм-развития: стабильно до $8.7 млрд/ч без ручной возни со ставками.',
      descEn: '4 endgame stages: steady up to $8.7B/h with zero manual rate tuning.',
      cashFee: holdingFee,
      maxStage: 4,
      baseHourlyIncome: moneyFromDollars(1_936_722_600n),
      requirements: holdingReqs,
      consumedBusinessIds: [megaBank?.id].filter(Boolean) as string[],
      canMerge: holdingReqs.every((r) => r.met),
    },
  ];

  if (state.settings.features.expandedEdition) {
    const hotelCons = state.businesses.find(
      (b): b is ConstructionBusiness =>
        b.type === 'construction' && Money.gte(b.completedProfit, moneyFromDollars(25_000_000n))
    );
    const hasEstate = Object.keys(state.investing.realEstate).length >= 5;
    const hotelFee = moneyFromDollars(80_000_000n);
    const hotelReqs: MergerRequirementCheck[] = [
      { labelRu: 'Стройкомпания с прибылью > $25 млн', labelEn: 'Construction profit > $25M', met: Boolean(hotelCons) },
      { labelRu: 'От 5 объектов недвижимости', labelEn: '5+ owned Real Estate properties', met: hasEstate },
      { labelRu: 'Взнос $80 млн', labelEn: '$80M fee', met: Money.gte(state.cash, hotelFee) },
    ];
    list.push({
      id: 'hotel',
      nameRu: 'Сеть премиум-отелей',
      nameEn: 'Luxury Hotel Chain',
      descRu: 'Модуль «Расширенное издание»: международный гостиничный бизнес.',
      descEn: 'Expanded Edition: international hospitality empire.',
      expandedOnly: true,
      cashFee: hotelFee,
      maxStage: 5,
      baseHourlyIncome: moneyFromDollars(12_000_000n),
      requirements: hotelReqs,
      consumedBusinessIds: [hotelCons?.id].filter(Boolean) as string[],
      canMerge: hotelReqs.every((r) => r.met),
    });
  }

  return list;
}

export function getMergerStageUpgradeSpec(
  type: MergerId,
  currentStage: number
): { cost: MoneyStr; durationSec: number } {
  const baseCostMap: Record<MergerId, MoneyStr> = {
    clothing_brand: moneyFromDollars(6_500_000n),
    space_agency: moneyFromDollars(650_000_000n),
    holding: moneyFromDollars(24_000_000_000n),
    airline: moneyFromDollars(420_000_000n),
    hotel: moneyFromDollars(140_000_000n),
  };
  const base = baseCostMap[type];
  const cost = Money.mulRatio(base, Math.pow(2.15, Math.max(0, currentStage - 1)));
  const durationSec = Math.round(1_200 * Math.pow(1.6, Math.max(0, currentStage - 1)));
  return { cost, durationSec };
}
