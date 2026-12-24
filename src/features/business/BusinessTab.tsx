// src/features/business/BusinessTab.tsx
import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Car,
  CarFront,
  Clock,
  Code2,
  Droplets,
  Factory,
  HardHat,
  Landmark,
  Layers,
  Plane,
  Plus,
  Store,
  Trophy,
  Truck,
} from 'lucide-react';
import { Money, moneyFromDollars } from '../../core/bigMoney';
import { calculateBusinessHourlyNet } from '../../core/engine';
import { triggerHaptic } from '../../core/haptics';
import {
  BANK_OPEN_COST,
  DEALERSHIP_OPEN_COST,
  FOOTBALL_OPEN_COST,
  IT_OPEN_COST,
  OIL_GAS_OPEN_COST,
} from '../../data/businessesAdvanced';
import {
  CONSTRUCTION_OPEN_COST,
  FACTORY_TIERS,
  SHIPPING_OPEN_COST,
  SHOP_TIERS,
  TAXI_OPEN_COST,
} from '../../data/businessesBasic';
import { getEffectiveMaxSlots } from '../../store/businessBasicSlice';
import { useGameStore } from '../../store/gameStore';
import type { BusinessEntity } from '../../types/game';
import { MoneyText } from '../../components/ui/MoneyText';
import { SheetModal } from '../../components/ui/SheetModal';
import {
  BankBusinessView,
  DealershipBusinessView,
  FootballBusinessView,
  ItBusinessView,
  MergerBusinessView,
  OilGasBusinessView,
} from './AdvancedBusinessDetails';
import {
  ConstructionBusinessView,
  FleetBusinessView,
  PassiveBusinessView,
} from './BasicBusinessDetails';
import { BusinessManageHeader, formatCountdown } from './BusinessSharedUi';
import { MergersModal } from './MergersModal';

function getBusinessIcon(type: BusinessEntity['type']) {
  switch (type) {
    case 'shop':
      return { Icon: Store, color: 'bg-emerald-500/15 text-emerald-500' };
    case 'factory':
      return { Icon: Factory, color: 'bg-blue-500/15 text-blue-500' };
    case 'taxi':
      return { Icon: Car, color: 'bg-amber-500/15 text-amber-500' };
    case 'shipping':
      return { Icon: Truck, color: 'bg-sky-500/15 text-sky-500' };
    case 'construction':
      return { Icon: HardHat, color: 'bg-orange-500/15 text-orange-500' };
    case 'dealership':
      return { Icon: CarFront, color: 'bg-rose-500/15 text-rose-500' };
    case 'it':
      return { Icon: Code2, color: 'bg-indigo-500/15 text-indigo-500' };
    case 'football':
      return { Icon: Trophy, color: 'bg-yellow-500/15 text-yellow-500' };
    case 'bank':
      return { Icon: Landmark, color: 'bg-cyan-500/15 text-cyan-500' };
    case 'oil_gas':
      return { Icon: Droplets, color: 'bg-slate-500/20 text-slate-700 dark:text-slate-200' };
    case 'airline':
      return { Icon: Plane, color: 'bg-sky-500/15 text-sky-500' };
    case 'clothing_brand':
    case 'space_agency':
    case 'holding':
    case 'hotel':
      return { Icon: Layers, color: 'bg-violet-500/15 text-violet-500' };
    default:
      return { Icon: Building2, color: 'bg-violet-500/15 text-violet-500' };
  }
}

function getBusinessSubtitle(biz: BusinessEntity, lang: 'ru' | 'en', nowMs: number): string {
  switch (biz.type) {
    case 'shop':
    case 'factory':
      return biz.upgrade.upgradeEndsAt && biz.upgrade.upgradeEndsAt > nowMs
        ? `${lang === 'ru' ? 'Ур.' : 'Lv.'} ${biz.upgrade.level}/${biz.upgrade.maxLevel} • ⏳ ${formatCountdown(biz.upgrade.upgradeEndsAt, nowMs)}`
        : `${lang === 'ru' ? 'Стадия' : 'Stage'} ${biz.upgrade.level}/${biz.upgrade.maxLevel}`;
    case 'taxi':
    case 'shipping':
      return `${lang === 'ru' ? 'Техника' : 'Fleet'}: ${biz.vehicles.length}/${biz.parkingCapacity}`;
    case 'construction':
      return `${lang === 'ru' ? 'Строек' : 'Builds'}: ${biz.activeProjects.length} • ${biz.totalBuilders} ${lang === 'ru' ? 'раб.' : 'staff'}`;
    case 'bank':
      return `${lang === 'ru' ? 'Хранилище ур.' : 'Vault lv.'} ${biz.vaultLevel}/35`;
    case 'oil_gas':
      return `${lang === 'ru' ? 'Стадия' : 'Stage'} ${biz.stage}/63`;
    case 'it':
      return `${lang === 'ru' ? 'Штат' : 'Staff'}: ${biz.employees.length} • ${lang === 'ru' ? 'Проектов' : 'Projects'}: ${biz.activeContracts.length}`;
    case 'football':
      return `${lang === 'ru' ? 'Рейтинг' : 'Rating'}: ${biz.clubRating} • ${lang === 'ru' ? 'Лига' : 'League'} ${biz.leagueLevel}`;
    case 'dealership':
      return `${lang === 'ru' ? 'Авто в салоне' : 'In stock'}: ${biz.inventory.length}/${biz.showroomCapacity}`;
    default:
      return `${lang === 'ru' ? 'Этап' : 'Stage'} ${biz.stage}/${biz.maxStage}`;
  }
}

function hasAnyActiveTimer(biz: BusinessEntity, nowMs: number): boolean {
  switch (biz.type) {
    case 'shop':
    case 'factory':
      return biz.upgrade.upgradeEndsAt !== null && biz.upgrade.upgradeEndsAt > nowMs;
    case 'construction':
      return biz.activeProjects.some((p) => p.endsAt > nowMs);
    case 'dealership':
      return biz.inventory.some((c) => c.repairEndsAt !== null && c.repairEndsAt > nowMs);
    case 'it':
      return biz.activeContracts.some((c) => c.endsAt > nowMs);
    case 'bank':
      return biz.vaultUpgradeEndsAt !== null && biz.vaultUpgradeEndsAt > nowMs;
    case 'oil_gas':
    case 'clothing_brand':
    case 'space_agency':
    case 'holding':
    case 'airline':
    case 'hotel':
      return biz.stageUpgradeEndsAt !== null && biz.stageUpgradeEndsAt > nowMs;
    default:
      return false;
  }
}

export const BusinessTab: React.FC = () => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedBizId, setSelectedBizId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [mergersOpen, setMergersOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const maxSlots = getEffectiveMaxSlots(state);
  const canOpenMore = state.businesses.length < maxSlots;
  const totalBizHourly = Money.sum(
    state.businesses.map((b) => calculateBusinessHourlyNet(b, nowMs))
  );

  const selectedBiz = selectedBizId
    ? state.businesses.find((b) => b.id === selectedBizId) ?? null
    : null;

  const tryOpen = (fn: () => boolean) => {
    if (fn()) {
      void triggerHaptic(haptics, 'success');
      setCreateOpen(false);
    } else {
      void triggerHaptic(haptics, 'warning');
    }
  };

  return (
    <div className="space-y-4 pb-4">
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex items-center justify-between">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-500">
            {lang === 'ru' ? 'Доход компаний' : 'Businesses Cashflow'}
          </div>
          <MoneyText value={totalBizHourly} showSign colorBySign suffix="/ч" className="text-xl font-extrabold block mt-0.5" />
        </div>

        <div className="text-right">
          <div className="text-[11px] text-slate-500">{lang === 'ru' ? 'Слоты' : 'Slots'}</div>
          <div className="text-base font-extrabold tabular-nums">
            {state.businesses.length} / {maxSlots}
          </div>
        </div>
      </section>

      {state.settings.features.expandedEdition && Money.gt(state.expanded.taxesOwed, Money.zero) && (
        <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <div>
              <div className="font-bold">{lang === 'ru' ? 'Налоги к оплате' : 'Taxes Due'}</div>
              <MoneyText value={state.expanded.taxesOwed} className="font-extrabold" />
            </div>
          </div>
          <button
            type="button"
            disabled={Money.lt(state.cash, state.expanded.taxesOwed)}
            onClick={() => state.payExpandedTaxes()}
            className="px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold disabled:opacity-40"
          >
            {lang === 'ru' ? 'Оплатить' : 'Pay'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={!canOpenMore}
          onClick={() => setCreateOpen(true)}
          className="py-3.5 px-3 rounded-2xl bg-emerald-600 disabled:opacity-45 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20 active:scale-[0.99] transition"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {canOpenMore
              ? lang === 'ru' ? 'Открыть бизнес' : 'New Business'
              : `${maxSlots}/${maxSlots}`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMergersOpen(true)}
          className="py-3.5 px-3 rounded-2xl bg-violet-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-violet-600/20 active:scale-[0.99] transition"
        >
          <Layers className="w-4 h-4 shrink-0" />
          <span>{lang === 'ru' ? 'Слияния' : 'Mergers'}</span>
        </button>
      </div>

      {state.businesses.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-2">
          <Building2 className="w-8 h-8 mx-auto text-slate-400" />
          <div className="text-sm font-bold">
            {lang === 'ru' ? 'У вас ещё нет компаний' : 'No businesses yet'}
          </div>
          <p className="text-xs text-slate-500">
            {lang === 'ru'
              ? 'Откройте Малый магазин, Таксопарк или Завод, чтобы запустить пассивный доход.'
              : 'Open a Small Shop, Taxi Company or Factory to start generating cashflow.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {state.businesses.map((biz) => {
            const { Icon, color } = getBusinessIcon(biz.type);
            const hourly = calculateBusinessHourlyNet(biz, nowMs);
            const timerActive = hasAnyActiveTimer(biz, nowMs);

            return (
              <button
                key={biz.id}
                type="button"
                onClick={() => setSelectedBizId(biz.id)}
                className="w-full p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-left active:scale-[0.99] transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold truncate">{biz.name}</span>
                      {biz.taxFrozen && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 text-[9px] font-bold">
                          TAX
                        </span>
                      )}
                      {timerActive && <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {getBusinessSubtitle(biz, lang, nowMs)}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {biz.type === 'construction' || biz.type === 'dealership' ? (
                    <span className="text-[11px] font-bold text-orange-500">
                      {biz.type === 'construction'
                        ? lang === 'ru' ? 'Проектный' : 'Projects'
                        : lang === 'ru' ? 'Торговля' : 'Trading'}
                    </span>
                  ) : (
                    <MoneyText value={hourly} showSign colorBySign suffix="/ч" className="text-xs font-extrabold" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <SheetModal
        open={createOpen}
        title={lang === 'ru' ? 'Открыть новую компанию' : 'Start a Company'}
        onClose={() => setCreateOpen(false)}
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {lang === 'ru' ? 'Торговля (10 стадий)' : 'Retail Shops (10 stages)'}
            </h4>
            {SHOP_TIERS.map((s) => (
              <button
                key={s.tier}
                type="button"
                disabled={Money.lt(state.cash, s.openCost)}
                onClick={() => tryOpen(() => state.openShop(s.tier))}
                className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between disabled:opacity-45"
              >
                <div className="text-left">
                  <div className="text-xs font-bold">{lang === 'ru' ? s.nameRu : s.nameEn}</div>
                  <div className="text-[11px] text-emerald-500">
                    {lang === 'ru' ? 'Старт: ' : 'Starts at '}
                    <MoneyText value={s.baseHourlyIncome} suffix="/ч" />
                  </div>
                </div>
                <MoneyText value={s.openCost} className="text-xs font-extrabold" />
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {lang === 'ru' ? 'Производство (база для слияний)' : 'Factories (merger base)'}
            </h4>
            {FACTORY_TIERS.map((f) => (
              <button
                key={f.tier}
                type="button"
                disabled={Money.lt(state.cash, f.openCost)}
                onClick={() => tryOpen(() => state.openFactory(f.tier))}
                className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between disabled:opacity-45"
              >
                <div className="text-left">
                  <div className="text-xs font-bold">
                    {lang === 'ru' ? f.nameRu : f.nameEn} ({f.maxLevel}{' '}
                    {lang === 'ru' ? 'стадий' : 'stages'})
                  </div>
                  <div className="text-[11px] text-emerald-500">
                    <MoneyText value={f.baseHourlyIncome} suffix="/ч" />
                  </div>
                </div>
                <MoneyText value={f.openCost} className="text-xs font-extrabold" />
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {lang === 'ru' ? 'Операционные отрасли' : 'Operational Industries'}
            </h4>

            {[
              { nameRu: 'Таксопарк', nameEn: 'Taxi Company', descRu: 'Автопарк с ресурсом пробега (5 классов)', descEn: 'Fleet with mileage wear', cost: TAXI_OPEN_COST, open: () => state.openTaxi() },
              { nameRu: 'Транспортная компания', nameEn: 'Shipping Company', descRu: 'Фургоны и фуры (нужна для слияний)', descEn: 'Vans & trucks (for mergers)', cost: SHIPPING_OPEN_COST, open: () => state.openShipping() },
              { nameRu: 'Строительная компания', nameEn: 'Construction Company', descRu: 'Рабочие, склад материалов, маржа 45–55%', descEn: 'Workers, materials, 45-55% margin', cost: CONSTRUCTION_OPEN_COST, open: () => state.openConstruction() },
            ].map((item) => (
              <button
                key={item.nameEn}
                type="button"
                disabled={Money.lt(state.cash, item.cost)}
                onClick={() => tryOpen(item.open)}
                className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between disabled:opacity-45"
              >
                <div className="text-left">
                  <div className="text-xs font-bold">{lang === 'ru' ? item.nameRu : item.nameEn}</div>
                  <div className="text-[11px] text-slate-500">{lang === 'ru' ? item.descRu : item.descEn}</div>
                </div>
                <MoneyText value={item.cost} className="text-xs font-extrabold shrink-0" />
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {lang === 'ru' ? 'Сложные отрасли и лейтгейм' : 'Advanced & Endgame'}
            </h4>

            {[
              { nameRu: 'Автосалон', nameEn: 'Car Dealership', descRu: 'Перекуп б/у авто, диагност, ремонт', descEn: 'Used car flipping & repairs', cost: DEALERSHIP_OPEN_COST, open: () => state.openDealership() },
              { nameRu: 'IT-компания', nameEn: 'IT Company', descRu: '6 ролей, ФОТ каждый час, контракты до $180 млрд', descEn: '6 roles, hourly payroll, up to $180B', cost: IT_OPEN_COST, open: () => state.openItCompany() },
              { nameRu: 'Футбольный клуб', nameEn: 'Football Club', descRu: 'Трансферы, 5 лиг и спонсоры', descEn: 'Transfers, 5 leagues & sponsors', cost: FOOTBALL_OPEN_COST, open: () => state.openFootballClub() },
              { nameRu: 'Банк', nameEn: 'Bank', descRu: '35 уровней Vault, ползунки ставок', descEn: '35 Vault levels, rate sliders', cost: BANK_OPEN_COST, open: () => state.openBank() },
              { nameRu: 'Нефтегазовая компания', nameEn: 'Oil & Gas Corp.', descRu: '63 стадии, нефтяные и газовые скважины', descEn: '63 stages, oil & gas wells', cost: OIL_GAS_OPEN_COST, open: () => state.openOilGas() },
            ].map((item) => (
              <button
                key={item.nameEn}
                type="button"
                disabled={Money.lt(state.cash, item.cost)}
                onClick={() => tryOpen(item.open)}
                className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between disabled:opacity-45"
              >
                <div className="text-left">
                  <div className="text-xs font-bold">{lang === 'ru' ? item.nameRu : item.nameEn}</div>
                  <div className="text-[11px] text-slate-500">{lang === 'ru' ? item.descRu : item.descEn}</div>
                </div>
                <MoneyText value={item.cost} className="text-xs font-extrabold shrink-0" />
              </button>
            ))}

            {state.settings.features.expandedEdition && (
              <button
                type="button"
                disabled={Money.lt(state.cash, moneyFromDollars(350_000_000n))}
                onClick={() => tryOpen(() => state.openAirlineExpanded())}
                className="w-full p-3 rounded-2xl bg-amber-500/10 border border-amber-500/35 flex items-center justify-between disabled:opacity-45"
              >
                <div className="text-left">
                  <div className="text-xs font-bold">
                    {lang === 'ru' ? 'Авиакомпания (Expanded)' : 'Airlines (Expanded)'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'ru' ? '6 стадий расширения флота' : '6 fleet stages'}
                  </div>
                </div>
                <MoneyText value={moneyFromDollars(350_000_000n)} className="text-xs font-extrabold shrink-0" />
              </button>
            )}
          </div>
        </div>
      </SheetModal>

      <MergersModal open={mergersOpen} onClose={() => setMergersOpen(false)} />

      <SheetModal
        open={selectedBiz !== null}
        title={lang === 'ru' ? 'Управление компанией' : 'Company Management'}
        onClose={() => setSelectedBizId(null)}
      >
        {selectedBiz && (
          <div>
            <BusinessManageHeader
              business={selectedBiz}
              nowMs={nowMs}
              hasActiveTimer={hasAnyActiveTimer(selectedBiz, nowMs)}
              onSold={() => setSelectedBizId(null)}
            />

            {(selectedBiz.type === 'shop' || selectedBiz.type === 'factory') && (
              <PassiveBusinessView business={selectedBiz} nowMs={nowMs} />
            )}
            {(selectedBiz.type === 'taxi' || selectedBiz.type === 'shipping') && (
              <FleetBusinessView business={selectedBiz} />
            )}
            {selectedBiz.type === 'construction' && (
              <ConstructionBusinessView business={selectedBiz} nowMs={nowMs} />
            )}
            {selectedBiz.type === 'dealership' && (
              <DealershipBusinessView business={selectedBiz} nowMs={nowMs} />
            )}
            {selectedBiz.type === 'it' && (
              <ItBusinessView business={selectedBiz} nowMs={nowMs} />
            )}
            {selectedBiz.type === 'football' && (
              <FootballBusinessView business={selectedBiz} nowMs={nowMs} />
            )}
            {selectedBiz.type === 'bank' && (
              <BankBusinessView business={selectedBiz} nowMs={nowMs} />
            )}
            {selectedBiz.type === 'oil_gas' && (
              <OilGasBusinessView business={selectedBiz} nowMs={nowMs} />
            )}
            {(selectedBiz.type === 'clothing_brand' ||
              selectedBiz.type === 'space_agency' ||
              selectedBiz.type === 'holding' ||
              selectedBiz.type === 'airline' ||
              selectedBiz.type === 'hotel') && (
              <MergerBusinessView business={selectedBiz} nowMs={nowMs} />
            )}
          </div>
        )}
      </SheetModal>
    </div>
  );
};
