import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { track } from '@/lib/sync';

// Lightweight module store so every card + the saved strip share one source of truth.
const KEY = 'wishlist';
let ids: Set<string> | null = null;
const subs = new Set<() => void>();

function emit() { subs.forEach((f) => f()); }

async function ensureLoaded() {
  if (ids) return;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    ids = new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    ids = new Set();
  }
  emit();
}

function persist() {
  AsyncStorage.setItem(KEY, JSON.stringify([...(ids ?? [])])).catch(() => {});
}

export function useWishlist() {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force((x) => x + 1);
    subs.add(f);
    ensureLoaded();
    return () => { subs.delete(f); };
  }, []);

  const set = ids ?? new Set<string>();
  return {
    ids: set,
    count: set.size,
    has: (id: string) => set.has(id),
    toggle: (id: string) => {
      if (!ids) ids = new Set();
      const added = !ids.has(id);
      if (added) ids.add(id);
      else ids.delete(id);
      persist();
      emit();
      track('wishlist_toggled', { productId: id, added });
    },
  };
}
