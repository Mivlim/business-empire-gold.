// src/features/investing/StocksSection.tsx
import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { Money, moneyToApproxNumber } from '../../core/bigMoney';
import { triggerHaptic } from '../../core/haptics';
import { useGameStore } from '../../store/gameStore';
import type { StockMarketItem } from '../../types/game';
import { MoneyText } from '../../components/ui/MoneyText';
import { SheetModal } from '../../components/ui/SheetModal';
import { SparklineChart } from '../../components/ui/SparklineChart';

type StockFilter = 'all' | 'owned' | 'bought_out';
type StockSort = 'price_asc' | 'div_desc' | 'dip_best';

export const StocksSection: React.FC = () => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StockFilter>('all');
  const [sort, setSort] = useState<StockSort>('price_asc');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tradeMode, setTradeMode] = useState<'buy' | 'sell'>('buy');
  const [qtyInput, setQtyInput] = useState<number>(1);

  const stockList = useMemo(() => Object.values(state.investing.stocks), [state.investing.stocks]);

  const filteredStocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = stockList.filter((s) => {
      if (filter === 'owned' && s.ownedShares <= 0) return false;
      if (filter === 'bought_out' && s.ownedShares < s.totalShares) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.ticker.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      if (sort === 'div_desc') return b.dividendPercentPerHour - a.dividendPercentPerHour;
      if (sort === 'dip_best') {
        const posA =
          (moneyToApproxNumber(a.currentPrice) - moneyToApproxNumber(a.minPrice)) /
          Math.max(0.01, moneyToApproxNumber(a.maxPrice) - moneyToApproxNumber(a.minPrice));
        const posB =
          (moneyToApproxNumber(b.currentPrice) - moneyToApproxNumber(b.minPrice)) /
          Math.max(0.01, moneyToApproxNumber(b.maxPrice) - moneyToApproxNumber(b.minPrice));
        return posA - posB;
      }
      return moneyToApproxNumber(a.currentPrice) - moneyToApproxNumber(b.currentPrice);
    });
  }, [stockList, search, filter, sort]);

  const selected: StockMarketItem | null = selectedId
    ? state.investing.stocks[selectedId] ?? null
    : null;

  const maxBuyable = useMemo(() => {
    if (!selected) return 0;
    const priceNum = moneyToApproxNumber(selected.currentPrice);
    if (priceNum <= 0) return 0;
    const affordable = Math.floor(moneyToApproxNumber(state.cash) / priceNum);
    const available = selected.totalShares - selected.ownedShares;
    return Math.max(0, Math.min(available, affordable));
  }, [selected, state.cash]);

  const openStock = (stock: StockMarketItem) => {
    setSelectedId(stock.id);
    setTradeMode('buy');
    setQtyInput(1);
  };

  const handleConfirmTrade = () => {
    if (!selected || qtyInput <= 0) return;
    const ok =
      tradeMode === 'buy'
        ? state.buyStock(selected.id, qtyInput)
        : state.sellStock(selected.id, qtyInput);

    if (ok) {
      void triggerHaptic(haptics, 'success');
      setQtyInput(1);
    } else {
      void triggerHaptic(haptics, 'warning');
    }
  };

  const applyPreset = (ratio: number) => {
    if (!selected) return;
    const limit = tradeMode === 'buy' ? maxBuyable : selected.ownedShares;
    setQtyInput(Math.max(1, Math.floor(limit * ratio)));
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ru' ? 'Поиск из 50 компаний...' : 'Search 50 stocks...'}
            className="w-full pl-9 pr-3 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as StockSort)}
          className="px-2.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium outline-none"
        >
          <option value="price_asc">{lang === 'ru' ? 'Дешевле' : 'Price ↑'}</option>
          <option value="div_desc">{lang === 'ru' ? 'Дивиденды ↓' : 'Dividends ↓'}</option>
          <option value="dip_best">{lang === 'ru' ? 'У дна (сигнал)' : 'Near Low'}</option>
        </select>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-900">
        {(
          [
            { id: 'all', ru: `Все (${stockList.length})`, en: `All (${stockList.length})` },
            {
              id: 'owned',
              ru: `Портфель (${stockList.filter((s) => s.ownedShares > 0).length})`,
              en: `Owned (${stockList.filter((s) => s.ownedShares > 0).length})`,
            },
            {
              id: 'bought_out',
              ru: `100% (${stockList.filter((s) => s.ownedShares >= s.totalShares).length})`,
              en: `100% (${stockList.filter((s) => s.ownedShares >= s.totalShares).length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`py-1.5 rounded-xl text-[11px] font-semibold transition ${
              filter === tab.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {lang === 'ru' ? tab.ru : tab.en}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filteredStocks.map((stock) => {
          const boughtOut = stock.ownedShares >= stock.totalShares;
          const ownedPct = ((stock.ownedShares / stock.totalShares) * 100).toFixed(2);
          const prev = stock.priceHistory[stock.priceHistory.length - 2] ?? moneyToApproxNumber(stock.currentPrice);
          const curr = moneyToApproxNumber(stock.currentPrice);
          const changePct = prev > 0 ? ((curr - prev) / prev) * 100 : 0;

          return (
            <button
              key={stock.id}
              type="button"
              onClick={() => openStock(stock)}
              className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3 text-left active:scale-[0.99] transition"
            >
              <div
                className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-white font-extrabold text-[11px] tracking-tight shadow-sm"
                style={{ backgroundColor: stock.color }}
              >
                {stock.ticker}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold truncate">{stock.name}</span>
                  {boughtOut && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[9px] font-bold shrink-0">
                      <CheckCircle2 className="w-2.5 h-2.5" /> 100%
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                  <span>{stock.sector}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    +{stock.dividendPercentPerHour.toFixed(2)}%/ч
                  </span>
                  {stock.ownedShares > 0 && !boughtOut && (
                    <span className="text-indigo-500 font-medium">{ownedPct}%</span>
                  )}
                </div>
              </div>

              <div className="w-14 shrink-0">
                <SparklineChart data={stock.priceHistory} height={28} />
              </div>

              <div className="text-right shrink-0 min-w-[74px]">
                <MoneyText value={stock.currentPrice} compact={false} decimals={2} className="block text-xs font-bold" />
                <span
                  className={`text-[10px] font-semibold tabular-nums ${
                    changePct >= 0 ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {changePct >= 0 ? '+' : ''}
                  {changePct.toFixed(2)}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <SheetModal
        open={selected !== null}
        title={selected ? `${selected.name} (${selected.ticker})` : ''}
        onClose={() => setSelectedId(null)}
      >
        {selected && (() => {
          const positionValue = Money.mulInt(selected.currentPrice, selected.ownedShares);
          const hourlyDiv = Money.pct(positionValue, selected.dividendPercentPerHour);
          const costBasis = Money.mulInt(selected.averageBuyPrice, selected.ownedShares);
          const unrealizedPnl = Money.sub(positionValue, costBasis);
          const maxLimit = tradeMode === 'buy' ? maxBuyable : selected.ownedShares;
          const clampedQty = Math.min(Math.max(0, qtyInput), maxLimit);
          const orderTotal = Money.mulInt(selected.currentPrice, clampedQty);

          return (
            <div className="space-y-4">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-xs text-slate-500">{selected.sector}</div>
                  <MoneyText
                    value={selected.currentPrice}
                    compact={false}
                    decimals={2}
                    className="text-2xl font-extrabold"
                  />
                </div>
                <div className="text-right text-xs">
                  <div className="text-slate-500">
                    {lang === 'ru' ? 'Дивиденды' : 'Dividends'}
                  </div>
                  <div className="font-bold text-emerald-500">
                    {selected.dividendPercentPerHour.toFixed(2)}% / {lang === 'ru' ? 'ч' : 'h'}
                  </div>
                </div>
              </div>

              <SparklineChart
                data={selected.priceHistory}
                minBound={moneyToApproxNumber(selected.minPrice)}
                maxBound={moneyToApproxNumber(selected.maxPrice)}
                avgBuyPrice={
                  selected.ownedShares > 0 ? moneyToApproxNumber(selected.averageBuyPrice) : undefined
                }
                interactive
                height={130}
              />

              <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/70 text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">
                    {lang === 'ru' ? 'В портфеле' : 'Owned'}
                  </div>
                  <div className="font-bold tabular-nums">
                    {selected.ownedShares.toLocaleString()} / {selected.totalShares.toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-500">
                    {lang === 'ru' ? 'Доход дивидендов' : 'Hourly Dividend'}
                  </div>
                  <MoneyText value={hourlyDiv} showSign colorBySign suffix="/ч" className="font-bold" />
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">
                    {lang === 'ru' ? 'Стоимость пакета' : 'Position Value'}
                  </div>
                  <MoneyText value={positionValue} className="font-bold" />
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-500">P&L</div>
                  <MoneyText value={unrealizedPnl} showSign colorBySign className="font-bold" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setTradeMode('buy');
                    setQtyInput(1);
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition ${
                    tradeMode === 'buy'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {lang === 'ru' ? 'Купить' : 'Buy'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTradeMode('sell');
                    setQtyInput(Math.min(1, selected.ownedShares));
                  }}
                  className={`py-2 rounded-xl text-xs font-bold transition ${
                    tradeMode === 'sell'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {lang === 'ru' ? 'Продать' : 'Sell'}
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    {lang === 'ru' ? 'Количество акций' : 'Shares'}
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    Max: {maxLimit.toLocaleString()}
                  </span>
                </div>

                <input
                  type="number"
                  min={0}
                  max={maxLimit}
                  value={qtyInput}
                  onChange={(e) => setQtyInput(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold tabular-nums outline-none focus:ring-2 focus:ring-emerald-500"
                />

                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: '10%', r: 0.1 },
                    { label: '25%', r: 0.25 },
                    { label: '50%', r: 0.5 },
                    { label: 'MAX', r: 1 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      disabled={maxLimit <= 0}
                      onClick={() => applyPreset(p.r)}
                      className="py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold active:scale-95 disabled:opacity-40"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={clampedQty <= 0}
                onClick={handleConfirmTrade}
                className={`w-full py-3.5 rounded-2xl text-white font-bold text-sm active:scale-[0.98] disabled:opacity-40 transition ${
                  tradeMode === 'buy' ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
              >
                {tradeMode === 'buy'
                  ? lang === 'ru' ? 'Купить на ' : 'Buy for '
                  : lang === 'ru' ? 'Продать на ' : 'Sell for '}
                <MoneyText value={orderTotal} />
              </button>
            </div>
          );
        })()}
      </SheetModal>
    </div>
  );
};
