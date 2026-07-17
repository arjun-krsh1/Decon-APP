import React, { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { track } from '@/lib/sync';

export type RoutineProduct = {
  id: string;
  name: string;
  category: string;
  image: string; // CDN URL or local file URI
  isDeconstruct: boolean;
  isSunscreen: boolean;
  handle?: string;
};

export type Frequency = 'daily' | 'weekly' | 'monthly';
export type ReminderType = 'automatic' | 'custom' | 'off';

export type Routine = {
  id: string;
  name: string;
  icon: string;
  iconColor: string;
  frequency: Frequency;
  interval: number;
  startDate: string; // ISO 'YYYY-MM-DD'
  reminderType: ReminderType;
  reminderTime: string | null; // 'HH:MM'
  products: RoutineProduct[];
  createdAt: string;
};

const ROUTINES_KEY = 'deconstruct_routines';
const COMPLETIONS_KEY = 'deconstruct_completions';
const CUSTOM_PRODUCTS_KEY = 'custom_products';

export function todayISO(d: Date = new Date()): string {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const y = x.getFullYear();
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const day = String(x.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function daysBetween(aISO: string, bISO: string): number {
  return Math.round((parseISO(bISO).getTime() - parseISO(aISO).getTime()) / 86400000);
}

function defaultRoutines(): Routine[] {
  const start = todayISO();
  const now = new Date().toISOString();
  return [
    {
      id: 'morning-skincare',
      name: 'Morning skincare',
      icon: 'sun',
      iconColor: '#FFF8E7',
      frequency: 'daily',
      interval: 1,
      startDate: start,
      reminderType: 'automatic',
      reminderTime: null,
      products: [],
      createdAt: now,
    },
    {
      id: 'evening-skincare',
      name: 'Evening skincare',
      icon: 'moon',
      iconColor: '#F0F0F5',
      frequency: 'daily',
      interval: 1,
      startDate: start,
      reminderType: 'automatic',
      reminderTime: null,
      products: [],
      createdAt: now,
    },
  ];
}

/** Does the routine's schedule land on the given date? */
export function isScheduledOn(routine: Routine, dateISO: string): boolean {
  const start = routine.startDate;
  if (daysBetween(start, dateISO) < 0) return false;
  const days = daysBetween(start, dateISO);
  const interval = Math.max(1, routine.interval || 1);

  if (routine.frequency === 'daily') {
    return days % interval === 0;
  }
  if (routine.frequency === 'weekly') {
    return days % 7 === 0 && (days / 7) % interval === 0;
  }
  // monthly
  const s = parseISO(start);
  const t = parseISO(dateISO);
  if (s.getDate() !== t.getDate()) return false;
  const months = (t.getFullYear() - s.getFullYear()) * 12 + (t.getMonth() - s.getMonth());
  return months >= 0 && months % interval === 0;
}

const completionKey = (routineId: string, dateISO: string) => `${routineId}:${dateISO}`;

type RoutinesContextValue = {
  routines: Routine[];
  customProducts: RoutineProduct[];
  loading: boolean;
  getRoutineById: (id: string) => Routine | undefined;
  getRoutinesForToday: (dateISO?: string) => Routine[];
  isScheduledToday: (routine: Routine, dateISO?: string) => boolean;
  addRoutine: (r: Routine) => Promise<void>;
  updateRoutine: (id: string, patch: Partial<Routine>) => Promise<void>;
  deleteRoutine: (id: string) => Promise<void>;
  isCompleted: (routineId: string, dateISO?: string) => boolean;
  markComplete: (routineId: string, completed: boolean, dateISO?: string) => Promise<void>;
  completions: Record<string, boolean>;
  getCheckInCount: (routineId: string) => number;
  addCustomProduct: (p: RoutineProduct) => Promise<void>;
};

const RoutinesContext = createContext<RoutinesContextValue | null>(null);

export function RoutinesProvider({ children }: { children: ReactNode }) {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [completions, setCompletions] = useState<Record<string, boolean>>({});
  const [customProducts, setCustomProducts] = useState<RoutineProduct[]>([]);
  const [loading, setLoading] = useState(true);

  // Load from AsyncStorage on mount
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [rRaw, cRaw, cpRaw] = await Promise.all([
          AsyncStorage.getItem(ROUTINES_KEY),
          AsyncStorage.getItem(COMPLETIONS_KEY),
          AsyncStorage.getItem(CUSTOM_PRODUCTS_KEY),
        ]);

        if (rRaw) {
          setRoutines(JSON.parse(rRaw));
        } else {
          const defs = defaultRoutines();
          setRoutines(defs);
          await AsyncStorage.setItem(ROUTINES_KEY, JSON.stringify(defs));
        }
        if (cRaw) setCompletions(JSON.parse(cRaw));
        if (cpRaw) setCustomProducts(JSON.parse(cpRaw));
      } catch (e) {
        console.error('[RoutinesContext] Load error:', e);
        setRoutines(defaultRoutines());
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const addRoutine = useCallback(
    async (r: Routine) => {
      const nextRoutines = [...routines, r];
      setRoutines(nextRoutines);
      await AsyncStorage.setItem(ROUTINES_KEY, JSON.stringify(nextRoutines));
      track('routine_created', {
        routineId: r.id,
        name: r.name,
        type: r.icon,
        frequency: r.frequency,
        productCount: r.products.length,
        deconstructCount: r.products.filter((p) => p.isDeconstruct).length,
      });
    },
    [routines]
  );

  const updateRoutine = useCallback(
    async (id: string, patch: Partial<Routine>) => {
      const nextRoutines = routines.map((r) => (r.id === id ? { ...r, ...patch } : r));
      setRoutines(nextRoutines);
      await AsyncStorage.setItem(ROUTINES_KEY, JSON.stringify(nextRoutines));
    },
    [routines]
  );

  const deleteRoutine = useCallback(
    async (id: string) => {
      const nextRoutines = routines.filter((r) => r.id !== id);
      setRoutines(nextRoutines);
      await AsyncStorage.setItem(ROUTINES_KEY, JSON.stringify(nextRoutines));
      track('routine_deleted', { routineId: id });
    },
    [routines]
  );

  const getRoutineById = useCallback((id: string) => routines.find((r) => r.id === id), [routines]);

  const isScheduledToday = useCallback(
    (routine: Routine, dateISO: string = todayISO()) => isScheduledOn(routine, dateISO),
    []
  );

  const getRoutinesForToday = useCallback(
    (dateISO: string = todayISO()) => routines.filter((r) => isScheduledOn(r, dateISO)),
    [routines]
  );

  const isCompleted = useCallback(
    (routineId: string, dateISO: string = todayISO()) => !!completions[completionKey(routineId, dateISO)],
    [completions]
  );

  const markComplete = useCallback(
    async (routineId: string, completed: boolean, dateISO: string = todayISO()) => {
      const next = { ...completions };
      const key = completionKey(routineId, dateISO);
      if (completed) {
        next[key] = true;
      } else {
        delete next[key];
      }
      setCompletions(next);
      await AsyncStorage.setItem(COMPLETIONS_KEY, JSON.stringify(next));
      track(completed ? 'checkin_completed' : 'checkin_undone', { routineId, date: dateISO });
    },
    [completions]
  );

  const getCheckInCount = useCallback(
    (routineId: string) => {
      const prefix = `${routineId}:`;
      return Object.keys(completions).filter((k) => k.startsWith(prefix) && completions[k]).length;
    },
    [completions]
  );

  const addCustomProduct = useCallback(
    async (p: RoutineProduct) => {
      const next = [...customProducts, p];
      setCustomProducts(next);
      await AsyncStorage.setItem(CUSTOM_PRODUCTS_KEY, JSON.stringify(next));
      track('custom_product_added', {
        name: p.name,
        category: p.category,
        isDeconstruct: p.isDeconstruct,
      });
    },
    [customProducts]
  );

  return (
    <RoutinesContext.Provider
      value={{
        routines,
        customProducts,
        loading,
        getRoutineById,
        getRoutinesForToday,
        isScheduledToday,
        addRoutine,
        updateRoutine,
        deleteRoutine,
        isCompleted,
        markComplete,
        completions,
        getCheckInCount,
        addCustomProduct,
      }}
    >
      {children}
    </RoutinesContext.Provider>
  );
}

export function useRoutines(): RoutinesContextValue {
  const ctx = useContext(RoutinesContext);
  if (!ctx) throw new Error('useRoutines must be used within RoutinesProvider');
  return ctx;
}
