// src/features/investing/CryptoSection.tsx
import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Money, moneyToApproxNumber } from '../../core/bigMoney';
import { triggerHaptic } from '../../core/haptics';
import { useGameStore } from '../../store/gameStore';
import type { CryptoMarketItem } from '../../types/game';
import { MoneyText } from '../../components/ui/MoneyText';
import { SheetModal } from '../../components/ui/SheetModal';
import { SparklineChart } from '../../components/ui/SparklineChart';

export const CryptoSection: React.FC = () => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tradeMode, setTradeMode] = useState<'buy' | 'sell'>('buy');
  const [amountInput, setAmountInput] = useState<string>('1');

  const coins = useMemo(() => Object.values(state.investing.crypto), [state.investing.crypto]);
  const selected: CryptoMarketItem | null = selectedId
    ? state.investing.crypto[selectedId] ?? null
    : null;

  const maxBuyable = useMemo(() => {
    if (!selected) return 0;
    const price = moneyToApproxNumber(selected.currentPrice);
    if (price <= 0) return 0;
    const affordable = moneyToApproxNumber(state.cash) / price;
    const available = Math.max(0, selected.totalSupply - selected.ownedAmount);
    return Number(Math.max(0, Math.min(available, affordable)).toFixed(4));
  }, [selected, state.cash]);

  const parsedAmount = Math.max(0, Number(amountInput) || 0);

  const applyPreset = (ratio: number) => {
    if (!selected) return;
    const limit = tradeMode === 'buy' ? maxBuyable : selected.ownedAmount;
    const val = limit * ratio;
    setAmountInput(val >= 100 ? String(Math.floor(val)) : val.toFixed(4));
  };

  const handleTrade = () => {
    if (!selected || parsedAmount <= 0) return;
    const ok =
      tradeMode === 'buy'
        ? state.buyCrypto(selected.id, parsedAmount)
        : state.sellCrypto(selected.id, parsedAmount);
    if (ok) {
      void triggerHaptic(haptics, 'success');
      setAmountInput('1');
    } else {
      void triggerHaptic(haptics, 'warning');
    }
  };

  return (
    <div className="space-y-2">
      {coins.map((coin) => {
        const prev = coin.priceHistory[coin.priceHistory.length - 2] ?? moneyToApproxNumber(coin.currentPrice);
        const curr = moneyToApproxNumber(coin.currentPrice);
        const changePct = prev > 0 ? ((curr - prev) / prev) * 100 : 0;
        const holdingValue = Money.mulRatio(coin.currentPrice, coin.ownedAmount);

        return (
          <button
            key={coin.id}
            type="button"
            onClick={() => {
              setSelectedId(coin.id);
              setTradeMode('buy');
              setAmountInput('1');
            }}
            className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3 text-left active:scale-[0.99] transition"
          >
            <div
              className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-white font-extrabold text-[11px]"
              style={{ backgroundColor: coin.color }}
            >
              {coin.symbol}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold truncate">{coin.name}</span>
                {coin.isNftCurrency && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-500 text-[9px] font-bold shrink-0">
                    <Sparkles className="w-2.5 h-2.5" /> NFT
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {coin.ownedAmount > 0 ? (
                  <span className="text-slate-700 dark:text-slate-300 font-medium tabular-nums">
                    {coin.ownedAmount.toLocaleString()} {coin.symbol} (
                    <MoneyText value={holdingValue} />)
                  </span>
                ) : (
                  <span>
                    {lang === 'ru' ? 'Волатильность' : 'Volatility'}: {Math.round(coin.volatility * 100)}%
                  </span>
                )}
              </div>
            </div>

            <div className="w-14 shrink-0">
              <SparklineChart data={coin.priceHistory} height={28} />
            </div>

            <div className="text-right shrink-0 min-w-[78px]">
              <MoneyText
                value={coin.currentPrice}
                compact={moneyToApproxNumber(coin.currentPrice) >= 10_000}
                decimals={2}
                className="block text-xs font-bold"
              />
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

      <SheetModal
        open={selected !== null}
        title={selected ? `${selected.name} (${selected.symbol})` : ''}
        onClose={() => setSelectedId(null)}
      >
        {selected && (() => {
          const limit = tradeMode === 'buy' ? maxBuyable : selected.ownedAmount;
          const clampedAmt = Math.min(parsedAmount, limit);
          const orderValue = Money.mulRatio(selected.currentPrice, clampedAmt);
          const posVal = Money.mulRatio(selected.currentPrice, selected.ownedAmount);
          const costBasis = Money.mulRatio(selected.averageBuyPrice, selected.ownedAmount);
          const pnl = Money.sub(posVal, costBasis);

          return (
            <div className="space-y-4">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-xs text-slate-500">
                    {selected.isNftCurrency
                      ? lang === 'ru' ? 'Валюта для покупки NFT' : 'Currency for NFT purchases'
                      : lang === 'ru' ? 'Высоковолатильный актив' : 'High-volatility asset'}
                  </div>
                  <MoneyText
                    value={selected.currentPrice}
                    compact={false}
                    decimals={2}
                    className="text-2xl font-extrabold"
                  />
                </div>
                <div className="text-right text-xs text-slate-500">
                  <div>{lang === 'ru' ? 'Эмиссия' : 'Supply'}</div>
                  <div className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {(selected.totalSupply / 1_000_000).toFixed(0)}M
                  </div>
                </div>
              </div>

              <SparklineChart
                data={selected.priceHistory}
                minBound={moneyToApproxNumber(selected.minPrice)}
                maxBound={moneyToApproxNumber(selected.maxPrice)}
                avgBuyPrice={
                  selected.ownedAmount > 0 ? moneyToApproxNumber(selected.averageBuyPrice) : undefined
                }
                interactive
                height={130}
              />

              <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/70 text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">{lang === 'ru' ? 'Баланс' : 'Balance'}</div>
                  <div className="font-bold tabular-nums">
                    {selected.ownedAmount.toLocaleString()} {selected.symbol}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-500">P&L</div>
                  <MoneyText value={pnl} showSign colorBySign className="font-bold" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setTradeMode('buy');
                    setAmountInput('1');
                  }}
                  className={`py-2 rounded-xl text-xs font-bold ${
                    tradeMode === 'buy' ? 'bg-emerald-600 text-white' : 'text-slate-500'
                  }`}
                >
                  {lang === 'ru' ? 'Купить' : 'Buy'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTradeMode('sell');
                    setAmountInput(String(selected.ownedAmount));
                  }}
                  className={`py-2 rounded-xl text-xs font-bold ${
                    tradeMode === 'sell' ? 'bg-rose-600 text-white' : 'text-slate-500'
                  }`}
                >
                  {lang === 'ru' ? 'Продать' : 'Sell'}
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>{lang === 'ru' ? 'Количество' : 'Amount'} ({selected.symbol})</span>
                  <span className="tabular-nums">Max: {limit.toLocaleString()}</span>
                </div>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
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
                      disabled={limit <= 0}
                      onClick={() => applyPreset(p.r)}
                      className="py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold disabled:opacity-40"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={clampedAmt <= 0}
                onClick={handleTrade}
                className={`w-full py-3.5 rounded-2xl text-white font-bold text-sm disabled:opacity-40 ${
                  tradeMode === 'buy' ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
              >
                {tradeMode === 'buy'
                  ? lang === 'ru' ? 'Купить на ' : 'Buy for '
                  : lang === 'ru' ? 'Продать на ' : 'Sell for '}
                <MoneyText value={orderValue} />
              </button>
            </div>
          );
        })()}
      </SheetModal>
    </div>
  );
};
