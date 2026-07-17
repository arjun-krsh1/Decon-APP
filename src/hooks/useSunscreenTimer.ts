import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
// Type-only import — erased at runtime, so it never loads the native module.
import type * as NotificationsModule from 'expo-notifications';
import { timerMinutesFromUv } from '@/constants/theme';

const STORAGE_KEY = 'lastSpfApplied';

// expo-notifications was removed from Expo Go (SDK 53+). Even importing it can crash
// on a real device there, so we only ever load it in a dev/standalone build.
const NOTIFICATIONS_AVAILABLE =
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

/** Lazily load expo-notifications — only called when NOTIFICATIONS_AVAILABLE. */
function loadNotifications(): typeof NotificationsModule | null {
  if (!NOTIFICATIONS_AVAILABLE) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-notifications');
  } catch {
    return null;
  }
}

export type SunscreenState = 'safe' | 'dueSoon' | 'overdue';

export type SunscreenTimer = {
  /** Whole minutes remaining until reapply (clamped at 0). */
  minutesRemaining: number;
  /** 0..1 fraction of the window elapsed — drives the ring fill. */
  progress: number;
  state: SunscreenState;
  /** Pretty "Xhr Ymin" / "Ymin" string. */
  formatted: string;
  /** Has a timestamp been recorded yet? */
  hasApplied: boolean;
  /** Record an application now: persists timestamp + (re)schedules notification. */
  applyNow: () => Promise<void>;
};

function formatRemaining(min: number): string {
  if (min <= 0) return '0min';
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h > 0 && m > 0) return `${h}hr ${m}min`;
  if (h > 0) return `${h}hr`;
  return `${m}min`;
}

function deriveState(min: number): SunscreenState {
  if (min <= 0) return 'overdue';
  if (min <= 60) return 'dueSoon';
  return 'safe';
}

// Show notifications even while the app is foregrounded (dev/standalone only).
{
  const N = loadNotifications();
  if (N) {
    try {
      N.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
    } catch {
      // ignore — notifications unavailable in this runtime
    }
  }
}

/**
 * Tracks the sunscreen reapply window.
 * @param uvIndex current UV — determines the window length and whether to suppress
 *   the overdue notification (suppressed when UV has dropped below 3).
 */
export function useSunscreenTimer(uvIndex: number): SunscreenTimer {
  const [appliedAt, setAppliedAt] = useState<number | null>(null);
  const [now, setNow] = useState<number>(0);
  const notifIdRef = useRef<string | null>(null);

  const durationMs = timerMinutesFromUv(uvIndex) * 60 * 1000;

  // Load persisted timestamp on mount.
  const loadStored = useCallback(async () => {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    setAppliedAt(raw ? Number(raw) : null);
  }, []);

  useEffect(() => {
    loadStored();
  }, [loadStored]);

  // Tick every 60s, and re-read on foreground (elapsed time recomputed from storage).
  useEffect(() => {
    // `Date.now()` is only ever read inside effects/handlers — never during render.
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 60 * 1000);

    const sub = AppState.addEventListener('change', (s: AppStateStatus) => {
      if (s === 'active') {
        loadStored();
        setNow(Date.now());
      }
    });

    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [loadStored]);

  const elapsed = appliedAt ? Math.max(0, now - appliedAt) : 0;
  const remainingMs = appliedAt ? Math.max(0, durationMs - elapsed) : durationMs;
  const minutesRemaining = Math.ceil(remainingMs / 60000);
  const progress = appliedAt ? Math.min(1, elapsed / durationMs) : 0;
  const state = appliedAt ? deriveState(minutesRemaining) : 'safe';

  const applyNow = useCallback(async () => {
    const ts = Date.now();
    await AsyncStorage.setItem(STORAGE_KEY, String(ts));
    setAppliedAt(ts);
    setNow(ts);

    // Notifications only run in a dev/standalone build (not Expo Go).
    const N = loadNotifications();
    if (!N) return;

    try {
      // Cancel any previously scheduled reminder.
      if (notifIdRef.current) {
        await N.cancelScheduledNotificationAsync(notifIdRef.current).catch(() => {});
        notifIdRef.current = null;
      }

      // Ask permission on first trigger, then schedule the reapply reminder.
      // Suppress if UV is already below 3 (no protection needed).
      if (uvIndex >= 3) {
        const perm = await N.getPermissionsAsync();
        let granted = perm.granted;
        if (!granted) {
          const req = await N.requestPermissionsAsync();
          granted = req.granted;
        }
        if (granted) {
          const seconds = Math.round(durationMs / 1000);
          notifIdRef.current = await N.scheduleNotificationAsync({
            content: {
              title: 'Time to reapply sunscreen ☀️',
              body: 'Your SPF window is up. Reapply to stay protected.',
            },
            trigger: {
              type: N.SchedulableTriggerInputTypes.TIME_INTERVAL,
              seconds,
            },
          });
        }
      }
    } catch {
      // ignore — notifications unavailable in this runtime
    }
  }, [durationMs, uvIndex]);

  return {
    minutesRemaining,
    progress,
    state,
    formatted: formatRemaining(minutesRemaining),
    hasApplied: appliedAt != null,
    applyNow,
  };
}
