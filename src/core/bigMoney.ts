// src/core/bigMoney.ts

/**
 * Денежная величина в фиксированной точке: 1 доллар = 10_000 единиц.
 * Хранится как десятичная строка BigInt для безопасного JSON и иммутабельности Zustand.
 */
export type MoneyStr = string;

export const MONEY_SCALE = 10_000n;
export const MONEY_ZERO: MoneyStr = '0';

const RATIO_PRECISION = 1_000_000;
const RATIO_PRECISION_BIG = 1_000_000n;

export function toBig(m: MoneyStr): bigint {
  if (!m) return 0n;
  return BigInt(m);
}

export function fromBig(b: bigint): MoneyStr {
  return b.toString();
}

/** Создает MoneyStr из числа долларов (поддерживает дробные значения и строки). */
export function moneyFromDollars(amount: number | string | bigint): MoneyStr {
  if (typeof amount === 'bigint') {
    return (amount * MONEY_SCALE).toString();
  }
  if (typeof amount === 'number') {
    if (!Number.isFinite(amount)) return MONEY_ZERO;
    if (Math.abs(amount) >= 1e12) {
      const whole = BigInt(Math.trunc(amount));
      const frac = BigInt(Math.round((amount - Math.trunc(amount)) * Number(MONEY_SCALE)));
      return (whole * MONEY_SCALE + frac).toString();
    }
    return BigInt(Math.round(amount * Number(MONEY_SCALE))).toString();
  }
  const clean = amount.trim().replace(',', '.');
  const neg = clean.startsWith('-');
  const unsigned = neg ? clean.slice(1) : clean;
  const [intPart = '0', fracPart = ''] = unsigned.split('.');
  const paddedFrac = (fracPart + '0000').slice(0, 4);
  const res = BigInt(intPart || '0') * MONEY_SCALE + BigInt(paddedFrac);
  return (neg ? -res : res).toString();
}

/** Преобразует MoneyStr в приблизительный number (только для графиков/пропорций UI). */
export function moneyToApproxNumber(m: MoneyStr): number {
  const b = toBig(m);
  const whole = b / MONEY_SCALE;
  const frac = b % MONEY_SCALE;
  return Number(whole) + Number(frac) / Number(MONEY_SCALE);
}

export const Money = {
  zero: MONEY_ZERO,
  from: moneyFromDollars,

  add(a: MoneyStr, b: MoneyStr): MoneyStr {
    return fromBig(toBig(a) + toBig(b));
  },

  sub(a: MoneyStr, b: MoneyStr): MoneyStr {
    return fromBig(toBig(a) - toBig(b));
  },

  neg(a: MoneyStr): MoneyStr {
    return fromBig(-toBig(a));
  },

  abs(a: MoneyStr): MoneyStr {
    const b = toBig(a);
    return fromBig(b < 0n ? -b : b);
  },

  mulInt(a: MoneyStr, factor: number | bigint): MoneyStr {
    const f = typeof factor === 'bigint' ? factor : BigInt(Math.trunc(factor));
    return fromBig(toBig(a) * f);
  },

  mulRatio(a: MoneyStr, ratio: number): MoneyStr {
    if (!Number.isFinite(ratio) || ratio === 0) return MONEY_ZERO;
    const scaled = BigInt(Math.round(ratio * RATIO_PRECISION));
    return fromBig((toBig(a) * scaled) / RATIO_PRECISION_BIG);
  },

  divInt(a: MoneyStr, divisor: number | bigint): MoneyStr {
    const d = typeof divisor === 'bigint' ? divisor : BigInt(Math.trunc(divisor));
    if (d === 0n) return MONEY_ZERO;
    return fromBig(toBig(a) / d);
  },

  pct(a: MoneyStr, percent: number): MoneyStr {
    return Money.mulRatio(a, percent / 100);
  },

  cmp(a: MoneyStr, b: MoneyStr): -1 | 0 | 1 {
    const ba = toBig(a);
    const bb = toBig(b);
    if (ba < bb) return -1;
    if (ba > bb) return 1;
    return 0;
  },

  gte(a: MoneyStr, b: MoneyStr): boolean {
    return toBig(a) >= toBig(b);
  },

  gt(a: MoneyStr, b: MoneyStr): boolean {
    return toBig(a) > toBig(b);
  },

  lte(a: MoneyStr, b: MoneyStr): boolean {
    return toBig(a) <= toBig(b);
  },

  lt(a: MoneyStr, b: MoneyStr): boolean {
    return toBig(a) < toBig(b);
  },

  isNegative(a: MoneyStr): boolean {
    return toBig(a) < 0n;
  },

  max(a: MoneyStr, b: MoneyStr): MoneyStr {
    return toBig(a) >= toBig(b) ? a : b;
  },

  min(a: MoneyStr, b: MoneyStr): MoneyStr {
    return toBig(a) <= toBig(b) ? a : b;
  },

  sum(list: MoneyStr[]): MoneyStr {
    let acc = 0n;
    for (const item of list) acc += toBig(item);
    return fromBig(acc);
  },

  ratioOf(part: MoneyStr, total: MoneyStr): number {
    const t = toBig(total);
    if (t <= 0n) return 0;
    const p = toBig(part);
    if (p <= 0n) return 0;
    const bps = (p * 10_000n) / t;
    return Math.min(1, Number(bps) / 10_000);
  },
};

const SUFFIXES: Record<'ru' | 'en', Array<{ threshold: bigint; suffix: string }>> = {
  ru: [
    { threshold: 10n ** 21n, suffix: ' скстлн' },
    { threshold: 10n ** 18n, suffix: ' квнтлн' },
    { threshold: 10n ** 15n, suffix: ' квдрлн' },
    { threshold: 10n ** 12n, suffix: ' трлн' },
    { threshold: 10n ** 9n, suffix: ' млрд' },
    { threshold: 10n ** 6n, suffix: ' млн' },
    { threshold: 10n ** 3n, suffix: ' тыс.' },
  ],
  en: [
    { threshold: 10n ** 21n, suffix: 'Sx' },
    { threshold: 10n ** 18n, suffix: 'Qi' },
    { threshold: 10n ** 15n, suffix: 'Qa' },
    { threshold: 10n ** 12n, suffix: 'T' },
    { threshold: 10n ** 9n, suffix: 'B' },
    { threshold: 10n ** 6n, suffix: 'M' },
    { threshold: 10n ** 3n, suffix: 'K' },
  ],
};

export interface FormatMoneyOptions {
  lang?: 'ru' | 'en';
  compact?: boolean;
  showSign?: boolean;
  decimals?: number;
}

export function formatMoney(value: MoneyStr, opts: FormatMoneyOptions = {}): string {
  const { lang = 'ru', compact = true, showSign = false, decimals = 2 } = opts;
  const raw = toBig(value);
  const neg = raw < 0n;
  const abs = neg ? -raw : raw;

  const sign = neg ? '-' : showSign && raw > 0n ? '+' : '';
  const wholeDollars = abs / MONEY_SCALE;
  const cents = (abs % MONEY_SCALE) / 100n;

  if (compact && wholeDollars >= 1000n) {
    const table = SUFFIXES[lang];
    for (const { threshold, suffix } of table) {
      if (wholeDollars >= threshold) {
        const scaled = (wholeDollars * 100n) / threshold;
        const intPart = scaled / 100n;
        const fracPart = (scaled % 100n).toString().padStart(2, '0');
        const formatted = decimals > 0 ? `${intPart}.${fracPart.slice(0, decimals)}` : `${intPart}`;
        return `${sign}$${formatted}${suffix}`;
      }
    }
  }

  const sep = lang === 'ru' ? ' ' : ',';
  const grouped = wholeDollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  if (decimals <= 0) return `${sign}$${grouped}`;
  const frac = cents.toString().padStart(2, '0').slice(0, decimals);
  return `${sign}$${grouped}.${frac}`;
}
