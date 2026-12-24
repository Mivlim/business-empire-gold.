import React, { useEffect } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { AppShell } from './components/layout/AppShell';
import { BusinessTab } from './features/business/BusinessTab';
import { EarningsTab } from './features/earnings/EarningsTab';
import { InvestingTab } from './features/investing/InvestingTab';
import { ItemsTab } from './features/items/ItemsTab';
import { ProfileTab } from './features/profile/ProfileTab';
import { useGameStore } from './store/gameStore';

export const App: React.FC = () => {
  const activeTab = useGameStore((s) => s.activeTab);
  const theme = useGameStore((s) => s.settings.theme);
  const tick = useGameStore((s) => s.tick);
  const saveNow = useGameStore((s) => s.saveNow);
  const syncOnResume = useGameStore((s) => s.syncOnResume);

  // Синхронизация Tailwind darkMode='class'
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  // Посекундный игровой цикл, автосохранение каждые 10 секунд и обработка сворачивания на Android/Web
  useEffect(() => {
    const tickTimer = window.setInterval(() => tick(Date.now()), 1000);
    const saveTimer = window.setInterval(() => saveNow(), 10_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveNow();
      } else {
        syncOnResume(Date.now());
      }
    };

    const handleBeforeUnload = () => saveNow();

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleBeforeUnload);

    let capListenerRemove: (() => void) | null = null;
    try {
      void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          syncOnResume(Date.now());
        } else {
          saveNow();
        }
      }).then((handle) => {
        capListenerRemove = () => {
          void handle.remove();
        };
      });
    } catch {
      // В веб-браузере без Capacitor достаточно visibilitychange
    }

    return () => {
      window.clearInterval(tickTimer);
      window.clearInterval(saveTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (capListenerRemove) capListenerRemove();
    };
  }, [tick, saveNow, syncOnResume]);

  return (
    <AppShell>
      {activeTab === 'investing' && <InvestingTab />}
      {activeTab === 'business' && <BusinessTab />}
      {activeTab === 'earnings' && <EarningsTab />}
      {activeTab === 'items' && <ItemsTab />}
      {activeTab === 'profile' && <ProfileTab />}
    </AppShell>
  );
};

export default App;
