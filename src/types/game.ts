// src/types/game.ts
import type { MoneyStr } from '../core/bigMoney';

export type Language = 'ru' | 'en';
export type ThemeMode = 'dark' | 'light';
export type ActiveTab = 'investing' | 'business' | 'earnings' | 'items' | 'profile';

export interface FeatureFlags {
  expandedEdition: boolean;
}

export interface GameSettings {
  theme: ThemeMode;
  language: Language;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  ownerName: string;
  features: FeatureFlags;
}

export type CardSkinId =
  | 'classic'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'black'
  | 'diamond';

export interface ClickBooster {
  multiplier: number;
  expiresAt: number;
}

export interface EarningsState {
  clickLevel: number;
  selectedCardSkin: CardSkinId;
  unlockedCardSkins: CardSkinId[];
  activeBooster: ClickBooster | null;
  recentClickTimestamps: number[];
  clickBlockedUntil: number;
}

export type BusinessType =
  | 'shop'
  | 'factory'
  | 'taxi'
  | 'shipping'
  | 'construction'
  | 'dealership'
  | 'it'
  | 'football'
  | 'bank'
  | 'oil_gas'
  | 'clothing_brand'
  | 'space_agency'
  | 'holding'
  | 'airline'
  | 'hotel';

export interface BaseBusiness {
  id: string;
  type: BusinessType;
  name: string;
  createdAt: number;
  totalInvested: MoneyStr;
  totalEarned: MoneyStr;
  taxFrozen: boolean;
  incomeBoostUntil: number;
  incomeBoostMultiplier: number;
}

export interface PassiveUpgradeState {
  level: number;
  maxLevel: number;
  baseHourlyIncome: MoneyStr;
  upgradeEndsAt: number | null;
  pendingLevel: number | null;
}

export interface ShopBusiness extends BaseBusiness {
  type: 'shop';
  tier: 'small' | 'chain' | 'large_chain';
  upgrade: PassiveUpgradeState;
}

export interface FactoryBusiness extends BaseBusiness {
  type: 'factory';
  tier: 'small' | 'large';
  upgrade: PassiveUpgradeState;
}

export interface FleetVehicle {
  id: string;
  modelId: string;
  category: 'economy' | 'comfort' | 'business' | 'premium' | 'elite' | 'city_van' | 'long_truck';
  hourlyIncome: MoneyStr;
  kmPerHour: number;
  remainingKm: number;
  maxKm: number;
  purchasePrice: MoneyStr;
}

export interface TaxiBusiness extends BaseBusiness {
  type: 'taxi';
  parkingCapacity: number;
  vehicles: FleetVehicle[];
}

export interface ShippingBusiness extends BaseBusiness {
  type: 'shipping';
  parkingCapacity: number;
  vehicles: FleetVehicle[];
}

export type MaterialId = 'concrete' | 'metal' | 'wood' | 'brick' | 'glass';

export interface ActiveConstructionProject {
  id: string;
  templateId: string;
  name: string;
  buildersAssigned: number;
  startedAt: number;
  endsAt: number;
  cost: MoneyStr;
  payout: MoneyStr;
}

export interface ConstructionBusiness extends BaseBusiness {
  type: 'construction';
  totalBuilders: number;
  materials: Record<MaterialId, number>;
  activeProjects: ActiveConstructionProject[];
  completedProfit: MoneyStr;
}

export type CarPriceTier = 'budget' | 'mid' | 'luxury' | 'supercar' | 'hypercar';

export interface DealershipListing {
  id: string;
  modelName: string;
  tier: CarPriceTier;
  askingPrice: MoneyStr;
  marketValue: MoneyStr;
  damage: {
    engine: number;
    body: number;
    suspension: number;
    electronics: number;
  };
  repairCost: MoneyStr;
  repairDurationSec: number;
  inspected: boolean;
}

export interface OwnedDealershipCar {
  id: string;
  modelName: string;
  tier: CarPriceTier;
  purchasePrice: MoneyStr;
  marketValue: MoneyStr;
  repairCost: MoneyStr;
  repairDurationSec: number;
  status: 'needs_repair' | 'repairing' | 'ready';
  repairEndsAt: number | null;
}

export interface DealershipBusiness extends BaseBusiness {
  type: 'dealership';
  unlockedTiers: CarPriceTier[];
  showroomCapacity: number;
  marketListings: DealershipListing[];
  lastMarketRefreshAt: number;
  inventory: OwnedDealershipCar[];
}

export type ItRole = 'junior' | 'middle' | 'senior' | 'designer' | 'qa' | 'teamlead';

export interface ItEmployee {
  id: string;
  name: string;
  role: ItRole;
  skill: number;
  hourlySalary: MoneyStr;
  assignedContractId: string | null;
}

export interface ItContract {
  id: string;
  templateId: string;
  title: string;
  requiredRoles: Partial<Record<ItRole, number>>;
  requiredTotalSkill: number;
  payout: MoneyStr;
  durationSec: number;
  startedAt: number;
  endsAt: number;
  assignedEmployeeIds: string[];
}

export interface ItBusiness extends BaseBusiness {
  type: 'it';
  workstationCapacity: number;
  employees: ItEmployee[];
  candidatesPool: ItEmployee[];
  activeContracts: ItContract[];
}

export interface FootballPlayer {
  id: string;
  name: string;
  position: 'GK' | 'DEF' | 'MID' | 'FWD';
  rating: number;
  age: number;
  marketValue: MoneyStr;
}

export interface FootballSponsor {
  id: string;
  brandName: string;
  hourlyIncome: MoneyStr;
  endsAt: number;
}

export interface FootballBusiness extends BaseBusiness {
  type: 'football';
  squadCapacity: number;
  leagueLevel: number;
  clubRating: number;
  players: FootballPlayer[];
  activeSponsor: FootballSponsor | null;
  superLeagueWon: boolean;
}

export interface BankBusiness extends BaseBusiness {
  type: 'bank';
  vaultLevel: number;
  vaultCapacity: MoneyStr;
  vaultBalance: MoneyStr;
  depositRate: number;
  creditRate: number;
  vaultUpgradeEndsAt: number | null;
}

export interface OilGasBusiness extends BaseBusiness {
  type: 'oil_gas';
  stage: number;
  oilWells: number;
  gasWells: number;
  stageUpgradeEndsAt: number | null;
}

export interface MergerBusiness extends BaseBusiness {
  type: 'clothing_brand' | 'space_agency' | 'holding' | 'airline' | 'hotel';
  stage: number;
  maxStage: number;
  baseHourlyIncome: MoneyStr;
  stageUpgradeEndsAt: number | null;
}

export type BusinessEntity =
  | ShopBusiness
  | FactoryBusiness
  | TaxiBusiness
  | ShippingBusiness
  | ConstructionBusiness
  | DealershipBusiness
  | ItBusiness
  | FootballBusiness
  | BankBusiness
  | OilGasBusiness
  | MergerBusiness;

export interface StockMarketItem {
  id: string;
  ticker: string;
  name: string;
  sector: string;
  color: string;
  currentPrice: MoneyStr;
  minPrice: MoneyStr;
  maxPrice: MoneyStr;
  wavePhase: number;
  waveSpeed: number;
  dividendPercentPerHour: number;
  totalShares: number;
  ownedShares: number;
  averageBuyPrice: MoneyStr;
  priceHistory: number[];
}

export interface OwnedRealEstate {
  propertyId: string;
  purchasedAt: number;
  purchasePrice: MoneyStr;
  baseHourlyRent: MoneyStr;
  purchasedUpgradeIds: string[];
  rentMultiplier: number;
}

export interface CryptoMarketItem {
  id: string;
  symbol: string;
  name: string;
  color: string;
  currentPrice: MoneyStr;
  minPrice: MoneyStr;
  maxPrice: MoneyStr;
  volatility: number;
  wavePhase: number;
  waveSpeed: number;
  totalSupply: number;
  ownedAmount: number;
  averageBuyPrice: MoneyStr;
  isNftCurrency: boolean;
  priceHistory: number[];
}

export interface InvestingState {
  stocks: Record<string, StockMarketItem>;
  realEstate: Record<string, OwnedRealEstate>;
  crypto: Record<string, CryptoMarketItem>;
  lastMarketTickAt: number;
}

export type CollectionCategory =
  | 'coins'
  | 'paintings'
  | 'jewels'
  | 'stamps'
  | 'unique'
  | 'nft';

export interface OwnedLuxuryItem {
  id: string;
  catalogId: string;
  name: string;
  purchasePrice: MoneyStr;
  resaleRatio: number;
  purchasedAt: number;
}

export interface OwnedIsland extends OwnedLuxuryItem {
  dockedYachtIds: string[];
  maxYachtSlots: number;
}

export interface ItemsState {
  garageCapacity: number;
  hangarCapacity: number;
  cars: OwnedLuxuryItem[];
  aircrafts: OwnedLuxuryItem[];
  yachts: OwnedLuxuryItem[];
  islands: OwnedIsland[];
  collections: Record<CollectionCategory, OwnedLuxuryItem[]>;
}

export type InsigniaId =
  | 'richman'
  | 'investor'
  | 'business_empire'
  | 'monopoly'
  | 'the_owner';

export interface PlayerStats {
  totalClicks: number;
  playTimeSec: number;
  earnedFromClicks: MoneyStr;
  earnedFromBusiness: MoneyStr;
  earnedFromDividends: MoneyStr;
  earnedFromTrading: MoneyStr;
  earnedFromRent: MoneyStr;
}

export interface NetWorthBreakdown {
  cash: MoneyStr;
  businesses: MoneyStr;
  stocks: MoneyStr;
  realEstate: MoneyStr;
  vehiclesAndIslands: MoneyStr;
  collections: MoneyStr;
  cryptoAndNft: MoneyStr;
  total: MoneyStr;
}

export interface ProfileState {
  primaryCarId: string | null;
  primaryAircraftId: string | null;
  unlockedInsignias: Record<InsigniaId, number | null>;
  stats: PlayerStats;
}

export interface ResidenceVault {
  unlocked: boolean;
  capacityKg: number;
  storedKg: number;
  currentPricePerKg: MoneyStr;
}

export interface ExpandedEditionState {
  taxesOwed: MoneyStr;
  taxCycleStartedAt: number;
  residence: {
    owned: boolean;
    silver: ResidenceVault;
    gold: ResidenceVault;
    diamonds: ResidenceVault;
  };
  accountLevel: number;
  extraBusinessSlots: number;
}

export interface GameMeta {
  saveVersion: number;
  createdAt: number;
  lastSavedAt: number;
  lastTickAt: number;
  trustedElapsedSec: number;
  clockTamperDetected: boolean;
}

export interface OfflineReport {
  elapsedSec: number;
  clockTampered: boolean;
  netCashDelta: MoneyStr;
  businessDelta: MoneyStr;
  dividendsEarned: MoneyStr;
  rentEarned: MoneyStr;
  retiredVehiclesCount: number;
  completedProjectsCount: number;
  completedContractsCount: number;
}

export interface GameState {
  meta: GameMeta;
  settings: GameSettings;
  activeTab: ActiveTab;
  cash: MoneyStr;
  maxBusinessSlots: number;
  earnings: EarningsState;
  businesses: BusinessEntity[];
  investing: InvestingState;
  items: ItemsState;
  profile: ProfileState;
  expanded: ExpandedEditionState;
  pendingOfflineReport: OfflineReport | null;
}
