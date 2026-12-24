// src/features/earnings/EarningsTab.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  CreditCard,
  Flame,
  Lock,
  ShieldAlert,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { formatMoney, Money, type MoneyStr } from '../../core/bigMoney';
import { calculateTotalHourlyNet } from '../../core/engine';
import { triggerHaptic } from '../../core/haptics';
import { CARD_SKINS, getCardSkin, getClickerConfig, MAX_CLICK_LEVEL } from '../../data/clicker';
import { useGameStore } from '../../store/gameStore';
import { MoneyText } from '../../components/ui/MoneyText';
import { SheetModal } from '../../components/ui/SheetModal';

interface FloatingGain {
  id: number;
  x: number;
  y: number;
  amount: MoneyStr;
}

export const EarningsTab: React.FC = () => {
  const state = useGameStore();
  const syncUnlockedCardSkins = useGameStore((s) => s.syncUnlockedCardSkins);
  const { cash, earnings, settings } = state;
  const lang = settings.language;

  const [particles, setParticles] = useState<FloatingGain[]>([]);
  const [skinsModalOpen, setSkinsModalOpen] = useState(false);
  const [adLoading, setAdLoading] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const nextParticleId = useRef(1);

  useEffect(() => {
    syncUnlockedCardSkins();
  }, [cash, syncUnlockedCardSkins]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const clickCfg = getClickerConfig(earnings.clickLevel);
  const nextClickCfg =
    earnings.clickLevel < MAX_CLICK_LEVEL ? getClickerConfig(earnings.clickLevel + 1) : null;

  const isBoostActive =
    earnings.activeBooster !== null && nowMs < earnings.activeBooster.expiresAt;
  const boostRemainingSec = isBoostActive
    ? Math.max(0, Math.ceil((earnings.activeBooster!.expiresAt - nowMs) / 1000))
    : 0;

  const effectivePerClick = isBoostActive
    ? Money.mulRatio(clickCfg.perClick, earnings.activeBooster!.multiplier)
    : clickCfg.perClick;

  const isBlocked = nowMs < earnings.clickBlockedUntil;
  const blockedRemainingSec = isBlocked
    ? Math.max(1, Math.ceil((earnings.clickBlockedUntil - nowMs) / 1000))
    : 0;

  const activeSkin = getCardSkin(earnings.selectedCardSkin);
  const hourlyNet = calculateTotalHourlyNet(state, state.meta.lastTickAt);
  const canUpgrade = clickCfg.upgradeCost !== null && Money.gte(cash, clickCfg.upgradeCost);

  const handleTap = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const result = state.registerClick(Date.now());
    if (!result.accepted) {
      if (result.blockedReason === 'autoclicker') {
        void triggerHaptic(settings.hapticsEnabled, 'warning');
      }
      return;
    }

    void triggerHaptic(settings.hapticsEnabled, 'light');

    const pid = nextParticleId.current++;
    setParticles((prev) => [...prev.slice(-14), { id: pid, x, y, amount: result.earned }]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== pid));
    }, 650);
  };

  const handleUpgrade = () => {
    if (state.upgradeClicker()) {
      void triggerHaptic(settings.hapticsEnabled, 'success');
    }
  };

  const handleWatchAdBooster = () => {
    if (adLoading || isBoostActive) return;
    setAdLoading(true);
    window.setTimeout(() => {
      state.activateClickBooster(2, 180);
      setAdLoading(false);
      void triggerHaptic(settings.hapticsEnabled, 'success');
    }, 900);
  };

  return (
    <div className="safe-pt flex flex-col gap-4 min-h-[calc(100vh-7.5rem)]">
      <section
        className={`relative overflow-hidden rounded-3xl p-5 shadow-xl bg-gradient-to-br ${activeSkin.gradientClass} ${activeSkin.textClass}`}
      >
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between">
          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-widest border ${activeSkin.accentClass}`}
          >
            {activeSkin.badgeText}
          </span>
          <button
            type="button"
            onClick={() => setSkinsModalOpen(true)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-medium border active:scale-95 transition ${activeSkin.accentClass}`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            {lang === 'ru' ? 'Дизайн' : 'Skin'}
          </button>
        </div>

        <div className="relative z-10 mt-5">
          <div className="text-xs opacity-75">
            {lang === 'ru' ? 'Текущий баланс' : 'Current Balance'}
          </div>
          <MoneyText
            value={cash}
            compact={false}
            decimals={2}
            className="block mt-0.5 text-3xl font-extrabold tracking-tight truncate"
          />
        </div>

        <div className="relative z-10 mt-5 flex items-end justify-between text-xs opacity-90">
          <div>
            <div className="font-mono tracking-widest text-[11px] opacity-80">
              4532 •••• •••• 8841
            </div>
            <div className="mt-1 font-semibold uppercase tracking-wide">
              {settings.ownerName}
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-1 opacity-75 mb-0.5">
              <Wifi className="w-3.5 h-3.5 rotate-90" />
              <span className="text-[10px] uppercase">{lang === 'ru' ? 'В час' : 'Per hour'}</span>
            </div>
            <MoneyText value={hourlyNet} compact showSign className="font-bold text-xs" />
          </div>
        </div>
      </section>

      {isBlocked && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-medium">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'ru'
              ? `Обнаружен автокликер. Пауза ${blockedRemainingSec} сек.`
              : `Autoclicker detected. Cooldown ${blockedRemainingSec}s.`}
          </span>
        </div>
      )}

      <button
        type="button"
        onPointerDown={handleTap}
        disabled={isBlocked}
        className="relative flex-1 min-h-[210px] w-full rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900/70 active:scale-[0.99] transition-transform flex flex-col items-center justify-center overflow-hidden shadow-sm disabled:opacity-50"
      >
        <div className="pointer-events-none flex flex-col items-center gap-2">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
            <Sparkles className="w-8 h-8" />
          </div>
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {lang === 'ru' ? 'Нажимайте, чтобы заработать' : 'Tap anywhere to earn'}
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
            <MoneyText value={effectivePerClick} showSign />
            <span>{lang === 'ru' ? 'за клик' : 'per tap'}</span>
            {isBoostActive && (
              <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px]">
                x{earnings.activeBooster?.multiplier}
              </span>
            )}
          </div>
        </div>

        {particles.map((p) => (
          <span
            key={p.id}
            style={{ left: p.x, top: p.y }}
            className="pointer-events-none absolute animate-float-up font-extrabold text-base text-emerald-500 dark:text-emerald-400 drop-shadow tabular-nums"
          >
            {formatMoney(p.amount, { lang, compact: true, showSign: true, decimals: 0 })}
          </span>
        ))}
      </button>

      <section className="grid grid-cols-1 gap-3">
        <button
          type="button"
          onClick={handleUpgrade}
          disabled={!canUpgrade}
          className={`w-full p-4 rounded-2xl border flex items-center justify-between transition active:scale-[0.99] ${
            canUpgrade
              ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-600/20'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 opacity-75'
          }`}
        >
          <div className="flex items-center gap-3 text-left">
            <ArrowUpCircle className="w-6 h-6 shrink-0" />
            <div>
              <div className="text-sm font-bold">
                {lang === 'ru'
                  ? `Улучшить клик (ур. ${earnings.clickLevel}/${MAX_CLICK_LEVEL})`
                  : `Upgrade Tap (Lv. ${earnings.clickLevel}/${MAX_CLICK_LEVEL})`}
              </div>
              <div className="text-xs opacity-85">
                {nextClickCfg ? (
                  <>
                    {lang === 'ru' ? 'Следующий уровень: ' : 'Next level: '}
                    <MoneyText value={nextClickCfg.perClick} showSign />
                  </>
                ) : lang === 'ru' ? (
                  'Максимальный уровень'
                ) : (
                  'Max level reached'
                )}
              </div>
            </div>
          </div>

          {clickCfg.upgradeCost && (
            <div className="text-right shrink-0">
              <MoneyText value={clickCfg.upgradeCost} className="text-sm font-extrabold" />
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={handleWatchAdBooster}
          disabled={isBoostActive || adLoading}
          className="w-full p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-between active:scale-[0.99] disabled:opacity-70"
        >
          <div className="flex items-center gap-2.5 text-left">
            <Flame className="w-5 h-5 shrink-0" />
            <div>
              <div className="text-xs font-bold">
                {isBoostActive
                  ? lang === 'ru'
                    ? `Бустер x${earnings.activeBooster?.multiplier} активен`
                    : `x${earnings.activeBooster?.multiplier} Booster Active`
                  : lang === 'ru'
                    ? 'Бустер дохода x2 на 3 минуты'
                    : 'x2 Tap Booster for 3 min'}
              </div>
              <div className="text-[11px] opacity-80">
                {adLoading
                  ? lang === 'ru'
                    ? 'Загрузка бонуса...'
                    : 'Loading reward...'
                  : isBoostActive
                    ? `${Math.floor(boostRemainingSec / 60)}:${String(boostRemainingSec % 60).padStart(2, '0')}`
                    : lang === 'ru'
                      ? 'Активировать бонус'
                      : 'Activate reward bonus'}
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold">
            {isBoostActive ? 'ON' : 'x2'}
          </span>
        </button>
      </section>

      <SheetModal
        open={skinsModalOpen}
        title={lang === 'ru' ? 'Дизайн банковской карты' : 'Bank Card Designs'}
        onClose={() => setSkinsModalOpen(false)}
      >
        <div className="space-y-3">
          {CARD_SKINS.map((skin) => {
            const unlocked = earnings.unlockedCardSkins.includes(skin.id);
            const selected = earnings.selectedCardSkin === skin.id;
            return (
              <button
                key={skin.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  state.selectCardSkin(skin.id);
                  void triggerHaptic(settings.hapticsEnabled, 'light');
                  setSkinsModalOpen(false);
                }}
                className={`w-full p-3.5 rounded-2xl border flex items-center justify-between transition ${
                  selected
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 dark:border-slate-800'
                } ${unlocked ? 'bg-white dark:bg-slate-800/60' : 'opacity-55 bg-slate-100 dark:bg-slate-900'}`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-8 rounded-lg bg-gradient-to-br ${skin.gradientClass} border border-white/20`}
                  />
                  <div className="text-left">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {lang === 'ru' ? skin.nameRu : skin.nameEn}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {unlocked ? (
                        lang === 'ru' ? 'Открыто' : 'Unlocked'
                      ) : (
                        <>
                          {lang === 'ru' ? 'Капитал от ' : 'Net Worth '}
                          <MoneyText value={skin.unlockNetWorth} />
                        </>
                      )}
                    </div>
                  </div>
                </div>
                {selected ? (
                  <Check className="w-5 h-5 text-emerald-500" />
                ) : !unlocked ? (
                  <Lock className="w-4 h-4 text-slate-400" />
                ) : null}
              </button>
            );
          })}
        </div>
      </SheetModal>
    </div>
  );
};
