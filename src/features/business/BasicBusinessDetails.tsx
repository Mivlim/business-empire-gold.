// src/features/business/BasicBusinessDetails.tsx
import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Car,
  Clock,
  HardHat,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
} from 'lucide-react';
import { Money } from '../../core/bigMoney';
import { calculateBusinessHourlyNet } from '../../core/engine';
import { triggerHaptic } from '../../core/haptics';
import {
  BUILDER_HIRE_COST,
  calculateProjectEconomics,
  CONSTRUCTION_MATERIALS,
  CONSTRUCTION_PROJECTS,
  getParkingExpandCost,
  getPassiveUpgradeSpec,
  SHIPPING_VEHICLES,
  TAXI_VEHICLES,
} from '../../data/businessesBasic';
import { useGameStore } from '../../store/gameStore';
import type {
  ConstructionBusiness,
  FactoryBusiness,
  ShippingBusiness,
  ShopBusiness,
  TaxiBusiness,
} from '../../types/game';
import { MoneyText } from '../../components/ui/MoneyText';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { formatCountdown } from './BusinessSharedUi';

export const PassiveBusinessView: React.FC<{
  business: ShopBusiness | FactoryBusiness;
  nowMs: number;
}> = ({ business, nowMs }) => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const { upgrade } = business;
  const isMax = upgrade.level >= upgrade.maxLevel;
  const isUpgrading = upgrade.upgradeEndsAt !== null && upgrade.upgradeEndsAt > nowMs;
  const spec = getPassiveUpgradeSpec(business.type, business.tier, upgrade.level);

  const currentIncome = calculateBusinessHourlyNet(business, nowMs);
  const nextIncome = Money.mulRatio(upgrade.baseHourlyIncome, Math.pow(1.48, upgrade.level));
  const canAfford = Money.gte(state.cash, spec.cost);

  return (
    <div className="space-y-4 pt-3">
      <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/70 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">{lang === 'ru' ? 'Стадия развития' : 'Stage'}</span>
          <span className="font-extrabold tabular-nums">
            {upgrade.level} / {upgrade.maxLevel}
          </span>
        </div>
        <ProgressBar progress={upgrade.level / upgrade.maxLevel} colorClass="bg-emerald-500" />
        <div className="flex items-center justify-between text-xs pt-1">
          <span className="text-slate-500">{lang === 'ru' ? 'Текущий доход' : 'Current income'}</span>
          <MoneyText value={currentIncome} showSign colorBySign suffix="/ч" className="font-bold" />
        </div>
      </div>

      {isMax ? (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-center text-xs font-bold text-emerald-600 dark:text-emerald-400">
          {lang === 'ru'
            ? 'Достигнута максимальная стадия! Предприятие готово к корпоративному слиянию.'
            : 'Max stage reached! Ready for corporate merger.'}
        </div>
      ) : isUpgrading ? (
        <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-indigo-600 dark:text-indigo-300">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {lang === 'ru'
                ? `Расширение до стадии ${upgrade.pendingLevel}`
                : `Upgrading to stage ${upgrade.pendingLevel}`}
            </span>
            <span className="tabular-nums">{formatCountdown(upgrade.upgradeEndsAt!, nowMs)}</span>
          </div>
          <p className="text-[11px] text-slate-500">
            {lang === 'ru'
              ? 'Используйте «Ускорить -35%» выше, чтобы сократить время строительства.'
              : 'Use Speed Up above to cut remaining build time.'}
          </p>
        </div>
      ) : (
        <button
          type="button"
          disabled={!canAfford}
          onClick={() => {
            if (state.startPassiveUpgrade(business.id)) {
              void triggerHaptic(haptics, 'success');
            }
          }}
          className="w-full p-4 rounded-2xl bg-emerald-600 disabled:opacity-45 text-white flex items-center justify-between active:scale-[0.98] transition"
        >
          <div className="flex items-center gap-2.5 text-left">
            <ArrowUpCircle className="w-6 h-6 shrink-0" />
            <div>
              <div className="text-xs font-bold">
                {lang === 'ru'
                  ? `Расширить до стадии ${upgrade.level + 1}`
                  : `Expand to Stage ${upgrade.level + 1}`}
              </div>
              <div className="text-[11px] opacity-90">
                {lang === 'ru' ? 'Будет: ' : 'Next: '}
                <MoneyText value={nextIncome} suffix="/ч" /> • ~{Math.ceil(spec.durationSec / 60)}{' '}
                {lang === 'ru' ? 'мин' : 'm'}
              </div>
            </div>
          </div>
          <MoneyText value={spec.cost} className="text-sm font-extrabold shrink-0" />
        </button>
      )}
    </div>
  );
};

export const FleetBusinessView: React.FC<{
  business: TaxiBusiness | ShippingBusiness;
}> = ({ business }) => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const [subTab, setSubTab] = useState<'fleet' | 'shop'>('fleet');
  const catalog = business.type === 'taxi' ? TAXI_VEHICLES : SHIPPING_VEHICLES;

  const expand1Cost = getParkingExpandCost(business.type, business.parkingCapacity, 1);
  const expand5Cost = getParkingExpandCost(business.type, business.parkingCapacity, 5);
  const freeSlots = business.parkingCapacity - business.vehicles.length;

  const cityVansCount = business.vehicles.filter((v) => v.category === 'city_van').length;
  const longTrucksCount = business.vehicles.filter((v) => v.category === 'long_truck').length;

  return (
    <div className="space-y-4 pt-3">
      <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/70 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">
            {lang === 'ru' ? 'Парковочные места' : 'Parking Capacity'}
          </span>
          <span className="font-bold tabular-nums">
            {business.vehicles.length} / {business.parkingCapacity}
          </span>
        </div>
        <ProgressBar
          progress={business.vehicles.length / Math.max(1, business.parkingCapacity)}
          colorClass="bg-cyan-500"
        />

        {business.type === 'shipping' && (
          <div className="flex justify-between text-[11px] text-slate-500 pt-0.5">
            <span>
              {lang === 'ru' ? 'Городские фургоны:' : 'City Vans:'}{' '}
              <b className="text-slate-900 dark:text-white">{cityVansCount}</b>
            </span>
            <span>
              {lang === 'ru' ? 'Фуры:' : 'Trucks:'}{' '}
              <b className="text-slate-900 dark:text-white">{longTrucksCount}</b>
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            disabled={Money.lt(state.cash, expand1Cost)}
            onClick={() => {
              if (state.expandFleetParking(business.id, 1)) void triggerHaptic(haptics, 'light');
            }}
            className="py-2 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold disabled:opacity-45"
          >
            +1 {lang === 'ru' ? 'место' : 'slot'} • <MoneyText value={expand1Cost} />
          </button>
          <button
            type="button"
            disabled={Money.lt(state.cash, expand5Cost)}
            onClick={() => {
              if (state.expandFleetParking(business.id, 5)) void triggerHaptic(haptics, 'medium');
            }}
            className="py-2 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold disabled:opacity-45"
          >
            +5 {lang === 'ru' ? 'мест' : 'slots'} • <MoneyText value={expand5Cost} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setSubTab('fleet')}
          className={`py-1.5 rounded-xl text-xs font-bold ${
            subTab === 'fleet' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          {lang === 'ru' ? `Автопарк (${business.vehicles.length})` : `Fleet (${business.vehicles.length})`}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('shop')}
          className={`py-1.5 rounded-xl text-xs font-bold ${
            subTab === 'shop' ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          {lang === 'ru' ? 'Купить технику' : 'Buy Vehicles'}
        </button>
      </div>

      {subTab === 'fleet' ? (
        business.vehicles.length === 0 ? (
          <div className="p-5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
            <p className="text-xs text-slate-500">
              {lang === 'ru'
                ? 'Парк пуст. Купите первую машину, чтобы пошёл доход.'
                : 'Fleet is empty. Buy your first vehicle to start earning.'}
            </p>
            <button
              type="button"
              onClick={() => setSubTab('shop')}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              {lang === 'ru' ? 'Перейти к покупке' : 'Go to Shop'}
            </button>
          </div>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
            {business.vehicles.map((veh) => {
              const spec = catalog.find((c) => c.modelId === veh.modelId);
              const lifeRatio = Math.max(0, veh.remainingKm / Math.max(1, veh.maxKm));
              return (
                <div
                  key={veh.id}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {business.type === 'taxi' ? (
                        <Car className="w-4 h-4 text-amber-500 shrink-0" />
                      ) : (
                        <Truck className="w-4 h-4 text-sky-500 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{spec?.name ?? veh.modelId}</div>
                        <MoneyText value={veh.hourlyIncome} showSign colorBySign suffix="/ч" className="text-[11px] font-semibold" />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        state.sellFleetVehicle(business.id, veh.id);
                        void triggerHaptic(haptics, 'light');
                      }}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500"
                      title={lang === 'ru' ? 'Продать авто' : 'Sell vehicle'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] text-slate-500 mb-1 tabular-nums">
                      <span>{lang === 'ru' ? 'Остаток ресурса' : 'Remaining mileage'}</span>
                      <span className={lifeRatio < 0.2 ? 'text-rose-500 font-bold' : ''}>
                        {Math.round(veh.remainingKm).toLocaleString()} / {veh.maxKm.toLocaleString()} км
                      </span>
                    </div>
                    <ProgressBar
                      progress={lifeRatio}
                      heightClass="h-1.5"
                      colorClass={lifeRatio < 0.2 ? 'bg-rose-500' : 'bg-emerald-500'}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
          {catalog.map((spec) => {
            const canBuyOne = freeSlots >= 1 && Money.gte(state.cash, spec.price);
            const canBuyFive = freeSlots >= 5 && Money.gte(state.cash, Money.mulInt(spec.price, 5));
            return (
              <div
                key={spec.modelId}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                      {lang === 'ru' ? spec.categoryLabelRu : spec.categoryLabelEn}
                    </span>
                    <div className="text-xs font-bold">{spec.name}</div>
                    <div className="text-[11px] text-slate-500">
                      <MoneyText value={spec.hourlyIncome} showSign colorBySign suffix="/ч" className="font-semibold" />{' '}
                      • {spec.maxKm.toLocaleString()} км
                    </div>
                  </div>
                  <MoneyText value={spec.price} className="text-xs font-extrabold shrink-0" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!canBuyOne}
                    onClick={() => {
                      if (state.buyFleetVehicle(business.id, spec.modelId, 1)) {
                        void triggerHaptic(haptics, 'success');
                      }
                    }}
                    className="py-1.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-[11px] font-bold"
                  >
                    {lang === 'ru' ? 'Купить 1 шт' : 'Buy x1'}
                  </button>
                  <button
                    type="button"
                    disabled={!canBuyFive}
                    onClick={() => {
                      if (state.buyFleetVehicle(business.id, spec.modelId, 5)) {
                        void triggerHaptic(haptics, 'success');
                      }
                    }}
                    className="py-1.5 rounded-xl bg-slate-900 dark:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-bold"
                  >
                    {lang === 'ru' ? 'Купить 5 шт' : 'Buy x5'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const ConstructionBusinessView: React.FC<{
  business: ConstructionBusiness;
  nowMs: number;
}> = ({ business, nowMs }) => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const [subTab, setSubTab] = useState<'projects' | 'warehouse' | 'builders'>('projects');

  const busyBuilders = business.activeProjects.reduce((acc, p) => acc + p.buildersAssigned, 0);
  const freeBuilders = business.totalBuilders - busyBuilders;

  return (
    <div className="space-y-4 pt-3">
      <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/70 text-xs">
        <div>
          <div className="text-[10px] text-slate-500">
            {lang === 'ru' ? 'Свободно строителей' : 'Free Builders'}
          </div>
          <div className="font-extrabold tabular-nums">
            {freeBuilders} / {business.totalBuilders}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-slate-500">
            {lang === 'ru' ? 'Чистая прибыль строек' : 'Total Build Profit'}
          </div>
          <MoneyText value={business.completedProfit} colorBySign className="font-extrabold" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
        {(
          [
            { id: 'projects', ru: 'Проекты', en: 'Projects' },
            { id: 'warehouse', ru: 'Склад', en: 'Materials' },
            { id: 'builders', ru: 'Рабочие', en: 'Builders' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`py-1.5 rounded-xl text-[11px] font-bold ${
              subTab === tab.id ? 'bg-white dark:bg-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            {lang === 'ru' ? tab.ru : tab.en}
          </button>
        ))}
      </div>

      {subTab === 'projects' && (
        <div className="space-y-3 max-h-80 overflow-y-auto pr-0.5">
          {business.activeProjects.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase text-indigo-500">
                {lang === 'ru' ? 'В строительстве' : 'In Progress'} ({business.activeProjects.length})
              </div>
              {business.activeProjects.map((prj) => {
                const totalMs = Math.max(1000, prj.endsAt - prj.startedAt);
                const progress = Math.min(1, (nowMs - prj.startedAt) / totalMs);
                return (
                  <div
                    key={prj.id}
                    className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 space-y-1.5"
                  >
                    <div className="flex justify-between text-xs font-bold">
                      <span>{prj.name}</span>
                      <span className="tabular-nums text-indigo-500">
                        {formatCountdown(prj.endsAt, nowMs)}
                      </span>
                    </div>
                    <ProgressBar progress={progress} colorClass="bg-indigo-500" heightClass="h-1.5" />
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>{prj.buildersAssigned} {lang === 'ru' ? 'раб.' : 'workers'}</span>
                      <span>
                        {lang === 'ru' ? 'Выплата:' : 'Payout:'}{' '}
                        <MoneyText value={prj.payout} className="font-bold text-emerald-500" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-2.5">
            {CONSTRUCTION_PROJECTS.map((tpl) => {
              const econ = calculateProjectEconomics(tpl);
              let missingCost = Money.zero;
              let hasAllMaterials = true;

              for (const mat of CONSTRUCTION_MATERIALS) {
                const need = tpl.materials[mat.id] ?? 0;
                const have = business.materials[mat.id] ?? 0;
                if (have < need) {
                  hasAllMaterials = false;
                  missingCost = Money.add(missingCost, Money.mulInt(mat.unitPrice, need - have));
                }
              }

              const hasBuilders = freeBuilders >= tpl.requiredBuilders;

              return (
                <div
                  key={tpl.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold">
                        {lang === 'ru' ? tpl.nameRu : tpl.nameEn}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {tpl.requiredBuilders} {lang === 'ru' ? 'строителей' : 'builders'} •{' '}
                        {Math.round(tpl.durationSec / 60)} {lang === 'ru' ? 'мин' : 'm'} •{' '}
                        <span className="text-emerald-500 font-semibold">
                          +{Math.round(tpl.profitMargin * 100)}% {lang === 'ru' ? 'маржа' : 'margin'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <MoneyText value={econ.payout} className="block text-xs font-extrabold text-emerald-500" />
                      <span className="text-[10px] text-slate-400">
                        (+<MoneyText value={econ.netProfit} />)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    {CONSTRUCTION_MATERIALS.map((mat) => {
                      const need = tpl.materials[mat.id];
                      const have = business.materials[mat.id] ?? 0;
                      const ok = have >= need;
                      return (
                        <span
                          key={mat.id}
                          className={`px-2 py-0.5 rounded-lg tabular-nums ${
                            ok
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {lang === 'ru' ? mat.nameRu : mat.nameEn}: {have}/{need}
                        </span>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    {!hasAllMaterials && (
                      <button
                        type="button"
                        disabled={Money.lt(state.cash, missingCost)}
                        onClick={() => {
                          if (state.buyMissingMaterialsForProject(business.id, tpl.id)) {
                            void triggerHaptic(haptics, 'light');
                          }
                        }}
                        className="flex-1 py-2 px-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-[11px] font-bold disabled:opacity-40 flex items-center justify-center gap-1"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        {lang === 'ru' ? 'Докупить:' : 'Buy:'} <MoneyText value={missingCost} />
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={!hasAllMaterials || !hasBuilders}
                      onClick={() => {
                        if (state.startConstructionProject(business.id, tpl.id)) {
                          void triggerHaptic(haptics, 'success');
                        }
                      }}
                      className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-[11px] font-bold"
                    >
                      {!hasBuilders
                        ? lang === 'ru'
                          ? `Нужно ${tpl.requiredBuilders} раб.`
                          : `Need ${tpl.requiredBuilders} workers`
                        : lang === 'ru'
                          ? 'Начать стройку'
                          : 'Start Build'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'warehouse' && (
        <div className="space-y-2">
          {CONSTRUCTION_MATERIALS.map((mat) => {
            const have = business.materials[mat.id] ?? 0;
            const cost100 = Money.mulInt(mat.unitPrice, 100);
            const cost1000 = Money.mulInt(mat.unitPrice, 1000);
            return (
              <div
                key={mat.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-amber-500" />
                    {lang === 'ru' ? mat.nameRu : mat.nameEn}
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {lang === 'ru' ? 'На складе:' : 'In stock:'}{' '}
                    <b className="text-slate-900 dark:text-white">
                      {have.toLocaleString()} {lang === 'ru' ? mat.unitRu : mat.unitEn}
                    </b>{' '}
                    (<MoneyText value={mat.unitPrice} />/ед.)
                  </div>
                </div>

                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={Money.lt(state.cash, cost100)}
                    onClick={() => state.buyConstructionMaterial(business.id, mat.id, 100)}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-[11px] font-bold"
                  >
                    +100
                  </button>
                  <button
                    type="button"
                    disabled={Money.lt(state.cash, cost1000)}
                    onClick={() => state.buyConstructionMaterial(business.id, mat.id, 1000)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-bold"
                  >
                    +1k
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'builders' && (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <HardHat className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-bold">
                {lang === 'ru' ? `Штат: ${business.totalBuilders} строителей` : `Staff: ${business.totalBuilders} builders`}
              </div>
              <div className="text-xs text-slate-500">
                {lang === 'ru' ? 'Найм 1 рабочего: ' : '1 builder: '}
                <MoneyText value={BUILDER_HIRE_COST} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[5, 20, 50].map((qty) => {
              const cost = Money.mulInt(BUILDER_HIRE_COST, qty);
              return (
                <button
                  key={qty}
                  type="button"
                  disabled={Money.lt(state.cash, cost)}
                  onClick={() => {
                    if (state.hireBuilders(business.id, qty)) void triggerHaptic(haptics, 'success');
                  }}
                  className="py-2.5 px-2 rounded-xl bg-emerald-600 disabled:opacity-40 text-white flex flex-col items-center"
                >
                  <span className="text-xs font-extrabold inline-flex items-center gap-0.5">
                    <Plus className="w-3 h-3" /> {qty}
                  </span>
                  <MoneyText value={cost} className="text-[10px] opacity-90" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
