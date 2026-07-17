import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import { PressableScale } from '@/components/shared/PressableScale';

const ESSENTIALS: { label: string; cat: string; icon: keyof typeof Feather.glyphMap }[] = [
  { label: 'Cleanse', cat: 'Face Wash', icon: 'droplet' },
  { label: 'Serum', cat: 'Serums', icon: 'feather' },
  { label: 'Hydrate', cat: 'Moisturiser', icon: 'cloud' },
  { label: 'SPF', cat: 'Sunscreen', icon: 'sun' },
  { label: 'Treat', cat: 'Toner', icon: 'zap' },
];

export function EssentialsTracker({
  ownedCategories,
  onShopCategory,
}: {
  ownedCategories: Set<string>;
  onShopCategory: (c: string) => void;
}) {
  const owned = ESSENTIALS.filter((e) => ownedCategories.has(e.cat)).length;
  const pct = owned / ESSENTIALS.length;

  const w = useSharedValue(0);
  useEffect(() => { w.value = withTiming(pct, { duration: 600 }); }, [pct, w]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Complete your shelf</Text>
        <Text style={styles.count}>{owned}/{ESSENTIALS.length}</Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, fillStyle]} />
      </View>

      <View style={styles.steps}>
        {ESSENTIALS.map((e) => {
          const have = ownedCategories.has(e.cat);
          return (
            <PressableScale
              key={e.label}
              haptic="selection"
              scaleTo={0.94}
              style={styles.step}
              disabled={have}
              onPress={() => onShopCategory(e.cat)}
            >
              <View style={[styles.iconWrap, have ? styles.iconHave : styles.iconMissing]}>
                <Feather name={have ? 'check' : e.icon} size={18} color={have ? colors.background : colors.textPrimary} />
              </View>
              <Text style={styles.stepLabel}>{e.label}</Text>
              {!have ? <Text style={styles.add}>Add</Text> : <Text style={styles.done}>Done</Text>}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.screenH, marginTop: spacing.sectionGap,
    backgroundColor: colors.background, borderWidth: 0.5, borderColor: colors.border, borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { fontFamily: fonts.bold, fontSize: 16, color: colors.textPrimary },
  count: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textSecondary },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.backgroundAlt, overflow: 'hidden', marginTop: 10, marginBottom: 16 },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.accentGreen },
  steps: { flexDirection: 'row', justifyContent: 'space-between' },
  step: { alignItems: 'center', gap: 6, flex: 1 },
  iconWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  iconHave: { backgroundColor: colors.accentGreen },
  iconMissing: { backgroundColor: colors.backgroundAlt, borderWidth: 0.5, borderColor: colors.border },
  stepLabel: { fontFamily: fonts.semiBold, fontSize: 11, color: colors.textPrimary },
  add: { fontFamily: fonts.semiBold, fontSize: 10, color: colors.textPrimary },
  done: { fontFamily: fonts.regular, fontSize: 10, color: colors.accentGreen },
});
