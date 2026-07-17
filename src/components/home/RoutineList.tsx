import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { absoluteFill, cardSurface, colors, fonts, spacing } from '@/constants/theme';
import { useAppState } from '@/context/AppStateContext';
import { useRoutines, todayISO, type Routine } from '@/context/RoutinesContext';
import { PressableScale, fireHaptic } from '@/components/shared/PressableScale';

function ProgressBar({ pct }: { pct: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(pct, { duration: 500 });
  }, [pct, w]);
  const style = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, style]} />
    </View>
  );
}

function CompletionCircle({ completed, onPress }: { completed: boolean; onPress: () => void }) {
  const scale = useSharedValue(1);
  const fill = useSharedValue(completed ? 1 : 0);

  useEffect(() => {
    fill.value = withTiming(completed ? 1 : 0, { duration: 250 });
  }, [completed, fill]);

  const wrapStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.value, transform: [{ scale: fill.value }] }));

  return (
    <PressableScale
      haptic="none"
      scaleTo={1}
      hitSlop={10}
      onPress={() => {
        scale.value = withSpring(0.8, { damping: 6, stiffness: 220 }, () => {
          scale.value = withSpring(1, { damping: 6, stiffness: 220 });
        });
        onPress();
      }}
    >
      <Animated.View style={[styles.circle, wrapStyle]}>
        <Animated.View style={[styles.circleFill, fillStyle]}>
          <Feather name="check" size={15} color={colors.background} />
        </Animated.View>
      </Animated.View>
    </PressableScale>
  );
}

function RoutineHomeCard({ routine, readOnly, dateISO }: { routine: Routine; readOnly: boolean; dateISO: string }) {
  const router = useRouter();
  const { isCompleted, markComplete } = useRoutines();
  const { showXp } = useAppState();
  const done = isCompleted(routine.id, dateISO);
  const count = routine.products.length;

  const onToggle = () => {
    if (readOnly) {
      fireHaptic('light');
      return;
    }
    const willComplete = !done;
    fireHaptic(willComplete ? 'success' : 'light');
    markComplete(routine.id, willComplete, dateISO);
    if (willComplete) showXp(10);
  };

  return (
    <PressableScale
      haptic="light"
      scaleTo={0.98}
      style={[styles.card, done && styles.cardDone]}
      onPress={() => router.push(`/tracker/${routine.id}`)}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconTile, { backgroundColor: done ? '#E8F3E7' : routine.iconColor || colors.backgroundAlt }]}>
          <Feather name={routine.icon as keyof typeof Feather.glyphMap} size={22} color={done ? colors.accentGreen : colors.textPrimary} />
        </View>
        <View style={styles.nameCol}>
          <Text style={styles.name}>{routine.name}</Text>
          <Text style={styles.count}>{count} product{count === 1 ? '' : 's'}</Text>
        </View>
        <CompletionCircle completed={done} onPress={onToggle} />
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.dots}>
          {count === 0 ? (
            <Text style={styles.noProducts}>No products yet</Text>
          ) : (
            Array.from({ length: Math.min(count, 6) }).map((_, i) => (
              <View key={i} style={[styles.dot, done && styles.dotDone]} />
            ))
          )}
        </View>
        <View style={styles.cta}>
          <Text style={[styles.ctaText, done && styles.ctaTextDone]}>{done ? 'Done' : 'Start'}</Text>
          <Feather name={done ? 'check' : 'arrow-right'} size={15} color={done ? colors.accentGreen : colors.textPrimary} />
        </View>
      </View>
    </PressableScale>
  );
}

function formatSelected(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function RoutineList() {
  const router = useRouter();
  const { selectedDate } = useAppState();
  const { getRoutinesForToday, isCompleted } = useRoutines();
  const today = todayISO();
  const viewingToday = selectedDate === today;

  const routines = getRoutinesForToday(selectedDate);
  const total = routines.length;
  const done = routines.filter((r) => isCompleted(r.id, selectedDate)).length;
  const pct = total ? done / total : 0;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <View style={styles.headingCol}>
          <Text style={styles.heading}>{viewingToday ? "Today's routine" : formatSelected(selectedDate)}</Text>
          <Text style={styles.sub}>
            {!viewingToday
              ? 'Past days are read-only'
              : total === 0
                ? 'Nothing scheduled today'
                : done === total
                  ? 'All done — nice work ✨'
                  : `${done} of ${total} done`}
          </Text>
        </View>
        <PressableScale haptic="light" style={styles.addBtn} onPress={() => router.push('/(tabs)/routine')}>
          <Feather name="plus-circle" size={22} color={colors.textPrimary} />
        </PressableScale>
      </View>

      {viewingToday && total > 0 ? <ProgressBar pct={pct} /> : <View style={styles.spacer} />}

      <View style={styles.list}>
        {total === 0 ? (
          <PressableScale haptic="selection" style={styles.emptyCard} onPress={() => router.push('/(tabs)/routine')}>
            <Feather name="plus-circle" size={20} color={colors.textPrimary} />
            <Text style={styles.emptyText}>Create a routine to start tracking</Text>
          </PressableScale>
        ) : (
          routines.map((r) => (
            <RoutineHomeCard key={r.id} routine={r} readOnly={!viewingToday} dateISO={selectedDate} />
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.sectionGap, paddingHorizontal: spacing.screenH },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headingCol: { flex: 1, paddingRight: 12 },
  spacer: { height: 16 },
  heading: { fontFamily: fonts.bold, fontSize: 20, color: colors.textPrimary, letterSpacing: -0.3 },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  addBtn: { padding: 2 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.backgroundAlt, overflow: 'hidden', marginBottom: 16 },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.accentGreen },
  list: { gap: spacing.itemGap },
  card: { ...cardSurface, padding: spacing.cardPadding, gap: 14 },
  cardDone: { backgroundColor: '#F7FBF6', borderColor: colors.accentGreen },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconTile: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  nameCol: { flex: 1 },
  name: { fontFamily: fonts.semiBold, fontSize: 16, color: colors.textPrimary },
  count: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 2 },
  circle: {
    width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.textPrimary,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  circleFill: { ...absoluteFill, backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center' },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: colors.border },
  dotDone: { backgroundColor: colors.accentGreen, borderColor: colors.accentGreen },
  noProducts: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textPrimary },
  ctaTextDone: { color: colors.accentGreen },
  emptyCard: {
    ...cardSurface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 18,
  },
  emptyText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
});
