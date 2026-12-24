// src/components/layout/AppShell.tsx
import React from 'react';
import { useGameStore } from '../../store/gameStore';
import { BottomNav } from './BottomNav';
import { OfflineModal } from './OfflineModal';
import { TopHud } from './TopHud';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const activeTab = useGameStore((s) => s.activeTab);
  const showTopHud = activeTab !== 'earnings';

  return (
    <div className="min-h-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {showTopHud && <TopHud />}
      <main className="flex-1 mx-auto w-full max-w-md px-4 pt-4 pb-24">
        {children}
      </main>
      <BottomNav />
      <OfflineModal />
    </div>
  );
};
