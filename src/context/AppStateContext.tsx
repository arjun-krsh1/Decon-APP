import React, { createContext, useContext, useReducer, useCallback, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Routine = {
  id: string;
  name: string;
  icon: 'sun' | 'moon';
  productCount: number;
  completed: boolean;
};

const mockRoutines: Routine[] = [
  { id: '1', name: 'Morning skincare', icon: 'sun', productCount: 3, completed: false },
  { id: '2', name: 'Evening skincare', icon: 'moon', productCount: 2, completed: false },
];

function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export type ProfileData = {
  id: string;
  name: string | null;
  skin_type: string | null;
  concerns: string[] | null;
  avatar_url: string | null;
  xp: number;
  streak: number;
  longest_streak: number;
  check_ins: number;
};

type State = {
  routines: Routine[];
  streak: number;
  morningRoutineStarted: boolean;
  xpToast: { id: number; amount: number } | null;
  userName: string;
  selectedDate: string;
};

type Action =
  | { type: 'TOGGLE_ROUTINE'; id: string }
  | { type: 'SET_ROUTINE_COMPLETE'; id: string; completed: boolean }
  | { type: 'SHOW_XP'; amount: number }
  | { type: 'HIDE_XP' }
  | { type: 'START_MORNING' }
  | { type: 'SET_USER_NAME'; name: string }
  | { type: 'SET_SELECTED_DATE'; date: string };

const initialState: State = {
  routines: mockRoutines,
  streak: 0,
  morningRoutineStarted: false,
  xpToast: null,
  userName: 'there',
  selectedDate: todayISO(),
};

let toastSeq = 1;

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'TOGGLE_ROUTINE': {
      const routines = state.routines.map((r) =>
        r.id === action.id ? { ...r, completed: !r.completed } : r,
      );
      const toggled = routines.find((r) => r.id === action.id);
      const morningRoutineStarted =
        toggled?.icon === 'sun' && toggled.completed ? true : state.morningRoutineStarted;
      return { ...state, routines, morningRoutineStarted };
    }
    case 'SET_ROUTINE_COMPLETE': {
      const routines = state.routines.map((r) =>
        r.id === action.id ? { ...r, completed: action.completed } : r,
      );
      const target = routines.find((r) => r.id === action.id);
      const morningRoutineStarted =
        target?.icon === 'sun' && action.completed ? true : state.morningRoutineStarted;
      return { ...state, routines, morningRoutineStarted };
    }
    case 'SHOW_XP':
      return { ...state, xpToast: { id: toastSeq++, amount: action.amount } };
    case 'HIDE_XP':
      return { ...state, xpToast: null };
    case 'START_MORNING':
      return { ...state, morningRoutineStarted: true };
    case 'SET_USER_NAME':
      return { ...state, userName: action.name };
    case 'SET_SELECTED_DATE':
      return { ...state, selectedDate: action.date };
    default:
      return state;
  }
}

type AppStateContextValue = State & {
  toggleRoutine: (id: string) => void;
  setRoutineComplete: (id: string, completed: boolean) => void;
  showXp: (amount: number) => void;
  hideXp: () => void;
  setUserName: (name: string) => void;
  setSelectedDate: (date: string) => void;
  todayISO: string;
};

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Restore the onboarded name on launch so the greeting reflects it (not "there").
  useEffect(() => {
    AsyncStorage.getItem('deconstruct_user_name')
      .then((n) => {
        if (n && n.trim()) dispatch({ type: 'SET_USER_NAME', name: n });
      })
      .catch(() => {});
  }, []);

  const toggleRoutine = useCallback((id: string) => dispatch({ type: 'TOGGLE_ROUTINE', id }), []);
  const setRoutineComplete = useCallback(
    (id: string, completed: boolean) => dispatch({ type: 'SET_ROUTINE_COMPLETE', id, completed }),
    [],
  );
  const showXp = useCallback((amount: number) => {
    dispatch({ type: 'SHOW_XP', amount });
  }, []);
  const hideXp = useCallback(() => dispatch({ type: 'HIDE_XP' }), []);
  const setUserName = useCallback((name: string) => {
    dispatch({ type: 'SET_USER_NAME', name });
    AsyncStorage.setItem('deconstruct_user_name', name).catch(() => {});
  }, []);
  const setSelectedDate = useCallback(
    (date: string) => dispatch({ type: 'SET_SELECTED_DATE', date }),
    [],
  );

  return (
    <AppStateContext.Provider
      value={{
        ...state,
        toggleRoutine,
        setRoutineComplete,
        showXp,
        hideXp,
        setUserName,
        setSelectedDate,
        todayISO: todayISO(),
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
