// src/data/crypto.ts
import { Money, moneyFromDollars } from '../core/bigMoney';
import type { CryptoMarketItem } from '../types/game';

interface CryptoBlueprint {
  id: string;
  symbol: string;
  name: string;
  color: string;
  minPrice: number;
  maxPrice: number;
  volatility: number;
  totalSupply: number;
  isNftCurrency?: boolean;
}

export const CRYPTO_BLUEPRINTS: CryptoBlueprint[] = [
  { id: 'cr_01', symbol: 'DOGX', name: 'DogeX Coin', color: '#eab308', minPrice: 0.12, maxPrice: 0.72, volatility: 0.15, totalSupply: 50_000_000 },
  { id: 'cr_02', symbol: 'RPLX', name: 'Ripplex', color: '#0284c7', minPrice: 0.45, maxPrice: 2.35, volatility: 0.12, totalSupply: 45_000_000 },
  { id: 'cr_03', symbol: 'ADAX', name: 'Cardanox', color: '#2563eb', minPrice: 0.35, maxPrice: 1.90, volatility: 0.11, totalSupply: 40_000_000 },
  { id: 'cr_04', symbol: 'TONX', name: 'TonNet', color: '#0ea5e9', minPrice: 4.5, maxPrice: 16.5, volatility: 0.10, totalSupply: 35_000_000 },
  { id: 'cr_05', symbol: 'AVAX', name: 'Avalon Chain', color: '#ef4444', minPrice: 22, maxPrice: 88, volatility: 0.11, totalSupply: 25_000_000 },
  { id: 'cr_06', symbol: 'SOLR', name: 'Solara', color: '#9333ea', minPrice: 75, maxPrice: 310, volatility: 0.12, totalSupply: 28_000_000 },
  { id: 'cr_07', symbol: 'LTCN', name: 'LiteCoen', color: '#64748b', minPrice: 55, maxPrice: 185, volatility: 0.08, totalSupply: 20_000_000 },
  { id: 'cr_08', symbol: 'BNBX', name: 'Binex Coin', color: '#f59e0b', minPrice: 320, maxPrice: 840, volatility: 0.09, totalSupply: 24_000_000 },
  { id: 'cr_09', symbol: 'ETR', name: 'Etherium (NFT)', color: '#6366f1', minPrice: 2_100, maxPrice: 5_400, volatility: 0.09, totalSupply: 30_000_000, isNftCurrency: true },
  { id: 'cr_10', symbol: 'BTCN', name: 'Bitcoen', color: '#f97316', minPrice: 48_000, maxPrice: 138_000, volatility: 0.08, totalSupply: 21_000_000 },
  { id: 'cr_11', symbol: 'TRBX', name: 'Terba Vault', color: '#10b981', minPrice: 110_000, maxPrice: 260_000, volatility: 0.11, totalSupply: 45_000_000 },
  { id: 'cr_12', symbol: 'EXX', name: 'Exxes', color: '#ec4899', minPrice: 350_000, maxPrice: 430_000, volatility: 0.10, totalSupply: 80_000_000 },
];

export function createInitialCrypto(): Record<string, CryptoMarketItem> {
  const result: Record<string, CryptoMarketItem> = {};

  for (let i = 0; i < CRYPTO_BLUEPRINTS.length; i++) {
    const bp = CRYPTO_BLUEPRINTS[i];
    const span = bp.maxPrice - bp.minPrice;
    let phase = (i * 1.41) % (Math.PI * 2);
    const speed = 0.14 + (i % 5) * 0.03;
    const history: number[] = [];

    for (let step = 0; step < 30; step++) {
      phase = (phase + speed) % (Math.PI * 2);
      const jitter = Math.cos(step * 2.3 + i) * span * bp.volatility * 0.45;
      const val = bp.minPrice + span * (0.5 + 0.38 * Math.sin(phase)) + jitter;
      history.push(Math.max(bp.minPrice, Math.min(bp.maxPrice, Number(val.toFixed(4)))));
    }

    const latest = history[history.length - 1];
    result[bp.id] = {
      id: bp.id,
      symbol: bp.symbol,
      name: bp.name,
      color: bp.color,
      currentPrice: moneyFromDollars(latest),
      minPrice: moneyFromDollars(bp.minPrice),
      maxPrice: moneyFromDollars(bp.maxPrice),
      volatility: bp.volatility,
      wavePhase: phase,
      waveSpeed: speed,
      totalSupply: bp.totalSupply,
      ownedAmount: 0,
      averageBuyPrice: Money.zero,
      isNftCurrency: Boolean(bp.isNftCurrency),
      priceHistory: history,
    };
  }

  return result;
}
