import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useRoutines } from '@/context/RoutinesContext';
import { useGamification } from '@/hooks/useGamification';
import { flushEvents, syncSnapshot } from '@/lib/sync';

/**
 * Headless component (renders nothing). Mounted once inside RoutinesProvider.
 * Keeps Supabase in sync with local state:
 *   • debounced snapshot push whenever routines / shelf / stats change
 *   • event-queue flush + snapshot on launch and whenever the app foregrounds
 * Everything is a no-op when logged out, so it's safe to always mount.
 */
export function CloudSync() {
  const { routines, customProducts, loading } = useRoutines();
  const { xp, currentStreak, longest, checkIns } = useGamification();

  // Debounced snapshot on any meaningful change (also the first-login backfill).
  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => {
      syncSnapshot({
        routines,
        customProducts,
        stats: { xp, streak: currentStreak, longest, checkIns },
      }).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [routines, customProducts, xp, currentStreak, longest, checkIns, loading]);

  // Flush queued events on launch + every time the app returns to foreground.
  useEffect(() => {
    flushEvents().catch(() => {});
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') flushEvents().catch(() => {});
    });
    return () => sub.remove();
  }, []);

  return null;
}
