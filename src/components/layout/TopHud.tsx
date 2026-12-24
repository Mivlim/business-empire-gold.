// src/components/layout/TopHud.tsx
import React from 'react';
import { calculateTotalHourlyNet } from '../../core/engine';
import { t } from '../../core/i18n';
import { useGameStore } from '../../store/gameStore';
import { MoneyText } from '../ui/MoneyText';

export const TopHud: React.FC = () => {
  const state = useGameStore();
  const hourlyNet = calculateTotalHourlyNet(state, state.meta.lastTickAt);
  const lang = state.settings.language;

  return (
    <header className="safe-pt sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto max-w-md px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t(lang, 'hud.balance')}
          </div>
          <MoneyText
            value={state.cash}
            compact={false}
            decimals={2}
            className="block truncate text-lg font-bold text-slate-900 dark:text-white"
          />
        </div>

        <div className="text-right shrink-0 rounded-xl bg-slate-100 dark:bg-slate-900 px-3 py-1.5 border border-slate-200 dark:border-slate-800">
          <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {lang === 'ru' ? 'Поток' : 'Cashflow'}
          </div>
          <MoneyText
            value={hourlyNet}
            compact
            showSign
            colorBySign
            suffix={t(lang, 'hud.perHour')}
            className="text-xs font-semibold"
          />
        </div>
      </div>
    </header>
  );
};
