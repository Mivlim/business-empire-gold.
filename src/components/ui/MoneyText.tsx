// src/components/ui/MoneyText.tsx
import React from 'react';
import { formatMoney, Money, type MoneyStr } from '../../core/bigMoney';
import { useGameStore } from '../../store/gameStore';

interface MoneyTextProps {
  value: MoneyStr;
  compact?: boolean;
  showSign?: boolean;
  decimals?: number;
  colorBySign?: boolean;
  suffix?: string;
  className?: string;
}

export const MoneyText: React.FC<MoneyTextProps> = ({
  value,
  compact = true,
  showSign = false,
  decimals = 2,
  colorBySign = false,
  suffix = '',
  className = '',
}) => {
  const lang = useGameStore((s) => s.settings.language);
  const formatted = formatMoney(value, { lang, compact, showSign, decimals });

  let signColor = '';
  if (colorBySign) {
    if (Money.gt(value, Money.zero)) signColor = 'text-emerald-500 dark:text-emerald-400';
    else if (Money.isNegative(value)) signColor = 'text-rose-500 dark:text-rose-400';
    else signColor = 'text-slate-500 dark:text-slate-400';
  }

  return (
    <span className={`tabular-nums ${signColor} ${className}`}>
      {formatted}
      {suffix}
    </span>
  );
};
