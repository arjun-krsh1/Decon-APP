import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors, fonts, spacing } from '@/constants/theme';
import { PressableScale } from '@/components/shared/PressableScale';
import { useRoutines } from '@/context/RoutinesContext';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const STREAK_LINE = '#D6D6D6';

type Cell = { day: number | null };

export default function CalendarScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { completions } = useRoutines();

  const [today] = useState(() => new Date());
  const todayY = today.getFullYear();
  const todayM = today.getMonth();
  const todayD = today.getDate();

  const [view, setView] = useState({ year: todayY, month: todayM });

  // Compute completed days using actual data from context
  const completed = useMemo(() => {
    const set = new Set<number>();
    for (const key of Object.keys(completions)) {
      if (!completions[key]) continue;
      const [, dateISO] = key.split(':');
      if (dateISO) {
        const [y, m, d] = dateISO.split('-').map(Number);
        // JavaScript Date month is 0-indexed, database ISO month is 1-indexed.
        if (y === view.year && (m - 1) === view.month) {
          set.add(d);
        }
      }
    }
    return set;
  }, [completions, view]);

  const weeks: Cell[][] = useMemo(() => {
    const first = new Date(view.year, view.month, 1).getDay();
    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
    const cells: Cell[] = [];
    for (let i = 0; i < first; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d });
    while (cells.length % 7 !== 0) cells.push({ day: null });
    const rows: Cell[][] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  }, [view]);

  const isToday = (d: number) => view.year === todayY && view.month === todayM && d === todayD;
  const isActive = (d: number | null) => d != null && (completed.has(d) || isToday(d));

  const changeMonth = (delta: number) => {
    setView((v) => {
      const m = v.month + delta;
      const year = v.year + Math.floor(m / 12);
      const month = ((m % 12) + 12) % 12;
      return { year, month };
    });
  };

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <PressableScale haptic="light" style={styles.iconBtn} onPress={() => router.back()}>
          <Feather name="x" size={24} color={colors.textPrimary} />
        </PressableScale>
        <Text style={styles.monthTitle}>
          {MONTHS[view.month]} {view.year}
        </Text>
        <View style={styles.navGroup}>
          <PressableScale haptic="selection" style={styles.iconBtn} onPress={() => changeMonth(-1)}>
            <Feather name="chevron-left" size={22} color={colors.textPrimary} />
          </PressableScale>
          <PressableScale haptic="selection" style={styles.iconBtn} onPress={() => changeMonth(1)}>
            <Feather name="chevron-right" size={22} color={colors.textPrimary} />
          </PressableScale>
        </View>
      </View>

      {/* Weekday labels */}
      <View style={styles.weekRow}>
        {WEEKDAYS.map((w, i) => (
          <Text key={i} style={styles.weekday}>
            {w}
          </Text>
        ))}
      </View>

      {/* Grid */}
      <Animated.View key={`${view.year}-${view.month}`} entering={FadeIn.duration(220)}>
        {weeks.map((week, wi) => (
          <View key={wi} style={styles.weekGrid}>
            {week.map((cell, ci) => {
              const active = isActive(cell.day);
              const prevActive = ci > 0 && isActive(week[ci - 1].day);
              const nextActive = ci < 6 && isActive(week[ci + 1].day);
              const todayCell = cell.day != null && isToday(cell.day);
              return (
                <View key={ci} style={styles.cell}>
                  {/* Streak connectors (behind the circle) */}
                  {active && prevActive ? <View style={[styles.connector, styles.connLeft]} /> : null}
                  {active && nextActive ? <View style={[styles.connector, styles.connRight]} /> : null}

                  {cell.day != null ? (
                    <View
                      style={[
                        styles.dayCircle,
                        todayCell && styles.dayToday,
                        active && !todayCell && styles.dayActive,
                      ]}
                    >
                      <Text style={[styles.dayNum, todayCell && styles.dayNumToday]}>{cell.day}</Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </Animated.View>

      <Text style={styles.hint}>Your routine streak is shown in grey. Insights coming here soon.</Text>
    </View>
  );
}

const CIRCLE = 36;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.screenH,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 20,
  },
  iconBtn: {
    padding: 4,
  },
  monthTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  navGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textMuted,
  },
  weekGrid: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connector: {
    position: 'absolute',
    top: 52 / 2 - 1.5,
    height: 3,
    backgroundColor: STREAK_LINE,
  },
  connLeft: {
    left: 0,
    right: '50%',
  },
  connRight: {
    left: '50%',
    right: 0,
  },
  dayCircle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  dayToday: {
    backgroundColor: colors.textPrimary,
  },
  dayActive: {
    borderWidth: 1,
    borderColor: colors.textPrimary,
  },
  dayNum: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textPrimary,
  },
  dayNumToday: {
    fontFamily: fonts.bold,
    color: colors.background,
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 28,
    paddingHorizontal: 20,
  },
});
