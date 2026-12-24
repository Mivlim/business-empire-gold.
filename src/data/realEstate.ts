// src/data/realEstate.ts
import { Money, moneyFromDollars, type MoneyStr } from '../core/bigMoney';

export interface PropertyUpgradeDef {
  id: string;
  nameRu: string;
  nameEn: string;
  costRatio: number;
  rentBoost: number;
}

export interface RealEstateCatalogItem {
  id: string;
  nameRu: string;
  nameEn: string;
  cityRu: string;
  cityEn: string;
  countryFlag: string;
  category: 'apartment' | 'house' | 'villa' | 'commercial' | 'landmark';
  price: MoneyStr;
  baseHourlyRent: MoneyStr;
  upgrades: PropertyUpgradeDef[];
}

const UPGRADE_POOL: Record<string, PropertyUpgradeDef> = {
  cosmetic: { id: 'cosmetic', nameRu: 'Косметический ремонт', nameEn: 'Cosmetic Renovation', costRatio: 0.10, rentBoost: 0.12 },
  furniture: { id: 'furniture', nameRu: 'Дизайнерская мебель', nameEn: 'Designer Furniture', costRatio: 0.14, rentBoost: 0.16 },
  smart: { id: 'smart', nameRu: 'Система «Умный дом»', nameEn: 'Smart Home System', costRatio: 0.18, rentBoost: 0.20 },
  security: { id: 'security', nameRu: 'Охрана 24/7 и СКУД', nameEn: '24/7 Security', costRatio: 0.16, rentBoost: 0.18 },
  landscape: { id: 'landscape', nameRu: 'Ландшафт и бассейн', nameEn: 'Landscape & Pool', costRatio: 0.22, rentBoost: 0.25 },
  solar: { id: 'solar', nameRu: 'Эко-энергия и фасад', nameEn: 'Eco Energy & Facade', costRatio: 0.25, rentBoost: 0.28 },
};

const TIER_UPGRADES: Record<RealEstateCatalogItem['category'], PropertyUpgradeDef[]> = {
  apartment: [UPGRADE_POOL.cosmetic, UPGRADE_POOL.furniture, UPGRADE_POOL.smart],
  house: [UPGRADE_POOL.cosmetic, UPGRADE_POOL.furniture, UPGRADE_POOL.smart, UPGRADE_POOL.security],
  villa: [UPGRADE_POOL.cosmetic, UPGRADE_POOL.furniture, UPGRADE_POOL.smart, UPGRADE_POOL.security, UPGRADE_POOL.landscape],
  commercial: [UPGRADE_POOL.cosmetic, UPGRADE_POOL.smart, UPGRADE_POOL.security, UPGRADE_POOL.solar],
  landmark: [UPGRADE_POOL.cosmetic, UPGRADE_POOL.furniture, UPGRADE_POOL.smart, UPGRADE_POOL.security, UPGRADE_POOL.landscape, UPGRADE_POOL.solar],
};

function makeProperty(
  id: string,
  nameRu: string,
  nameEn: string,
  cityRu: string,
  cityEn: string,
  countryFlag: string,
  category: RealEstateCatalogItem['category'],
  priceUsd: number,
  hourlyYieldPct: number
): RealEstateCatalogItem {
  const price = moneyFromDollars(priceUsd);
  const baseHourlyRent = Money.pct(price, hourlyYieldPct);
  return {
    id,
    nameRu,
    nameEn,
    cityRu,
    cityEn,
    countryFlag,
    category,
    price,
    baseHourlyRent,
    upgrades: TIER_UPGRADES[category],
  };
}

export const REAL_ESTATE_CATALOG: RealEstateCatalogItem[] = [
  makeProperty('re_01', 'Студия в спальном районе', 'Suburban Studio', 'Краков', 'Krakow', '🇵🇱', 'apartment', 18_000, 0.55),
  makeProperty('re_02', 'Однушка у метро', 'Metro 1BR Flat', 'Прага', 'Prague', '🇨🇿', 'apartment', 42_000, 0.56),
  makeProperty('re_03', 'Лофт в центре', 'Downtown Loft', 'Будапешт', 'Budapest', '🇭🇺', 'apartment', 75_000, 0.57),
  makeProperty('re_04', 'Апартаменты у канала', 'Canal View Flat', 'Амстердам', 'Amsterdam', '🇳🇱', 'apartment', 145_000, 0.58),
  makeProperty('re_05', 'Семейная квартира', 'Family Apartment', 'Берлин', 'Berlin', '🇩🇪', 'apartment', 230_000, 0.59),
  makeProperty('re_06', 'Коттедж в пригороде', 'Suburban Cottage', 'Ванкувер', 'Vancouver', '🇨🇦', 'house', 360_000, 0.60),
  makeProperty('re_07', 'Таунхаус у парка', 'Park Townhouse', 'Остин', 'Austin', '🇺🇸', 'house', 520_000, 0.61),
  makeProperty('re_08', 'Квартира в Сохо', 'Soho Residence', 'Лондон', 'London', '🇬🇧', 'apartment', 780_000, 0.62),
  makeProperty('re_09', 'Альпийское шале', 'Alpine Chalet', 'Инсбрук', 'Innsbruck', '🇦🇹', 'house', 1_150_000, 0.63),
  makeProperty('re_10', 'Пентхаус с террасой', 'Terrace Penthouse', 'Барселона', 'Barcelona', '🇪🇸', 'apartment', 1_650_000, 0.64),
  makeProperty('re_11', 'Дом на побережье', 'Coastal House', 'Сидней', 'Sydney', '🇦🇺', 'house', 2_300_000, 0.65),
  makeProperty('re_12', 'Резиденция в Сибуя', 'Shibuya Residence', 'Токио', 'Tokyo', '🇯🇵', 'apartment', 3_100_000, 0.66),
  makeProperty('re_13', 'Вилла в Тоскане', 'Tuscan Villa', 'Флоренция', 'Florence', '🇮🇹', 'villa', 4_500_000, 0.68),
  makeProperty('re_14', 'Особняк у озера', 'Lakefront Mansion', 'Цюрих', 'Zurich', '🇨🇭', 'villa', 6_800_000, 0.69),
  makeProperty('re_15', 'Бутик-офис на Елисейских', 'Champs Office', 'Париж', 'Paris', '🇫🇷', 'commercial', 9_500_000, 0.71),
  makeProperty('re_16', 'Вилла на Палм-Джумейра', 'Palm Jumeirah Villa', 'Дубай', 'Dubai', '🇦🇪', 'villa', 14_000_000, 0.72),
  makeProperty('re_17', 'Поместье в Беверли-Хиллз', 'Beverly Hills Estate', 'Лос-Анджелес', 'Los Angeles', '🇺🇸', 'villa', 22_000_000, 0.73),
  makeProperty('re_18', 'Пентхаус в Монте-Карло', 'Monte Carlo Penthouse', 'Монако', 'Monaco', '🇲🇨', 'villa', 34_000_000, 0.74),
  makeProperty('re_19', 'Бизнес-центр Сити', 'City Business Center', 'Франкфурт', 'Frankfurt', '🇩🇪', 'commercial', 48_000_000, 0.76),
  makeProperty('re_20', 'Особняк на озере Комо', 'Lake Como Estate', 'Комо', 'Como', '🇮🇹', 'villa', 65_000_000, 0.77),
  makeProperty('re_21', 'Торговая галерея Гинза', 'Ginza Retail Plaza', 'Токио', 'Tokyo', '🇯🇵', 'commercial', 92_000_000, 0.79),
  makeProperty('re_22', 'Небоскрёб Марина-Бэй', 'Marina Bay Tower', 'Сингапур', 'Singapore', '🇸🇬', 'commercial', 140_000_000, 0.81),
  makeProperty('re_23', 'Замок в Долине Луары', 'Loire Valley Chateau', 'Тур', 'Tours', '🇫🇷', 'landmark', 195_000_000, 0.82),
  makeProperty('re_24', 'Пентхаус Central Park', 'Central Park Sky Suite', 'Нью-Йорк', 'New York', '🇺🇸', 'landmark', 275_000_000, 0.84),
  makeProperty('re_25', 'Финансовая башня Гонконга', 'Victoria Financial Tower', 'Гонконг', 'Hong Kong', '🇭🇰', 'commercial', 410_000_000, 0.86),
  makeProperty('re_26', 'Курортный комплекс Мальдив', 'Maldives Resort Complex', 'Мале', 'Male', '🇲🇻', 'landmark', 620_000_000, 0.88),
  makeProperty('re_27', 'Деловой квартал Доклендс', 'Docklands Hub', 'Лондон', 'London', '🇬🇧', 'commercial', 950_000_000, 0.90),
  makeProperty('re_28', 'Эко-небоскрёб Шанхая', 'Pudong Eco Skyscraper', 'Шанхай', 'Shanghai', '🇨🇳', 'landmark', 1_450_000_000, 0.92),
  makeProperty('re_29', 'Башня-рекордсмен Бурдж', 'Horizon Mega Tower', 'Дубай', 'Dubai', '🇦🇪', 'landmark', 2_300_000_000, 0.95),
  makeProperty('re_30', 'Технологический кампус Долины', 'Silicon Mega Campus', 'Пало-Альто', 'Palo Alto', '🇺🇸', 'landmark', 3_800_000_000, 0.97),
  makeProperty('re_31', 'Мировой торговый комплекс', 'World Trade Spire', 'Нью-Йорк', 'New York', '🇺🇸', 'landmark', 6_200_000_000, 1.00),
  makeProperty('re_32', 'Международный финкластер', 'Global Empire Plaza', 'Женева', 'Geneva', '🇨🇭', 'landmark', 10_500_000_000, 1.05),
];

export function getRealEstateById(id: string): RealEstateCatalogItem | undefined {
  return REAL_ESTATE_CATALOG.find((p) => p.id === id);
}
