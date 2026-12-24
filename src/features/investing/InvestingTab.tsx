// src/features/investing/InvestingTab.tsx
import React, { useMemo, useState } from 'react';
import { Bitcoin, Building, TrendingUp } from 'lucide-react';
import { Money } from '../../core/bigMoney';
import {
  calculateHourlyDividends,
  calculateHourlyRent,
  calculateNetWorthBreakdown,
} from '../../core/engine';
import { useGameStore } from '../../store/gameStore';
import { MoneyText } from '../../components/ui/MoneyText';
import { CryptoSection } from './CryptoSection';
import { RealEstateSection } from './RealEstateSection';
import { StocksSection } from './StocksSection';

type MarketSubTab = 'stocks' | 'real_estate' | 'crypto';

export const InvestingTab: React.FC = () => {
  const state = useGameStore();
  const lang = state.settings.language;
  const [subTab, setSubTab] = useState<MarketSubTab>('stocks');

  const summary = useMemo(() => {
    const nw = calculateNetWorthBreakdown(state);
    const cryptoOnly = Money.sum(
      Object.values(state.investing.crypto).map((c) =>
        Money.mulRatio(c.currentPrice, c.ownedAmount)
      )
    );
    const portfolioTotal = Money.sum([nw.stocks, nw.realEstate, cryptoOnly]);
    const hourlyDiv = calculateHourlyDividends(state);
    const hourlyRent = calculateHourlyRent(state);
    return {
      portfolioTotal,
      passiveTotal: Money.add(hourlyDiv, hourlyRent),
      hourlyDiv,
      hourlyRent,
    };
  }, [state]);

  return (
    <div className="space-y-4 pb-4">
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {lang === 'ru' ? 'Инвестиционный портфель' : 'Investment Portfolio'}
            </div>
            <MoneyText value={summary.portfolioTotal} className="text-2xl font-extrabold block mt-0.5" />
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-500">
              {lang === 'ru' ? 'Пассивно/ч' : 'Passive/h'}
            </div>
            <MoneyText
              value={summary.passiveTotal}
              showSign
              colorBySign
              suffix="/ч"
              className="text-sm font-bold"
            />
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px]">
          <div className="flex justify-between">
            <span className="text-slate-500">{lang === 'ru' ? 'Дивиденды:' : 'Dividends:'}</span>
            <MoneyText value={summary.hourlyDiv} showSign colorBySign suffix="/ч" className="font-semibold" />
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">{lang === 'ru' ? 'Аренда:' : 'Rent:'}</span>
            <MoneyText value={summary.hourlyRent} showSign colorBySign suffix="/ч" className="font-semibold" />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { id: 'stocks', ru: 'Акции', en: 'Stocks', icon: TrendingUp },
            { id: 'real_estate', ru: 'Недвиж.', en: 'Estate', icon: Building },
            { id: 'crypto', ru: 'Крипта', en: 'Crypto', icon: Bitcoin },
          ] as const
        ).map(({ id, ru, en, icon: Icon }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`py-2.5 px-2 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-emerald-600 border-emerald-500 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{lang === 'ru' ? ru : en}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'stocks' && <StocksSection />}
      {subTab === 'real_estate' && <RealEstateSection />}
      {subTab === 'crypto' && <CryptoSection />}
    </div>
  );
};
