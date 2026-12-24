// src/features/profile/ProfileTab.tsx
import React, { useMemo, useState } from 'react';
import {
  Award,
  Car,
  CheckCircle2,
  Copy,
  Download,
  Moon,
  Plane,
  Settings2,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { Money, type MoneyStr } from '../../core/bigMoney';
import { calculateNetWorthBreakdown, INSIGNIA_THRESHOLDS } from '../../core/engine';
import { triggerHaptic } from '../../core/haptics';
import { t, type TranslationKey } from '../../core/i18n';
import { useGameStore } from '../../store/gameStore';
import type { InsigniaId } from '../../types/game';
import { MoneyText } from '../../components/ui/MoneyText';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { SheetModal } from '../../components/ui/SheetModal';

interface NetWorthRow {
  key: string;
  labelRu: string;
  labelEn: string;
  color: string;
  value: MoneyStr;
}

const INSIGNIA_META: Array<{
  id: InsigniaId;
  titleKey: TranslationKey;
  descRu: string;
  descEn: string;
}> = [
  { id: 'richman', titleKey: 'insignia.richman', descRu: 'Достичь капитала $1 млн', descEn: 'Reach $1M Net Worth' },
  { id: 'investor', titleKey: 'insignia.investor', descRu: 'Выкупить 100% всех 50 компаний и владеть Холдингом', descEn: 'Own 100% of all 50 stocks and a Holding Company' },
  { id: 'business_empire', titleKey: 'insignia.business_empire', descRu: 'Заработать $100 трлн доходами от бизнесов', descEn: 'Earn $100T total from businesses' },
  { id: 'monopoly', titleKey: 'insignia.monopoly', descRu: 'Капитал $500 трлн + Холдинг или Нефтегаз (63 ур.)', descEn: '$500T Net Worth + Holding or Max Oil & Gas' },
  { id: 'the_owner', titleKey: 'insignia.the_owner', descRu: 'Финальный титул: состояние свыше $5 000 трлн', descEn: 'Final title: over $5,000T Net Worth' },
];

function formatPlayTime(sec: number, lang: 'ru' | 'en'): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (lang === 'ru') return h > 0 ? `${h} ч ${m} мин` : `${m} мин`;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export const ProfileTab: React.FC = () => {
  const state = useGameStore();
  const { settings, profile, items, investing, businesses } = state;
  const lang = settings.language;

  const [vehiclePicker, setVehiclePicker] = useState<'car' | 'aircraft' | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportText, setExportText] = useState('');
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [resetStep, setResetStep] = useState<0 | 1>(0);
  const [ownerDraft, setOwnerDraft] = useState(settings.ownerName);

  const nw = useMemo(() => calculateNetWorthBreakdown(state), [state]);

  const rows: NetWorthRow[] = [
    { key: 'cash', labelRu: 'Наличные', labelEn: 'Cash', color: 'bg-emerald-500', value: nw.cash },
    { key: 'biz', labelRu: 'Бизнесы', labelEn: 'Businesses', color: 'bg-blue-500', value: nw.businesses },
    { key: 'stocks', labelRu: 'Акции', labelEn: 'Stocks', color: 'bg-violet-500', value: nw.stocks },
    { key: 'estate', labelRu: 'Недвижимость', labelEn: 'Real Estate', color: 'bg-amber-500', value: nw.realEstate },
    { key: 'veh', labelRu: 'Транспорт и острова', labelEn: 'Vehicles & Islands', color: 'bg-cyan-500', value: nw.vehiclesAndIslands },
    { key: 'coll', labelRu: 'Коллекции', labelEn: 'Collections', color: 'bg-pink-500', value: nw.collections },
    { key: 'crypto', labelRu: 'Крипто и NFT', labelEn: 'Crypto & NFT', color: 'bg-orange-500', value: nw.cryptoAndNft },
  ];

  const stockList = Object.values(investing.stocks);
  const boughtOutCount = stockList.filter((s) => s.totalShares > 0 && s.ownedShares >= s.totalShares).length;

  const primaryCar = items.cars.find((c) => c.id === profile.primaryCarId) ?? null;
  const primaryAircraft = items.aircrafts.find((a) => a.id === profile.primaryAircraftId) ?? null;

  const getInsigniaProgress = (id: InsigniaId): number => {
    if (profile.unlockedInsignias[id]) return 1;
    switch (id) {
      case 'richman':
        return Money.ratioOf(nw.total, INSIGNIA_THRESHOLDS.richmanNetWorth);
      case 'investor': {
        const stockRatio = stockList.length > 0 ? boughtOutCount / 50 : 0;
        const hasHolding = businesses.some((b) => b.type === 'holding') ? 0.2 : 0;
        return Math.min(0.99, stockRatio * 0.8 + hasHolding);
      }
      case 'business_empire':
        return Money.ratioOf(profile.stats.earnedFromBusiness, INSIGNIA_THRESHOLDS.businessEmpireEarned);
      case 'monopoly':
        return Money.ratioOf(nw.total, INSIGNIA_THRESHOLDS.monopolyNetWorth);
      case 'the_owner':
        return Money.ratioOf(nw.total, INSIGNIA_THRESHOLDS.theOwnerNetWorth);
    }
  };

  const handleExport = () => {
    const json = state.exportSaveJson();
    setExportText(json);
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(json).catch(() => {});
    }
    void triggerHaptic(settings.hapticsEnabled, 'light');
  };

  const handleImport = () => {
    const ok = state.importSaveJson(importText.trim());
    setImportStatus(ok ? 'ok' : 'err');
    void triggerHaptic(settings.hapticsEnabled, ok ? 'success' : 'warning');
    if (ok) setImportText('');
  };

  return (
    <div className="space-y-4 pb-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{settings.ownerName}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'ru' ? 'Финансовый профиль империи' : 'Empire Financial Profile'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setOwnerDraft(settings.ownerName);
            setResetStep(0);
            setSettingsOpen(true);
          }}
          className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 active:scale-95"
          aria-label="Настройки"
        >
          <Settings2 className="w-5 h-5" />
        </button>
      </div>

      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {lang === 'ru' ? 'Общее состояние (Fortune)' : 'Total Fortune (Net Worth)'}
          </div>
          <MoneyText value={nw.total} compact={false} decimals={2} className="block mt-1 text-2xl font-extrabold" />
        </div>

        <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
          {rows.map((r) => {
            const share = Money.ratioOf(r.value, nw.total) * 100;
            if (share <= 0.2) return null;
            return (
              <div
                key={r.key}
                className={`${r.color} h-full transition-all duration-300`}
                style={{ width: `${share}%` }}
              />
            );
          })}
        </div>

        <div className="space-y-2">
          {rows.map((r) => {
            const pct = (Money.ratioOf(r.value, nw.total) * 100).toFixed(1);
            return (
              <div key={r.key} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${r.color}`} />
                  <span className="text-slate-600 dark:text-slate-300 truncate">
                    {lang === 'ru' ? r.labelRu : r.labelEn}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-slate-400 tabular-nums">{pct}%</span>
                  <MoneyText value={r.value} className="font-semibold text-slate-900 dark:text-white" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setVehiclePicker('car')}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left active:scale-[0.98] transition"
        >
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
            <Car className="w-4 h-4 text-cyan-500" />
            <span>{lang === 'ru' ? 'Основное авто' : 'Primary Car'}</span>
          </div>
          <div className="text-sm font-semibold truncate">
            {primaryCar ? primaryCar.name : lang === 'ru' ? 'Не выбрано' : 'None selected'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {lang === 'ru' ? `В гараже: ${items.cars.length}` : `In garage: ${items.cars.length}`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setVehiclePicker('aircraft')}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left active:scale-[0.98] transition"
        >
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
            <Plane className="w-4 h-4 text-sky-500" />
            <span>{lang === 'ru' ? 'Основной борт' : 'Primary Jet'}</span>
          </div>
          <div className="text-sm font-semibold truncate">
            {primaryAircraft ? primaryAircraft.name : lang === 'ru' ? 'Не выбрано' : 'None selected'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {lang === 'ru' ? `В ангаре: ${items.aircrafts.length}` : `In hangar: ${items.aircrafts.length}`}
          </div>
        </button>
      </section>

      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            {lang === 'ru' ? 'Знаки отличия' : 'Insignias'}
          </h2>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {Object.values(profile.unlockedInsignias).filter(Boolean).length} / 5
          </span>
        </div>

        <div className="space-y-3">
          {INSIGNIA_META.map((item) => {
            const unlockedAt = profile.unlockedInsignias[item.id];
            const progress = getInsigniaProgress(item.id);
            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-2xl border ${
                  unlockedAt
                    ? 'bg-amber-500/10 border-amber-500/35'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <span>{t(lang, item.titleKey)}</span>
                      {unlockedAt && <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {lang === 'ru' ? item.descRu : item.descEn}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold tabular-nums text-slate-500">
                    {Math.round(progress * 100)}%
                  </span>
                </div>
                <ProgressBar
                  progress={progress}
                  colorClass={unlockedAt ? 'bg-amber-500' : 'bg-emerald-500'}
                  heightClass="h-1.5"
                  className="mt-2.5"
                />
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2.5">
        <h2 className="text-sm font-bold mb-1">{lang === 'ru' ? 'Статистика' : 'Statistics'}</h2>
        {[
          { lRu: 'Заработано кликами', lEn: 'Earned from Taps', val: <MoneyText value={profile.stats.earnedFromClicks} /> },
          { lRu: 'Заработано бизнесами', lEn: 'Earned from Businesses', val: <MoneyText value={profile.stats.earnedFromBusiness} /> },
          { lRu: 'Заработано дивидендами', lEn: 'Earned from Dividends', val: <MoneyText value={profile.stats.earnedFromDividends} /> },
          { lRu: 'Прибыль от трейдинга', lEn: 'Trading Profit', val: <MoneyText value={profile.stats.earnedFromTrading} /> },
          { lRu: 'Доход от аренды', lEn: 'Rental Income', val: <MoneyText value={profile.stats.earnedFromRent} /> },
          { lRu: 'Всего кликов', lEn: 'Total Taps', val: <span className="tabular-nums">{profile.stats.totalClicks.toLocaleString()}</span> },
          { lRu: 'Время в игре', lEn: 'Play Time', val: <span className="tabular-nums">{formatPlayTime(profile.stats.playTimeSec, lang)}</span> },
          { lRu: 'Выкуплено компаний (100%)', lEn: 'Companies Bought Out', val: <span className="tabular-nums">{boughtOutCount} / 50</span> },
        ].map((row, idx) => (
          <div key={idx} className="flex items-center justify-between text-xs py-1 border-b last:border-none border-slate-100 dark:border-slate-800/70">
            <span className="text-slate-500 dark:text-slate-400">{lang === 'ru' ? row.lRu : row.lEn}</span>
            <span className="font-semibold text-slate-900 dark:text-white">{row.val}</span>
          </div>
        ))}
      </section>

      <SheetModal
        open={vehiclePicker !== null}
        title={
          vehiclePicker === 'car'
            ? lang === 'ru' ? 'Выбор основного автомобиля' : 'Select Primary Car'
            : lang === 'ru' ? 'Выбор основного самолёта' : 'Select Primary Aircraft'
        }
        onClose={() => setVehiclePicker(null)}
      >
        {(() => {
          const list = vehiclePicker === 'car' ? items.cars : items.aircrafts;
          const activeId = vehiclePicker === 'car' ? profile.primaryCarId : profile.primaryAircraftId;
          if (list.length === 0) {
            return (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                {lang === 'ru'
                  ? 'Сначала приобретите транспорт во вкладке «Предметы».'
                  : 'Purchase vehicles in the Items tab first.'}
              </p>
            );
          }
          return (
            <div className="space-y-2">
              {list.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    if (vehiclePicker === 'car') state.setPrimaryCar(v.id);
                    else state.setPrimaryAircraft(v.id);
                    setVehiclePicker(null);
                  }}
                  className={`w-full p-3.5 rounded-2xl border flex items-center justify-between ${
                    activeId === v.id
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span className="text-sm font-medium">{v.name}</span>
                  <MoneyText value={v.purchasePrice} className="text-xs text-slate-500" />
                </button>
              ))}
            </div>
          );
        })()}
      </SheetModal>

      <SheetModal
        open={settingsOpen}
        title={lang === 'ru' ? 'Настройки и сохранения' : 'Settings & Saves'}
        onClose={() => setSettingsOpen(false)}
      >
        <div className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500">
              {lang === 'ru' ? 'Имя владельца (на карте и в профиле)' : 'Owner Name'}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={ownerDraft}
                onChange={(e) => setOwnerDraft(e.target.value)}
                maxLength={24}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={() => state.setOwnerName(ownerDraft)}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                OK
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => state.setTheme(settings.theme === 'dark' ? 'light' : 'dark')}
              className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center gap-2 text-xs font-semibold"
            >
              {settings.theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              {settings.theme === 'dark'
                ? lang === 'ru' ? 'Тёмная тема' : 'Dark Mode'
                : lang === 'ru' ? 'Светлая тема' : 'Light Mode'}
            </button>

            <button
              type="button"
              onClick={() => state.setLanguage(lang === 'ru' ? 'en' : 'ru')}
              className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
            >
              {lang === 'ru' ? 'Язык: Русский' : 'Language: English'}
            </button>
          </div>

          <div className="space-y-2">
            {[
              {
                label: lang === 'ru' ? 'Звуковые эффекты' : 'Sound Effects',
                active: settings.soundEnabled,
                toggle: state.toggleSound,
                badge: false,
              },
              {
                label: lang === 'ru' ? 'Вибрация (Haptics)' : 'Haptics',
                active: settings.hapticsEnabled,
                toggle: state.toggleHaptics,
                badge: false,
              },
              {
                label: lang === 'ru' ? 'Модуль «Расширенное издание» (Налоги, Резиденция)' : 'Expanded Edition Module',
                active: settings.features.expandedEdition,
                toggle: state.toggleExpandedEdition,
                badge: true,
              },
            ].map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={item.toggle}
                className="w-full p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-between text-xs font-medium"
              >
                <span className="flex items-center gap-1.5 text-left">
                  {item.badge && <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                  {item.label}
                </span>
                <span
                  className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                    item.active ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                      item.active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={handleExport}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              {lang === 'ru' ? 'Экспортировать сохранение (JSON)' : 'Export Save (JSON)'}
            </button>
            {exportText && (
              <div className="relative">
                <textarea
                  readOnly
                  value={exportText}
                  rows={3}
                  className="w-full p-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 font-mono text-[10px] break-all"
                />
                <span className="absolute right-2 bottom-2 text-[10px] text-emerald-500 inline-flex items-center gap-1">
                  <Copy className="w-3 h-3" /> OK
                </span>
              </div>
            )}

            <textarea
              value={importText}
              onChange={(e) => {
                setImportText(e.target.value);
                setImportStatus('idle');
              }}
              placeholder={lang === 'ru' ? 'Вставьте JSON сохранения...' : 'Paste save JSON...'}
              rows={2}
              className="w-full p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono text-[10px]"
            />
            <button
              type="button"
              onClick={handleImport}
              disabled={!importText.trim()}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              {lang === 'ru' ? 'Импортировать сохранение' : 'Import Save'}
            </button>
            {importStatus === 'ok' && (
              <p className="text-[11px] text-emerald-500 text-center">
                {lang === 'ru' ? 'Сохранение успешно загружено!' : 'Save imported successfully!'}
              </p>
            )}
            {importStatus === 'err' && (
              <p className="text-[11px] text-rose-500 text-center">
                {lang === 'ru' ? 'Неверный формат или повреждённая контрольная сумма.' : 'Invalid JSON or checksum mismatch.'}
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            {resetStep === 0 ? (
              <button
                type="button"
                onClick={() => setResetStep(1)}
                className="w-full py-2.5 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                {lang === 'ru' ? 'Сбросить прогресс' : 'Reset Progress'}
              </button>
            ) : (
              <div className="space-y-2 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/40">
                <p className="text-xs text-rose-600 dark:text-rose-300 text-center font-medium">
                  {lang === 'ru'
                    ? 'Удалить всю империю без возможности восстановления?'
                    : 'Delete your entire empire permanently?'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResetStep(0)}
                    className="py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
                  >
                    {lang === 'ru' ? 'Отмена' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      state.hardReset();
                      setResetStep(0);
                      setSettingsOpen(false);
                    }}
                    className="py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                  >
                    {lang === 'ru' ? 'Да, удалить' : 'Yes, Reset'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </SheetModal>
    </div>
  );
};
