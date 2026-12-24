// src/core/haptics.ts
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export type HapticKind = 'light' | 'medium' | 'success' | 'warning';

export async function triggerHaptic(enabled: boolean, kind: HapticKind = 'light'): Promise<void> {
  if (!enabled) return;

  try {
    if (kind === 'success') {
      await Haptics.notification({ type: NotificationType.Success });
    } else if (kind === 'warning') {
      await Haptics.notification({ type: NotificationType.Warning });
    } else {
      await Haptics.impact({
        style: kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light,
      });
    }
    return;
  } catch {
    // fallback в браузере
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    const pattern: Record<HapticKind, number | number[]> = {
      light: 8,
      medium: 18,
      success: [12, 35, 16],
      warning: [25, 40, 25],
    };
    navigator.vibrate(pattern[kind]);
  }
}
