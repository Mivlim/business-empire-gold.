// src/features/business/MergersModal.tsx
import React, { useMemo } from 'react';
import { CheckCircle2, Circle, Layers } from 'lucide-react';
import { triggerHaptic } from '../../core/haptics';
import { evaluateAllMergers } from '../../data/businessesAdvanced';
import { useGameStore } from '../../store/gameStore';
import { MoneyText } from '../../components/ui/MoneyText';
import { SheetModal } from '../../components/ui/SheetModal';

interface MergersModalProps {
  open: boolean;
  onClose: () => void;
}

export const MergersModal: React.FC<MergersModalProps> = ({ open, onClose }) => {
  const state = useGameStore();
  const lang = state.settings.language;
  const haptics = state.settings.hapticsEnabled;

  const mergers = useMemo(() => evaluateAllMergers(state), [state]);

  return (
    <SheetModal
      open={open}
      title={lang === 'ru' ? 'Корпоративные слияния' : 'Business Mergers'}
      onClose={onClose}
    >
      <div className="space-y-4">
        <p className="text-xs text-slate-500 leading-relaxed">
          {lang === 'ru'
            ? 'При слиянии исходные компании безвозвратно объединяются в одну мегакорпорацию и освобождают слоты.'
            : 'Merging permanently combines source companies into a single megacorporation, freeing up slots.'}
        </p>

        {mergers.map((m) => (
          <div
            key={m.id}
            className={`p-4 rounded-2xl border space-y-3 ${
              m.canMerge
                ? 'bg-violet-500/10 border-violet-500/40'
                : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-bold flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-violet-500 shrink-0" />
                  {lang === 'ru' ? m.nameRu : m.nameEn}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {lang === 'ru' ? m.descRu : m.descEn}
                </p>
              </div>
              <div className="text-right shrink-0 text-[11px]">
                <div className="text-slate-400">{lang === 'ru' ? 'Старт' : 'Base'}</div>
                <MoneyText value={m.baseHourlyIncome} suffix="/ч" className="font-bold text-emerald-500" />
              </div>
            </div>

            <div className="space-y-1.5">
              {m.requirements.map((req, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs">
                  {req.met ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className={req.met ? 'text-slate-900 dark:text-white font-medium' : 'text-slate-500'}>
                    {lang === 'ru' ? req.labelRu : req.labelEn}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={!m.canMerge}
              onClick={() => {
                if (state.executeCorporateMerger(m.id)) {
                  void triggerHaptic(haptics, 'success');
                  onClose();
                }
              }}
              className="w-full py-2.5 rounded-xl bg-violet-600 disabled:opacity-35 text-white text-xs font-bold active:scale-[0.98]"
            >
              {lang === 'ru' ? 'Выполнить слияние' : 'Execute Merger'}
            </button>
          </div>
        ))}
      </div>
    </SheetModal>
  );
};
