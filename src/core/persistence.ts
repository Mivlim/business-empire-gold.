// src/core/persistence.ts
import type { GameState } from '../types/game';

export const SAVE_STORAGE_KEY = 'business_empire_gold_save_v1';
export const CURRENT_SAVE_VERSION = 1;

export interface SaveEnvelope {
  version: number;
  checksum: string;
  savedAt: number;
  payload: GameState;
}

function computeChecksum(raw: string): string {
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function serializeSave(state: GameState): string {
  const cleanState: GameState = {
    ...state,
    pendingOfflineReport: null,
    meta: {
      ...state.meta,
      saveVersion: CURRENT_SAVE_VERSION,
      lastSavedAt: Date.now(),
    },
  };
  const payloadStr = JSON.stringify(cleanState);
  const envelope: SaveEnvelope = {
    version: CURRENT_SAVE_VERSION,
    checksum: computeChecksum(payloadStr),
    savedAt: cleanState.meta.lastSavedAt,
    payload: cleanState,
  };
  return JSON.stringify(envelope);
}

export function deserializeSave(raw: string): GameState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SaveEnvelope>;
    if (!parsed || typeof parsed.version !== 'number' || !parsed.payload) {
      return null;
    }
    const expected = computeChecksum(JSON.stringify(parsed.payload));
    if (parsed.checksum && parsed.checksum !== expected) {
      return null;
    }
    return migrateSave(parsed.payload, parsed.version);
  } catch {
    return null;
  }
}

function migrateSave(payload: GameState, fromVersion: number): GameState {
  const migrated = { ...payload };
  if (fromVersion < CURRENT_SAVE_VERSION) {
    migrated.meta = { ...migrated.meta, saveVersion: CURRENT_SAVE_VERSION };
  }
  return migrated;
}

export function saveToLocalStorage(state: GameState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, serializeSave(state));
  } catch {
    // ignore storage quota errors
  }
}

export function loadFromLocalStorage(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    return deserializeSave(raw);
  } catch {
    return null;
  }
}

export function clearLocalStorageSave(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
