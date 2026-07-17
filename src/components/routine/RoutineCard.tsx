import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { cardSurface, colors, fonts, spacing } from '@/constants/theme';
import { isScheduledOn, todayISO, useRoutines, type Routine } from '@/context/RoutinesContext';
import { PressableScale } from '@/components/shared/PressableScale';

function regularityLabel(r: Routine): string {
  const n = Math.max(1, r.interval || 1);
  if (r.frequency === 'daily') return n === 1 ? 'Every day' : `Every ${n} days`;
  if (r.frequency === 'weekly') return n === 1 ? 'Every week' : `Every ${n} weeks`;
  return n === 1 ? 'Every month' : `Every ${n} months`;
}

function nextDue(r: Routine): { text: string; isToday: boolean } {
  const base = new Date();
  for (let i = 0; i <= 60; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    if (isScheduledOn(r, todayISO(d))) {
      if (i === 0) return { text: 'Today', isToday: true };
      if (i === 1) return { text: 'Tomorrow', isToday: false };
      return { text: `In ${i} days`, isToday: false };
    }
  }
  return { text: 'Not scheduled', isToday: false };
}

export function RoutineCard({ routine, index = 0, onPress }: { routine: Routine; index?: number; onPress: () => void }) {
  const { isCompleted } = useRoutines();
  const due = nextDue(routine);
  const doneToday = isCompleted(routine.id, todayISO());

  return (
    <Animated.View entering={FadeInDown.duration(300).delay(index * 60)}>
      <PressableScale haptic="selection" scaleTo={0.98} style={styles.card} onPress={onPress}>
        <View style={[styles.iconSquare, { backgroundColor: routine.iconColor || colors.backgroundAlt }]}>
          <Feather name={routine.icon as keyof typeof Feather.glyphMap} size={26} color={colors.textPrimary} />
          {doneToday ? <View style={styles.doneDot} /> : null}
        </View>

        <View style={styles.mid}>
          <Text style={styles.name} numberOfLines={1}>{routine.name}</Text>
          <Text style={styles.meta}>{regularityLabel(routine)}</Text>
          <Text style={[styles.meta, due.isToday && styles.metaToday]}>{due.text}</Text>
        </View>

        <Feather name="chevron-right" size={16} color={colors.navInactive} />
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...cardSurface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 18,
    paddingVertical: 18,
    minHeight: 92,
    marginBottom: 14,
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
  iconSquare: { width: 60, height: 60, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  doneDot: {
    position: 'absolute', top: -4, right: -4, width: 14, height: 14, borderRadius: 7,
    backgroundColor: colors.accentGreen, borderWidth: 2, borderColor: colors.background,
  },
  mid: { flex: 1, gap: 3 },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.textPrimary, letterSpacing: -0.2 },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  metaToday: { color: colors.textPrimary, fontFamily: fonts.semiBold },
});
