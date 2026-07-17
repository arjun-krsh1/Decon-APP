import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRoutines, type RoutineProduct } from '@/context/RoutinesContext';

const DEFAULT_VOLUMES: Record<string, number> = {
  Serums: 30, Sunscreen: 50, Moisturiser: 50, 'Face Wash': 100,
  Toner: 150, 'Lip Care': 4, 'Body Care': 200, 'Hair Care': 100,
};
const PER_USE: Record<string, number> = {
  Serums: 0.5, Sunscreen: 1.5, Moisturiser: 1.0, 'Face Wash': 2.0,
  Toner: 2.0, 'Lip Care': 0.2, 'Body Care': 5.0, 'Hair Care': 2.0,
};
const volOf = (cat: string) => DEFAULT_VOLUMES[cat] ?? 50;
const perUseOf = (cat: string) => PER_USE[cat] ?? 1.0;

const overrideKey = (id: string) => `product_usage_${id}_manual_override`;

export type RunningLowItem = {
  product: RoutineProduct;
  remainingPercent: number;
  daysRemaining: number;
  checkIns: number;
};

export function useRunningLow() {
  const { routines, getCheckInCount } = useRoutines();
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);

  // Unique products across all routines, with total check-ins (sum across routines).
  const productMap = new Map<string, { product: RoutineProduct; checkIns: number }>();
  routines.forEach((r) => {
    const c = getCheckInCount(r.id);
    r.products.forEach((p) => {
      const existing = productMap.get(p.id);
      if (existing) existing.checkIns += c;
      else productMap.set(p.id, { product: p, checkIns: c });
    });
  });
  const productIds = [...productMap.keys()];

  useEffect(() => {
    (async () => {
      try {
        const entries = await AsyncStorage.multiGet(productIds.map(overrideKey));
        const next: Record<string, number> = {};
        entries.forEach(([k, v]) => {
          if (v != null) {
            const id = k.replace('product_usage_', '').replace('_manual_override', '');
            next[id] = Number(v);
          }
        });
        setOverrides(next);
      } catch {
        // ignore
      } finally {
        setLoaded(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productIds.join(',')]);

  const setOverride = useCallback(async (productId: string, percent: number) => {
    setOverrides((o) => ({ ...o, [productId]: percent }));
    await AsyncStorage.setItem(overrideKey(productId), String(percent));
  }, []);

  const items: RunningLowItem[] = [];
  for (const { product, checkIns } of productMap.values()) {
    const vol = volOf(product.category);
    const perUse = perUseOf(product.category);
    const used = checkIns * perUse;
    const computed = Math.max(0, Math.min(100, ((vol - used) / vol) * 100));
    const remainingPercent = overrides[product.id] ?? computed;
    const remainingAmount = (remainingPercent / 100) * vol;
    const daysRemaining = Math.max(0, Math.round(remainingAmount / perUse));
    items.push({ product, remainingPercent: Math.round(remainingPercent), daysRemaining, checkIns });
  }

  // Only surface products estimated at or below 20%.
  const low = items.filter((i) => i.remainingPercent <= 20).sort((a, b) => a.remainingPercent - b.remainingPercent);

  return { low, setOverride, loaded };
}
