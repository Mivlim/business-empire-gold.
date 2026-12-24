// src/components/layout/OfflineModal.tsx
import React from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { t } from '../../core/i18n';
import { useGameStore } from '../../store/gameStore';
import { MoneyText } from '../ui/MoneyText';
import { SheetModal } from '../ui/SheetModal';

function formatDuration(sec: number, lang: 'ru' | 'en'): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (lang === 'ru') {
    if (h > 0) return `${h} ч ${m} мин`;
    return `${Math.max(1, m)} мин`;
  }
  if (h > 0) return `${h}h ${m}m`;
  return `${Math.max(1, m)}m`;
}

export const OfflineModal: React.FC = () => {
  const report = useGameStore((s) => s.pendingOfflineReport);
  const lang = useGameStore((s) => s.settings.language);
  const dismiss = useGameStore((s) => s.dismissOfflineReport);

  if (!report) return null;

  return (
    <SheetModal open={true} title={t(lang, 'offline.title')} onClose={dismiss}>
      {report.clockTampered ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-sm leading-relaxed">{t(lang, 'offline.tamperWarning')}</p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="w-full py-3.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold text-sm active:scale-[0.98]"
          >
            OK
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {t(lang, 'offline.awayFor')}
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {formatDuration(report.elapsedSec, lang)}
            </span>
          </div>

          <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-4 text-center">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              {lang === 'ru' ? 'Итоговый результат' : 'Net Change'}
            </div>
            <MoneyText
              value={report.netCashDelta}
              showSign
              colorBySign
              className="text-2xl font-bold"
            />
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">{t(lang, 'offline.business')}</span>
              <MoneyText value={report.businessDelta} showSign colorBySign className="font-medium" />
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">{t(lang, 'offline.dividends')}</span>
              <MoneyText value={report.dividendsEarned} showSign colorBySign className="font-medium" />
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">{t(lang, 'offline.rent')}</span>
              <MoneyText value={report.rentEarned} showSign colorBySign className="font-medium" />
            </div>

            {report.retiredVehiclesCount > 0 && (
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-amber-600 dark:text-amber-400">
                <span>{t(lang, 'offline.retiredVehicles')}</span>
                <span className="font-semibold tabular-nums">{report.retiredVehiclesCount}</span>
              </div>
            )}

            {report.completedProjectsCount + report.completedContractsCount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>{t(lang, 'offline.completedTasks')}</span>
                <span className="font-semibold tabular-nums">
                  {report.completedProjectsCount + report.completedContractsCount}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={dismiss}
            className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm active:scale-[0.98] transition"
          >
            {t(lang, 'offline.claim')}
          </button>
        </div>
      )}
    </SheetModal>
  );
};
