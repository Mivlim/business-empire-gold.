// src/components/layout/BottomNav.tsx
import React from 'react';
import { Building2, CircleDollarSign, LayoutGrid, TrendingUp, User } from 'lucide-react';
import { triggerHaptic } from '../../core/haptics';
import { t, type TranslationKey } from '../../core/i18n';
import { useGameStore } from '../../store/gameStore';
import type { ActiveTab } from '../../types/game';

const NAV_ITEMS: Array<{
  id: ActiveTab;
  labelKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'investing', labelKey: 'nav.investing', icon: TrendingUp },
  { id: 'business', labelKey: 'nav.business', icon: Building2 },
  { id: 'earnings', labelKey: 'nav.earnings', icon: CircleDollarSign },
  { id: 'items', labelKey: 'nav.items', icon: LayoutGrid },
  { id: 'profile', labelKey: 'nav.profile', icon: User },
];

export const BottomNav: React.FC = () => {
  const activeTab = useGameStore((s) => s.activeTab);
  const lang = useGameStore((s) => s.settings.language);
  const haptics = useGameStore((s) => s.settings.hapticsEnabled);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  return (
    <nav className="safe-pb fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto max-w-md grid grid-cols-5 px-1 py-1.5">
        {NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (!isActive) {
                  void triggerHaptic(haptics, 'light');
                  setActiveTab(id);
                }
              }}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-2xl transition-colors ${
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition-all ${
                  isActive ? 'bg-emerald-500/15 scale-105' : ''
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium leading-none">{t(lang, labelKey)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
