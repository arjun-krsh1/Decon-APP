import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, spacing } from '@/constants/theme';
import type { Gap } from '@/hooks/useShelfPersonalisation';
import type { WeatherData } from '@/hooks/useWeather';
import { PressableScale, fireHaptic } from '@/components/shared/PressableScale';

const DISMISS_KEY = 'gap_nudge_dismissed_at';
const DAY_MS = 24 * 60 * 60 * 1000;

export function RoutineGapNudge({
  gap,
  weather,
  onShopCategory,
}: {
  gap: Gap;
  weather: WeatherData;
  onShopCategory: (c: string) => void;
}) {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(DISMISS_KEY);
      const at = raw ? Number(raw) : 0;
      setDismissed(Date.now() - at < DAY_MS);
    })();
  }, []);

  if (dismissed) return null;

  const subline =
    gap.category === 'Sunscreen' && !weather.loading && !weather.error
      ? `UV ${weather.uvIndex} today in ${weather.city} — your skin needs protection`
      : 'A quick add to round out your routine';

  return (
    <Animated.View entering={FadeInUp.duration(300)} style={styles.card}>
      <View style={styles.left}>
        <View style={styles.headlineRow}>
          <Feather name="zap" size={16} color={colors.textPrimary} />
          <Text style={styles.headline}>{gap.headline}</Text>
        </View>
        <Text style={styles.subline}>{subline}</Text>
        <PressableScale
          haptic="medium"
          style={styles.cta}
          onPress={() => onShopCategory(gap.category)}
        >
          <Text style={styles.ctaText}>See {gap.category} products →</Text>
        </PressableScale>
      </View>

      {gap.product?.image ? (
        <Image source={{ uri: gap.product.image }} style={styles.preview} resizeMode="contain" />
      ) : null}

      <Pressable
        hitSlop={8}
        style={styles.close}
        onPress={async () => {
          fireHaptic('light');
          await AsyncStorage.setItem(DISMISS_KEY, String(Date.now()));
          setDismissed(true);
        }}
      >
        <Feather name="x" size={16} color={colors.textMuted} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginHorizontal: spacing.screenH, marginTop: spacing.sectionGap,
    backgroundColor: '#FFF8F7', borderWidth: 1, borderColor: '#F5D5D0', borderRadius: 14, padding: 16,
  },
  left: { flex: 1, paddingRight: 8 },
  headlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headline: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary, flexShrink: 1 },
  subline: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  cta: { alignSelf: 'flex-start', backgroundColor: colors.textPrimary, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, marginTop: 12 },
  ctaText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.background },
  preview: { width: 48, height: 48, borderRadius: 8, backgroundColor: '#F8F8F8' },
  close: { position: 'absolute', top: 10, right: 10 },
});
