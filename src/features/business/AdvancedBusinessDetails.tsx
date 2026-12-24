// src/features/business/AdvancedBusinessDetails.tsx
import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  Briefcase,
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  Landmark,
  Lock,
  RefreshCw,
  SearchCheck,
  Trophy,
  UserMinus,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { Money, moneyFromDollars } from '../../core/bigMoney';
import {
  calculateBankMetrics,
  calculateBusinessHourlyNet,
  calculateOilGasHourlyIncome,
} from '../../core/engine';
import { triggerHaptic } from '../../core/haptics';
import {
  BANK_MAX_VAULT_LEVEL,
  DEALERSHIP_SHOWROOM_SLOT_COST,
  DEALERSHIP_TIERS,
  FOOTBALL_LEAGUES,
  FOOTBALL_SPONSORS,
  GAS_WELL_PRICE,
  generateTransferPlayers,
  getBankVaultUpgradeSpec,
  getItWorkstationExpandCost,
  getMergerStageUpgradeSpec,
  getOilGasContractRequirements,
  IT_CONTRACT_TEMPLATES,
  IT_ROLES,
  OIL_GAS_MAX_STAGE,
  OIL_WELL_PRICE,
} from '../../data/businessesAdvanced';
import type { MatchResult } from '../../store/businessAdvancedSlice';
import { useGameStore } from '../../store/gameStore';
import type {
  BankBusiness,
  DealershipBusiness,
  FootballBusiness,
  FootballPlayer,
  ItBusiness,
  ItRole,
  MergerBusiness,
  OilGasBusiness,
} from '../../types/game';
import { MoneyText } from '../../components/ui/MoneyText';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { formatCountdown } from './BusinessSharedUi';

export const DealershipBusinessView: React.FC<{
  business: DealershipBusiness;
  nowMs: number;
}> = ({ business, nowMs }) => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;
  const [subTab, setSubTab] = useState<'market' | 'showroom' | 'licenses'>('market');

  const expandCost = Money.mulRatio(
    DEALERSHIP_SHOWROOM_SLOT_COST,
    Math.pow(1.35, business.showroomCapacity - 4)
  );

  return (
    <div className="space-y-4 pt-3">
      <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/70 flex items-center justify-between text-xs">
        <div>
          <span className="text-slate-500">{lang === 'ru' ? 'Места в салоне:' : 'Showroom:'}</span>{' '}
          <b className="tabular-nums">
            {business.inventory.length}/{business.showroomCapacity}
          </b>
        </div>
        <button
          type="button"
          disabled={Money.lt(state.cash, expandCost)}
          onClick={() => state.expandDealershipShowroom(business.id)}
          className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold disabled:opacity-40"
        >
          +2 • <MoneyText value={expandCost} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
        {(
          [
            { id: 'market', ru: 'Рынок б/у', en: 'Used Market' },
            { id: 'showroom', ru: `Салон (${business.inventory.length})`, en: `Stock (${business.inventory.length})` },
            { id: 'licenses', ru: 'Лицензии', en: 'Licenses' },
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

      {subTab === 'market' && (
        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
          <button
            type="button"
            onClick={() => state.refreshDealershipMarket(business.id)}
            className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {lang === 'ru' ? 'Обновить объявления' : 'Refresh Listings'}
          </button>

          {business.marketListings.map((lot) => {
            const tierSpec = DEALERSHIP_TIERS.find((t) => t.tier === lot.tier)!;
            const totalWithRepair = Money.add(lot.askingPrice, lot.repairCost);
            const expectedProfit = Money.sub(lot.marketValue, totalWithRepair);

            return (
              <div
                key={lot.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold">{lot.modelName}</div>
                    <div className="text-[11px] text-slate-500">
                      {lang === 'ru' ? 'Рынок:' : 'Market:'}{' '}
                      <MoneyText value={lot.marketValue} className="font-semibold text-slate-700 dark:text-slate-300" />
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400">{lang === 'ru' ? 'Цена лота' : 'Asking'}</div>
                    <MoneyText value={lot.askingPrice} className="text-xs font-extrabold" />
                  </div>
                </div>

                {lot.inspected ? (
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5 text-[11px]">
                    <div className="grid grid-cols-2 gap-1 text-slate-500">
                      <span>Двигатель: <b>-{lot.damage.engine}%</b></span>
                      <span>Кузов: <b>-{lot.damage.body}%</b></span>
                      <span>Ходовая: <b>-{lot.damage.suspension}%</b></span>
                      <span>Электрика: <b>-{lot.damage.electronics}%</b></span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                      <span>{lang === 'ru' ? 'Ремонт:' : 'Repair:'} <MoneyText value={lot.repairCost} className="font-bold" /></span>
                      <span>
                        {lang === 'ru' ? 'Прогноз:' : 'Est. P&L:'}{' '}
                        <MoneyText value={expectedProfit} showSign colorBySign className="font-bold" />
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-amber-600 dark:text-amber-400">
                    {lang === 'ru'
                      ? 'Состояние скрыто. Нанимайте диагноста, чтобы не уйти в минус.'
                      : 'Hidden condition. Inspect first to avoid lemons.'}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={lot.inspected || Money.lt(state.cash, tierSpec.inspectFee)}
                    onClick={() => {
                      if (state.inspectDealershipListing(business.id, lot.id)) {
                        void triggerHaptic(haptics, 'light');
                      }
                    }}
                    className="py-2 px-2 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[11px] font-bold disabled:opacity-40 flex items-center justify-center gap-1"
                  >
                    <SearchCheck className="w-3.5 h-3.5" />
                    {lot.inspected ? 'OK' : <MoneyText value={tierSpec.inspectFee} />}
                  </button>

                  <button
                    type="button"
                    disabled={
                      business.inventory.length >= business.showroomCapacity ||
                      Money.lt(state.cash, lot.askingPrice)
                    }
                    onClick={() => {
                      if (state.buyDealershipListing(business.id, lot.id)) {
                        void triggerHaptic(haptics, 'success');
                      }
                    }}
                    className="py-2 px-2 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-[11px] font-bold"
                  >
                    {lang === 'ru' ? 'Выкупить' : 'Buy Car'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'showroom' && (
        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
          {business.inventory.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              {lang === 'ru' ? 'В салоне нет машин. Выкупите лот на рынке б/у.' : 'No cars in showroom.'}
            </p>
          ) : (
            business.inventory.map((car) => (
              <div
                key={car.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs font-bold">{car.modelName}</div>
                    <div className="text-[11px] text-slate-500">
                      {lang === 'ru' ? 'Куплена за ' : 'Bought for '}
                      <MoneyText value={car.purchasePrice} />
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400">{lang === 'ru' ? 'Цена продажи' : 'Sale Value'}</div>
                    <MoneyText value={car.marketValue} className="text-xs font-extrabold text-emerald-500" />
                  </div>
                </div>

                {car.status === 'needs_repair' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={Money.lt(state.cash, car.repairCost)}
                      onClick={() => {
                        if (state.startDealershipRepair(business.id, car.id)) {
                          void triggerHaptic(haptics, 'medium');
                        }
                      }}
                      className="py-2 rounded-xl bg-amber-500 text-slate-950 text-[11px] font-bold disabled:opacity-40 flex items-center justify-center gap-1"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      {lang === 'ru' ? 'Ремонт ' : 'Repair '}
                      <MoneyText value={car.repairCost} />
                    </button>
                    <button
                      type="button"
                      onClick={() => state.sellDealershipCar(business.id, car.id)}
                      className="py-2 rounded-xl border border-rose-500/40 text-rose-500 text-[11px] font-bold"
                    >
                      {lang === 'ru' ? 'Слить как есть' : 'Sell As-Is'}
                    </button>
                  </div>
                )}

                {car.status === 'repairing' && car.repairEndsAt && (
                  <div className="py-2 px-3 rounded-xl bg-indigo-500/15 text-indigo-500 text-xs font-bold flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {lang === 'ru' ? 'В сервисе...' : 'Repairing...'}
                    </span>
                    <span className="tabular-nums">{formatCountdown(car.repairEndsAt, nowMs)}</span>
                  </div>
                )}

                {car.status === 'ready' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (state.sellDealershipCar(business.id, car.id)) {
                        void triggerHaptic(haptics, 'success');
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    {lang === 'ru' ? 'Продать за ' : 'Sell for '}
                    <MoneyText value={car.marketValue} />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'licenses' && (
        <div className="space-y-2">
          {DEALERSHIP_TIERS.map((t) => {
            const unlocked = business.unlockedTiers.includes(t.tier);
            return (
              <div
                key={t.tier}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold">{lang === 'ru' ? t.nameRu : t.nameEn}</div>
                  <div className="text-[11px] text-slate-500">
                    ${(t.minMarketUsd / 1000).toLocaleString()}k – ${(t.maxMarketUsd / 1000).toLocaleString()}k
                  </div>
                </div>
                {unlocked ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <button
                    type="button"
                    disabled={Money.lt(state.cash, t.licenseCost)}
                    onClick={() => {
                      if (state.unlockDealershipTier(business.id, t.tier)) {
                        void triggerHaptic(haptics, 'success');
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold"
                  >
                    <MoneyText value={t.licenseCost} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const ItBusinessView: React.FC<{
  business: ItBusiness;
  nowMs: number;
}> = ({ business, nowMs }) => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;
  const [subTab, setSubTab] = useState<'contracts' | 'hire' | 'staff'>('contracts');

  const hourlyPayroll = Money.sum(business.employees.map((e) => e.hourlySalary));
  const expand5Cost = getItWorkstationExpandCost(business.workstationCapacity, 5);
  const freeStaff = business.employees.filter((e) => e.assignedContractId === null);

  return (
    <div className="space-y-4 pt-3">
      <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-rose-600 dark:text-rose-300 font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            {lang === 'ru' ? 'Фонд зарплат в час:' : 'Hourly Payroll:'}
          </span>
          <MoneyText value={Money.neg(hourlyPayroll)} showSign colorBySign suffix="/ч" className="font-extrabold" />
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
          <span>
            {lang === 'ru' ? 'Рабочие места:' : 'Seats:'}{' '}
            <b className="tabular-nums">{business.employees.length}/{business.workstationCapacity}</b>
            {' • '}
            {lang === 'ru' ? 'Свободны:' : 'Free:'} <b>{freeStaff.length}</b>
          </span>
          <button
            type="button"
            disabled={Money.lt(state.cash, expand5Cost)}
            onClick={() => state.expandItOffice(business.id, 5)}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold disabled:opacity-40"
          >
            +5 • <MoneyText value={expand5Cost} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
        {(
          [
            { id: 'contracts', ru: `Проекты (${business.activeContracts.length})`, en: `Contracts (${business.activeContracts.length})` },
            { id: 'hire', ru: 'Биржа найма', en: 'Hire' },
            { id: 'staff', ru: `Штат (${business.employees.length})`, en: `Staff (${business.employees.length})` },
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

      {subTab === 'contracts' && (
        <div className="space-y-3 max-h-80 overflow-y-auto pr-0.5">
          {business.activeContracts.map((c) => {
            const progress = Math.min(1, (nowMs - c.startedAt) / Math.max(1000, c.endsAt - c.startedAt));
            return (
              <div
                key={c.id}
                className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 space-y-1.5"
              >
                <div className="flex justify-between text-xs font-bold">
                  <span className="truncate">{c.title}</span>
                  <span className="tabular-nums text-indigo-500 shrink-0">
                    {formatCountdown(c.endsAt, nowMs)}
                  </span>
                </div>
                <ProgressBar progress={progress} colorClass="bg-indigo-500" heightClass="h-1.5" />
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>{c.assignedEmployeeIds.length} {lang === 'ru' ? 'спец.' : 'devs'}</span>
                  <MoneyText value={c.payout} showSign className="font-bold text-emerald-500" />
                </div>
              </div>
            );
          })}

          {IT_CONTRACT_TEMPLATES.map((tpl) => {
            let rolesOk = true;
            let bestSkillSum = 0;
            for (const [roleKey, need] of Object.entries(tpl.requiredRoles)) {
              const pool = freeStaff
                .filter((e) => e.role === (roleKey as ItRole))
                .sort((a, b) => b.skill - a.skill);
              if (pool.length < (need ?? 0)) {
                rolesOk = false;
              } else {
                for (let i = 0; i < (need ?? 0); i++) bestSkillSum += pool[i].skill;
              }
            }
            const canLaunch = rolesOk && bestSkillSum >= tpl.requiredTotalSkill;

            return (
              <div
                key={tpl.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                      {lang === 'ru' ? tpl.titleRu : tpl.titleEn}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {Math.round((tpl.durationSec / 3600) * 10) / 10} {lang === 'ru' ? 'ч' : 'h'} • Skill ≥ {tpl.requiredTotalSkill}
                    </div>
                  </div>
                  <MoneyText value={tpl.payout} className="text-xs font-extrabold text-emerald-500 shrink-0" />
                </div>

                <div className="flex flex-wrap gap-1 text-[10px]">
                  {Object.entries(tpl.requiredRoles).map(([roleKey, need]) => {
                    const meta = IT_ROLES.find((r) => r.role === roleKey);
                    const have = freeStaff.filter((e) => e.role === roleKey).length;
                    const ok = have >= (need ?? 0);
                    return (
                      <span
                        key={roleKey}
                        className={`px-2 py-0.5 rounded-lg tabular-nums ${
                          ok ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {lang === 'ru' ? meta?.nameRu : meta?.nameEn}: {have}/{need}
                      </span>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={!canLaunch}
                  onClick={() => {
                    if (state.startItContract(business.id, tpl.id)) {
                      void triggerHaptic(haptics, 'success');
                    }
                  }}
                  className="w-full py-2 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold"
                >
                  {canLaunch
                    ? lang === 'ru' ? 'Запустить проект' : 'Launch Contract'
                    : rolesOk
                      ? `${lang === 'ru' ? 'Мало навыка:' : 'Low skill:'} ${bestSkillSum}/${tpl.requiredTotalSkill}`
                      : lang === 'ru' ? 'Не хватает свободных ролей' : 'Need more free specialists'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'hire' && (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
          <button
            type="button"
            onClick={() => state.refreshItCandidates(business.id)}
            className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {lang === 'ru' ? 'Новые резюме' : 'Refresh Candidates'}
          </button>

          {business.candidatesPool.map((c) => {
            const roleMeta = IT_ROLES.find((r) => r.role === c.role);
            const hireFee = Money.mulInt(c.hourlySalary, 2);
            const canHire =
              business.employees.length < business.workstationCapacity &&
              Money.gte(state.cash, hireFee);

            return (
              <div
                key={c.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold">
                    {c.name}{' '}
                    <span className="text-violet-500">
                      ({lang === 'ru' ? roleMeta?.nameRu : roleMeta?.nameEn})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    Skill: <b className="text-slate-900 dark:text-white">{c.skill}</b> •{' '}
                    <MoneyText value={c.hourlySalary} suffix="/ч" className="text-rose-500 font-semibold" />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canHire}
                  onClick={() => {
                    if (state.hireItEmployee(business.id, c.id)) {
                      void triggerHaptic(haptics, 'success');
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <MoneyText value={hireFee} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'staff' && (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
          {business.employees.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              {lang === 'ru' ? 'Штат пуст. Наймите команду на бирже.' : 'No staff hired yet.'}
            </p>
          ) : (
            business.employees.map((e) => {
              const roleMeta = IT_ROLES.find((r) => r.role === e.role);
              const busy = e.assignedContractId !== null;
              return (
                <div
                  key={e.id}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold">
                      {e.name} • {lang === 'ru' ? roleMeta?.nameRu : roleMeta?.nameEn}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Skill {e.skill} • <MoneyText value={e.hourlySalary} suffix="/ч" className="text-rose-500" />
                      {busy && (
                        <span className="ml-1.5 text-indigo-500 font-semibold">
                          • {lang === 'ru' ? 'На проекте' : 'On contract'}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => state.fireItEmployee(business.id, e.id)}
                    className="p-2 rounded-xl bg-rose-500/10 text-rose-500 disabled:opacity-30"
                    title={lang === 'ru' ? 'Уволить' : 'Fire'}
                  >
                    <UserMinus className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export const FootballBusinessView: React.FC<{
  business: FootballBusiness;
  nowMs: number;
}> = ({ business, nowMs }) => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const [subTab, setSubTab] = useState<'league' | 'transfers' | 'sponsors'>('league');
  const [transferPool, setTransferPool] = useState<FootballPlayer[]>(() =>
    generateTransferPlayers(business.leagueLevel, 8)
  );
  const [lastMatch, setLastMatch] = useState<MatchResult | null>(null);

  const league = FOOTBALL_LEAGUES.find((l) => l.level === business.leagueLevel) ?? FOOTBALL_LEAGUES[0];
  const expandCost = Money.mulRatio(moneyFromDollars(2_500_000n), Math.pow(1.4, business.squadCapacity - 15));

  return (
    <div className="space-y-4 pt-3">
      <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/70 text-center">
        <div>
          <div className="text-[10px] text-slate-500">{lang === 'ru' ? 'Рейтинг' : 'Rating'}</div>
          <div className="text-lg font-extrabold text-amber-500 tabular-nums">{business.clubRating}</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-500">{lang === 'ru' ? 'Лига' : 'League'}</div>
          <div className="text-lg font-extrabold tabular-nums">{business.leagueLevel}/5</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-500">{lang === 'ru' ? 'Состав' : 'Squad'}</div>
          <div className="text-lg font-extrabold tabular-nums">
            {business.players.length}/{business.squadCapacity}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
        {(
          [
            { id: 'league', ru: 'Матчи', en: 'Matches' },
            { id: 'transfers', ru: 'Трансферы', en: 'Transfers' },
            { id: 'sponsors', ru: 'Спонсоры', en: 'Sponsors' },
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

      {subTab === 'league' && (
        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                {lang === 'ru' ? league.nameRu : league.nameEn}
              </span>
              {business.superLeagueWon && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-500 text-[10px] font-bold">
                  CHAMPION
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500">
              {lang === 'ru' ? 'Рекомендуемый рейтинг:' : 'Target Rating:'} <b>{league.targetRating}</b> •{' '}
              {lang === 'ru' ? 'Призовые:' : 'Win Prize:'}{' '}
              <MoneyText value={league.winPrize} className="font-bold text-emerald-500" />
            </div>
            <button
              type="button"
              onClick={() => {
                const res = state.playFootballMatch(business.id);
                setLastMatch(res);
                if (res) void triggerHaptic(haptics, res.outcome === 'win' ? 'success' : 'light');
              }}
              className="w-full py-3 rounded-xl bg-emerald-600 text-white text-xs font-bold active:scale-[0.98]"
            >
              {lang === 'ru' ? 'Сыграть матч лиги' : 'Play League Match'}
            </button>

            {lastMatch && (
              <div
                className={`p-2.5 rounded-xl text-xs font-semibold text-center ${
                  lastMatch.outcome === 'win'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : lastMatch.outcome === 'draw'
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'bg-rose-500/15 text-rose-500'
                }`}
              >
                {lastMatch.outcome === 'win'
                  ? `${lang === 'ru' ? 'Победа! Приз:' : 'Victory! Prize:'} `
                  : lastMatch.outcome === 'draw'
                    ? `${lang === 'ru' ? 'Ничья! Приз:' : 'Draw! Prize:'} `
                    : lang === 'ru' ? 'Поражение — усильте состав трансферами.' : 'Defeat — upgrade your squad.'}
                {Money.gt(lastMatch.prize, Money.zero) && <MoneyText value={lastMatch.prize} showSign />}
                {lastMatch.promoted && (lang === 'ru' ? ' • Повышение в лиге!' : ' • League Promoted!')}
              </div>
            )}
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {business.players
              .slice()
              .sort((a, b) => b.rating - a.rating)
              .map((p) => (
                <div
                  key={p.id}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between text-xs"
                >
                  <span>
                    <b className="text-amber-500 mr-1.5">{p.rating}</b>
                    {p.name} <span className="text-slate-400">({p.position}, {p.age})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => state.sellFootballPlayer(business.id, p.id)}
                    className="text-[11px] text-rose-500 font-semibold"
                  >
                    {lang === 'ru' ? 'Продать' : 'Sell'}
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {subTab === 'transfers' && (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTransferPool(generateTransferPlayers(business.leagueLevel, 8))}
              className="py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {lang === 'ru' ? 'Обновить рынок' : 'Scout Players'}
            </button>
            <button
              type="button"
              disabled={Money.lt(state.cash, expandCost)}
              onClick={() => state.expandFootballSquad(business.id)}
              className="py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold disabled:opacity-40"
            >
              +3 {lang === 'ru' ? 'места' : 'slots'} • <MoneyText value={expandCost} />
            </button>
          </div>

          {transferPool.map((p) => (
            <div
              key={p.id}
              className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold">
                  <span className="text-amber-500 mr-1.5">OVR {p.rating}</span>
                  {p.name}
                </div>
                <div className="text-[11px] text-slate-500">
                  {p.position} • {p.age} {lang === 'ru' ? 'лет' : 'y/o'}
                </div>
              </div>
              <button
                type="button"
                disabled={
                  business.players.length >= business.squadCapacity ||
                  Money.lt(state.cash, p.marketValue)
                }
                onClick={() => {
                  if (state.buyFootballPlayer(business.id, p)) {
                    setTransferPool((prev) => prev.filter((x) => x.id !== p.id));
                    void triggerHaptic(haptics, 'success');
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold"
              >
                <MoneyText value={p.marketValue} />
              </button>
            </div>
          ))}
        </div>
      )}

      {subTab === 'sponsors' && (
        <div className="space-y-2.5">
          {business.activeSponsor && business.activeSponsor.endsAt > nowMs && (
            <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-xs flex items-center justify-between">
              <div>
                <div className="font-bold text-emerald-600 dark:text-emerald-400">
                  {business.activeSponsor.brandName}
                </div>
                <MoneyText value={business.activeSponsor.hourlyIncome} showSign suffix="/ч" className="font-extrabold" />
              </div>
              <span className="tabular-nums font-bold">
                {formatCountdown(business.activeSponsor.endsAt, nowMs)}
              </span>
            </div>
          )}

          {FOOTBALL_SPONSORS.map((sp) => {
            const eligible = business.clubRating >= sp.minRating;
            return (
              <div
                key={sp.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold">{sp.brandName}</div>
                  <div className="text-[11px] text-slate-500">
                    <MoneyText value={sp.hourlyIncome} showSign colorBySign suffix="/ч" className="font-semibold" /> •{' '}
                    {Math.round(sp.durationSec / 3600)}ч • Рейтинг ≥ {sp.minRating}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!eligible}
                  onClick={() => {
                    if (state.signFootballSponsor(business.id, sp.id)) {
                      void triggerHaptic(haptics, 'success');
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 disabled:opacity-35 text-white text-[11px] font-bold"
                >
                  {eligible ? (lang === 'ru' ? 'Подписать' : 'Sign') : <Lock className="w-3.5 h-3.5" />}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const BankBusinessView: React.FC<{
  business: BankBusiness;
  nowMs: number;
}> = ({ business, nowMs }) => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const metrics = calculateBankMetrics(business);
  const fillRatio = Money.ratioOf(business.vaultBalance, business.vaultCapacity);
  const isUpgrading = business.vaultUpgradeEndsAt !== null && business.vaultUpgradeEndsAt > nowMs;
  const isMax = business.vaultLevel >= BANK_MAX_VAULT_LEVEL;
  const upgradeSpec = getBankVaultUpgradeSpec(business.vaultLevel);

  return (
    <div className="space-y-4 pt-3">
      <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/70 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold flex items-center gap-1.5">
            <Landmark className="w-4 h-4 text-blue-500" />
            {lang === 'ru'
              ? `Хранилище (ур. ${business.vaultLevel}/${BANK_MAX_VAULT_LEVEL})`
              : `Vault (Lv. ${business.vaultLevel}/${BANK_MAX_VAULT_LEVEL})`}
          </span>
          <span className="font-bold tabular-nums">{(fillRatio * 100).toFixed(1)}%</span>
        </div>
        <ProgressBar progress={fillRatio} colorClass="bg-blue-500" />
        <div className="flex justify-between text-[11px] text-slate-500">
          <MoneyText value={business.vaultBalance} className="font-bold text-slate-900 dark:text-white" />
          <MoneyText value={business.vaultCapacity} />
        </div>
        <div className="flex justify-between text-[11px] pt-1 border-t border-slate-200 dark:border-slate-700">
          <span className="text-slate-500">{lang === 'ru' ? 'Приток в хранилище:' : 'Vault flow:'}</span>
          <MoneyText value={metrics.vaultHourlyFlow} showSign colorBySign suffix="/ч" className="font-bold" />
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">{lang === 'ru' ? 'Ставка по депозитам' : 'Deposit Rate'}</span>
            <span className="font-extrabold text-amber-500 tabular-nums">{business.depositRate.toFixed(1)}%</span>
          </div>
          <input
            type="range"
            min={5.0}
            max={10.0}
            step={0.1}
            value={business.depositRate}
            onChange={(e) =>
              state.setBankRates(business.id, Number(e.target.value), business.creditRate)
            }
            className="w-full accent-amber-500"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">{lang === 'ru' ? 'Ставка по кредитам' : 'Credit Rate'}</span>
            <span className="font-extrabold text-emerald-500 tabular-nums">{business.creditRate.toFixed(1)}%</span>
          </div>
          <input
            type="range"
            min={6.0}
            max={14.0}
            step={0.1}
            value={business.creditRate}
            onChange={(e) =>
              state.setBankRates(business.id, business.depositRate, Number(e.target.value))
            }
            className="w-full accent-emerald-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => state.setBankRates(business.id, 8.5, 7.2)}
            className="py-2 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-300 text-[11px] font-bold"
          >
            {lang === 'ru' ? 'Разгон Vault (8.5 / 7.2)' : 'Fast Fill (8.5 / 7.2)'}
          </button>
          <button
            type="button"
            onClick={() => state.setBankRates(business.id, 6.3, 9.6)}
            className="py-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[11px] font-bold"
          >
            {lang === 'ru' ? 'Профит (6.3 / 9.6)' : 'Max Profit (6.3 / 9.6)'}
          </button>
        </div>

        <div className="flex justify-between text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
          <span className="text-slate-500">{lang === 'ru' ? 'Чистая прибыль банка:' : 'Bank Net Profit:'}</span>
          <MoneyText value={metrics.hourlyNetIncome} showSign colorBySign suffix="/ч" className="font-extrabold" />
        </div>
      </div>

      {isMax ? (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 text-center text-xs font-bold text-emerald-500">
          {lang === 'ru'
            ? 'Хранилище на максимуме (35 ур.)! При балансе > $420 млрд банк готов к слиянию в Холдинг.'
            : 'Vault maxed (Lv. 35)! Ready for Holding Company merger above $420B.'}
        </div>
      ) : isUpgrading ? (
        <div className="p-3.5 rounded-2xl bg-indigo-500/15 text-indigo-500 text-xs font-bold flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            {lang === 'ru' ? `Расширение до ур. ${business.vaultLevel + 1}` : 'Upgrading Vault'}
          </span>
          <span className="tabular-nums">{formatCountdown(business.vaultUpgradeEndsAt!, nowMs)}</span>
        </div>
      ) : (
        <button
          type="button"
          disabled={Money.lt(state.cash, upgradeSpec.cost)}
          onClick={() => {
            if (state.startBankVaultUpgrade(business.id)) void triggerHaptic(haptics, 'success');
          }}
          className="w-full p-3.5 rounded-2xl bg-emerald-600 disabled:opacity-40 text-white flex items-center justify-between text-xs font-bold"
        >
          <span className="inline-flex items-center gap-2">
            <ArrowUpCircle className="w-5 h-5" />
            {lang === 'ru'
              ? `Расширить Vault до ур. ${business.vaultLevel + 1} (x1.42)`
              : `Expand Vault to Lv. ${business.vaultLevel + 1}`}
          </span>
          <MoneyText value={upgradeSpec.cost} className="font-extrabold" />
        </button>
      )}
    </div>
  );
};

export const OilGasBusinessView: React.FC<{
  business: OilGasBusiness;
  nowMs: number;
}> = ({ business, nowMs }) => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const isMax = business.stage >= OIL_GAS_MAX_STAGE;
  const isUpgrading = business.stageUpgradeEndsAt !== null && business.stageUpgradeEndsAt > nowMs;
  const req = getOilGasContractRequirements(business.stage);
  const oilMissing = Math.max(0, req.requiredOilWells - business.oilWells);
  const gasMissing = Math.max(0, req.requiredGasWells - business.gasWells);
  const missingCost = Money.add(
    Money.mulInt(OIL_WELL_PRICE, oilMissing),
    Money.mulInt(GAS_WELL_PRICE, gasMissing)
  );
  const contractReady = oilMissing === 0 && gasMissing === 0;
  const income = calculateOilGasHourlyIncome(business);

  return (
    <div className="space-y-4 pt-3">
      <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/70 space-y-2.5">
        <div className="flex justify-between text-xs font-bold">
          <span>{lang === 'ru' ? 'Контракт / Стадия' : 'Contract Stage'}</span>
          <span className="tabular-nums">
            {business.stage} / {OIL_GAS_MAX_STAGE}
          </span>
        </div>
        <ProgressBar progress={business.stage / OIL_GAS_MAX_STAGE} colorClass="bg-amber-500" />
        <div className="flex justify-between text-xs pt-1">
          <span className="text-slate-500">{lang === 'ru' ? 'Добыча в час:' : 'Hourly Output:'}</span>
          <MoneyText value={income} showSign colorBySign suffix="/ч" className="font-extrabold" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              {lang === 'ru' ? 'Нефтяные скважины' : 'Oil Wells'}
            </span>
            <span className="tabular-nums font-bold">
              {business.oilWells.toLocaleString()} / {req.requiredOilWells.toLocaleString()}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[1, 10, 100].map((qty) => {
              const cost = Money.mulInt(OIL_WELL_PRICE, qty);
              return (
                <button
                  key={qty}
                  type="button"
                  disabled={Money.lt(state.cash, cost)}
                  onClick={() => state.buyOilGasWells(business.id, 'oil', qty)}
                  className="py-1.5 rounded-xl bg-slate-900 dark:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-bold"
                >
                  +{qty}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-sky-500" />
              {lang === 'ru' ? 'Газовые скважины' : 'Gas Wells'}
            </span>
            <span className="tabular-nums font-bold">
              {business.gasWells.toLocaleString()} / {req.requiredGasWells.toLocaleString()}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[10, 100, 1000].map((qty) => {
              const cost = Money.mulInt(GAS_WELL_PRICE, qty);
              return (
                <button
                  key={qty}
                  type="button"
                  disabled={Money.lt(state.cash, cost)}
                  onClick={() => state.buyOilGasWells(business.id, 'gas', qty)}
                  className="py-1.5 rounded-xl bg-sky-600 disabled:opacity-40 text-white text-[11px] font-bold"
                >
                  +{qty}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {isMax ? (
        <div className="p-3.5 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300 text-center text-xs font-bold">
          {lang === 'ru'
            ? 'Максимальная 63-я стадия! Все нефтегазовые контракты выполнены.'
            : 'Max Stage 63 reached! All Oil & Gas contracts completed.'}
        </div>
      ) : isUpgrading ? (
        <div className="p-3.5 rounded-2xl bg-indigo-500/15 text-indigo-500 text-xs font-bold flex items-center justify-between">
          <span>
            {lang === 'ru' ? `Подписание контракта ур. ${business.stage + 1}` : `Signing Stage ${business.stage + 1}`}
          </span>
          <span className="tabular-nums">{formatCountdown(business.stageUpgradeEndsAt!, nowMs)}</span>
        </div>
      ) : (
        <div className="space-y-2">
          {!contractReady && (
            <button
              type="button"
              disabled={Money.lt(state.cash, missingCost)}
              onClick={() => {
                if (state.buyMissingWellsForNextStage(business.id)) {
                  void triggerHaptic(haptics, 'medium');
                }
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-xs font-bold disabled:opacity-40"
            >
              {lang === 'ru' ? 'Докупить все скважины под контракт: ' : 'Buy missing wells: '}
              <MoneyText value={missingCost} />
            </button>
          )}

          <button
            type="button"
            disabled={!contractReady}
            onClick={() => {
              if (state.startOilGasStageUpgrade(business.id)) {
                void triggerHaptic(haptics, 'success');
              }
            }}
            className="w-full py-3.5 rounded-2xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold"
          >
            {lang === 'ru'
              ? `Перейти на стадию ${business.stage + 1}`
              : `Advance to Stage ${business.stage + 1}`}
          </button>
        </div>
      )}
    </div>
  );
};

export const MergerBusinessView: React.FC<{
  business: MergerBusiness;
  nowMs: number;
}> = ({ business, nowMs }) => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const isMax = business.stage >= business.maxStage;
  const isUpgrading = business.stageUpgradeEndsAt !== null && business.stageUpgradeEndsAt > nowMs;
  const spec = getMergerStageUpgradeSpec(business.type, business.stage);
  const currentIncome = calculateBusinessHourlyNet(business, nowMs);
  const nextIncome = Money.mulRatio(business.baseHourlyIncome, Math.pow(1.65, business.stage));

  return (
    <div className="space-y-4 pt-3">
      <div className="p-4 rounded-2xl bg-violet-500/10 border border-violet-500/30 space-y-2.5">
        <div className="flex justify-between text-xs font-bold">
          <span className="text-violet-600 dark:text-violet-300">
            {lang === 'ru' ? 'Этап мегакорпорации' : 'Megacorp Stage'}
          </span>
          <span className="tabular-nums">
            {business.stage} / {business.maxStage}
          </span>
        </div>
        <ProgressBar progress={business.stage / business.maxStage} colorClass="bg-violet-500" />
        <div className="flex justify-between text-xs pt-1">
          <span className="text-slate-500">{lang === 'ru' ? 'Текущий доход:' : 'Current income:'}</span>
          <MoneyText value={currentIncome} showSign colorBySign suffix="/ч" className="font-extrabold" />
        </div>
      </div>

      {isMax ? (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 text-emerald-500 text-center text-xs font-bold">
          {lang === 'ru'
            ? 'Корпорация работает на пиковой мощности!'
            : 'Corporation running at peak output!'}
        </div>
      ) : isUpgrading ? (
        <div className="p-3.5 rounded-2xl bg-indigo-500/15 text-indigo-500 text-xs font-bold flex items-center justify-between">
          <span>
            {lang === 'ru' ? `Запуск этапа ${business.stage + 1}` : `Launching Stage ${business.stage + 1}`}
          </span>
          <span className="tabular-nums">{formatCountdown(business.stageUpgradeEndsAt!, nowMs)}</span>
        </div>
      ) : (
        <button
          type="button"
          disabled={Money.lt(state.cash, spec.cost)}
          onClick={() => {
            if (state.startMergerStageUpgrade(business.id)) void triggerHaptic(haptics, 'success');
          }}
          className="w-full p-4 rounded-2xl bg-violet-600 disabled:opacity-40 text-white flex items-center justify-between text-xs font-bold"
        >
          <div className="text-left">
            <div>
              {lang === 'ru'
                ? `Развить до этапа ${business.stage + 1}`
                : `Upgrade to Stage ${business.stage + 1}`}
            </div>
            <div className="text-[11px] opacity-85">
              {lang === 'ru' ? 'Будет: ' : 'Next: '}
              <MoneyText value={nextIncome} suffix="/ч" />
            </div>
          </div>
          <MoneyText value={spec.cost} className="font-extrabold shrink-0" />
        </button>
      )}
    </div>
  );
};
