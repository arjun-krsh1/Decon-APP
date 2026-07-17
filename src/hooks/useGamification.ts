import { useMemo } from 'react';
import { isScheduledOn, todayISO, useRoutines } from '@/context/RoutinesContext';
import { useProfile } from './useProfile';

export type Level = { level: number; minXP: number; maxXP: number; title: string };

export const LEVELS: Level[] = [
  { level: 1, minXP: 0, maxXP: 99, title: 'Skincare Beginner' },
  { level: 2, minXP: 100, maxXP: 249, title: 'Routine Builder' },
  { level: 3, minXP: 250, maxXP: 499, title: 'Skin Enthusiast' },
  { level: 4, minXP: 500, maxXP: 999, title: 'Active Ingredient Nerd' },
  { level: 5, minXP: 1000, maxXP: 1999, title: 'Glow Getter' },
  { level: 6, minXP: 2000, maxXP: Infinity, title: 'Skin Expert' },
];

export type Badge = {
  id: string;
  icon: string;
  label: string;
  desc: string;
  earned: boolean;
  locked: boolean; // true = can't be evaluated yet (no data source)
};

function parse(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}
function addDays(iso: string, n: number): string {
  const d = parse(iso);
  d.setDate(d.getDate() + n);
  return todayISO(d);
}

export function getCurrentLevel(xp: number): Level {
  return LEVELS.find((l) => xp >= l.minXP && xp <= l.maxXP) ?? LEVELS[LEVELS.length - 1];
}
export function getXPProgress(xp: number): { current: number; required: number; percent: number } {
  const lvl = getCurrentLevel(xp);
  if (lvl.maxXP === Infinity) return { current: xp - lvl.minXP, required: xp - lvl.minXP, percent: 1 };
  const current = xp - lvl.minXP;
  const required = lvl.maxXP - lvl.minXP + 1;
  return { current, required, percent: Math.min(1, current / required) };
}

export type MonthDay = {
  dateISO: string;
  day: number;
  state: 'completed' | 'partial' | 'missed' | 'today' | 'future';
  doneCount: number;
  xp: number;
};

export function useGamification() {
  const { completions, routines } = useRoutines();
  const { profile } = useProfile();
  const today = todayISO();

  return useMemo(() => {
    // dateISO -> set of routineIds completed
    const byDate: Record<string, Set<string>> = {};
    let totalCompletions = 0;
    for (const key of Object.keys(completions)) {
      if (!completions[key]) continue;
      const [routineId, date] = key.split(':');
      (byDate[date] ??= new Set()).add(routineId);
      totalCompletions++;
    }
    const doneDates = Object.keys(byDate).sort();
    const doneSet = new Set(doneDates);
    const checkIns = doneDates.length;

    // current streak (ending today or yesterday)
    let currentStreak = 0;
    let cursor = doneSet.has(today) ? today : doneSet.has(addDays(today, -1)) ? addDays(today, -1) : null;
    while (cursor && doneSet.has(cursor)) {
      currentStreak++;
      cursor = addDays(cursor, -1);
    }
    // longest streak ever
    let longest = 0;
    for (const d of doneDates) {
      if (!doneSet.has(addDays(d, -1))) {
        let len = 1;
        let n = addDays(d, 1);
        while (doneSet.has(n)) { len++; n = addDays(n, 1); }
        longest = Math.max(longest, len);
      }
    }

    const xp = totalCompletions * 10 + (longest >= 7 ? 50 : 0) + (longest >= 30 ? 150 : 0);
    const level = getCurrentLevel(xp);
    const xpProgress = getXPProgress(xp);

    const uniqueProducts = new Set<string>();
    routines.forEach((r) => r.products.forEach((p) => uniqueProducts.add(p.id)));

    const badges: Badge[] = [
      { id: 'on_a_roll', icon: '🔥', label: 'On a Roll', desc: '7-day streak', earned: longest >= 7, locked: false },
      { id: 'committed', icon: '💪', label: 'Committed', desc: '30-day streak', earned: longest >= 30, locked: false },
      { id: 'ingredient_nerd', icon: '🧪', label: 'Ingredient Nerd', desc: 'Add 5+ products to routines', earned: uniqueProducts.size >= 5, locked: false },
      { id: 'getting_started', icon: '🌱', label: 'Getting Started', desc: 'Complete your first routine', earned: checkIns >= 1, locked: false },
      { id: 'consistent', icon: '📅', label: 'Consistent', desc: '10 total check-ins', earned: checkIns >= 10, locked: false },
      { id: 'skin_tracker', icon: '📸', label: 'Skin Tracker', desc: 'Take your first Skin AI scan', earned: false, locked: true },
      { id: 'spf_hero', icon: '☀️', label: 'SPF Hero', desc: 'Apply SPF 14 days running', earned: false, locked: true },
      { id: 'deconstruct_fan', icon: '✦', label: 'Deconstruct Fan', desc: 'Place your first order', earned: false, locked: true },
    ];

    function getMonthData(year: number, month: number): MonthDay[] {
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const out: MonthDay[] = [];
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = todayISO(new Date(year, month, d));
        const done = byDate[iso];
        const doneCount = done ? done.size : 0;
        const scheduled = routines.filter((r) => isScheduledOn(r, iso)).length;
        let state: MonthDay['state'];
        if (iso === today) state = doneCount > 0 ? 'completed' : 'today';
        else if (iso > today) state = 'future';
        else if (doneCount === 0) state = 'missed';
        else if (scheduled > 0 && doneCount < scheduled) state = 'partial';
        else state = 'completed';
        out.push({ dateISO: iso, day: d, state, doneCount, xp: doneCount * 10 });
      }
      return out;
    }

    return {
      xp, level, xpProgress, currentStreak, longest, checkIns, badges,
      earnedBadges: badges.filter((b) => b.earned),
      profile, getMonthData,
    };
  }, [completions, routines, profile, today]);
}
