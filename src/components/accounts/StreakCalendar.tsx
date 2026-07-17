import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { useGamification, type MonthDay } from '@/hooks/useGamification';
import { PressableScale } from '@/components/shared/PressableScale';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CONNECT = '#CCCCCC';

const isActive = (s?: MonthDay['state']) => s === 'completed' || s === 'partial';

type Cell = MonthDay | null;

export function StreakCalendar() {
  const { getMonthData } = useGamification();
  const [today] = useState(() => new Date());
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });

  const days = useMemo(() => getMonthData(view.year, view.month), [getMonthData, view]);
  const byDay: Record<number, MonthDay> = {};
  days.forEach((d) => { byDay[d.day] = d; });

  const weeks: Cell[][] = useMemo(() => {
    const first = new Date(view.year, view.month, 1).getDay();
    const cells: Cell[] = [];
    for (let i = 0; i < first; i++) cells.push(null);
    days.forEach((d) => cells.push(d));
    while (cells.length % 7 !== 0) cells.push(null);
    const rows: Cell[][] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  }, [days, view]);

  const completedDays = days.filter((d) => isActive(d.state)).length;
  const bestStreak = useMemo(() => {
    let best = 0, run = 0;
    days.forEach((d) => { if (isActive(d.state)) { run++; best = Math.max(best, run); } else run = 0; });
    return best;
  }, [days]);

  const changeMonth = (delta: number) => setView((v) => {
    const m = v.month + delta;
    return { year: v.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
  });

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <PressableScale haptic="selection" hitSlop={8} onPress={() => changeMonth(-1)}>
          <Feather name="chevron-left" size={20} color={colors.textPrimary} />
        </PressableScale>
        <Text style={styles.month}>{MONTHS[view.month]} {view.year}</Text>
        <PressableScale haptic="selection" hitSlop={8} onPress={() => changeMonth(1)}>
          <Feather name="chevron-right" size={20} color={colors.textPrimary} />
        </PressableScale>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((w, i) => <Text key={i} style={styles.weekday}>{w}</Text>)}
      </View>

      <Animated.View key={`${view.year}-${view.month}`} entering={FadeIn.duration(220)}>
        {weeks.map((week, wi) => (
          <View key={wi} style={styles.week}>
            {week.map((cell, ci) => {
              const active = isActive(cell?.state);
              const prevActive = ci > 0 && isActive(week[ci - 1]?.state);
              const nextActive = ci < 6 && isActive(week[ci + 1]?.state);
              return (
                <View key={ci} style={styles.cell}>
                  {active && prevActive ? <View style={[styles.connector, styles.connLeft]} /> : null}
                  {active && nextActive ? <View style={[styles.connector, styles.connRight]} /> : null}
                  {cell ? <Day cell={cell} /> : null}
                </View>
              );
            })}
          </View>
        ))}
      </Animated.View>

      <Text style={styles.summary}>
        {completedDays} days completed · {bestStreak} day best streak this month
      </Text>
    </View>
  );
}

function Day({ cell }: { cell: MonthDay }) {
  const { state, day } = cell;
  if (state === 'completed') {
    return <View style={[styles.circle, styles.completed]}><Text style={styles.numWhite}>{day}</Text></View>;
  }
  if (state === 'partial') {
    return (
      <View style={[styles.circle, styles.partialWrap]}>
        <View style={styles.partialHalf} />
        <Text style={styles.numBlack}>{day}</Text>
      </View>
    );
  }
  if (state === 'today') {
    return <View style={[styles.circle, styles.today]}><Text style={styles.numBlackBold}>{day}</Text></View>;
  }
  if (state === 'missed') {
    return <View style={[styles.circle, styles.missed]}><Text style={styles.numMuted}>{day}</Text></View>;
  }
  return <View style={styles.circle}><Text style={styles.numFuture}>{day}</Text></View>;
}

const CIRCLE = 32;
const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.screenH, marginTop: 28 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  month: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekday: { flex: 1, textAlign: 'center', fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  week: { flexDirection: 'row' },
  cell: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  connector: { position: 'absolute', top: 21, height: 2, backgroundColor: CONNECT },
  connLeft: { left: 0, right: '50%' },
  connRight: { left: '50%', right: 0 },
  circle: { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  completed: { backgroundColor: colors.textPrimary },
  today: { borderWidth: 1.5, borderColor: colors.textPrimary },
  missed: { borderWidth: 0.5, borderColor: colors.border },
  partialWrap: { borderWidth: 0.5, borderColor: colors.textPrimary },
  partialHalf: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '50%', backgroundColor: colors.textPrimary },
  numWhite: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.background },
  numBlack: { fontFamily: fonts.regular, fontSize: 14, color: colors.textPrimary },
  numBlackBold: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
  numMuted: { fontFamily: fonts.regular, fontSize: 14, color: '#CCCCCC' },
  numFuture: { fontFamily: fonts.regular, fontSize: 13, color: '#CCCCCC' },
  summary: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginTop: 16 },
});
