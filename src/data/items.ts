// src/data/items.ts
import { Money, moneyFromDollars, type MoneyStr } from '../core/bigMoney';
import type { CollectionCategory } from '../types/game';

export interface LuxuryVehicleSpec {
  catalogId: string;
  name: string;
  subtitleRu: string;
  subtitleEn: string;
  price: MoneyStr;
}

export interface IslandSpec {
  catalogId: string;
  nameRu: string;
  nameEn: string;
  regionRu: string;
  regionEn: string;
  price: MoneyStr;
  maxYachtSlots: number;
}

export interface CollectionItemSpec {
  catalogId: string;
  category: CollectionCategory;
  nameRu: string;
  nameEn: string;
  eraOrSeries: string;
  priceUsd: MoneyStr;
  etrPrice?: number;
}

export const LUXURY_RESALE_RATIO = 0.75;

export const LUXURY_CARS: LuxuryVehicleSpec[] = [
  { catalogId: 'car_01', name: 'Toyoda Camri 3.5', subtitleRu: 'Бизнес-седан', subtitleEn: 'Business Sedan', price: moneyFromDollars(42_000n) },
  { catalogId: 'car_02', name: 'DMW M4 Competition', subtitleRu: 'Спорткупе', subtitleEn: 'Sport Coupe', price: moneyFromDollars(98_000n) },
  { catalogId: 'car_03', name: 'Toyoda Supra MK4 A80', subtitleRu: 'Легенда JDM', subtitleEn: 'JDM Legend', price: moneyFromDollars(145_000n) },
  { catalogId: 'car_04', name: 'Nizzan Skyline GT-R R34', subtitleRu: 'Коллекционный JDM', subtitleEn: 'Collector JDM', price: moneyFromDollars(235_000n) },
  { catalogId: 'car_05', name: 'Mercedez G63 AMG', subtitleRu: 'Внедорожник', subtitleEn: 'Luxury SUV', price: moneyFromDollars(260_000n) },
  { catalogId: 'car_06', name: 'Porche 911 Turbo S', subtitleRu: 'Суперкар', subtitleEn: 'Supercar', price: moneyFromDollars(310_000n) },
  { catalogId: 'car_07', name: 'Lamborgini Huracan STO', subtitleRu: 'Трековый V10', subtitleEn: 'Track V10', price: moneyFromDollars(440_000n) },
  { catalogId: 'car_08', name: 'Ferrary SF90 Stradale', subtitleRu: 'Гибридный суперкар', subtitleEn: 'Hybrid Supercar', price: moneyFromDollars(680_000n) },
  { catalogId: 'car_09', name: 'Rolce Phantom VIII', subtitleRu: 'Представительский', subtitleEn: 'Ultra Luxury', price: moneyFromDollars(920_000n) },
  { catalogId: 'car_10', name: 'McLarin P1 GTR', subtitleRu: 'Лимитированная серия', subtitleEn: 'Limited Track', price: moneyFromDollars(2_900_000n) },
  { catalogId: 'car_11', name: 'Bugati Chiron Pur Sport', subtitleRu: 'Гиперкар W16', subtitleEn: 'W16 Hypercar', price: moneyFromDollars(4_400_000n) },
  { catalogId: 'car_12', name: 'Koenigseg Jesko Absolut', subtitleRu: 'Рекордсмен скорости', subtitleEn: 'Speed Record', price: moneyFromDollars(6_800_000n) },
  { catalogId: 'car_13', name: 'Pagani Zonda HP Barchetta', subtitleRu: 'Штучный экземпляр', subtitleEn: 'Bespoke Hypercar', price: moneyFromDollars(18_500_000n) },
  { catalogId: 'car_14', name: 'Rolce Boat Tail Custom', subtitleRu: 'Уникальный заказ', subtitleEn: 'Coachbuilt 1-of-3', price: moneyFromDollars(29_000_000n) },
];

export const LUXURY_AIRCRAFTS: LuxuryVehicleSpec[] = [
  { catalogId: 'air_01', name: 'Robinsun R66 Turbine', subtitleRu: 'Лёгкий вертолёт', subtitleEn: 'Light Helicopter', price: moneyFromDollars(1_250_000n) },
  { catalogId: 'air_02', name: 'Airbas H145 VIP', subtitleRu: 'Бизнес-вертолёт', subtitleEn: 'VIP Helicopter', price: moneyFromDollars(11_500_000n) },
  { catalogId: 'air_03', name: 'Cessna Citashon M2', subtitleRu: 'Лёгкий бизнес-джет', subtitleEn: 'Light Business Jet', price: moneyFromDollars(6_400_000n) },
  { catalogId: 'air_04', name: 'Bombardir Challenger 350', subtitleRu: 'Среднемагистральный джет', subtitleEn: 'Super Midsize Jet', price: moneyFromDollars(28_000_000n) },
  { catalogId: 'air_05', name: 'Gulfstrim G700', subtitleRu: 'Флагманский бизнес-джет', subtitleEn: 'Flagship Private Jet', price: moneyFromDollars(82_000_000n) },
  { catalogId: 'air_06', name: 'Bombardir Global 8000', subtitleRu: 'Сверхдальний джет', subtitleEn: 'Ultra Long Range', price: moneyFromDollars(96_000_000n) },
  { catalogId: 'air_07', name: 'Boing BBJ 787 Dreamliner', subtitleRu: 'Личный авиалайнер', subtitleEn: 'Private Airliner', price: moneyFromDollars(340_000_000n) },
  { catalogId: 'air_08', name: 'Airbas A380 Flying Palace', subtitleRu: 'Двухпалубный дворец', subtitleEn: 'Double-Deck Palace', price: moneyFromDollars(680_000_000n) },
];

export const LUXURY_YACHTS: LuxuryVehicleSpec[] = [
  { catalogId: 'ych_01', name: 'Riva Aquarama Classic', subtitleRu: 'Катер 9 м', subtitleEn: '9m Runabout', price: moneyFromDollars(850_000n) },
  { catalogId: 'ych_02', name: 'Sunseker Predator 74', subtitleRu: 'Спортивная яхта 22 м', subtitleEn: '22m Sport Yacht', price: moneyFromDollars(4_800_000n) },
  { catalogId: 'ych_03', name: 'Azimut Grande 36M', subtitleRu: 'Моторная яхта 36 м', subtitleEn: '36m Motor Yacht', price: moneyFromDollars(19_500_000n) },
  { catalogId: 'ych_04', name: 'Benetti Oasis 50M', subtitleRu: 'Суперъяхта 50 м', subtitleEn: '50m Superyacht', price: moneyFromDollars(58_000_000n) },
  { catalogId: 'ych_05', name: 'Lurssen Nord 142M', subtitleRu: 'Экспедиционная мегаяхта', subtitleEn: '142m Megayacht', price: moneyFromDollars(360_000_000n) },
  { catalogId: 'ych_06', name: 'Eclipse Sovereign 175M', subtitleRu: '2 вертолётные площадки', subtitleEn: 'Dual Helipad Gigayacht', price: moneyFromDollars(950_000_000n) },
  { catalogId: 'ych_07', name: 'History Supreme Gold', subtitleRu: 'Корпус с платиной и золотом', subtitleEn: 'Platinum & Gold Hull', price: moneyFromDollars(4_800_000_000n) },
];

export const LUXURY_ISLANDS: IslandSpec[] = [
  { catalogId: 'isl_01', nameRu: 'Атолл Коралловый', nameEn: 'Coral Atoll', regionRu: 'Белиз', regionEn: 'Belize', price: moneyFromDollars(14_000_000n), maxYachtSlots: 1 },
  { catalogId: 'isl_02', nameRu: 'Остров Лазурный', nameEn: 'Azure Cay', regionRu: 'Багамы', regionEn: 'Bahamas', price: moneyFromDollars(52_000_000n), maxYachtSlots: 2 },
  { catalogId: 'isl_03', nameRu: 'Изумрудная Бухта', nameEn: 'Emerald Cove', regionRu: 'Сейшелы', regionEn: 'Seychelles', price: moneyFromDollars(185_000_000n), maxYachtSlots: 3 },
  { catalogId: 'isl_04', nameRu: 'Архипелаг Соларис', nameEn: 'Solaris Archipelago', regionRu: 'Французская Полинезия', regionEn: 'French Polynesia', price: moneyFromDollars(740_000_000n), maxYachtSlots: 4 },
  { catalogId: 'isl_05', nameRu: 'Остров Суверен', nameEn: 'Sovereign Private Isle', regionRu: 'Индийский океан', regionEn: 'Indian Ocean', price: moneyFromDollars(2_900_000_000n), maxYachtSlots: 6 },
];

export const COLLECTION_CATEGORIES: Array<{
  id: CollectionCategory;
  nameRu: string;
  nameEn: string;
  isCrypto?: boolean;
}> = [
  { id: 'coins', nameRu: 'Монеты', nameEn: 'Coins' },
  { id: 'paintings', nameRu: 'Картины', nameEn: 'Paintings' },
  { id: 'jewels', nameRu: 'Драгоценности', nameEn: 'Jewels' },
  { id: 'stamps', nameRu: 'Марки', nameEn: 'Stamps' },
  { id: 'unique', nameRu: 'Уникальные', nameEn: 'Unique Items' },
  { id: 'nft', nameRu: 'NFT (за ETR)', nameEn: 'NFT (ETR)', isCrypto: true },
];

export const COLLECTION_CATALOG: CollectionItemSpec[] = [
  { catalogId: 'col_c1', category: 'coins', nameRu: 'Античный статер Лидии', nameEn: 'Lydian Electrum Stater', eraOrSeries: '600 г. до н.э.', priceUsd: moneyFromDollars(120_000n) },
  { catalogId: 'col_c2', category: 'coins', nameRu: 'Римский золотой ауреус', nameEn: 'Roman Gold Aureus', eraOrSeries: 'I век н.э.', priceUsd: moneyFromDollars(480_000n) },
  { catalogId: 'col_c3', category: 'coins', nameRu: 'Дублон Ост-Индской компании', nameEn: 'East India Doubloon', eraOrSeries: '1732', priceUsd: moneyFromDollars(1_950_000n) },
  { catalogId: 'col_c4', category: 'coins', nameRu: 'Серебряный доллар 1794', nameEn: 'Flowing Hair Dollar 1794', eraOrSeries: '1794', priceUsd: moneyFromDollars(12_500_000n) },
  { catalogId: 'col_c5', category: 'coins', nameRu: 'Двойной Орёл 1933', nameEn: 'Double Eagle 1933', eraOrSeries: '1933', priceUsd: moneyFromDollars(24_000_000n) },
  { catalogId: 'col_c6', category: 'coins', nameRu: 'Императорский суверен-медальон', nameEn: 'Imperial Sovereign Medallion', eraOrSeries: '1 из 1', priceUsd: moneyFromDollars(85_000_000n) },

  { catalogId: 'col_p1', category: 'paintings', nameRu: 'Ночной порт (Этюд)', nameEn: 'Harbor at Midnight', eraOrSeries: 'Импрессионизм', priceUsd: moneyFromDollars(3_400_000n) },
  { catalogId: 'col_p2', category: 'paintings', nameRu: 'Золотая осень в горах', nameEn: 'Golden Autumn Peaks', eraOrSeries: 'XIX век', priceUsd: moneyFromDollars(14_000_000n) },
  { catalogId: 'col_p3', category: 'paintings', nameRu: 'Крик над фьордом (Реплика мастера)', nameEn: 'Echo Over Fjord', eraOrSeries: 'Экспрессионизм', priceUsd: moneyFromDollars(68_000_000n) },
  { catalogId: 'col_p4', category: 'paintings', nameRu: 'Звёздная спираль', nameEn: 'Starry Spiral', eraOrSeries: 'Постимпрессионизм', priceUsd: moneyFromDollars(190_000_000n) },
  { catalogId: 'col_p5', category: 'paintings', nameRu: 'Спаситель Веков', nameEn: 'Savior of Ages', eraOrSeries: 'Ренессанс', priceUsd: moneyFromDollars(460_000_000n) },
  { catalogId: 'col_p6', category: 'paintings', nameRu: 'Улыбка Эпохи', nameEn: 'Smile of the Era', eraOrSeries: 'Шедевр XVI в.', priceUsd: moneyFromDollars(1_250_000_000n) },

  { catalogId: 'col_j1', category: 'jewels', nameRu: 'Колумбийский изумруд 24 карат', nameEn: '24ct Colombian Emerald', eraOrSeries: 'AAA+', priceUsd: moneyFromDollars(2_200_000n) },
  { catalogId: 'col_j2', category: 'jewels', nameRu: 'Сапфировое колье королевы', nameEn: 'Queen Sapphire Necklace', eraOrSeries: '1889', priceUsd: moneyFromDollars(11_800_000n) },
  { catalogId: 'col_j3', category: 'jewels', nameRu: 'Рубин «Сердце Заката»', nameEn: 'Sunset Heart Ruby', eraOrSeries: '42 карата', priceUsd: moneyFromDollars(38_000_000n) },
  { catalogId: 'col_j4', category: 'jewels', nameRu: 'Розовый бриллиант «Звезда»', nameEn: 'Pink Star Diamond', eraOrSeries: '59.6 карат', priceUsd: moneyFromDollars(95_000_000n) },
  { catalogId: 'col_j5', category: 'jewels', nameRu: 'Коронация Империи (Диадема)', nameEn: 'Empire Diadem', eraOrSeries: 'Платина', priceUsd: moneyFromDollars(280_000_000n) },
  { catalogId: 'col_j6', category: 'jewels', nameRu: 'Алмаз «Синий Горизонт»', nameEn: 'Blue Horizon Diamond', eraOrSeries: '112 карат', priceUsd: moneyFromDollars(820_000_000n) },

  { catalogId: 'col_s1', category: 'stamps', nameRu: 'Чёрный Пенни (Блок из 4)', nameEn: 'Penny Black Block', eraOrSeries: '1840', priceUsd: moneyFromDollars(350_000n) },
  { catalogId: 'col_s2', category: 'stamps', nameRu: 'Перевёрнутая Дженни', nameEn: 'Inverted Jenny', eraOrSeries: '1918', priceUsd: moneyFromDollars(2_400_000n) },
  { catalogId: 'col_s3', category: 'stamps', nameRu: 'Голубой Маврикий', nameEn: 'Blue Mauritius', eraOrSeries: '1847', priceUsd: moneyFromDollars(6_500_000n) },
  { catalogId: 'col_s4', category: 'stamps', nameRu: 'Жёлтый трискиллинг', nameEn: 'Treskilling Yellow', eraOrSeries: '1855', priceUsd: moneyFromDollars(14_200_000n) },
  { catalogId: 'col_s5', category: 'stamps', nameRu: 'Британская Гвиана 1 цент', nameEn: 'British Guiana 1c Magenta', eraOrSeries: '1856', priceUsd: moneyFromDollars(32_000_000n) },

  { catalogId: 'col_u1', category: 'unique', nameRu: 'Скрипка Страдивари 1715', nameEn: 'Stradivarius Violin 1715', eraOrSeries: 'Кремона', priceUsd: moneyFromDollars(18_000_000n) },
  { catalogId: 'col_u2', category: 'unique', nameRu: 'Скелет Тираннозавра (95%)', nameEn: 'T-Rex Skeleton (95%)', eraOrSeries: 'Меловой период', priceUsd: moneyFromDollars(42_000_000n) },
  { catalogId: 'col_u3', category: 'unique', nameRu: 'Кодекс Лестера (Рукопись)', nameEn: 'Codex Manuscript', eraOrSeries: '1508', priceUsd: moneyFromDollars(95_000_000n) },
  { catalogId: 'col_u4', category: 'unique', nameRu: 'Лунный модуль (Капсула)', nameEn: 'Lunar Command Capsule', eraOrSeries: '1969', priceUsd: moneyFromDollars(260_000_000n) },
  { catalogId: 'col_u5', category: 'unique', nameRu: 'Метеорит из чистого осмия', nameEn: 'Pure Osmium Meteorite', eraOrSeries: 'Космос', priceUsd: moneyFromDollars(1_400_000_000n) },
  { catalogId: 'col_u6', category: 'unique', nameRu: 'Ключ от Мирового Резерва', nameEn: 'World Reserve Key', eraOrSeries: 'Артефакт #001', priceUsd: moneyFromDollars(12_000_000_000n) },

  { catalogId: 'col_n1', category: 'nft', nameRu: 'Cyber Punk #0042', nameEn: 'Cyber Punk #0042', eraOrSeries: 'Gen-1', priceUsd: Money.zero, etrPrice: 120 },
  { catalogId: 'col_n2', category: 'nft', nameRu: 'Bored Tycoon #777', nameEn: 'Bored Tycoon #777', eraOrSeries: 'Gold Club', priceUsd: Money.zero, etrPrice: 650 },
  { catalogId: 'col_n3', category: 'nft', nameRu: 'Quantum Genesis Cube', nameEn: 'Quantum Genesis Cube', eraOrSeries: '1/1 Art', priceUsd: Money.zero, etrPrice: 2_800 },
  { catalogId: 'col_n4', category: 'nft', nameRu: 'Metaverse Citadel Deed', nameEn: 'Metaverse Citadel Deed', eraOrSeries: 'Land #01', priceUsd: Money.zero, etrPrice: 14_000 },
  { catalogId: 'col_n5', category: 'nft', nameRu: 'Infinite Singularity #0', nameEn: 'Infinite Singularity #0', eraOrSeries: 'Mythic', priceUsd: Money.zero, etrPrice: 85_000 },
  { catalogId: 'col_n6', category: 'nft', nameRu: 'Crown of the Blockchain', nameEn: 'Crown of the Blockchain', eraOrSeries: 'Sovereign', priceUsd: Money.zero, etrPrice: 450_000 },
];

export function getGarageExpandCost(currentCapacity: number): MoneyStr {
  return Money.mulRatio(moneyFromDollars(55_000n), Math.pow(1.42, Math.max(0, currentCapacity - 2)));
}

export function getHangarExpandCost(currentCapacity: number): MoneyStr {
  return Money.mulRatio(moneyFromDollars(2_400_000n), Math.pow(1.55, Math.max(0, currentCapacity - 1)));
}

export const RESIDENCE_PURCHASE_COST = moneyFromDollars(500_000_000n);
