import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { absoluteFill, colors, fonts, hairline, spacing } from '@/constants/theme';
import { useRoutines, todayISO } from '@/context/RoutinesContext';
import { DoodlePattern } from '@/components/shared/DoodlePattern';
import { ConfettiBurst } from '@/components/shared/ConfettiBurst';
import { fireHaptic } from '@/components/shared/PressableScale';

const HEADER_H = 180;

export default function TrackerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { getRoutineById, markComplete } = useRoutines();

  const routine = getRoutineById(id);
  const products = useMemo(() => routine?.products ?? [], [routine]);

  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const checkedCount = Object.values(checked).filter(Boolean).length;
  const allSelected = products.length > 0 && checkedCount === products.length;

  // Completion animation state.
  const [fire, setFire] = useState(0);
  const buttonBg = useSharedValue(0); // 0 black → 1 green
  const badgeScale = useSharedValue(0);
  const badgeOpacity = useSharedValue(0);

  const toggle = (pid: string) =>
    setChecked((c) => ({ ...c, [pid]: !c[pid] }));

  const selectAll = () => {
    const next: Record<string, boolean> = {};
    products.forEach((p) => (next[p.id] = !allSelected));
    setChecked(next);
  };

  const goHome = () => {
    if (id) markComplete(id, true, todayISO());
    router.back();
  };

  const onDone = () => {
    if (checkedCount === 0) {
      fireHaptic('light');
      return; // nothing selected — don't complete
    }
    fireHaptic('success');
    // 1. Button flashes green for 300ms.
    buttonBg.value = withSequence(
      withTiming(1, { duration: 100 }),
      withDelay(200, withTiming(0, { duration: 200 })),
    );
    // 2. Particle burst.
    setFire((f) => f + 1);
    // 3. XP badge bounces in at screen centre.
    badgeOpacity.value = withTiming(1, { duration: 150 });
    badgeScale.value = withSequence(
      withSpring(1.1, { damping: 6, stiffness: 200 }),
      withSpring(1, { damping: 8 }),
    );
    // 4. Return to Home after 1200ms.
    badgeOpacity.value = withDelay(
      1000,
      withTiming(0, { duration: 200 }, (finished) => {
        if (finished) runOnJS(goHome)();
      }),
    );
  };

  const buttonStyle = useAnimatedStyle(() => ({
    backgroundColor: buttonBg.value === 0 ? colors.textPrimary : colors.accentGreen,
  }));
  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
    transform: [{ scale: badgeScale.value }],
  }));

  const xp = checkedCount * 10;

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { height: HEADER_H }]}>
        <DoodlePattern width={width} height={HEADER_H} />
        <Pressable
          style={[styles.back, { top: insets.top + 8 }]}
          hitSlop={10}
          onPress={() => router.back()}
        >
          <Feather name="chevron-left" size={26} color={colors.background} />
        </Pressable>
        <Text style={styles.headerTitle}>{routine?.name ?? 'Routine'}</Text>
      </View>

      {/* Products */}
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.sectionRow}>
          <Text style={styles.sectionHeading}>Products</Text>
          <Pressable hitSlop={8} onPress={() => { fireHaptic('selection'); selectAll(); }}>
            <Text style={styles.selectAll}>{allSelected ? 'CLEAR ALL' : 'SELECT ALL'}</Text>
          </Pressable>
        </View>

        {products.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No products in this routine yet</Text>
            <Pressable onPress={() => router.replace(`/routine-detail/${id}`)}>
              <Text style={styles.emptyLink}>Add products →</Text>
            </Pressable>
          </View>
        ) : (
          products.map((p) => (
            <View key={p.id}>
              <Pressable style={styles.productRow} onPress={() => { fireHaptic('selection'); toggle(p.id); }}>
                <View style={[styles.checkbox, checked[p.id] && styles.checkboxOn]}>
                  {checked[p.id] ? <Feather name="check" size={13} color={colors.background} /> : null}
                </View>
                {p.image ? (
                  <Image source={{ uri: p.image }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.thumbFallback]}>
                    <Feather name="package" size={18} color={colors.textMuted} />
                  </View>
                )}
                <View style={styles.productMid}>
                  <Text style={styles.productName} numberOfLines={1}>{p.name}</Text>
                  <Text style={styles.productCat}>{p.category}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={colors.textMuted} />
              </Pressable>
              <View style={hairline} />
            </View>
          ))
        )}
      </ScrollView>

      {/* Centre XP badge */}
      <View pointerEvents="none" style={styles.badgeWrap}>
        <Animated.View style={[styles.badge, badgeStyle]}>
          <Text style={styles.badgeText}>+{xp} XP</Text>
        </Animated.View>
      </View>

      {/* Bottom CTA */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.confettiAnchor}>
          <ConfettiBurst fire={fire} />
        </View>
        <Animated.View style={[styles.doneButton, buttonStyle, checkedCount === 0 && styles.doneButtonDim]}>
          <Pressable style={styles.donePressable} onPress={onDone}>
            <Text style={styles.doneText}>
              DONE WITH {checkedCount} PRODUCT{checkedCount === 1 ? '' : 'S'}
            </Text>
          </Pressable>
        </Animated.View>
        <Pressable hitSlop={8} onPress={() => router.back()}>
          <Text style={styles.skip}>SKIP</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.textPrimary,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  back: {
    position: 'absolute',
    left: 12,
  },
  headerTitle: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.background,
    padding: spacing.screenH,
  },
  content: {
    padding: spacing.screenH,
    paddingBottom: 160,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.itemGap,
  },
  sectionHeading: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  selectAll: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textMuted,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: colors.textPrimary,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.backgroundAlt,
  },
  thumbFallback: { alignItems: 'center', justifyContent: 'center' },
  emptyBox: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  emptyLink: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
  productMid: {
    flex: 1,
  },
  productName: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  productCat: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  badgeWrap: {
    ...absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    backgroundColor: colors.textPrimary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.background,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.screenH,
    paddingTop: 12,
    backgroundColor: colors.background,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
  },
  confettiAnchor: {
    position: 'absolute',
    top: 12,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  doneButton: {
    height: 56,
    borderRadius: 14,
    overflow: 'hidden',
  },
  doneButtonDim: {
    opacity: 0.4,
  },
  donePressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.background,
  },
  skip: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 12,
  },
});
