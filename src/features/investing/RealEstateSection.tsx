// src/features/investing/RealEstateSection.tsx
import React, { useState } from 'react';
import { Check, Home, MapPin, Wrench } from 'lucide-react';
import { Money } from '../../core/bigMoney';
import { triggerHaptic } from '../../core/haptics';
import {
  getRealEstateById,
  REAL_ESTATE_CATALOG,
  type RealEstateCatalogItem,
} from '../../data/realEstate';
import { useGameStore } from '../../store/gameStore';
import { MoneyText } from '../../components/ui/MoneyText';
import { SheetModal } from '../../components/ui/SheetModal';

export const RealEstateSection: React.FC = () => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const [view, setView] = useState<'market' | 'owned'>('market');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const ownedMap = state.investing.realEstate;
  const ownedCount = Object.keys(ownedMap).length;

  const list = REAL_ESTATE_CATALOG.filter((item) =>
    view === 'owned' ? Boolean(ownedMap[item.id]) : true
  );

  const selected: RealEstateCatalogItem | null = selectedId
    ? getRealEstateById(selectedId) ?? null
    : null;
  const selectedOwned = selected ? ownedMap[selected.id] ?? null : null;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setView('market')}
          className={`py-1.5 rounded-xl text-xs font-semibold transition ${
            view === 'market'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500'
          }`}
        >
          {lang === 'ru'
            ? `Каталог (${REAL_ESTATE_CATALOG.length})`
            : `Market (${REAL_ESTATE_CATALOG.length})`}
        </button>
        <button
          type="button"
          onClick={() => setView('owned')}
          className={`py-1.5 rounded-xl text-xs font-semibold transition ${
            view === 'owned'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-500'
          }`}
        >
          {lang === 'ru' ? `Мои объекты (${ownedCount})` : `Owned (${ownedCount})`}
        </button>
      </div>

      {list.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
          {lang === 'ru'
            ? 'У вас пока нет объектов недвижимости. Выберите первый объект в каталоге.'
            : 'No properties owned yet. Pick one from the market catalog.'}
        </div>
      ) : (
        <div className="space-y-2">
          {list.map((prop) => {
            const owned = ownedMap[prop.id];
            const currentRent = owned
              ? Money.mulRatio(owned.baseHourlyRent, owned.rentMultiplier)
              : prop.baseHourlyRent;

            return (
              <button
                key={prop.id}
                type="button"
                onClick={() => setSelectedId(prop.id)}
                className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center text-lg shrink-0">
                    {prop.countryFlag}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {lang === 'ru' ? prop.nameRu : prop.nameEn}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>{lang === 'ru' ? prop.cityRu : prop.cityEn}</span>
                      {owned && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold">
                          {owned.purchasedUpgradeIds.length}/{prop.upgrades.length}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {owned ? (
                    <>
                      <MoneyText value={currentRent} showSign colorBySign suffix="/ч" className="block text-xs font-bold" />
                      <span className="text-[10px] text-slate-400">
                        x{owned.rentMultiplier.toFixed(2)}
                      </span>
                    </>
                  ) : (
                    <>
                      <MoneyText value={prop.price} className="block text-xs font-bold" />
                      <MoneyText value={prop.baseHourlyRent} showSign suffix="/ч" className="text-[10px] text-emerald-500 font-semibold" />
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <SheetModal
        open={selected !== null}
        title={selected ? (lang === 'ru' ? selected.nameRu : selected.nameEn) : ''}
        onClose={() => setSelectedId(null)}
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/70">
              <div>
                <div className="text-xs text-slate-500 flex items-center gap-1">
                  <Home className="w-3.5 h-3.5" />
                  {selected.countryFlag} {lang === 'ru' ? selected.cityRu : selected.cityEn}
                </div>
                <MoneyText
                  value={selectedOwned ? selectedOwned.purchasePrice : selected.price}
                  className="text-xl font-extrabold mt-0.5 block"
                />
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">
                  {lang === 'ru' ? 'Аренда в час' : 'Hourly Rent'}
                </div>
                <MoneyText
                  value={
                    selectedOwned
                      ? Money.mulRatio(selectedOwned.baseHourlyRent, selectedOwned.rentMultiplier)
                      : selected.baseHourlyRent
                  }
                  showSign
                  colorBySign
                  suffix="/ч"
                  className="text-base font-bold"
                />
              </div>
            </div>

            {!selectedOwned ? (
              <button
                type="button"
                disabled={Money.lt(state.cash, selected.price)}
                onClick={() => {
                  if (state.buyRealEstate(selected.id)) {
                    void triggerHaptic(haptics, 'success');
                  }
                }}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 disabled:opacity-40 text-white font-bold text-sm active:scale-[0.98]"
              >
                {lang === 'ru' ? 'Купить объект за ' : 'Purchase for '}
                <MoneyText value={selected.price} />
              </button>
            ) : (
              <>
                <div className="space-y-2">
                  <h4 className="text-xs font-bold flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <Wrench className="w-3.5 h-3.5 text-amber-500" />
                    {lang === 'ru' ? 'Улучшения и ремонт (навсегда повышают аренду)' : 'Upgrades & Renovations'}
                  </h4>

                  {selected.upgrades.map((upg) => {
                    const bought = selectedOwned.purchasedUpgradeIds.includes(upg.id);
                    const cost = Money.mulRatio(selected.price, upg.costRatio);
                    const canAfford = Money.gte(state.cash, cost);

                    return (
                      <button
                        key={upg.id}
                        type="button"
                        disabled={bought || !canAfford}
                        onClick={() => {
                          if (state.upgradeRealEstate(selected.id, upg.id)) {
                            void triggerHaptic(haptics, 'success');
                          }
                        }}
                        className={`w-full p-3 rounded-2xl border flex items-center justify-between text-left transition ${
                          bought
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 disabled:opacity-50'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-semibold">
                            {lang === 'ru' ? upg.nameRu : upg.nameEn}
                          </div>
                          <div className="text-[11px] text-emerald-500 font-medium">
                            +{Math.round(upg.rentBoost * 100)}% {lang === 'ru' ? 'к аренде' : 'rent'}
                          </div>
                        </div>
                        {bought ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <MoneyText value={cost} className="text-xs font-bold" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (state.sellRealEstate(selected.id)) {
                      void triggerHaptic(haptics, 'medium');
                      setSelectedId(null);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold"
                >
                  {lang === 'ru' ? 'Продать объект (85%): ' : 'Sell property (85%): '}
                  <MoneyText value={Money.pct(selectedOwned.purchasePrice, 85)} />
                </button>
              </>
            )}
          </div>
        )}
      </SheetModal>
    </div>
  );
};
