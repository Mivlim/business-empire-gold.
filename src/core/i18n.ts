// src/core/i18n.ts
import type { Language } from '../types/game';

const DICTIONARY = {
  ru: {
    'nav.investing': 'Инвестиции',
    'nav.business': 'Бизнес',
    'nav.earnings': 'Заработок',
    'nav.items': 'Предметы',
    'nav.profile': 'Профиль',
    'hud.balance': 'Баланс',
    'hud.perHour': '/ч',
    'offline.title': 'Пока вас не было',
    'offline.awayFor': 'Вы отсутствовали',
    'offline.tamperWarning':
      'Обнаружен перевод системного времени. Офлайн-доход за этот период не начислен.',
    'offline.claim': 'Забрать и продолжить',
    'offline.business': 'Бизнесы',
    'offline.dividends': 'Дивиденды',
    'offline.rent': 'Аренда',
    'offline.retiredVehicles': 'Списано транспорта по износу',
    'offline.completedTasks': 'Завершено строек и контрактов',
    'insignia.richman': 'Богач (RichMan)',
    'insignia.investor': 'Инвестор (Investor)',
    'insignia.business_empire': 'Бизнес-империя',
    'insignia.monopoly': 'Монополия (Monopoly)',
    'insignia.the_owner': 'Владелец (The Owner)',
  },
  en: {
    'nav.investing': 'Investing',
    'nav.business': 'Business',
    'nav.earnings': 'Earnings',
    'nav.items': 'Items',
    'nav.profile': 'Profile',
    'hud.balance': 'Balance',
    'hud.perHour': '/h',
    'offline.title': 'While you were away',
    'offline.awayFor': 'Time away',
    'offline.tamperWarning':
      'System clock rollback detected. Offline earnings were skipped for this session.',
    'offline.claim': 'Collect & Continue',
    'offline.business': 'Businesses',
    'offline.dividends': 'Dividends',
    'offline.rent': 'Real Estate Rent',
    'offline.retiredVehicles': 'Vehicles retired by wear',
    'offline.completedTasks': 'Completed projects & contracts',
    'insignia.richman': 'RichMan',
    'insignia.investor': 'Investor',
    'insignia.business_empire': 'Business Empire',
    'insignia.monopoly': 'Monopoly',
    'insignia.the_owner': 'The Owner',
  },
} as const;

export type TranslationKey = keyof (typeof DICTIONARY)['ru'];

export function t(lang: Language, key: TranslationKey): string {
  return DICTIONARY[lang][key] ?? DICTIONARY.ru[key];
}
